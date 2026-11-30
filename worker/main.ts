import { existsSync, readFileSync } from "node:fs";
import { hostname } from "node:os";
import { join } from "node:path";
import { buildAdapters } from "../lib/router/adapters";
import { runRoutedJob } from "../lib/router/engine";
import type { ClaimedJob } from "../lib/router/jobs";
import { MemoryStore } from "../lib/router/store-memory";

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
//   ROUTER_TEST_DOUBLES 1 = simulate vendors (verification only)
//   POLL_MS             idle poll interval (default 3000)
//   WORKER_ONCE         1 = process at most one job, then exit

const PLATFORM_URL = (process.env.PLATFORM_URL ?? "http://localhost:3000").replace(/\/+$/, "");
const WORKER_TOKEN = process.env.WORKER_TOKEN ?? "";
const WORKER_ID = process.env.WORKER_ID ?? `mac1-${hostname()}`;
const POLL_MS = Number(process.env.POLL_MS ?? 3000) || 3000;
const CONCURRENCY = Number(process.env.ROUTER_CONCURRENCY ?? 8) || 8;
const TEST_DOUBLES = process.env.ROUTER_TEST_DOUBLES === "1";
const ONCE = process.env.WORKER_ONCE === "1";

function log(msg: string): void {
  console.log(`[quarry-worker ${new Date().toISOString()}] ${msg}`);
}

// Load the key file in place. Values go into this process's env only —
// never printed, never written anywhere else.
function loadKeyFile(): void {
  const path = process.env.QUARRY_KEYS_FILE ?? join(process.env.HOME ?? "", "quarry-keys", ".env");
  if (!existsSync(path)) {
    log(`WARNING: key file not found at ${path} — accounts whose keys live there will be skipped as not configured.`);
    return;
  }
  let count = 0;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    const [, name, raw] = m;
    if (process.env[name]) continue; // real env wins
    process.env[name] = raw.replace(/^["']|["']$/g, "");
    count++;
  }
  log(`Loaded ${count} key(s) from the key file (names only shown in Admin; values stay in this process).`);
}

async function api(path: string, body: unknown): Promise<{ status: number; json: any }> {
  const res = await fetch(`${PLATFORM_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${WORKER_TOKEN}` },
    body: JSON.stringify(body ?? {}),
  });
  const json = res.status === 204 ? null : await res.json().catch(() => null);
  return { status: res.status, json };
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
  log(`Claimed job ${job.id} (${job.actionKey}, ${claim.rows.length} rows${job.isSample ? ", free sample" : ""}).`);

  const heartbeat = setInterval(() => {
    api(`/api/worker/jobs/${job.id}/heartbeat`, { workerId: WORKER_ID }).catch(() => {});
  }, 20000);
  heartbeat.unref?.();

  try {
    const store = new MemoryStore(claim, WORKER_ID);
    const adapters = buildAdapters(TEST_DOUBLES);
    const result = await runRoutedJob(
      { id: job.id, workspaceId: job.workspaceId, actionKey: job.actionKey, isSample: job.isSample, tableId: job.tableId, columnId: job.columnId },
      claim.rows,
      { adapters, store, concurrency: CONCURRENCY },
    );
    const report = store.finish(result);
    const posted = await api(`/api/worker/jobs/${job.id}/report`, report);
    if (posted.status !== 200) {
      log(`Report for job ${job.id} failed: HTTP ${posted.status} ${JSON.stringify(posted.json)} — job stays claimed; platform SLA/heartbeat will surface it.`);
    } else {
      log(`Job ${job.id} done: found ${result.found}/${result.total} in ${result.durationMs}ms (${result.rowsPerSec} rows/sec).`);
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
  loadKeyFile();
  log(`Started (id=${WORKER_ID}, platform=${PLATFORM_URL}, concurrency=${CONCURRENCY}${TEST_DOUBLES ? ", TEST DOUBLES ON" : ""}).`);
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
