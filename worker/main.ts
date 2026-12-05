import { existsSync, readFileSync } from "node:fs";
import { hostname } from "node:os";
import { join } from "node:path";
import { buildAdapters } from "../lib/router/adapters";
import { CHAINS } from "../lib/router/chains";
import { buildClayJobPackage } from "../lib/router/clay-package";
import { runRoutedJob } from "../lib/router/engine";
import type { ClaimedJob } from "../lib/router/jobs";
import { MemoryStore } from "../lib/router/store-memory";
import { runAccountSync, type AccountSyncResult } from "./account-sync";
import { runClayDriverPass } from "./clay-driver";
import { createBrowserClayAdapter } from "./clay-driver-browser";
import { runKeyPickupPass } from "./key-pickup";
import { runSearchLane } from "./search-lane";
import { runSessionSync, type SessionSyncResult } from "./session-sync";

// Quarry headless router worker — NO UI, NO browser (9Router-style:
// a plain background process). It runs on Mac 1 as the user who owns
// ~/quarry-keys/.env, reads that key file IN PLACE (keys are never
// copied anywhere), polls the platform's router queue, claims jobs,
// runs the router engine locally with the real vendor keys, and posts
// results back. The platform holds the queue, the ledger, the
// reservations and the Admin dashboard.
//
// Config (env):
//   PLATFORM_URL        platform base URL (default http://localhost:3000)
//   WORKER_TOKEN        shared token for /api/worker/* (REQUIRED)
//   WORKER_ID           label shown on claimed jobs (default mac1-<host>)
//   QUARRY_KEYS_FILE    key file path (default ~/quarry-keys/.env)
//   ROUTER_CONCURRENCY  parallel rows per job (default 8)
//   ROUTER_TEST_DOUBLES 1 = simulate router vendors (verification only)
//   SEARCH_TEST_VENDORS 1 = use fictional search records (verification only)
//   POLL_MS             idle poll interval (default 3000)
//   WORKER_ONCE         1 = process at most one job, then exit
//   SESSION_SYNC_MS     session-account check interval (default 300000)
//   ACCOUNT_SYNC_MS     API-key account sync interval (default 300000)
//   ACCOUNT_SYNC        0 disables account sync entirely (test control)
//   CLAY_DRIVER_MS      Clay driver pass interval (default 60000)
//   CLAY_DRIVER         0 disables the Clay driver entirely
//   CLAY_DRIVER_TIMEOUT_MS  per-column run timeout (default 600000)
//   CLAY_PROFILE_DIR    the worker's dedicated Clay browser profile
//                       (default ~/quarry-clay-profile) — see
//                       worker/clay-session.ts for the mechanism

const PLATFORM_URL = (process.env.PLATFORM_URL ?? "http://localhost:3000").replace(/\/+$/, "");
const WORKER_TOKEN = process.env.WORKER_TOKEN ?? "";
const WORKER_ID = process.env.WORKER_ID ?? `mac1-${hostname()}`;
const POLL_MS = Number(process.env.POLL_MS ?? 3000) || 3000;
const CONCURRENCY = Number(process.env.ROUTER_CONCURRENCY ?? 8) || 8;
const TEST_DOUBLES = process.env.ROUTER_TEST_DOUBLES === "1";
const ONCE = process.env.WORKER_ONCE === "1";
const SESSION_SYNC_MS = Number(process.env.SESSION_SYNC_MS ?? 300000) || 300000;
const ACCOUNT_SYNC_MS = Number(process.env.ACCOUNT_SYNC_MS ?? 300000) || 300000;
const ACCOUNT_SYNC_OFF = process.env.ACCOUNT_SYNC === "0";
const CLAY_DRIVER_MS = Number(process.env.CLAY_DRIVER_MS ?? 60000) || 60000;
const CLAY_DRIVER_OFF = process.env.CLAY_DRIVER === "0";
const CLAY_DRIVER_TIMEOUT_MS = Number(process.env.CLAY_DRIVER_TIMEOUT_MS ?? 600000) || 600000;
const CLAY_PROFILE_DIR = process.env.CLAY_PROFILE_DIR ?? join(process.env.HOME ?? "", "quarry-clay-profile");

function log(msg: string): void {
  console.log(`[quarry-worker ${new Date().toISOString()}] ${msg}`);
}

const KEYS_FILE_PATH = process.env.QUARRY_KEYS_FILE ?? join(process.env.HOME ?? "", "quarry-keys", ".env");

// Load the key file in place. Values go into this process's env only —
// never printed, never written anywhere else.
export function loadKeyFile(): ReadonlySet<string> {
  const loadedKeyNames = new Set<string>();
  const path = KEYS_FILE_PATH;
  if (!existsSync(path)) {
    log(`WARNING: key file not found at ${path} — accounts whose keys live there will be skipped as not configured.`);
    return loadedKeyNames;
  }
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    const [, name, raw] = m;
    if (process.env[name]) continue; // real env wins
    process.env[name] = raw.replace(/^["']|["']$/g, "");
    loadedKeyNames.add(name);
  }
  log(`Loaded ${loadedKeyNames.size} key(s) from the key file (names only shown in Admin; values stay in this process).`);
  return loadedKeyNames;
}

async function api(path: string, body: unknown, signal?: AbortSignal): Promise<{ status: number; json: any }> {
  const res = await fetch(`${PLATFORM_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${WORKER_TOKEN}` },
    body: JSON.stringify(body ?? {}),
    signal,
  });
  const json = res.status === 204 ? null : await res.json().catch(() => null);
  return { status: res.status, json };
}

// ---- Session accounts (§L): periodic liveness sync + the fresh
// re-check immediately before a job that could route through the
// session. A platform without the session endpoints answers 404 —
// noted once, then session sync stays off for this process.
let sessionSyncUnsupported = false;
let lastSessionSync: SessionSyncResult | null = null;

async function sessionSyncPass(reason: string): Promise<void> {
  if (sessionSyncUnsupported) return;
  try {
    const result = await runSessionSync({ api, workerId: WORKER_ID, profileDir: CLAY_PROFILE_DIR, log });
    if (result === "unsupported") {
      sessionSyncUnsupported = true;
      log("Session sync: the platform has no session-account endpoints (older build) — session sync disabled for this run.");
      return;
    }
    if (result) {
      lastSessionSync = result;
      if (result.accounts.length > 0) log(`Session sync (${reason}): ${result.accounts.length} session account(s) checked.`);
    }
  } catch (e: any) {
    log(`Session sync (${reason}) errored: ${e?.message ?? e} — continuing without it.`);
  }
}

// ---- Key pickups (attach redesign): keys an admin pasted in Admin
// Vendors wait in the platform's queue; this pass claims them,
// writes them into the key file HERE, and confirms so the platform
// deletes its copy. It runs BEFORE every account sync pass, so the
// sync that follows verifies the new key in the same cycle and the
// account flips to Connected without a second wait. A platform
// without the pickup endpoints answers 404 — noted once, then
// pickups stay off for this process.
let keyPickupUnsupported = false;

async function keyPickupPass(reason: string): Promise<void> {
  if (keyPickupUnsupported) return;
  try {
    const result = await runKeyPickupPass({ api, workerId: WORKER_ID, keysFilePath: KEYS_FILE_PATH, log });
    if (result === "unsupported") {
      keyPickupUnsupported = true;
      log("Key pickup: the platform has no pickup endpoints (older build) — key pickup disabled for this run.");
      return;
    }
    if (result && result.written > 0) log(`Key pickup (${reason}): ${result.written} key(s) written to the key file.`);
  } catch (e: any) {
    log(`Key pickup (${reason}) errored: ${e?.message ?? e} — continuing without it.`);
  }
}

// ---- API-key accounts (AUD-249a): periodic sync + the fresh
// re-check immediately before a job routes. A platform without the
// account endpoints answers 404 — noted once, then account sync
// stays off for this process (mirrors the session-sync pattern).
let accountSyncUnsupported = false;
let lastAccountSync: AccountSyncResult | null = null;
let lastAccountSyncAt = 0;

async function accountSyncPass(reason: string): Promise<void> {
  if (ACCOUNT_SYNC_OFF || accountSyncUnsupported) return;
  // Freshly pasted keys first, so this pass's checks see them.
  await keyPickupPass(reason);
  try {
    const result = await runAccountSync({ api, workerId: WORKER_ID, testDoubles: TEST_DOUBLES, log });
    if (result === "unsupported") {
      accountSyncUnsupported = true;
      log("Account sync: the platform has no account-sync endpoints (older build) — account sync disabled for this run.");
      return;
    }
    if (result) {
      lastAccountSync = result;
      lastAccountSyncAt = Date.now();
      if (result.accounts.length > 0) log(`Account sync (${reason}): ${result.reports} account(s) reported.`);
    }
  } catch (e: any) {
    log(`Account sync (${reason}) errored: ${e?.message ?? e} — continuing without it.`);
  }
}

// When a job ends waiting_external, the Clay session route was its
// last resort: assemble the guided-run package (AUD-253 — whitelisted
// fields only, ephemeral job-named table, harvest + delete steps) and
// post it so the job sits ready for a guided GUI run on Mac 2.
async function postClayPackage(claim: ClaimedJob): Promise<void> {
  const job = claim.job;
  if (!lastSessionSync) {
    log(`Job ${job.id} waits on the Clay route, but no session sync has succeeded — package not assembled.`);
    return;
  }
  const account = lastSessionSync.accounts.find((a) => a.vendor === "Clay") ?? null;
  const verdict = account ? lastSessionSync.verdicts.get(account.accountKey) : undefined;
  const pkg = buildClayJobPackage({
    jobId: job.id,
    actionKey: job.actionKey,
    isSample: job.isSample,
    rows: claim.rows,
    session: account ? { accountKey: account.accountKey, workspaceId: account.sessionRef, state: verdict?.state ?? "" } : null,
  });
  const posted = await api(`/api/worker/jobs/${job.id}/clay-package`, { workerId: WORKER_ID, package: pkg });
  if (posted.status === 200) {
    log(`Job ${job.id}: Clay guided-run package posted (${pkg.rows.length} rows, table "${pkg.ephemeralTable.name}"${pkg.readyForRun ? ", session alive — ready for the guided run" : `, blocked: ${pkg.blockedReason}`}).`);
  } else {
    log(`Job ${job.id}: Clay package post failed: HTTP ${posted.status} ${JSON.stringify(posted.json)}`);
  }
}

// ---- Clay driver (AUD-253 unattended driver): runs packaged
// waiting_external jobs in Clay on this machine and posts the
// outcomes back. Serial by construction (one browser profile), and
// latched off for the run if the platform predates the clay-jobs
// endpoint (404) — the same pattern as the other passes.
let clayDriverUnsupported = false;
let clayDriverInFlight = false;

async function clayDriverPass(reason: string): Promise<void> {
  if (CLAY_DRIVER_OFF || clayDriverUnsupported || clayDriverInFlight) return;
  clayDriverInFlight = true;
  try {
    const result = await runClayDriverPass({
      api,
      workerId: WORKER_ID,
      profileDir: CLAY_PROFILE_DIR,
      createAdapter: (profileDir) => createBrowserClayAdapter({ profileDir }),
      log,
      pollTimeoutMs: CLAY_DRIVER_TIMEOUT_MS,
    });
    if (result === "unsupported") {
      clayDriverUnsupported = true;
      log("Clay driver: the platform has no clay-jobs endpoint (older build) — driver disabled for this run.");
      return;
    }
    if (result && result.jobs.length > 0) {
      log(`Clay driver (${reason}): ${result.jobs.length} packaged job(s) processed.`);
    }
  } catch (e: any) {
    log(`Clay driver (${reason}) errored: ${e?.message ?? e} — continuing without it.`);
  } finally {
    clayDriverInFlight = false;
  }
}

async function processOne(): Promise<boolean> {
  const { status, json } = await api("/api/worker/claim", { workerId: WORKER_ID });
  if (status === 204) return false;
  if (status !== 200) {
    log(`Claim failed: HTTP ${status} ${JSON.stringify(json)}`);
    return false;
  }
  const claim = json as ClaimedJob;
  const job = claim.job;
  log(`Claimed job ${job.id} (${job.actionKey}, ${claim.rows.length} rows${job.isSample ? ", free sample" : ""}${job.isInternal ? ", internal" : ""}).`);

  // §L: a job whose chain can reach the session route gets a FRESH
  // session check of the specific account before anything routes.
  // The chain is the claim's stored ActionChain (single source of
  // truth); CHAINS is only the fallback for an older platform.
  const jobChain = claim.chain ?? CHAINS[job.actionKey] ?? [];
  if (jobChain.some((s) => s.asyncOnly)) {
    await sessionSyncPass("pre-job fresh check");
  }

  // AUD-249a / §J: a fresh account sync immediately before the job
  // routes (skipped when a pass ran in the last 30s — the startup or
  // interval pass already covered it). The fresh rows are merged
  // into the job's store below, so health + balances from THIS pass
  // are what the engine routes on.
  if (Date.now() - lastAccountSyncAt > 30000) {
    await accountSyncPass("pre-job fresh check");
  }

  const heartbeat = setInterval(() => {
    api(`/api/worker/jobs/${job.id}/heartbeat`, { workerId: WORKER_ID }).catch(() => {});
  }, 20000);
  heartbeat.unref?.();

  try {
    const store = new MemoryStore(claim, WORKER_ID);
    if (lastAccountSync) store.applyAccountSync(lastAccountSync.accounts as Array<Record<string, any>>);
    const adapters = buildAdapters(TEST_DOUBLES);
    const result = await runRoutedJob(
      { id: job.id, workspaceId: job.workspaceId, actionKey: job.actionKey, isSample: job.isSample, isInternal: job.isInternal, tableId: job.tableId, tableName: job.tableName ?? null, columnId: job.columnId },
      claim.rows,
      { adapters, store, concurrency: CONCURRENCY, chain: jobChain },
    );
    const report = store.finish(result);
    const posted = await api(`/api/worker/jobs/${job.id}/report`, report);
    if (posted.status !== 200) {
      log(`Report for job ${job.id} failed: HTTP ${posted.status} ${JSON.stringify(posted.json)} — job stays claimed; platform SLA/heartbeat will surface it.`);
    } else {
      log(`Job ${job.id} done: found ${result.found}/${result.total} in ${result.durationMs}ms (${result.rowsPerSec} rows/sec).`);
      if (result.waitingExternal) {
        await postClayPackage(claim).catch((e: any) => log(`Clay package for job ${job.id} errored: ${e?.message ?? e}`));
        // The package just posted is driver-servable — kick a pass
        // now instead of waiting for the interval.
        void clayDriverPass("package posted");
      }
    }
  } catch (e: any) {
    log(`Job ${job.id} errored: ${e?.message ?? e}`);
  } finally {
    clearInterval(heartbeat);
  }
  return true;
}

async function main(): Promise<void> {
  if (!WORKER_TOKEN) {
    console.error("[quarry-worker] WORKER_TOKEN is not set — refusing to start (the platform's worker endpoints require it).");
    process.exit(1);
  }
  const loadedKeyNames = loadKeyFile();
  if (!ONCE) void runSearchLane({ api, workerId: WORKER_ID, log, loadedKeyNames });
  log(`Started (id=${WORKER_ID}, platform=${PLATFORM_URL}, concurrency=${CONCURRENCY}${TEST_DOUBLES ? ", TEST DOUBLES ON" : ""}).`);
  // Session accounts: check once at startup, then on the sync
  // interval. In WORKER_ONCE mode the startup pass is the only one.
  await sessionSyncPass("startup");
  if (!ONCE) {
    const timer = setInterval(() => { void sessionSyncPass("interval"); }, SESSION_SYNC_MS);
    timer.unref?.();
  }
  // API-key accounts (AUD-249a): same cadence — startup, interval,
  // and a fresh pass inside processOne before a job routes. The
  // startup pickup pass runs first (inside accountSyncPass) so a key
  // pasted while the worker was down is verified in the first cycle.
  await accountSyncPass("startup");
  if (!ONCE) {
    const timer = setInterval(() => { void accountSyncPass("interval"); }, ACCOUNT_SYNC_MS);
    timer.unref?.();
  }
  // Clay driver: one pass at startup (it picks up any packaged jobs
  // left waiting while the worker was down), then on its interval.
  await clayDriverPass("startup");
  if (!ONCE) {
    const timer = setInterval(() => { void clayDriverPass("interval"); }, CLAY_DRIVER_MS);
    timer.unref?.();
  }
  // Node's fetch (undici) pools and reuses connections per origin by
  // default, so the poll + claim + report calls share keep-alive
  // connections to the platform.
  while (true) {
    let worked = false;
    try {
      worked = await processOne();
    } catch (e: any) {
      log(`Poll error: ${e?.message ?? e}`);
    }
    if (ONCE) {
      log("WORKER_ONCE=1 — exiting.");
      return;
    }
    if (!worked) await new Promise((r) => setTimeout(r, POLL_MS));
  }
}

main().catch((e) => {
  console.error("[quarry-worker] fatal:", e);
  process.exit(1);
});
