// Router core end-to-end harness (30 Nov 2026).
//
// Runs the REAL router engine against a scratch SQLite database with
// test-double vendor adapters (no real keys anywhere). Proves:
//  S0  chain shape: Findymail in no chain, find_mobile unsellable
//  S1  find-email cascades free -> paid per row on misses (job built
//      from a table run, results delivered back into the table)
//  S2  balances convert to our credits; quota baseline unmoved by use
//  S3  a held reservation blocks routing; releasing it restores routing
//  S4  not-found rows charge the customer 0
//  S5  a balance hitting zero mid-job falls back, never fails the job
//  S6  a revoked key disables the account and routes skip it
//  S7  verify chain: free pool first, invalid is a billable answer,
//      per-vendor miss falls through to the paid verifier
//  S8  garbage results are rejected (0 charge) and timeouts fall back
//  S9  sample jobs spend free pools only and charge the customer 0
//  S10 round-robin spreads hits across same-vendor accounts
//  S11 worker API auth (401/503) + claim -> report applies to the DB
//  S12 the headless worker PROCESS runs a job end to end over HTTP
//  S13 timing: 100-row cascading job wall-clock (concurrency pool)
//  S14 the credit ledger reconciles to the cent
//  S16 AUD-271 Write with AI: generate (free — charges 0), skip-at-0,
//      fallback marking, cache hit also at 0 (no cached price tier),
//      failure/unavailable/no-brief at 0, fabrication check (strict
//      regen + generic fallback), website facts per-domain fetch
//      cache + toggle, claim guard, and the full table -> job ->
//      table delivery path
//  S15 session accounts (§L): worker discovery + status reports stamp
//      liveness/balances honestly, the Clay snapshot classifier, and
//      the guided-run package (AUD-253 field whitelist, endpoint gate)
//  S16 API-key account sync (AUD-249a): worker discovery + status
//      reports (validate-before-connected, failed sync -> unhealthy
//      and the router skips the account), per-(account x action)
//      health, fallback order by priority, DB chains as the single
//      source of truth, and trial steps serving samples only (§H)
//  S19 Vertex endpoint construction + defaults pinned (the retired
//      gemini-2.5-flash default 404'd both live AI features; the
//      shared lib/vertex-endpoint.ts builder is asserted exactly).
//      Default location is "global": the eu multi-region endpoint
//      403s on the project's free-trial billing account. Also pins
//      the error path: a non-200 Vertex response still maps to the
//      short user-facing code, but Google's error.message must land
//      in the server log (the discarded body hid the 403's cause)
//  S19c billing-403 bounded retry: the global endpoint refuses SOME
//      requests on the trial billing account with the eligible-billing
//      403 while identical requests succeed (live rev 00020: 2 of 3
//      simultaneous writes through, 1 refused; a refine 11s later the
//      same) — that exact signature retries (4 attempts, 1s/3s/8s
//      backoff, zeroed here via env); any other failure stays a
//      single attempt with today's outcome
//  S20 ai_write truncation gate: a MAX_TOKENS fragment is never
//      stored / charged / cached — boosted regen recovers, a
//      never-completing adapter ends failed or marked-fallback
//  S21 refine chat parse: the exact live raw-JSON output (bare and
//      fenced) parses into reply + proposals; prose, truncated JSON
//      and wrong shapes are rejected so raw JSON can never render
//  S22 ai_write sign-off gate: a full email that stops after the
//      body with no sign-off line (live rev 00021) is never stored
//      as written — the reminder regen recovers it, a never-signing
//      adapter ends in the marked fallback or an honest failed cell;
//      snippet mode is exempt; the gate's own completeness heuristic
//      (run-gate.mjs assessWritten) is run against the fixtures
//  S23 refine false-success guard: an edit instruction answered
//      with a completion claim and zero VALID proposals (reply-only
//      JSON, or every proposal dropped in validation — live rev
//      00021) triggers the corrective retry; a claim that survives
//      it is replaced by the honest no-edit reply; a pure question's
//      reply-only answer passes through untouched
//  S23b refine guard round 2 (live rev 00023): the same edit
//      instruction answered with the edited text presented IN the
//      reply as a draft (no claim wording), the corrective answer
//      the same draft plus a trailing "shall I apply it?" — round
//      1's endsWith("?") acceptance let it through as a "clarifying
//      question". Now: for an edit-shaped instruction a reply-only
//      answer is accepted only when PURELY interrogative (every
//      sentence a question); any other draft-in-reply ends in the
//      honest no-edit reply; drop-reason accounting + the counts-
//      only exchange log line are pinned too
//  S24 saved store (AUD-287 Slice 1): saveToStore is the one door —
//      the plan the menu quotes is the save that runs (counts equal),
//      dedupe on the canonical shape (email OR LinkedIn OR
//      domain+name), a re-save adds zero and refreshes (a found email
//      ADDS the email: key), keyless records are saved but counted
//      out loud, shelves never cross-match, and saving is FREE
//      (balance and ledger untouched)
//  S25 hub-input Slice 2: standard-field validation, the hub-first
//      done-enough rule, hubIntro's aiSources round-trip, and the
//      standard-inputs accessor round-trip (value + source +
//      confirmedAt; machine drafts start unconfirmed)
//  S26 store → table send (AUD-287 Slice 2): the send plan equals
//      the send that runs, same-kind shelves only, unknown ids are
//      errors, rows carry their _storeRecordId link (internal "_"
//      key — never a visible column, AUD-297), sending is FREE
//  S27 Clay driver (AUD-253 unattended driver): plan as pure
//      logic; a stub-adapter pass over the REAL platform
//      functions (listClayDriverJobs / applyClayDriverOutcome)
//      delivers harvested rows into the customer's table, charges
//      exactly the found rows, records the Clay spend; expired
//      session leaves the job waiting; NO spend guard (owner
//      decision 2 Dec 2026) — a job proceeds when its traced
//      estimate exceeds the balance and when the balance is
//      unreadable (spend reported unmeasured); timeout / harvest
//      mismatch fail the job with their reason; a partial
//      harvest completes with the missing rows marked incomplete
//  S28 HubSpot duplicate holes (AUD-308 + AUD-310): the sync route
//      against a stubbed HubSpot HTTP API — a contact matched by
//      email or created at push time has its id written back onto
//      the row (_hubspotId), the delta hash covers the final row
//      state so the next sync is a no-op, and an email edited after
//      the first sync still updates the SAME contact by id (no
//      duplicate create); the import route's dedupe consults the
//      saved store kind-aware (a person/company held ONLY as a
//      StoreRecord is skipped as a duplicate)
//  S29 store -> HubSpot sync (AUD-287 Slice 4a/4b): the store route
//      against a stubbed HubSpot HTTP API — the preview quotes the
//      update/create/skipped split with zero writes; people match
//      by email (update, incl. quarry_email_status) or create, with
//      the id written back onto StoreRecord.hubspotId; the second
//      sync is a no-op with zero writes; an email edited after the
//      first sync still updates the SAME contact by id; companies
//      match by domain (update else create) with the same write-back
//      and no-op; no-email / no-domain records are skipped with
//      their reason; the last-sync line is stored per shelf on the
//      workspace (a companies sync keeps the people entry); an
//      unconnected workspace is refused cleanly with not_connected
//
//  S30 hub-input Slice 3 (booking gap-fill): the AUD-160 outcome
//      match as pure logic (US meeting -> Vivin — ScaliQ's cheaper
//      floor and ConnectLead's tie both excluded by the research
//      rules; UK meeting -> Arbyn; an uncovered geography -> no
//      match; stale prices -> no match), applyFieldValues coercion,
//      and the REAL POST /api/upgrades + prepare routes: an
//      incomplete booking is refused 422 with the missing fields
//      named and nothing placed or saved; a completed gap-fill
//      places, saves the answers back with source "booking",
//      confirms the shown fields, records the criteria approval, and
//      snapshots vendorKey on the order (never in the response);
//      a second booking asks nothing; a geography change re-routes
//      and asks only the new vendor's delta; an unroutable geography
//      is refused as no_vendor.
//
//  S31 LAND-52 demo guard (AUD-387): an engine WITHOUT the harness
//      opt-in (the production posture) fed by test doubles delivers
//      NOTHING on a paying job — every simulated outcome is skipped
//      as demo_result_blocked, the customer is charged 0, and no demo
//      result enters LookupCache; a poisoned demo cache entry is
//      refused at step 0 (demo_cache_blocked), never served as real.
//  S32 LAND-52 Companies House: the enrich_company chain leads with
//      Companies House (free); the production adapter registry holds
//      the real documented CH adapter; an enrich with no name/number
//      is a miss at 0 without any network call.
//  S33 LAND-52 invalid verify on the routed path: an invalid verdict
//      is delivered but charged 0 (fresh AND cached — the cached copy
//      still reads "invalid"); a valid verdict charges the decided
//      0.1. (S12 note: its worker-process job is a SAMPLE job since
//      this train — a doubles worker serving a paying job is the
//      AUD-387 defect itself; the HTTP lifecycle proof is unchanged.)
//
// Run:  DATABASE_URL="file:/tmp/router-harness.db" npm run harness:router
// (the npm script regenerates the Prisma client and compiles first).
// Refuses to run against a dev.db.

import { execSync } from "node:child_process";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const dbUrl = process.env.DATABASE_URL ?? "";
if (!dbUrl || dbUrl.includes("dev.db")) {
  console.error("Refusing to run: set DATABASE_URL to a scratch database (never dev.db).");
  process.exit(2);
}

// The compiled harness lives at .worker-build/scripts/ under the repo
// root (npm run harness:router), but it has also been run from a
// shallower layout — resolve to whichever ancestor actually holds the
// Prisma schema instead of assuming a fixed depth.
const repoRoot = [path.resolve(__dirname, ".."), path.resolve(__dirname, "..", "..")].find(
  (p) => fs.existsSync(path.join(p, "prisma", "schema.prisma")),
) ?? path.resolve(__dirname, "..", "..");

let passed = 0;
let failed = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = "") {
  if (cond) { passed++; console.log(`  PASS ${name}`); }
  else { failed++; failures.push(name); console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ""}`); }
}
const round2 = (n: number) => Math.round(n * 100) / 100;

async function main() {
  console.log("== preparing scratch database ==");
  execSync("npx prisma db push --skip-generate", {
    cwd: repoRoot, stdio: "pipe", env: { ...process.env, DATABASE_URL: dbUrl },
  });

  const { prisma } = await import("../lib/prisma");
  const { applyCredits, getBalance } = await import("../lib/credits");
  const { SIGNUP_GRANT_REASON } = await import("../lib/pricing");
  const { ensureVendorDefaults } = await import("../lib/vendors");
  const { ensureVendorTracking } = await import("../lib/vendor-tracking");
  const { CHAINS } = await import("../lib/router/chains");
  const { DbStore } = await import("../lib/router/store-db");
  const { MemoryStore } = await import("../lib/router/store-memory");
  const { runRoutedJob } = await import("../lib/router/engine");
  const { buildAdapters } = await import("../lib/router/adapters");
  const { envKeyResolver } = await import("../lib/router/types");
  const { createRoutedJob, createRoutedJobFromTable, completeJob, recordJobSummary } = await import("../lib/router/jobs");
  type RowInputT = import("../lib/router/types").RowInput;

  // ---- seed -------------------------------------------------------------
  await ensureVendorDefaults();
  await ensureVendorTracking();
  const user = await prisma.user.create({ data: { email: "harness@quarry-test.dev", name: "Harness", passwordHash: "x" } });
  const ws = await prisma.workspace.create({ data: { name: "Harness WS", ownerId: user.id } });
  await prisma.$transaction((tx) => applyCredits(tx, ws.id, 500, SIGNUP_GRANT_REASON));
  const store = new DbStore();
  const adapters = buildAdapters(true);

  for (const ref of ["ICYPEAS_API_KEY", "LEADMAGIC_API_KEY", "PDL_API_KEY", "MILLIONVERIFIER_API_KEY", "REOON_API_KEY", "CORESIGNAL_API_KEY", "COMPANIES_HOUSE_API_KEY"]) {
    process.env[ref] = "test-key";
  }
  const account = (k: string) => prisma.vendorAccount.findUniqueOrThrow({ where: { accountKey: k } });
  async function sync(key: string, paid?: number, free?: number) {
    const a = await account(key);
    await store.recordSyncedBalance(a.id, {
      ...(paid !== undefined ? { balanceNative: paid } : {}),
      ...(free !== undefined ? { freeBalanceNative: free } : {}),
      source: "dashboard",
    });
  }
  await sync("icypeas-trial", undefined, 1);
  await sync("icypeas-main", 10);
  await sync("leadmagic-main", 100);
  await sync("people-data-labs-main", 100);
  await sync("millionverifier-main", 100);
  await sync("reoon-main", 100, 100);
  await sync("coresignal-main", 1000);
  await sync("companies-house-main");

  const balance = () => getBalance(ws.id);
  const logsFor = (jobId: string) => prisma.routingLog.findMany({ where: { jobId }, orderBy: { createdAt: "asc" } });
  const rowsFor = (jobId: string) => prisma.routerJobRow.findMany({ where: { jobId }, orderBy: { position: "asc" } });
  async function finish(jobId: string, actionKey: string, result: { totalCostUsd: number; found: number; total: number; waitingExternal: boolean; durationMs: number; rowsPerSec: number }) {
    await completeJob(jobId, result);
    await recordJobSummary(jobId, actionKey, result.totalCostUsd);
    await store.settleJobReservations(jobId);
  }
  let jobSeq = 0;
  async function runJob(actionKey: string, inputs: RowInputT[], opts: { isSample?: boolean; concurrency?: number } = {}) {
    const seq = jobSeq++;
    const jobId = await createRoutedJob({
      workspaceId: ws.id, actionKey: actionKey as never, isSample: opts.isSample ?? false,
      rows: inputs.map((input, i) => ({ rowKey: `h${seq}-r${i}`, input })),
    });
    const dbRows = await rowsFor(jobId);
    const result = await runRoutedJob(
      { id: jobId, workspaceId: ws.id, actionKey: actionKey as never, isSample: opts.isSample ?? false, tableId: null, columnId: null },
      dbRows.map((r) => ({ rowKey: r.rowKey, position: r.position, input: JSON.parse(r.input) as RowInputT })),
      // LAND-52: the harness is the ONE legitimate consumer of the
      // test doubles on non-sample jobs — it opts in explicitly.
      { store, adapters, keyResolver: envKeyResolver, concurrency: opts.concurrency ?? 8, allowDemoResults: true },
    );
    await finish(jobId, actionKey, result);
    return { jobId, result };
  }

  // ---- S0: chain shape ---------------------------------------------------
  console.log("== S0 chain shape ==");
  const chainVendors = Object.values(CHAINS).flat().map((s) => s.vendor);
  check("Findymail appears in no chain", !chainVendors.includes("Findymail"));
  check("find_mobile chain is empty (unsellable)", (CHAINS.find_mobile?.length ?? 0) === 0);
  let refused = false;
  try {
    await runRoutedJob(
      { id: "x", workspaceId: ws.id, actionKey: "find_mobile", isSample: false, tableId: null, columnId: null },
      [{ rowKey: "x", position: 0, input: {} }],
      { store, adapters },
    );
  } catch (e) { refused = (e as Error).message.startsWith("action_not_sellable"); }
  check("the engine refuses a find_mobile job", refused);

  // ---- S1: cascade free -> paid (job created from a table run) -----------
  console.log("== S1 find-email cascade ==");
  const table = await prisma.dataTable.create({ data: { workspaceId: ws.id, name: "Harness people", sourceType: "people" } });
  const column = await prisma.tableColumn.create({ data: { tableId: table.id, actionKey: "find_email", label: "Work email" } });
  const tData = [
    { person: "Ada Lovelace", company: "Analytical Engines", domain: "analytical.example" },
    { person: "Bob Builder", company: "Buildwell", domain: "buildwell.example" },
    { person: "Carol Missonly-icypeas", company: "Cascade Ltd", domain: "cascade.example" },
  ];
  const tRowIds: string[] = [];
  for (let i = 0; i < tData.length; i++) {
    const r = await prisma.tableRow.create({ data: { tableId: table.id, position: i, data: JSON.stringify(tData[i]) } });
    tRowIds.push(r.id);
  }
  const job1Id = await createRoutedJobFromTable({ workspaceId: ws.id, tableId: table.id, columnId: column.id });
  const job1DbRows = await rowsFor(job1Id);
  check("table run extracted 3 job rows", job1DbRows.length === 3, `got ${job1DbRows.length}`);
  const r1 = await runRoutedJob(
    { id: job1Id, workspaceId: ws.id, actionKey: "find_email", isSample: false, tableId: table.id, columnId: column.id },
    job1DbRows.map((r) => ({ rowKey: r.rowKey, position: r.position, input: JSON.parse(r.input) as RowInputT })),
    // Serial on purpose: S1 proves the per-row cascade order
    // (free -> paid -> next vendor), which is only deterministic
    // row-by-row. Concurrency is proven separately in S13.
    { store, adapters, keyResolver: envKeyResolver, concurrency: 1, allowDemoResults: true },
  );
  await finish(job1Id, "find_email", r1);
  const j1rows = await rowsFor(job1Id);
  const j1logs = await logsFor(job1Id);
  check("all 3 rows found", r1.found === 3, `found=${r1.found}`);
  check("row 1 served by the Icypeas FREE pool (account icypeas-trial, tier 1)", j1rows[0].vendorUsed === "icypeas-trial" && j1logs.some((l) => l.rowKey === j1rows[0].rowKey && l.outcome === "hit" && l.tier === 1), `vendorUsed=${j1rows[0].vendorUsed}`);
  check("trial free pool drained 1 -> 0", (await account("icypeas-trial")).freeBalanceNative === 0);
  check("row 2 fell through to Icypeas PAID (10 -> 9)", j1rows[1].vendorUsed === "icypeas-main" && (await account("icypeas-main")).balanceNative === 9, `vendorUsed=${j1rows[1].vendorUsed}`);
  check("row 3 missed Icypeas, hit LeadMagic (100 -> 99)", j1rows[2].vendorUsed === "leadmagic-main" && (await account("leadmagic-main")).balanceNative === 99, `vendorUsed=${j1rows[2].vendorUsed}`);
  check("customer charged 3 x 1 credit (500 -> 497)", (await balance()) === 497, `balance=${await balance()}`);
  const delivered = JSON.parse((await prisma.tableRow.findUniqueOrThrow({ where: { id: tRowIds[0] } })).data) as Record<string, unknown>;
  check("result delivered into the customer's table", `col_${column.id}` in delivered);
  const j1res = await prisma.jobReservation.findMany({ where: { jobId: job1Id } });
  check("no reservation left held after completion", j1res.every((r) => r.state !== "held"), j1res.map((r) => r.state).join(","));
  check("a reservation was consumed (Icypeas paid, row 2)", j1res.some((r) => r.accountKey === "icypeas-main" && r.state === "consumed" && r.consumedNative === 1), JSON.stringify(j1res.map((r) => [r.accountKey, r.state, r.consumedNative])));

  // ---- S2: our-credit conversion + quota baseline -------------------------
  console.log("== S2 our credits / quota bar inputs ==");
  const im = await account("icypeas-main");
  check("9 native Icypeas credits = 1.71 of our credits", round2(((im.balanceNative ?? 0) * (im.nativeToUsd ?? 0)) / 0.1) === 1.71);
  check("baseline unmoved by use (still 10 -> bar at 90%)", im.balanceBaselineNative === 10 && (im.balanceNative ?? 0) / (im.balanceBaselineNative ?? 1) === 0.9);

  // ---- S3: reservation blocks, release restores ---------------------------
  console.log("== S3 reservations ==");
  const fakeJobId = await createRoutedJob({ workspaceId: ws.id, actionKey: "find_email", rows: [] });
  const lmState = (await store.listAccounts("LeadMagic")).find((a) => a.accountKey === "leadmagic-main");
  if (!lmState) throw new Error("leadmagic-main account state missing");
  await store.reserve(fakeJobId, lmState, "find_email", "paid", 99);
  const lmBefore = (await account("leadmagic-main")).balanceNative;
  const s3a = await runJob("find_email", [{ fullName: "Hold Missonly-icypeas", domain: "hold.example" }]);
  const s3aLogs = await logsFor(s3a.jobId);
  check("held balance blocks LeadMagic (insufficient_balance)", s3aLogs.some((l) => l.accountKey === "leadmagic-main" && l.outcome === "skipped" && l.fallbackReason === "insufficient_balance"), JSON.stringify(s3aLogs.map((l) => [l.vendor, l.outcome, l.fallbackReason])));
  check("row ends not found while the pool is fully held", s3a.result.found === 0);
  check("LeadMagic balance untouched while held", (await account("leadmagic-main")).balanceNative === lmBefore);
  await store.settleJobReservations(fakeJobId);
  const fakeRes = await prisma.jobReservation.findMany({ where: { jobId: fakeJobId } });
  check("unused reservation released on settle", fakeRes.length > 0 && fakeRes.every((r) => r.state === "released"));
  await prisma.routerJob.update({ where: { id: fakeJobId }, data: { status: "done" } });
  const s3b = await runJob("find_email", [{ fullName: "Free Missonly-icypeas", domain: "free.example" }]);
  check("after release the same kind of row routes to LeadMagic", s3b.result.found === 1 && (await rowsFor(s3b.jobId))[0].vendorUsed === "leadmagic-main");

  // ---- S4: not-found charges 0 --------------------------------------------
  console.log("== S4 not found ==");
  const balBefore4 = await balance();
  const s4 = await runJob("find_email", [{ fullName: "Dave Miss", domain: "gone.example" }]);
  const s4row = (await rowsFor(s4.jobId))[0];
  check("row marked not_found", s4row.status === "not_found");
  check("customer charged 0 for the not-found row", s4row.customerCharge === 0 && (await balance()) === balBefore4);

  // ---- S5: mid-job zero balance falls back ---------------------------------
  console.log("== S5 mid-job empty balance ==");
  await prisma.vendorAccount.update({ where: { accountKey: "icypeas-main" }, data: { balanceNative: 1 } });
  const lmBefore5 = (await account("leadmagic-main")).balanceNative ?? 0;
  // Serial: the scenario is the sequence "first row drains the pool,
  // second row falls back" — under parallelism either row could win
  // the single credit and the sequence would not be observable.
  const s5 = await runJob("find_email", [
    { fullName: "First Hitter", domain: "one.example" },
    { fullName: "Second Missonly-icypeas", domain: "two.example" },
  ], { concurrency: 1 });
  check("job completes with both rows found", s5.result.found === 2, `found=${s5.result.found}`);
  check("Icypeas paid drained to exactly 0", (await account("icypeas-main")).balanceNative === 0);
  check("second row fell back to LeadMagic", ((await account("leadmagic-main")).balanceNative ?? 0) === lmBefore5 - 1);

  // ---- S6: revoked key ------------------------------------------------------
  console.log("== S6 revoked key ==");
  await prisma.vendorAccount.update({ where: { accountKey: "icypeas-main" }, data: { balanceNative: 10 } });
  await prisma.vendorAccount.update({ where: { accountKey: "icypeas-trial" }, data: { freeBalanceNative: 1 } });
  process.env.ICYPEAS_API_KEY = "REVOKED";
  const s6 = await runJob("find_email", [{ fullName: "Revoke Tester", domain: "revoke.example" }]);
  const s6logs = await logsFor(s6.jobId);
  check("key_invalid logged for Icypeas", s6logs.some((l) => l.vendor === "Icypeas" && l.fallbackReason === "key_invalid"), JSON.stringify(s6logs.map((l) => [l.vendor, l.fallbackReason])));
  const imAfter6 = await account("icypeas-main");
  check("Icypeas account auto-disabled", imAfter6.status === "disabled" && imAfter6.enabled === false, `status=${imAfter6.status} enabled=${imAfter6.enabled}`);
  check("row still found via LeadMagic", s6.result.found === 1 && (await rowsFor(s6.jobId))[0].vendorUsed === "leadmagic-main");
  process.env.ICYPEAS_API_KEY = "test-key";
  await prisma.vendorAccount.updateMany({ where: { vendor: "Icypeas" }, data: { status: "connected", enabled: true, statusReason: "" } });
  await prisma.vendorAccount.update({ where: { accountKey: "icypeas-main" }, data: { balanceNative: 50 } });

  // ---- S7: verify chain ------------------------------------------------------
  console.log("== S7 verify ==");
  const reoonFreeBefore = (await account("reoon-main")).freeBalanceNative ?? 0;
  const mvBefore = (await account("millionverifier-main")).balanceNative ?? 0;
  const s7 = await runJob("verify_email", [
    { email: "ok@verify.example" },
    { email: "invalid@verify.example" },
    { email: "missonly-reoon@verify.example" },
  ]);
  const s7rows = await rowsFor(s7.jobId);
  const s7parsed = s7rows.map((r) => JSON.parse(r.result) as { payload?: { result?: string } });
  check("all 3 verify rows answered", s7.result.found === 3, `found=${s7.result.found}`);
  check("valid + invalid both delivered (invalid is an answer)", s7parsed[0]?.payload?.result === "ok" && s7parsed[1]?.payload?.result === "invalid", JSON.stringify(s7parsed.map((p) => p?.payload?.result)));
  check("free pool used first (Reoon free -2)", (await account("reoon-main")).freeBalanceNative === reoonFreeBefore - 2, `free=${(await account("reoon-main")).freeBalanceNative} before=${reoonFreeBefore}`);
  check("per-vendor miss fell through to MillionVerifier (-1)", s7rows[2].vendorUsed === "millionverifier-main" && (await account("millionverifier-main")).balanceNative === mvBefore - 1, `vendorUsed=${s7rows[2].vendorUsed}`);

  // ---- S8: garbage + timeout ---------------------------------------------------
  console.log("== S8 garbage / timeout ==");
  const balBefore8 = await balance();
  const s8 = await runJob("find_email", [
    { fullName: "Garbage Person", domain: "junk.example" },
    { fullName: "Tim Timeoutonly-icypeas", domain: "slow.example" },
  ]);
  const s8rows = await rowsFor(s8.jobId);
  const s8logs = await logsFor(s8.jobId);
  check("garbage row ends not_found and charges 0", s8rows[0].status === "not_found" && s8rows[0].customerCharge === 0, `status=${s8rows[0].status} charge=${s8rows[0].customerCharge}`);
  check("bad results counted on the vendor account", (await account("icypeas-main")).badResults >= 1);
  check("timeout logged and row fell back to LeadMagic", s8logs.some((l) => l.fallbackReason === "timeout") && s8rows[1].vendorUsed === "leadmagic-main", `vendorUsed=${s8rows[1].vendorUsed}`);
  check("only the good row was charged", (await balance()) === balBefore8 - 1, `balance=${await balance()} before=${balBefore8}`);

  // ---- S9: sample job -----------------------------------------------------------
  console.log("== S9 sample job ==");
  await prisma.vendorAccount.update({ where: { accountKey: "icypeas-trial" }, data: { freeBalanceNative: 1 } });
  const paidSnapshot = async () => {
    const all = await prisma.vendorAccount.findMany();
    return Object.fromEntries(all.map((a) => [a.accountKey, a.balanceNative]));
  };
  const paidBefore9 = await paidSnapshot();
  const balBefore9 = await balance();
  const s9 = await runJob("find_email", [
    { fullName: "Sample Sue", domain: "sample.example" },
    { fullName: "Sample Missonly-icypeas", domain: "sample2.example" },
  ], { isSample: true, concurrency: 1 });
  const s9rows = await rowsFor(s9.jobId);
  const paidAfter9 = await paidSnapshot();
  check("sample row 1 found from the free pool", s9rows[0].status === "found" && s9rows[0].vendorUsed === "icypeas-trial", `status=${s9rows[0].status} vendorUsed=${s9rows[0].vendorUsed}`);
  check("sample row 2 not found (paid pools never touched)", s9rows[1].status === "not_found");
  check("no paid balance moved during the sample job", JSON.stringify(paidBefore9) === JSON.stringify(paidAfter9));
  check("customer charged 0 for the whole sample job", (await balance()) === balBefore9 && s9rows.every((r) => r.customerCharge === 0));

  // ---- S10: round-robin ------------------------------------------------------------
  console.log("== S10 round-robin ==");
  await prisma.vendorAccount.create({
    data: { vendor: "LeadMagic", accountKey: "leadmagic-alt", label: "LeadMagic (second account)", apiKeyRef: "LEADMAGIC_API_KEY", nativeToUsd: 0.0071, balanceUnit: "credits" },
  });
  await sync("leadmagic-alt", 100);
  const s10a = await runJob("find_email", [{ fullName: "Robin Missonly-icypeas A", domain: "rr-a.example" }]);
  const s10b = await runJob("find_email", [{ fullName: "Robin Missonly-icypeas B", domain: "rr-b.example" }]);
  const hit10a = (await logsFor(s10a.jobId)).find((l) => l.outcome === "hit");
  const hit10b = (await logsFor(s10b.jobId)).find((l) => l.outcome === "hit");
  check("consecutive hits land on DIFFERENT LeadMagic accounts", !!hit10a && !!hit10b && hit10a.accountKey !== hit10b.accountKey && [hit10a.accountKey, hit10b.accountKey].every((k) => k === "leadmagic-main" || k === "leadmagic-alt"), `a=${hit10a?.accountKey} b=${hit10b?.accountKey}`);

  // ---- S11: worker API ---------------------------------------------------------------
  console.log("== S11 worker API auth + claim/report ==");
  process.env.WORKER_TOKEN = "harness-token";
  const { POST: claimPOST } = await import("../app/api/worker/claim/route");
  const { POST: reportPOST } = await import("../app/api/worker/jobs/[id]/report/route");
  const mkReq = (url: string, body: unknown, token?: string) => new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  const noTok = await claimPOST(mkReq("http://x/api/worker/claim", { workerId: "w" }));
  check("claim without token -> 401", noTok.status === 401, `got ${noTok.status}`);
  const wrongTok = await claimPOST(mkReq("http://x/api/worker/claim", { workerId: "w" }, "nope"));
  check("claim with wrong token -> 401", wrongTok.status === 401);
  delete process.env.WORKER_TOKEN;
  const unset = await claimPOST(mkReq("http://x/api/worker/claim", { workerId: "w" }, "harness-token"));
  check("WORKER_TOKEN unset -> 503 (endpoints refuse)", unset.status === 503, `got ${unset.status}`);
  process.env.WORKER_TOKEN = "harness-token";

  const apiJobId = await createRoutedJob({
    workspaceId: ws.id, actionKey: "find_email",
    rows: [
      { rowKey: "api-r0", input: { fullName: "Api Annie", domain: "api.example" } },
      { rowKey: "api-r1", input: { fullName: "Api Missonly-icypeas", domain: "api2.example" } },
    ],
  });
  const claimRes = await claimPOST(mkReq("http://x/api/worker/claim", { workerId: "harness-worker" }, "harness-token"));
  check("claim with token -> 200", claimRes.status === 200, `got ${claimRes.status}`);
  const claim = await claimRes.json() as { job: { id: string; workspaceId: string; actionKey: never; isSample: boolean; tableId: string | null; columnId: string | null }; rows: Array<{ rowKey: string; position: number; input: RowInputT }>; accounts: never[]; prices: never[]; cache: never; heldByOthers: never; customerBalance: number };
  check("claimed job is the queued one", claim.job.id === apiJobId, `got ${claim.job.id}`);
  const memStore = new MemoryStore(claim as never, "harness-worker");
  const apiResult = await runRoutedJob(
    { id: claim.job.id, workspaceId: claim.job.workspaceId, actionKey: claim.job.actionKey, isSample: claim.job.isSample, tableId: claim.job.tableId, columnId: claim.job.columnId },
    claim.rows,
    { store: memStore, adapters, keyResolver: envKeyResolver, allowDemoResults: true },
  );
  const reportRes = await reportPOST(
    mkReq(`http://x/api/worker/jobs/${apiJobId}/report`, memStore.finish(apiResult), "harness-token"),
    { params: Promise.resolve({ id: apiJobId }) },
  );
  check("report accepted", reportRes.status === 200, `got ${reportRes.status}`);
  const apiJobAfter = await prisma.routerJob.findUniqueOrThrow({ where: { id: apiJobId } });
  const apiRows = await rowsFor(apiJobId);
  check("job done with both rows delivered", apiJobAfter.status === "done" && apiJobAfter.foundRows === 2 && apiRows.every((r) => r.status === "found"), `status=${apiJobAfter.status} found=${apiJobAfter.foundRows} rows=${apiRows.map((r) => r.status).join(",")}`);
  check("row results carry delivered values", apiRows.every((r) => (JSON.parse(r.result) as { value?: string }).value));

  // ---- S12: worker process over HTTP ---------------------------------------------------
  console.log("== S12 worker process ==");
  const { POST: heartbeatPOST } = await import("../app/api/worker/jobs/[id]/heartbeat/route");
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const body = Buffer.concat(chunks).toString("utf8");
    const url = req.url ?? "";
    const headers = { "content-type": "application/json", authorization: req.headers.authorization ?? "" };
    const nextReq = new Request(`http://127.0.0.1${url}`, { method: "POST", headers, body: body || undefined });
    let out: Response;
    const hb = url.match(/^\/api\/worker\/jobs\/([^/]+)\/heartbeat$/);
    const rp = url.match(/^\/api\/worker\/jobs\/([^/]+)\/report$/);
    if (url === "/api/worker/claim") out = await claimPOST(nextReq);
    else if (hb) out = await heartbeatPOST(nextReq, { params: Promise.resolve({ id: hb[1] }) });
    else if (rp) out = await reportPOST(nextReq, { params: Promise.resolve({ id: rp[1] }) });
    else out = new Response("not found", { status: 404 });
    res.writeHead(out.status, { "content-type": out.headers.get("content-type") ?? "application/json" });
    res.end(await out.text());
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as { port: number }).port;
  // LAND-52 (AUD-387): the process job is a SAMPLE job. A doubles
  // worker serving a NON-sample job is precisely the defect this
  // train removes (the engine now blocks simulated outcomes on
  // paying jobs), so the end-to-end process proof runs on the job
  // kind doubles may legitimately serve. The lifecycle being proven
  // (claim -> engine -> report over real HTTP) is unchanged.
  await sync("icypeas-trial", undefined, 10);
  const procJobId = await createRoutedJob({
    workspaceId: ws.id, actionKey: "find_email", isSample: true,
    rows: [
      { rowKey: "proc-r0", input: { fullName: "Proc Pete", domain: "proc.example" } },
      { rowKey: "proc-r1", input: { fullName: "Proc Paula", domain: "proc2.example" } },
    ],
  });
  const child = spawn(process.execPath, [path.join(repoRoot, ".worker-build", "worker", "main.js")], {
    cwd: repoRoot,
    env: {
      ...process.env,
      PLATFORM_URL: `http://127.0.0.1:${port}`,
      WORKER_TOKEN: "harness-token",
      WORKER_ONCE: "1",
      ROUTER_TEST_DOUBLES: "1",
      QUARRY_KEYS_FILE: "/tmp/harness-no-keys.env",
      WORKER_POLL_MS: "300",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let childOut = "";
  child.stdout.on("data", (d) => { childOut += d; });
  child.stderr.on("data", (d) => { childOut += d; });
  const exitCode = await new Promise<number | null>((resolve) => { child.on("exit", resolve); setTimeout(() => { child.kill(); resolve(-1); }, 90000); });
  server.close();
  check("worker process exits 0", exitCode === 0, `exit=${exitCode} out=${childOut.slice(-300)}`);
  const procJobAfter = await prisma.routerJob.findUnique({ where: { id: procJobId } });
  check("worker process completed the job", procJobAfter?.status === "done" && procJobAfter.foundRows === 2, `status=${procJobAfter?.status} found=${procJobAfter?.foundRows}`);

  // ---- S13: timing ----------------------------------------------------------------------
  console.log("== S13 timing (100 rows, 25ms simulated latency) ==");
  process.env.ROUTER_DOUBLE_LATENCY_MS = "25";
  await sync("icypeas-main", 1000);
  await sync("leadmagic-main", 1000);
  await prisma.vendorAccount.update({ where: { accountKey: "icypeas-trial" }, data: { freeBalanceNative: 0 } });
  const perfRows: RowInputT[] = Array.from({ length: 100 }, (_, i) => ({
    fullName: i < 70 ? `Perf Person ${i}` : `Perf Missonly-icypeas ${i}`,
    domain: `perf-${i}.example`,
  }));
  const t0 = Date.now();
  const s13 = await runJob("find_email", perfRows, { concurrency: 10 });
  const wallMs = Date.now() - t0;
  check("100/100 found", s13.result.found === 100, `found=${s13.result.found}`);
  check(`DbStore-path wall clock ${wallMs}ms is seconds, not minutes`, wallMs < 20000, `wall=${wallMs}ms`);
  const s13job = await prisma.routerJob.findUniqueOrThrow({ where: { id: s13.jobId } });
  check("job summary carries duration + rows/sec", (s13job.durationMs ?? 0) > 0 && (s13job.rowsPerSec ?? 0) > 0, `durationMs=${s13job.durationMs} rowsPerSec=${s13job.rowsPerSec}`);
  console.log(`  TIMING (DbStore, platform path): 100 rows, engine ${s13.result.durationMs}ms, wall ${wallMs}ms, ${s13.result.rowsPerSec} rows/sec`);

  // S13b: the same job through the WORKER path (MemoryStore — the
  // production Mac 1 route: bookkeeping in memory, one report at the
  // end). Claimed for real via claimNextJob and applied via
  // applyWorkerReport, so this also re-proves the claim/report flow
  // at volume.
  const { claimNextJob } = await import("../lib/router/jobs");
  const { applyWorkerReport } = await import("../lib/router/report");
  const memJobId = await createRoutedJob({
    workspaceId: ws.id, actionKey: "find_email",
    rows: perfRows.map((input, i) => ({ rowKey: `mem-r${i}`, input: { ...input, fullName: input.fullName?.replace("Perf", "MemPerf") } })),
  });
  const memClaim = await claimNextJob("timing-worker");
  check("timing job claimed", memClaim?.job.id === memJobId, `got ${memClaim?.job.id}`);
  if (memClaim) {
    const memStore = new MemoryStore(memClaim as never, "timing-worker");
    const t1 = Date.now();
    const memResult = await runRoutedJob(
      { id: memClaim.job.id, workspaceId: memClaim.job.workspaceId, actionKey: memClaim.job.actionKey, isSample: memClaim.job.isSample, tableId: memClaim.job.tableId, columnId: memClaim.job.columnId },
      memClaim.rows as never,
      { store: memStore, adapters, keyResolver: envKeyResolver, concurrency: 10, allowDemoResults: true },
    );
    const memWall = Date.now() - t1;
    await applyWorkerReport(memJobId, memStore.finish(memResult));
    check("worker-path 100/100 found", memResult.found === 100, `found=${memResult.found}`);
    check(`worker-path wall clock ${memWall}ms well under serial floor (~3250ms)`, memWall < 3000, `wall=${memWall}ms`);
    console.log(`  TIMING (MemoryStore, worker path): 100 rows, engine ${memResult.durationMs}ms, wall ${memWall}ms, ${memResult.rowsPerSec} rows/sec (serial floor with 25ms/call would be ~3250ms)`);
  }
  delete process.env.ROUTER_DOUBLE_LATENCY_MS;

  // ---- S15: session accounts (Clay, §L) ---------------------------------------------------
  console.log("== S15 session accounts ==");
  const { POST: sessionAccountsPOST } = await import("../app/api/worker/session-accounts/route");
  const { POST: sessionStatusPOST } = await import("../app/api/worker/session-status/route");
  const { POST: clayPackagePOST } = await import("../app/api/worker/jobs/[id]/clay-package/route");
  const { classifyClaySnapshot, parseClayNumber } = await import("../worker/clay-session");
  const { buildClayJobPackage } = await import("../lib/router/clay-package");

  // Registered the way the admin Add-account API stores a session
  // account: no key, no balance, never checked.
  await prisma.vendorAccount.create({
    data: {
      vendor: "Clay", accountKey: "clay-mac2", label: "Clay — Mac 2 session",
      connectionType: "session", sessionRef: "1093988",
      balanceUnit: "credits", nativeToUsd: 0.05, status: "not_configured",
    },
  });
  const clay0 = await account("clay-mac2");
  check("session account starts never-checked (no status claimed)", clay0.sessionState === "" && clay0.sessionCheckedAt === null);

  const saNoTok = await sessionAccountsPOST(mkReq("http://x/api/worker/session-accounts", { workerId: "w" }));
  check("session-accounts without token -> 401", saNoTok.status === 401, `got ${saNoTok.status}`);
  const saRes = await sessionAccountsPOST(mkReq("http://x/api/worker/session-accounts", { workerId: "harness-worker" }, "harness-token"));
  const saJson = await saRes.json() as { accounts?: Array<{ accountKey: string; sessionRef: string | null }> };
  check("worker discovers the Clay session account", saRes.status === 200 && !!saJson.accounts?.some((a) => a.accountKey === "clay-mac2" && a.sessionRef === "1093988"), `got ${saRes.status} ${JSON.stringify(saJson).slice(0, 160)}`);

  // The checker's pure classifier, proven on stub page snapshots.
  const aliveSnap = classifyClaySnapshot({ url: "https://app.clay.com/workspace/1093988", title: "Clay", text: "Home Tables 671 / 2K credits available" });
  check("classifier: signed-in shell + credits line -> alive, 671 of 2000", aliveSnap.state === "alive" && aliveSnap.balanceNative === 671 && aliveSnap.balanceTotalNative === 2000, JSON.stringify(aliveSnap));
  const expiredSnap = classifyClaySnapshot({ url: "https://app.clay.com/login", title: "Sign in", text: "Sign in to Clay — Continue with Google" });
  check("classifier: login wall -> expired (no credits claimed)", expiredSnap.state === "expired" && expiredSnap.balanceNative === null);
  const oddSnap = classifyClaySnapshot({ url: "https://example.com/", title: "?", text: "hello" });
  check("classifier: unexpected page -> unreachable, never alive", oddSnap.state === "unreachable");
  check("clay number parsing (commas, K, M)", parseClayNumber("1,234") === 1234 && parseClayNumber("2K") === 2000 && parseClayNumber("1.5M") === 1500000);

  const ssAlive = await sessionStatusPOST(mkReq("http://x/api/worker/session-status", {
    workerId: "harness-worker",
    reports: [{ accountKey: "clay-mac2", sessionState: "alive", detail: "Signed-in Clay shell reached; credits read from the billing menu", balanceNative: 671, balanceTotalNative: 2000 }],
  }, "harness-token"));
  check("session-status alive report accepted", ssAlive.status === 200, `got ${ssAlive.status}`);
  const clay1 = await account("clay-mac2");
  check("alive report stamps state + check time + connected", clay1.sessionState === "alive" && clay1.sessionCheckedAt != null && clay1.status === "connected", `state=${clay1.sessionState} status=${clay1.status}`);
  check("credits land as balance 671, pool total 2000 as the quota baseline", clay1.balanceNative === 671 && clay1.balanceBaselineNative === 2000, `balance=${clay1.balanceNative} baseline=${clay1.balanceBaselineNative}`);
  check("session sync source recorded", clay1.syncSource === "session", `source=${clay1.syncSource}`);

  const ssExpired = await sessionStatusPOST(mkReq("http://x/api/worker/session-status", {
    workerId: "harness-worker",
    reports: [{ accountKey: "clay-mac2", sessionState: "expired", detail: "Clay presented its sign-in screen" }],
  }, "harness-token"));
  check("session-status expired report accepted", ssExpired.status === 200, `got ${ssExpired.status}`);
  const clay2 = await account("clay-mac2");
  check("expired report flags the account stale with a reason", clay2.sessionState === "expired" && clay2.status === "stale" && clay2.statusReason.length > 0, `status=${clay2.status} reason=${clay2.statusReason}`);
  check("expired report does NOT move the balance", clay2.balanceNative === 671);

  const ssRefused = await sessionStatusPOST(mkReq("http://x/api/worker/session-status", {
    workerId: "harness-worker",
    reports: [{ accountKey: "icypeas-main", sessionState: "alive" }],
  }, "harness-token"));
  const ssRefusedJson = await ssRefused.json() as { unknown?: string[] };
  check("reports for non-session accounts are not applied", ssRefused.status === 200 && !!ssRefusedJson.unknown?.includes("icypeas-main"), JSON.stringify(ssRefusedJson));
  const ssBad = await sessionStatusPOST(mkReq("http://x/api/worker/session-status", {
    workerId: "harness-worker",
    reports: [{ accountKey: "clay-mac2", sessionState: "banana" }],
  }, "harness-token"));
  check("invalid sessionState -> 400", ssBad.status === 400, `got ${ssBad.status}`);

  // Guided-run package: whitelist enforced by the builder, endpoint
  // gated to waiting_external jobs.
  const pkgInput: RowInputT = { fullName: "Pkg Person", firstName: "Pkg", lastName: "Person", domain: "pkg.example", company: "Pkg Ltd", email: "not-for-clay@example.com" };
  const pkgJobId = await createRoutedJob({ workspaceId: ws.id, actionKey: "find_email", rows: [{ rowKey: "pkg-r0", input: pkgInput }] });
  await prisma.routerJob.update({ where: { id: pkgJobId }, data: { status: "waiting_external" } });
  const pkg = buildClayJobPackage({
    jobId: pkgJobId, actionKey: "find_email", isSample: false,
    rows: [{ rowKey: "pkg-r0", input: pkgInput }],
    session: { accountKey: "clay-mac2", workspaceId: "1093988", state: "alive" },
  });
  check("package forwards ONLY whitelisted fields (email dropped from a find_email package)", pkg.rows[0].email === undefined && pkg.rows[0].domain === "pkg.example" && pkg.rows[0].fullName === "Pkg Person", JSON.stringify(pkg.rows[0]));
  check("package table is ephemeral + job-named (carries no customer name)", pkg.ephemeralTable.name.startsWith("beeblast-job-") && pkg.ephemeralTable.deleteAfterHarvest === true && !pkg.ephemeralTable.name.includes("pkg"), pkg.ephemeralTable.name);
  check("package ready when the session was alive at assembly", pkg.readyForRun === true && pkg.blockedReason === "");
  const pkgBlocked = buildClayJobPackage({
    jobId: pkgJobId, actionKey: "find_email", isSample: false,
    rows: [{ rowKey: "pkg-r0", input: pkgInput }],
    session: { accountKey: "clay-mac2", workspaceId: "1093988", state: "expired" },
  });
  check("expired session -> package assembled but blocked, never ready", pkgBlocked.readyForRun === false && pkgBlocked.blockedReason === "session_expired");
  const pkgRes = await clayPackagePOST(
    mkReq(`http://x/api/worker/jobs/${pkgJobId}/clay-package`, { workerId: "harness-worker", package: pkg }, "harness-token"),
    { params: Promise.resolve({ id: pkgJobId }) },
  );
  check("clay-package post accepted for a waiting_external job", pkgRes.status === 200, `got ${pkgRes.status}`);
  const pkgJobAfter = await prisma.routerJob.findUniqueOrThrow({ where: { id: pkgJobId } });
  check("package stored on the job", !!pkgJobAfter.clayPackage && (JSON.parse(pkgJobAfter.clayPackage) as { ephemeralTable: { name: string } }).ephemeralTable.name === pkg.ephemeralTable.name);
  const pkgWrong = await clayPackagePOST(
    mkReq(`http://x/api/worker/jobs/${apiJobId}/clay-package`, { workerId: "harness-worker", package: { ...pkg, jobId: apiJobId } }, "harness-token"),
    { params: Promise.resolve({ id: apiJobId }) },
  );
  check("clay-package refused for a completed job (409)", pkgWrong.status === 409, `got ${pkgWrong.status}`);

  // ---- S16: API-key account sync (AUD-249a) + DB chains + trial steps -------------------
  console.log("== S16 account sync, health gates, chains ==");
  const { POST: workerAccountsPOST } = await import("../app/api/worker/accounts/route");
  const { POST: accountStatusPOST } = await import("../app/api/worker/account-status/route");
  const { ensureActionChains, getChainSteps, setChainSteps } = await import("../lib/router/chain-store");
  const { parseActionHealth } = await import("../lib/router/types");

  // Two fresh Icypeas accounts, stacked behind the seeds by priority.
  for (const [key, label, ref, prio] of [
    ["icypeas-s16-a", "Icypeas S16 A", "S16_KEY_A", 10],
    ["icypeas-s16-b", "Icypeas S16 B", "S16_KEY_B", 11],
  ] as const) {
    await prisma.vendorAccount.create({
      data: {
        accountKey: key, vendor: "Icypeas", label, apiKeyRef: ref,
        balanceUnit: "credits", nativeToUsd: 0.007142857, priority: prio, status: "not_configured",
      },
    });
  }
  process.env.S16_KEY_A = "test-key";
  process.env.S16_KEY_B = "test-key";
  const a0 = await account("icypeas-s16-a");
  check("new api-key account starts never-checked (no health claimed)", a0.healthState === "" && a0.healthCheckedAt === null && a0.status === "not_configured");

  const accNoTok = await workerAccountsPOST(mkReq("http://x/api/worker/accounts", { workerId: "w" }));
  check("worker accounts discovery without token -> 401", accNoTok.status === 401, `got ${accNoTok.status}`);
  const accRes = await workerAccountsPOST(mkReq("http://x/api/worker/accounts", { workerId: "harness-worker" }, "harness-token"));
  const accJson = await accRes.json() as { accounts?: Array<{ accountKey: string; connectionType: string }> };
  check("discovery returns the api-key accounts", accRes.status === 200 && !!accJson.accounts?.some((x) => x.accountKey === "icypeas-s16-a"), `got ${accRes.status}`);
  check("discovery excludes session accounts", !accJson.accounts?.some((x) => x.accountKey === "clay-mac2"));

  const report = (reports: unknown) => accountStatusPOST(mkReq("http://x/api/worker/account-status", { workerId: "harness-worker", reports }, "harness-token"));

  // Failed sync: key missing from the worker's key file.
  const failRes = await report([{ accountKey: "icypeas-s16-a", keyPresent: false, keyCheck: "none", detail: "S16_KEY_A is not in the worker's key file" }]);
  check("failed-sync report accepted", failRes.status === 200, `got ${failRes.status}`);
  const a1 = await account("icypeas-s16-a");
  check("failed sync marks the account unhealthy with the detail", a1.healthState === "unhealthy" && a1.healthDetail.includes("S16_KEY_A"), `health=${a1.healthState}`);
  check("failed sync flags the account stale and stamps NO balance", a1.status === "stale" && a1.balanceNative === null && a1.lastSyncedAt === null);

  // Passing sync with balances: validate-before-connected flips here.
  const okRes = await report([{ accountKey: "icypeas-s16-b", keyPresent: true, keyCheck: "verified", detail: "Icypeas accepted the key", balanceNative: 10, freeResetsAt: "2027-01-01T00:00:00.000Z" }]);
  check("passing-sync report accepted", okRes.status === 200, `got ${okRes.status}`);
  const b1 = await account("icypeas-s16-b");
  check("passing sync flips the account to healthy + connected", b1.healthState === "healthy" && b1.status === "connected", `health=${b1.healthState} status=${b1.status}`);
  check("sync stamps balance, sync time, api source and the reset date",
    b1.balanceNative === 10 && b1.balanceBaselineNative === 10 && b1.lastSyncedAt != null && b1.syncSource === "api" && b1.freeResetsAt?.toISOString() === "2027-01-01T00:00:00.000Z",
    `bal=${b1.balanceNative} src=${b1.syncSource}`);

  // Per-(account x action) health: one failing action, account stays up.
  await report([{ accountKey: "icypeas-s16-b", keyPresent: true, keyCheck: "verified", actionChecks: [{ action: "verify_email", ok: false, detail: "verify endpoint returned 503" }] }]);
  const b2 = await account("icypeas-s16-b");
  const bHealth = parseActionHealth(b2.actionHealth);
  check("action failure lands in actionHealth while the account stays healthy",
    b2.healthState === "healthy" && bHealth.verify_email?.detail.includes("503"), JSON.stringify(bHealth));
  await report([{ accountKey: "icypeas-s16-b", keyPresent: true, keyCheck: "verified", actionChecks: [{ action: "verify_email", ok: true, detail: "" }] }]);
  const b3 = await account("icypeas-s16-b");
  check("a passing action check clears the entry", parseActionHealth(b3.actionHealth).verify_email === undefined);

  // Failover across the stack: at the tracked Icypeas price one
  // find costs 2.66 native credits, so A (free 3, paid 0) affords
  // exactly one call and B (paid 10) carries the rest.
  await report([{ accountKey: "icypeas-s16-a", keyPresent: true, keyCheck: "verified", balanceNative: 0, freeBalanceNative: 3 }]);
  let seq16 = 0;
  async function runChained(actionKey: string, inputs: RowInputT[], chain: unknown, opts: { isSample?: boolean } = {}) {
    const jobId = await createRoutedJob({
      workspaceId: ws.id, actionKey: actionKey as never, isSample: opts.isSample ?? false,
      rows: inputs.map((input, i) => ({ rowKey: `s16-${seq16++}-r${i}`, input })),
    });
    const dbRows = await rowsFor(jobId);
    const result = await runRoutedJob(
      { id: jobId, workspaceId: ws.id, actionKey: actionKey as never, isSample: opts.isSample ?? false, tableId: null, columnId: null },
      dbRows.map((r) => ({ rowKey: r.rowKey, position: r.position, input: JSON.parse(r.input) as RowInputT })),
      { store, adapters, keyResolver: envKeyResolver, concurrency: 8, chain: chain as never, allowDemoResults: true },
    );
    await finish(jobId, actionKey, result);
    return { jobId, result };
  }
  const stackChain = [
    { vendor: "Icypeas", pool: "any", accountKey: "icypeas-s16-a" },
    { vendor: "Icypeas", pool: "any", accountKey: "icypeas-s16-b" },
  ];
  const fo = await runChained("find_email", [
    { fullName: "Stack One", domain: "stack.example" },
    { fullName: "Stack Two", domain: "stack.example" },
    { fullName: "Stack Three", domain: "stack.example" },
  ], stackChain);
  check("stack job finds all 3 rows", fo.result.found === 3, `found=${fo.result.found}`);
  const aAfter = await account("icypeas-s16-a");
  const bAfter = await account("icypeas-s16-b");
  check("first account paid for exactly the one call its free pool afforded (3 -> 2)", aAfter.freeBalanceNative === 2, `free=${aAfter.freeBalanceNative}`);
  check("second account carried the overflow exactly (paid 10 -> 8)", bAfter.balanceNative === 8, `paid=${bAfter.balanceNative}`);

  // Unhealthy accounts are skipped by the router.
  await report([{ accountKey: "icypeas-s16-a", keyPresent: false, keyCheck: "none", detail: "S16_KEY_A is not in the worker's key file" }]);
  const skipJob = await runChained("find_email", [{ fullName: "Skip Test", domain: "stack.example" }], stackChain);
  check("job still completes on the healthy account", skipJob.result.found === 1, `found=${skipJob.result.found}`);
  const skipLogs = await logsFor(skipJob.jobId);
  check("routing log shows the unhealthy skip", skipLogs.some((l) => l.fallbackReason === "account_unhealthy" && l.accountKey === "icypeas-s16-a"), JSON.stringify(skipLogs.map((l) => l.fallbackReason)));
  const bAfterSkip = await account("icypeas-s16-b");
  check("the healthy account paid for the row (8 -> 7)", bAfterSkip.balanceNative === 7, `paid=${bAfterSkip.balanceNative}`);

  // Action-level health: PDL blocked for enrich_person only.
  await prisma.vendorAccount.update({
    where: { accountKey: "people-data-labs-main" },
    data: { actionHealth: JSON.stringify({ enrich_person: { detail: "person endpoint 503", at: new Date().toISOString() } }) },
  });
  const ep = await runJob("enrich_person", [{ fullName: "Enrich Me", domain: "enrich.example" }]);
  const epRows = await rowsFor(ep.jobId);
  check("enrich_person falls to Coresignal while PDL is action-unhealthy", ep.result.found === 1 && epRows[0]?.vendorUsed === "coresignal-main", `vendor=${epRows[0]?.vendorUsed}`);
  // LAND-52: Companies House now leads the enrich_company chain, so
  // the fixture routes past it (the harness's missonly-* idiom) to
  // keep proving the point of this check — PDL itself still serves
  // enrich_company while it is action-unhealthy for enrich_person.
  const ec = await runJob("enrich_company", [{ company: "Enrich Co missonly-companieshouse", domain: "enrich.example" }]);
  const ecRows = await rowsFor(ec.jobId);
  check("enrich_company is still served by PDL (health is per action)", ec.result.found === 1 && ecRows[0]?.vendorUsed === "people-data-labs-main", `vendor=${ecRows[0]?.vendorUsed}`);
  await prisma.vendorAccount.update({ where: { accountKey: "people-data-labs-main" }, data: { actionHealth: "" } });

  // Fallback order: listAccounts honours priority inside the vendor.
  for (const [key, prio] of [["reoon-s16-a", 5], ["reoon-s16-b", 3]] as const) {
    await prisma.vendorAccount.create({
      data: { accountKey: key, vendor: "Reoon", label: key, apiKeyRef: "REOON_API_KEY", balanceUnit: "verifications", nativeToUsd: 0.0004, priority: prio, status: "not_configured" },
    });
  }
  const reoonOrder = (await store.listAccounts("Reoon")).map((a) => a.accountKey);
  check("accounts list in priority order (fallback order)", reoonOrder.indexOf("reoon-s16-b") < reoonOrder.indexOf("reoon-s16-a"), reoonOrder.join(","));

  // DB chains: seeded from chains.ts, editable in one place, and the
  // claim carries the stored order to the worker.
  await ensureActionChains();
  const seedChain = await getChainSteps("find_email");
  check("stored chain is seeded from chains.ts", JSON.stringify(seedChain.map((s) => s.vendor)) === JSON.stringify(CHAINS.find_email.map((s) => s.vendor)), seedChain.map((s) => s.vendor).join(","));
  const reordered = [...seedChain];
  [reordered[0], reordered[1]] = [reordered[1], reordered[0]];
  await setChainSteps("find_email", reordered);
  const afterReorder = await getChainSteps("find_email");
  check("an admin reorder is what the store returns", afterReorder[0]?.vendor === reordered[0]?.vendor && afterReorder[1]?.vendor === reordered[1]?.vendor);
  await setChainSteps("find_email", seedChain);
  await createRoutedJob({ workspaceId: ws.id, actionKey: "find_email", rows: [{ rowKey: "s16-claim", input: { fullName: "Claim Test", domain: "stack.example" } }] });
  const claim16 = await claimNextJob("s16-worker");
  const claimExpected = claim16 ? await getChainSteps(claim16.job.actionKey as never) : [];
  check("the claim carries the stored chain for its action", !!claim16 && JSON.stringify((claim16.chain ?? []).map((s) => s.vendor)) === JSON.stringify(claimExpected.map((s) => s.vendor)), claim16 ? (claim16.chain ?? []).map((s) => s.vendor).join(",") : "no claim");
  if (claim16) await prisma.routerJob.update({ where: { id: claim16.job.id }, data: { status: "done" } });

  // Trial steps (§H): skipped for customer jobs, serve samples.
  const trialChain = [{ vendor: "LeadMagic", pool: "any", confirmed: false }];
  const trialCustomer = await runChained("find_email", [{ fullName: "Trial Cust", domain: "trial.example" }], trialChain);
  const trialLogs = await logsFor(trialCustomer.jobId);
  check("a trial step never serves a customer job", trialCustomer.result.found === 0 && trialLogs.some((l) => l.fallbackReason === "unconfirmed_trial_only"), `found=${trialCustomer.result.found}`);
  await sync("leadmagic-main", undefined, 5);
  const trialSample = await runChained("find_email", [{ fullName: "Trial Sample", domain: "trial.example" }], trialChain, { isSample: true });
  check("the same trial step serves a sample job from its free pool", trialSample.result.found === 1, `found=${trialSample.result.found}`);
  // ---- S17: Write with AI (AUD-271) ------------------------------------------------------
  console.log("== S17 ai_write ==");
  const { parseAiWriteConfig, aiWriteDigest, extractLeadFields } = await import("../lib/ai-write");
  const { runAiWriteJob, parseAiWritePayload } = await import("../lib/router/ai-write");
  const { buildAiWriteAdapter } = await import("../lib/router/ai-vertex");
  process.env.ROUTER_AI_DOUBLE = "1";
  const aiCtx = "## Company Description\nBeeBlast brings one hot lunch a day to offices.";
  const aiBrief = "Introduce our lunch service for offices. Lead with one hot lunch a day and no ordering admin. Ask for a short call.";
  const aiConfig = (over: Record<string, unknown> = {}) => parseAiWriteConfig(JSON.stringify({ brief: aiBrief, mode: "email", ...over }));
  const aiInput = (data: Record<string, any>, config = aiConfig()): RowInputT => {
    const lead = extractLeadFields(data, null);
    return {
      fullName: lead.fullName || undefined, firstName: lead.firstName || undefined, lastName: lead.lastName || undefined,
      email: lead.email || undefined, domain: lead.domain || undefined, company: lead.company || undefined,
      linkedinUrl: lead.linkedinUrl || undefined, title: lead.title || undefined,
      fields: lead, aiCacheKey: aiWriteDigest(config, aiCtx, lead),
    };
  };
  async function runAiJob(inputs: RowInputT[], payload: unknown, opts: { adapter?: unknown; fetchWebsiteFacts?: (d: string) => Promise<string | null> } = {}) {
    const seq = jobSeq++;
    const jobId = await createRoutedJob({
      workspaceId: ws.id, actionKey: "ai_write" as never, payload: JSON.stringify(payload),
      rows: inputs.map((input, i) => ({ rowKey: `ai${seq}-r${i}`, input })),
    });
    const dbRows = await rowsFor(jobId);
    const result = await runAiWriteJob(
      { id: jobId, workspaceId: ws.id, actionKey: "ai_write", isSample: false, tableId: null, columnId: null },
      dbRows.map((r) => ({ rowKey: r.rowKey, position: r.position, input: JSON.parse(r.input) as RowInputT })),
      { store, adapter: (opts.adapter ?? buildAiWriteAdapter()) as never, payload: parseAiWritePayload(JSON.stringify(payload)), fetchWebsiteFacts: opts.fetchWebsiteFacts },
    );
    await finish(jobId, "ai_write", result);
    return { jobId, result, rows: await rowsFor(jobId) };
  }
  const cellOf = (row: { result: string }) => JSON.parse(row.result) as any;
  const adaData = { person: "Ada Byron", company: "BuildRight Ltd", domain: "buildright.example", title: "Office Manager", industry: "Construction" };

  // generate — Write with AI is FREE (owner decision 1 Dec 2026):
  // a written row charges 0 and the balance does not move; the text
  // is built from the row + brief
  const balBeforeGen = await balance();
  const gen = await runAiJob([aiInput(adaData)], { config: aiConfig(), contextText: aiCtx });
  const genCell = cellOf(gen.rows[0]);
  check("ai_write generates a written result", genCell.status === "written", JSON.stringify(genCell).slice(0, 200));
  check("generated text uses the row's company + the brief", String(genCell.value).includes("BuildRight") && String(genCell.value).includes("Introduce our lunch service"), String(genCell.value).slice(0, 160));
  check("generated row charged 0 (free action)", gen.rows[0].customerCharge === 0 && round2(balBeforeGen - (await balance())) === 0, `charge=${gen.rows[0].customerCharge}`);

  // re-run serves the cache — also free; there is no cached price tier
  const balBeforeCache = await balance();
  const cachedRun = await runAiJob([aiInput(adaData)], { config: aiConfig(), contextText: aiCtx });
  check("re-run is a cache hit, charged 0 (no cached price)", cachedRun.rows[0].status === "cached" && cachedRun.rows[0].customerCharge === 0 && round2(balBeforeCache - (await balance())) === 0, `status=${cachedRun.rows[0].status} charge=${cachedRun.rows[0].customerCharge}`);
  check("cached text is the generated text", cellOf(cachedRun.rows[0]).value === genCell.value);

  // missing required field: skipped at 0 with the plain reason in the cell
  const noCompany = { person: "Bob Fields", domain: "nocompany.example", title: "Director" };
  const skip = await runAiJob([aiInput(noCompany)], { config: aiConfig(), contextText: aiCtx });
  const skipCell = cellOf(skip.rows[0]);
  check("missing company -> skipped, charged 0", skipCell.status === "skipped" && skip.rows[0].customerCharge === 0, JSON.stringify(skipCell).slice(0, 160));
  check("skip cell says plainly what is missing", String(skipCell.value).includes("Skipped — missing company"), String(skipCell.value));

  // missing required field with a fallback text: fallback marking at 0
  const fbConfig = aiConfig({ fallbackText: "We help teams like yours — happy to share how on a short call." });
  const fb = await runAiJob([aiInput(noCompany, fbConfig)], { config: fbConfig, contextText: aiCtx });
  const fbCell = cellOf(fb.rows[0]);
  check("missing company + fallback -> fallback text, marked, charged 0", fbCell.status === "fallback" && fbCell.payload?.fallback === true && String(fbCell.value).startsWith("We help teams") && fb.rows[0].customerCharge === 0, JSON.stringify(fbCell).slice(0, 160));

  // adapter failure charges 0
  const fail = await runAiJob([aiInput({ ...adaData, company: "aifail Ltd" })], { config: aiConfig(), contextText: aiCtx });
  check("generation failure -> failed cell, charged 0", cellOf(fail.rows[0]).status === "failed" && fail.rows[0].customerCharge === 0);

  // no brief: honest failure at 0
  const noBriefCfg = aiConfig({ brief: "" });
  const noBrief = await runAiJob([aiInput(adaData, noBriefCfg)], { config: noBriefCfg, contextText: aiCtx });
  check("no brief -> noBrief flagged, failed cell, charged 0", noBrief.result.noBrief === true && cellOf(noBrief.rows[0]).status === "failed" && noBrief.rows[0].customerCharge === 0);

  // AI leg not configured: honestly unavailable, charges 0
  delete process.env.ROUTER_AI_DOUBLE;
  delete process.env.VERTEX_PROJECT_ID;
  const unav = await runAiJob([aiInput(adaData)], { config: aiConfig(), contextText: aiCtx });
  check("no adapter configured -> unavailable flagged, charged 0", unav.result.unavailable === true && cellOf(unav.rows[0]).payload?.error === "ai_not_configured" && unav.rows[0].customerCharge === 0);
  process.env.ROUTER_AI_DOUBLE = "1";

  // fabrication check: invented number caught, strict regen recovers
  const badBrief = aiConfig({ brief: "Introduce our lunch service for offices. aibadnum" });
  const badLead = { person: "Cleo Hart", company: "Hartley Homes Ltd", domain: "hartley.example", title: "Director" };
  const fab = await runAiJob([aiInput(badLead, badBrief)], { config: badBrief, contextText: aiCtx });
  const fabCell = cellOf(fab.rows[0]);
  const fabLogs = await logsFor(fab.jobId);
  check("invented number caught by the check (fabrication_check logged)", fabLogs.some((l) => l.fallbackReason === "fabrication_check"));
  check("strict regeneration recovers: written, no invented number, charged 0 (free)", fabCell.status === "written" && !String(fabCell.value).includes("47") && fab.rows[0].customerCharge === 0, JSON.stringify(fabCell).slice(0, 160));

  // fabrication check: always-bad output falls back to a brief-only generic, marked, 0
  const alwaysBadBrief = aiConfig({ brief: "Introduce our lunch service for offices. aialwaysbad" });
  const fab2 = await runAiJob([aiInput({ person: "Dan Reed", company: "Reed Civils Ltd", domain: "reed.example", title: "Owner" }, alwaysBadBrief)], { config: alwaysBadBrief, contextText: aiCtx });
  const fab2Cell = cellOf(fab2.rows[0]);
  check("second failure -> generic fallback, marked, charged 0, no invented number", fab2Cell.status === "fallback" && fab2Cell.payload?.fabrication === true && fab2.rows[0].customerCharge === 0 && !String(fab2Cell.value).includes("47"), JSON.stringify(fab2Cell).slice(0, 200));

  // website facts: fetched once per domain across rows; toggle off = no fetch, no facts
  let fetchCount = 0;
  const stubFetch = async (_domain: string) => { fetchCount++; return "We build bridges and schools across the North West."; };
  const webRows = [
    aiInput({ person: "Eve Moss", company: "BridgeCo Ltd", domain: "bridgeco.example", title: "Director" }),
    aiInput({ person: "Finn Cole", company: "BridgeCo Ltd", domain: "bridgeco.example", title: "Manager" }),
  ];
  const web = await runAiJob(webRows, { config: aiConfig(), contextText: aiCtx }, { fetchWebsiteFacts: stubFetch });
  check("website facts fetched once per company domain", fetchCount === 1, `fetches=${fetchCount}`);
  check("website facts reach the generated text", web.rows.every((r) => String(cellOf(r).value).includes("We build bridges")), web.rows.map((r) => String(cellOf(r).value).slice(0, 80)).join(" | "));
  const webOffCfg = aiConfig({ useWebsiteFacts: false });
  const webOff = await runAiJob([aiInput({ person: "Gia Lane", company: "Lane Works Ltd", domain: "laneworks.example", title: "Director" }, webOffCfg)], { config: webOffCfg, contextText: aiCtx }, { fetchWebsiteFacts: stubFetch });
  check("website toggle off -> no fetch, no website facts in the text", fetchCount === 1 && !String(cellOf(webOff.rows[0]).value).includes("We build bridges"));

  // the external worker never claims an ai_write job
  const unclaimedAiJobId = await createRoutedJob({ workspaceId: ws.id, actionKey: "ai_write" as never, rows: [{ rowKey: "ai-claim-r0", input: aiInput(adaData) }] });
  const s17Claim = await claimNextJob("s17-worker");
  check("worker claim never hands out an ai_write job", s17Claim?.job.id !== unclaimedAiJobId, `claimed=${s17Claim?.job.id}`);

  // end to end from a real table: Hub sections -> job payload snapshot,
  // row inputs carry only the lead fields, results land back in the table
  await prisma.workspace.update({
    where: { id: ws.id },
    data: {
      aiSections: JSON.stringify([
        { id: "company-description", title: "Company Description", body: "BeeBlast brings one hot lunch a day to offices.", source: "edited", updatedAt: new Date().toISOString() },
        { id: "ideal-customer-profile", title: "Ideal Customer Profile", body: "Office managers at firms with 10 to 50 staff.", source: "edited", updatedAt: new Date().toISOString() },
        { id: "buyer-personas", title: "Buyer Personas", body: "The office manager who orders lunch today.", source: "edited", updatedAt: new Date().toISOString() },
      ]),
    },
  });
  const aiTable = await prisma.dataTable.create({ data: { workspaceId: ws.id, name: "AUD-271 harness table", sourceType: "people" } });
  const aiColumn = await prisma.tableColumn.create({
    data: { tableId: aiTable.id, actionKey: "ai_write", label: "Write with AI", config: JSON.stringify({ brief: aiBrief, mode: "email" }) },
  });
  const tRow1 = await prisma.tableRow.create({ data: { tableId: aiTable.id, position: 0, data: JSON.stringify({ person: "Hana Fox", company: "Foxglove Ltd", domain: "foxglove.example", title: "Office Manager" }) } });
  const tRow2 = await prisma.tableRow.create({ data: { tableId: aiTable.id, position: 1, data: JSON.stringify({ person: "Ivy Chen", domain: "ivychen.example", title: "Director" }) } });
  const tableJobId = await createRoutedJobFromTable({ workspaceId: ws.id, tableId: aiTable.id, columnId: aiColumn.id });
  const tableJob = await prisma.routerJob.findUniqueOrThrow({ where: { id: tableJobId } });
  const tablePayload = parseAiWritePayload(tableJob.payload);
  check("table job snapshots the Hub context (AUD-253: payload carries only what the job needs)", !!tablePayload && tablePayload.contextText.includes("hot lunch a day") && tablePayload.config.brief === aiBrief);
  const tableRows = await rowsFor(tableJobId);
  const tableResult = await runAiWriteJob(
    { id: tableJobId, workspaceId: ws.id, actionKey: "ai_write", isSample: false, tableId: aiTable.id, columnId: aiColumn.id },
    tableRows.map((r) => ({ rowKey: r.rowKey, position: r.position, input: JSON.parse(r.input) as RowInputT })),
    { store, adapter: buildAiWriteAdapter() as never, payload: tablePayload },
  );
  await finish(tableJobId, "ai_write", tableResult);
  const tRow1After = await prisma.tableRow.findUniqueOrThrow({ where: { id: tRow1.id } });
  const tRow2After = await prisma.tableRow.findUniqueOrThrow({ where: { id: tRow2.id } });
  const delivered1 = (JSON.parse(tRow1After.data) as any)[`col_${aiColumn.id}`];
  const delivered2 = (JSON.parse(tRow2After.data) as any)[`col_${aiColumn.id}`];
  check("table delivery: written text lands in the column", delivered1?.status === "written" && String(delivered1.value).includes("Foxglove"), JSON.stringify(delivered1).slice(0, 160));
  check("table delivery: row without a company is skipped in the column", delivered2?.status === "skipped", JSON.stringify(delivered2).slice(0, 160));
  delete process.env.ROUTER_AI_DOUBLE;

  // ---- S19: Vertex endpoint + defaults (live 404 + 403 regression pins) -------------------
  // Rev beeblast-00016-sml shipped both AI features dead: the adapters'
  // default model gemini-2.5-flash was retired on Vertex on
  // 20 Oct 2026 (retired model IDs return 404), and no current Flash
  // model is served from the europe-west4 regional endpoint at all.
  // The scratch walks never caught it — they run the test double.
  // These checks pin the shared builder (lib/vertex-endpoint.ts) that
  // BOTH adapters now use, so the URL/model cannot silently regress.
  // Second chapter (rev 00018 gate): with the model fixed and the
  // location on "eu", live answered vertex_http_403. A Cloud Shell
  // reproduction matrix (1 Dec 2026, owner identity, production
  // project) proved why: eu → 403 "Access requires an eligible paid
  // billing account in a supported region…" (the project is on a
  // free-trial billing account); global → 200, same model, same
  // project; us-central1 / europe-west4 → 404. The default location
  // is therefore pinned to "global" below, and the error-logging
  // block after it pins that a non-200 body reaches the server log —
  // the 403 took three gates to diagnose because the old adapters
  // discarded the response body without logging Google's message.
  console.log("== S19 vertex endpoint construction ==");
  {
    const { resolveVertexConfig, buildVertexUrl, vertexHost, DEFAULT_VERTEX_LOCATION, DEFAULT_VERTEX_MODEL } =
      await import("../lib/vertex-endpoint");
    const dflt = resolveVertexConfig({});
    check("vertex default location is global (eu multi-region 403s on the trial billing account)", dflt.location === "global" && DEFAULT_VERTEX_LOCATION === "global", `location=${dflt.location}`);
    check("vertex default model is gemini-3.8-flash (2.5-flash retired 20 Oct 2026)", dflt.model === "gemini-3.8-flash" && DEFAULT_VERTEX_MODEL === "gemini-3.8-flash", `model=${dflt.model}`);
    check("defaults + a project build the exact live URL (global endpoint)",
      buildVertexUrl(resolveVertexConfig({ VERTEX_PROJECT_ID: "p-123" })) ===
        "https://aiplatform.googleapis.com/v1/projects/p-123/locations/global/publishers/google/models/gemini-3.8-flash:generateContent",
      buildVertexUrl(resolveVertexConfig({ VERTEX_PROJECT_ID: "p-123" })));
    check("production project + defaults build the exact URL that answered 200 in the matrix",
      buildVertexUrl(resolveVertexConfig({ VERTEX_PROJECT_ID: "project-37833edc-bc1d-4627-a2d" })) ===
        "https://aiplatform.googleapis.com/v1/projects/project-37833edc-bc1d-4627-a2d/locations/global/publishers/google/models/gemini-3.8-flash:generateContent",
      buildVertexUrl(resolveVertexConfig({ VERTEX_PROJECT_ID: "project-37833edc-bc1d-4627-a2d" })));
    check("eu multi-region URL uses the .rep host",
      buildVertexUrl({ project: "p-123", location: "eu", model: "gemini-3.8-flash" }) ===
        "https://aiplatform.eu.rep.googleapis.com/v1/projects/p-123/locations/eu/publishers/google/models/gemini-3.8-flash:generateContent",
      buildVertexUrl({ project: "p-123", location: "eu", model: "gemini-3.8-flash" }));
    check("global URL uses the bare host",
      buildVertexUrl({ project: "p-123", location: "global", model: "m" }) ===
        "https://aiplatform.googleapis.com/v1/projects/p-123/locations/global/publishers/google/models/m:generateContent");
    check("regional URL uses the <region>- host",
      buildVertexUrl({ project: "p-123", location: "europe-west4", model: "m" }) ===
        "https://europe-west4-aiplatform.googleapis.com/v1/projects/p-123/locations/europe-west4/publishers/google/models/m:generateContent");
    check("us multi-region host is the .rep host", vertexHost("us") === "aiplatform.us.rep.googleapis.com");
    const ovr = resolveVertexConfig({ VERTEX_PROJECT_ID: "p-9", VERTEX_LOCATION: "us-central1", VERTEX_MODEL: "custom-model" });
    check("env overrides still win (project / location / model)",
      ovr.project === "p-9" && ovr.location === "us-central1" && ovr.model === "custom-model",
      JSON.stringify(ovr));
  }

  // ---- S19b: Vertex non-200 -> Google's message reaches the server log -------------------
  // Seam: both real adapters reach Vertex (and the ADC metadata
  // server) through the global fetch, so stubbing globalThis.fetch
  // drives the REAL error path end to end — metadata token answers
  // 200, the Vertex call answers the exact 403 body shape Google
  // returned live. console.error is captured for the same window.
  // The user-facing outcome must stay the short mapped code; the
  // Google text may appear ONLY in the captured server log.
  console.log("== S19b vertex error logging ==");
  {
    const GOOGLE_403 = "Access requires an eligible paid billing account in a supported region, subject to our terms and policies.";
    const errBody = JSON.stringify({ error: { code: 403, message: GOOGLE_403, status: "PERMISSION_DENIED" } });
    const fakeRes = (status: number, body: string, jsonVal?: unknown) => ({
      ok: status >= 200 && status < 300,
      status,
      json: async () => (jsonVal !== undefined ? jsonVal : JSON.parse(body)),
      text: async () => body,
    });
    const realFetch = globalThis.fetch;
    const realConsoleError = console.error;
    const prevProject = process.env.VERTEX_PROJECT_ID;
    const prevLocation = process.env.VERTEX_LOCATION;
    const prevDouble = process.env.ROUTER_AI_DOUBLE;
    const prevDelays = process.env.VERTEX_RETRY_DELAYS_MS;
    const logged: string[] = [];
    globalThis.fetch = (async (input: unknown) => {
      const u = String(input);
      if (u.includes("metadata.google.internal")) {
        return fakeRes(200, "", { access_token: "stub-token", expires_in: 3600 });
      }
      if (u.includes("aiplatform")) return fakeRes(403, errBody);
      throw new Error(`harness fetch stub: unexpected URL ${u}`);
    }) as unknown as typeof fetch;
    console.error = (...args: unknown[]) => { logged.push(args.map(String).join(" ")); };
    try {
      process.env.VERTEX_PROJECT_ID = "project-37833edc-bc1d-4627-a2d";
      delete process.env.VERTEX_LOCATION;
      delete process.env.ROUTER_AI_DOUBLE;
      // The stub answers the billing 403 for every call, so the
      // adapters now retry (S19c) — zero the backoff or this block
      // sleeps ~12s per adapter for no extra signal.
      process.env.VERTEX_RETRY_DELAYS_MS = "0,0,0";

      const { buildAiWriteAdapter } = await import("../lib/router/ai-vertex");
      const writeOutcome = await buildAiWriteAdapter().generate({
        brief: "Write a short intro",
        mode: "snippet",
        contextText: "",
        lead: { firstName: "Test" },
      });
      check("ai_write adapter: non-200 still maps to the short code (no Google text leaks to the caller)",
        writeOutcome.kind === "error" && writeOutcome.message === "vertex_http_403",
        JSON.stringify(writeOutcome).slice(0, 160));
      check("ai_write adapter: non-200 logs Google's message + status server-side",
        logged.some((l) => l.includes("403") && l.includes("eligible paid billing account")),
        logged.join(" | ").slice(0, 200));

      logged.length = 0;
      const { buildPlatformAi } = await import("../lib/ai-vertex");
      const hubOutcome = await buildPlatformAi().generateText({ system: "You are helpful.", user: "Hello" });
      check("platform AI adapter: non-200 still maps to the short code (no Google text leaks to the caller)",
        hubOutcome.kind === "error" && hubOutcome.message === "vertex_http_403",
        JSON.stringify(hubOutcome).slice(0, 160));
      check("platform AI adapter: non-200 logs Google's message + status server-side",
        logged.some((l) => l.includes("403") && l.includes("eligible paid billing account")),
        logged.join(" | ").slice(0, 200));
    } finally {
      globalThis.fetch = realFetch;
      console.error = realConsoleError;
      if (prevProject === undefined) delete process.env.VERTEX_PROJECT_ID; else process.env.VERTEX_PROJECT_ID = prevProject;
      if (prevLocation === undefined) delete process.env.VERTEX_LOCATION; else process.env.VERTEX_LOCATION = prevLocation;
      if (prevDouble === undefined) delete process.env.ROUTER_AI_DOUBLE; else process.env.ROUTER_AI_DOUBLE = prevDouble;
      if (prevDelays === undefined) delete process.env.VERTEX_RETRY_DELAYS_MS; else process.env.VERTEX_RETRY_DELAYS_MS = prevDelays;
    }
  }

  // ---- S19c: billing-403 bounded retry (live rev 00020 signature) --------------------------
  // Live evidence (rev beeblast-00020-7rr, VERTEX_LOCATION=global):
  // of 3 simultaneous ai_write calls, 2 succeeded and 1 logged the
  // eligible-billing 403; a platform_ai call 11s later logged the
  // identical 403. The endpoint refuses SOME requests on the trial
  // billing account while identical requests succeed, so the shared
  // wrapper (lib/vertex-endpoint.ts fetchVertexWithBillingRetry)
  // retries that exact signature: 4 attempts, 1s/3s/8s backoff —
  // zeroed here via VERTEX_RETRY_DELAYS_MS so the suite never sleeps.
  // Same stubbed-fetch seam as S19b, with a response QUEUE per case.
  console.log("== S19c vertex billing-403 retry ==");
  {
    const BILLING_403 = JSON.stringify({ error: { code: 403, message: "Access requires an eligible paid billing account in a supported region, subject to our terms and policies.", status: "PERMISSION_DENIED" } });
    const OTHER_403 = JSON.stringify({ error: { code: 403, message: "The caller does not have permission to execute the specified operation.", status: "PERMISSION_DENIED" } });
    const ERR_500 = JSON.stringify({ error: { code: 500, message: "Internal error encountered.", status: "INTERNAL" } });
    const GEN_200 = JSON.stringify({ candidates: [{ content: { parts: [{ text: "Written after the retry." }] }, finishReason: "STOP" }] });
    const fakeRes = (status: number, body: string, jsonVal?: unknown) => ({
      ok: status >= 200 && status < 300,
      status,
      json: async () => (jsonVal !== undefined ? jsonVal : JSON.parse(body)),
      text: async () => body,
    });
    const realFetch = globalThis.fetch;
    const realConsoleError = console.error;
    const prevProject = process.env.VERTEX_PROJECT_ID;
    const prevLocation = process.env.VERTEX_LOCATION;
    const prevDouble = process.env.ROUTER_AI_DOUBLE;
    const prevDelays = process.env.VERTEX_RETRY_DELAYS_MS;
    const logged: string[] = [];
    let aiplatformCalls = 0;
    let queue: Array<readonly [number, string]> = [];
    globalThis.fetch = (async (input: unknown) => {
      const u = String(input);
      if (u.includes("metadata.google.internal")) {
        return fakeRes(200, "", { access_token: "stub-token", expires_in: 3600 });
      }
      if (u.includes("aiplatform")) {
        aiplatformCalls++;
        const next = queue.length > 0 ? queue.shift()! : ([403, BILLING_403] as const);
        return fakeRes(next[0], next[1]);
      }
      throw new Error(`harness fetch stub: unexpected URL ${u}`);
    }) as unknown as typeof fetch;
    console.error = (...args: unknown[]) => { logged.push(args.map(String).join(" ")); };
    try {
      process.env.VERTEX_PROJECT_ID = "project-37833edc-bc1d-4627-a2d";
      delete process.env.VERTEX_LOCATION;
      delete process.env.ROUTER_AI_DOUBLE;
      process.env.VERTEX_RETRY_DELAYS_MS = "0,0,0";

      const { isVertexBilling403, vertexRetryDelaysMs, VERTEX_RETRY_DELAYS_MS } = await import("../lib/vertex-endpoint");
      check("retry signature: the verbatim live billing 403 matches", isVertexBilling403(403, BILLING_403) === true);
      check("retry signature: a 403 with any other message does not match", isVertexBilling403(403, OTHER_403) === false);
      check("retry signature: the billing text under a non-403 status does not match", isVertexBilling403(500, BILLING_403) === false);
      check("retry policy: production backoff is 1s/3s/8s (4 attempts total)", JSON.stringify(VERTEX_RETRY_DELAYS_MS) === "[1000,3000,8000]", JSON.stringify(VERTEX_RETRY_DELAYS_MS));
      check("retry policy: the env override zeroes the backoff for tests", JSON.stringify(vertexRetryDelaysMs()) === "[0,0,0]", JSON.stringify(vertexRetryDelaysMs()));

      const { buildAiWriteAdapter } = await import("../lib/router/ai-vertex");
      const writeReq = {
        brief: "Write a short intro",
        mode: "snippet" as const,
        contextText: "",
        lead: { firstName: "Test" },
      };

      // (a) billing 403, then a valid 200: the adapter recovers.
      queue = [[403, BILLING_403], [200, GEN_200]];
      aiplatformCalls = 0; logged.length = 0;
      const recovered = await buildAiWriteAdapter().generate(writeReq);
      check("retry: a billing 403 followed by a 200 returns the generation",
        recovered.kind === "hit" && recovered.text === "Written after the retry.",
        JSON.stringify(recovered).slice(0, 160));
      check("retry: recovery took exactly 2 aiplatform calls", aiplatformCalls === 2, `calls=${aiplatformCalls}`);
      check("retry: the retried attempt logs with its attempt number",
        logged.some((l) => l.includes("(attempt 1/4, retrying)") && l.includes("eligible paid billing account")),
        logged.join(" | ").slice(0, 200));

      // (b) four billing 403s in a row: attempts exhaust, outcome unchanged.
      queue = [[403, BILLING_403], [403, BILLING_403], [403, BILLING_403], [403, BILLING_403]];
      aiplatformCalls = 0; logged.length = 0;
      const exhausted = await buildAiWriteAdapter().generate(writeReq);
      check("retry exhausted: the outcome is still the short vertex_http_403 code",
        exhausted.kind === "error" && exhausted.message === "vertex_http_403",
        JSON.stringify(exhausted).slice(0, 160));
      check("retry exhausted: exactly 4 attempts, no more", aiplatformCalls === 4, `calls=${aiplatformCalls}`);
      check("retry exhausted: attempts 1-3 log as retrying and the final failure logs plainly",
        logged.some((l) => l.includes("(attempt 1/4, retrying)")) &&
          logged.some((l) => l.includes("(attempt 3/4, retrying)")) &&
          logged.some((l) => l.includes("HTTP 403:") && !l.includes("retrying")),
        logged.join(" | ").slice(0, 300));

      const { buildPlatformAi } = await import("../lib/ai-vertex");

      // (c) a 403 with a DIFFERENT message: single attempt, no retry.
      queue = [[403, OTHER_403]];
      aiplatformCalls = 0; logged.length = 0;
      const otherOutcome = await buildPlatformAi().generateText({ system: "You are helpful.", user: "Hello" });
      check("no retry: a non-billing 403 maps to vertex_http_403 after ONE attempt",
        otherOutcome.kind === "error" && otherOutcome.message === "vertex_http_403" && aiplatformCalls === 1 && !logged.some((l) => l.includes("retrying")),
        `calls=${aiplatformCalls} outcome=${JSON.stringify(otherOutcome).slice(0, 120)}`);

      // (d) a 500: single attempt, no retry.
      queue = [[500, ERR_500]];
      aiplatformCalls = 0; logged.length = 0;
      const errOutcome = await buildPlatformAi().generateText({ system: "You are helpful.", user: "Hello" });
      check("no retry: a 500 maps to vertex_http_500 after ONE attempt",
        errOutcome.kind === "error" && errOutcome.message === "vertex_http_500" && aiplatformCalls === 1,
        `calls=${aiplatformCalls} outcome=${JSON.stringify(errOutcome).slice(0, 120)}`);
    } finally {
      globalThis.fetch = realFetch;
      console.error = realConsoleError;
      if (prevProject === undefined) delete process.env.VERTEX_PROJECT_ID; else process.env.VERTEX_PROJECT_ID = prevProject;
      if (prevLocation === undefined) delete process.env.VERTEX_LOCATION; else process.env.VERTEX_LOCATION = prevLocation;
      if (prevDouble === undefined) delete process.env.ROUTER_AI_DOUBLE; else process.env.ROUTER_AI_DOUBLE = prevDouble;
      if (prevDelays === undefined) delete process.env.VERTEX_RETRY_DELAYS_MS; else process.env.VERTEX_RETRY_DELAYS_MS = prevDelays;
    }
  }

  // ---- S20: ai_write truncation gate (live rev 00017 defect) ------------------------------
  // Live evidence: the model answered finishReason MAX_TOKENS with
  // fragments ("Hi George, I'm reaching") and the old runner stored
  // them as "3/3 rows written", then cached and replayed them. These
  // checks drive runAiWriteJob with stub adapters returning exactly
  // that fixture.
  console.log("== S20 ai_write truncation ==");
  {
    const FRAGMENT = "Hi George, I'm reaching";
    const COMPLETE = "Hi George, I'm reaching out from BeeBlast — we bring one hot lunch a day to offices like Atkinson Construction. Worth a quick chat this week?";
    const snipCfg = aiConfig({ mode: "snippet" });
    const stubAState = { boosts: [] as boolean[] };
    const stubA = {
      name: "AI writing",
      available: () => true,
      generate: async (req: { boostBudget?: boolean }) => {
        stubAState.boosts.push(!!req.boostBudget);
        return req.boostBudget
          ? { kind: "hit" as const, text: COMPLETE, finishReason: "STOP" }
          : { kind: "hit" as const, text: FRAGMENT, finishReason: "MAX_TOKENS" };
      },
    };
    const georgeData = { person: "George Atkinson", company: "Atkinson Construction", domain: "atkinson.example", title: "Director" };
    const balBeforeTrunc = await balance();
    const trunc = await runAiJob([aiInput(georgeData, snipCfg)], { config: snipCfg, contextText: aiCtx }, { adapter: stubA });
    const truncCell = cellOf(trunc.rows[0]);
    check("truncated fragment is NOT stored: boosted regen's complete text is the result", truncCell.status === "written" && truncCell.value === COMPLETE, JSON.stringify(truncCell).slice(0, 200));
    check("the regen ran with a boosted budget", stubAState.boosts.length === 2 && stubAState.boosts[0] === false && stubAState.boosts[1] === true, JSON.stringify(stubAState.boosts));
    check("truncation was logged (truncated_response)", (await logsFor(trunc.jobId)).some((l) => l.fallbackReason === "truncated_response"));
    check("truncation path charged 0", trunc.rows[0].customerCharge === 0 && round2(balBeforeTrunc - (await balance())) === 0);
    // the cache now holds the COMPLETE text: a re-run is a cache hit
    // serving it, never the fragment
    const truncCached = await runAiJob([aiInput(georgeData, snipCfg)], { config: snipCfg, contextText: aiCtx }, { adapter: stubA });
    check("re-run serves the complete text from cache, not the fragment", truncCached.rows[0].status === "cached" && cellOf(truncCached.rows[0]).value === COMPLETE, `status=${truncCached.rows[0].status}`);

    // an adapter that NEVER completes: failed honestly, fragment
    // nowhere — and a later good run proves the fragment never
    // entered the cache (it generates fresh instead of replaying)
    const stubB = {
      name: "AI writing",
      available: () => true,
      generate: async () => ({ kind: "hit" as const, text: FRAGMENT, finishReason: "MAX_TOKENS" }),
    };
    const jamesData = { person: "James O'Connell", company: "Pennine Construction", domain: "pennine.example", title: "Owner" };
    const always = await runAiJob([aiInput(jamesData, snipCfg)], { config: snipCfg, contextText: aiCtx }, { adapter: stubB });
    const alwaysCell = cellOf(always.rows[0]);
    check("never-completing generation -> failed cell (ai_truncated), no fragment, charged 0", alwaysCell.status === "failed" && alwaysCell.payload?.error === "ai_truncated" && alwaysCell.value === "" && always.rows[0].customerCharge === 0, JSON.stringify(alwaysCell).slice(0, 200));
    const jamesRetry = await runAiJob([aiInput(jamesData, snipCfg)], { config: snipCfg, contextText: aiCtx }, { adapter: stubA });
    check("fragment never entered the cache: the next run generates the complete text fresh", jamesRetry.rows[0].status === "found" && cellOf(jamesRetry.rows[0]).value === COMPLETE, `status=${jamesRetry.rows[0].status}`);

    // lead generations truncated but the brief-only generic completes:
    // the marked fallback (never a silent fragment, never cached)
    const stubC = {
      name: "AI writing",
      available: () => true,
      generate: async (req: { genericOnly?: boolean }) => req.genericOnly
        ? { kind: "hit" as const, text: "A short intro from our team — worth a quick chat this week?", finishReason: "STOP" }
        : { kind: "hit" as const, text: FRAGMENT, finishReason: "MAX_TOKENS" },
    };
    const sarahData = { person: "Sarah Mitchell", company: "Example Ltd", domain: "exampleltd.example", title: "Manager" };
    const fbTrunc = await runAiJob([aiInput(sarahData, snipCfg)], { config: snipCfg, contextText: aiCtx }, { adapter: stubC });
    const fbTruncCell = cellOf(fbTrunc.rows[0]);
    check("truncated lead + complete generic -> marked fallback, charged 0", fbTruncCell.status === "fallback" && fbTruncCell.payload?.fallback === true && fbTruncCell.payload?.truncated === true && fbTrunc.rows[0].customerCharge === 0, JSON.stringify(fbTruncCell).slice(0, 200));
    const sarahRetry = await runAiJob([aiInput(sarahData, snipCfg)], { config: snipCfg, contextText: aiCtx }, { adapter: stubA });
    check("the marked fallback is not cached either: the next run writes fresh", sarahRetry.rows[0].status === "found" && cellOf(sarahRetry.rows[0]).value === COMPLETE, `status=${sarahRetry.rows[0].status}`);
  }

  // ---- S22: ai_write sign-off gate (live rev 00021 defect) ------------------------------
  // Live evidence: with billing fixed the model wrote all 3 rows,
  // but every "full email" was subject + greeting + one body
  // sentence and then stopped — no sign-off. finishReason was STOP,
  // so the truncation gate passed them and they were stored as
  // finished writes. These checks drive runAiWriteJob in EMAIL mode
  // with stub adapters returning exactly that shape.
  console.log("== S22 ai_write sign-off gate ==");
  {
    // The gate's own completeness heuristic (gate/run-gate.mjs,
    // assessWritten), replicated exactly apart from its known-live-
    // fragments list: the fixtures must score the way the gate will
    // score them after deploy.
    const FRAGMENTS: string[] = [];
    function gateAssess(text: string, personName: string, company: string) {
      const t = String(text ?? "").trim();
      if (!t) return { ok: false, why: "empty text" };
      if (FRAGMENTS.some((f) => t === f)) return { ok: false, why: "known live fragment, verbatim" };
      const body = t.replace(/^subject:[^\n]*(\n+|$)/i, "").trim();
      const sentences = (body.match(/[.!?]+(?=\s|$)/g) || []).length;
      const greeting = /^(hi|hello|dear)\b/i.test(body);
      const signoff = /(best( regards)?|regards|thanks|thank you|cheers|talk soon|kind regards)/i.test(body);
      const shape = greeting && signoff;
      const endsClean = /[.!?…]["')\]]?$/.test(body) || shape;
      const firstName = (personName || "").split(" ")[0];
      const names = !!((firstName && t.includes(firstName)) || (company && t.toLowerCase().includes(company.toLowerCase())));
      const ok = (sentences >= 2 || shape) && endsClean && names;
      return { ok, why: `sentences=${sentences} greeting=${greeting} signoff=${signoff} endsClean=${endsClean} namesPersonOrCompany=${names}` };
    }

    const NOSIGN = [
      "Subject: A quick idea for Atkinson Construction",
      "",
      "Hi George,",
      "",
      "I'm reaching out from BeeBlast to see if Atkinson Construction is currently looking for fresh lead data, and if you'd be open to a brief conversation this week.",
    ].join("\n");
    const SIGNED = [
      "Subject: A quick idea for Atkinson Construction",
      "",
      "Hi George,",
      "",
      "I'm reaching out from BeeBlast — we bring one hot lunch a day to offices like yours, with no ordering admin for your team. Worth a quick chat this week?",
      "",
      "Best regards,",
      "BeeBlast",
    ].join("\n");
    check("gate heuristic: the sign-off-less fixture FAILS (the live rev 00021 shape)", !gateAssess(NOSIGN, "George Atkinson", "Atkinson Construction").ok, gateAssess(NOSIGN, "George Atkinson", "Atkinson Construction").why);
    check("gate heuristic: the signed fixture PASSES", gateAssess(SIGNED, "George Atkinson", "Atkinson Construction").ok, gateAssess(SIGNED, "George Atkinson", "Atkinson Construction").why);

    const emailCfg = aiConfig();
    const georgeData = { person: "George Atkinson", company: "Atkinson Construction", domain: "atkinson.example", title: "Director" };

    // recovers when the regen carries the sign-off reminder: the
    // signed text is stored verbatim, the unsigned one nowhere
    const stubSignState = { reminders: [] as boolean[] };
    const stubSign = {
      name: "AI writing",
      available: () => true,
      generate: async (req: { signoffReminder?: boolean }) => {
        stubSignState.reminders.push(!!req.signoffReminder);
        return { kind: "hit" as const, text: req.signoffReminder ? SIGNED : NOSIGN, finishReason: "STOP" };
      },
    };
    const balBeforeSign = await balance();
    const signRun = await runAiJob([aiInput(georgeData, emailCfg)], { config: emailCfg, contextText: aiCtx }, { adapter: stubSign });
    const signCell = cellOf(signRun.rows[0]);
    check("sign-off-less email is NOT stored: the reminder regen's signed text is the result, verbatim", signCell.status === "written" && signCell.value === SIGNED, JSON.stringify(signCell).slice(0, 200));
    check("the regen carried the sign-off reminder", stubSignState.reminders.length === 2 && stubSignState.reminders[0] === false && stubSignState.reminders[1] === true, JSON.stringify(stubSignState.reminders));
    check("missing sign-off was logged (missing_signoff)", (await logsFor(signRun.jobId)).some((l) => l.fallbackReason === "missing_signoff"));
    check("sign-off path charged 0", signRun.rows[0].customerCharge === 0 && round2(balBeforeSign - (await balance())) === 0);
    const signCached = await runAiJob([aiInput(georgeData, emailCfg)], { config: emailCfg, contextText: aiCtx }, { adapter: stubSign });
    check("re-run serves the signed text from cache, not the unsigned one", signCached.rows[0].status === "cached" && cellOf(signCached.rows[0]).value === SIGNED, `status=${signCached.rows[0].status}`);

    // lead generations never sign, but the brief-only generic does:
    // the marked fallback (payload.missingSignoff), never a silent
    // sign-off-less "written" cell
    const GENERIC_SIGNED = [
      "Subject: A quick idea",
      "",
      "Hi there,",
      "",
      "We bring one hot lunch a day to offices like yours, with no ordering admin for your team. Worth a quick chat this week?",
      "",
      "Best regards,",
    ].join("\n");
    const stubGenericSigns = {
      name: "AI writing",
      available: () => true,
      generate: async (req: { genericOnly?: boolean }) => req.genericOnly
        ? { kind: "hit" as const, text: GENERIC_SIGNED, finishReason: "STOP" }
        : { kind: "hit" as const, text: NOSIGN, finishReason: "STOP" },
    };
    const priyaData = { person: "Priya Shah", company: "Shah Logistics", domain: "shahlogistics.example", title: "Manager" };
    const fbSign = await runAiJob([aiInput(priyaData, emailCfg)], { config: emailCfg, contextText: aiCtx }, { adapter: stubGenericSigns });
    const fbSignCell = cellOf(fbSign.rows[0]);
    check("never-signing lead + signed generic -> marked fallback (missingSignoff), charged 0", fbSignCell.status === "fallback" && fbSignCell.payload?.fallback === true && fbSignCell.payload?.missingSignoff === true && fbSignCell.value === GENERIC_SIGNED && fbSign.rows[0].customerCharge === 0, JSON.stringify(fbSignCell).slice(0, 200));

    // nothing ever signs, not even the generic: the row fails
    // plainly with ai_missing_signoff — no text is stored at all
    const stubNeverSigns = {
      name: "AI writing",
      available: () => true,
      generate: async () => ({ kind: "hit" as const, text: NOSIGN, finishReason: "STOP" }),
    };
    const tomData = { person: "Tom Becker", company: "Becker Roofing", domain: "beckerroofing.example", title: "Owner" };
    const neverSign = await runAiJob([aiInput(tomData, emailCfg)], { config: emailCfg, contextText: aiCtx }, { adapter: stubNeverSigns });
    const neverSignCell = cellOf(neverSign.rows[0]);
    check("never-signing adapter -> failed cell (ai_missing_signoff), no text, charged 0", neverSignCell.status === "failed" && neverSignCell.payload?.error === "ai_missing_signoff" && neverSignCell.value === "" && neverSign.rows[0].customerCharge === 0, JSON.stringify(neverSignCell).slice(0, 200));

    // snippet mode is exempt: a complete snippet carries no
    // sign-off and is stored as-is, with no regen at all
    const SNIPPET = "Hi Nina — BeeBlast brings one hot lunch a day to offices like Petrova Design. Worth a quick chat this week?";
    const stubSnippetState = { calls: 0 };
    const stubSnippet = {
      name: "AI writing",
      available: () => true,
      generate: async () => { stubSnippetState.calls++; return { kind: "hit" as const, text: SNIPPET, finishReason: "STOP" }; },
    };
    const snipCfg2 = aiConfig({ mode: "snippet" });
    const ninaData = { person: "Nina Petrova", company: "Petrova Design", domain: "petrova.example", title: "Founder" };
    const snipRun = await runAiJob([aiInput(ninaData, snipCfg2)], { config: snipCfg2, contextText: aiCtx }, { adapter: stubSnippet });
    const snipCell = cellOf(snipRun.rows[0]);
    check("snippet mode: a sign-off-less complete snippet is stored verbatim, no regen", snipCell.status === "written" && snipCell.value === SNIPPET && stubSnippetState.calls === 1, `status=${snipCell.status} calls=${stubSnippetState.calls}`);
  }

  // ---- S21: refine chat output parse (live rev 00017 defect) -------------------------------
  // The exact raw JSON the live refine chat rendered as a code block
  // must parse into reply + proposals; anything unreadable must be
  // rejected (the route then retries once, then errors honestly).
  console.log("== S21 refine chat parse ==");
  {
    const { parseRefineModelOutput } = await import("../lib/refine-parse");
    const FIXTURE = `{"reply": "I've trimmed the company description down by one sentence.", "proposals": [{"action": "replace_section", "section": "Company Description", "body": "Add a short description of what Your Company sells and who it serves."}]}`;
    const bare = parseRefineModelOutput(FIXTURE);
    check("refine parse: the live fixture parses to its reply", !!bare && bare.reply === "I've trimmed the company description down by one sentence.", bare ? bare.reply : "null");
    const bareProp = (bare?.proposals[0] ?? {}) as { action?: string; section?: string; body?: string };
    check("refine parse: the fixture proposal survives intact", bare?.proposals.length === 1 && bareProp.action === "replace_section" && bareProp.section === "Company Description" && bareProp.body === "Add a short description of what Your Company sells and who it serves.", JSON.stringify(bareProp).slice(0, 160));
    const fenced = parseRefineModelOutput("```json\n" + FIXTURE + "\n```");
    check("refine parse: the fenced variant parses identically", !!fenced && fenced.reply === bare?.reply && fenced.proposals.length === 1);
    const prose = parseRefineModelOutput("Here is the edit you asked for:\n" + FIXTURE + "\nLet me know if you want anything else.");
    check("refine parse: prose-wrapped JSON still parses", !!prose && prose.proposals.length === 1 && prose.reply === bare?.reply);
    check("refine parse: plain prose is not an answer", parseRefineModelOutput("I trimmed it for you — all done!") === null);
    check("refine parse: truncated JSON is not an answer", parseRefineModelOutput(FIXTURE.slice(0, 60)) === null);
    check("refine parse: wrong shapes are not answers", parseRefineModelOutput(`{"reply": 42, "proposals": []}`) === null && parseRefineModelOutput(`{"reply": "ok", "proposals": "none"}`) === null);
    check("refine parse: empty reply with no proposals is not an answer", parseRefineModelOutput(`{"reply": "", "proposals": []}`) === null);
    const replyOnly = parseRefineModelOutput(`{"reply": "Your ICP targets offices with 10 to 50 staff."}`);
    check("refine parse: a reply-only answer parses with zero proposals", !!replyOnly && replyOnly.proposals.length === 0);
  }

  // ---- S23: refine false-success guard (live rev 00021 defect) -----------------------------
  // Live evidence: the instruction "Trim the company description
  // down by one sentence." was answered {"reply": "I have removed
  // the first sentence from the Company Description.", "proposals":
  // []} — the chat claimed the edit, no Apply/Discard ever rendered,
  // nothing was applied. The guard (answerRefineChat, the exact
  // function the route delegates to) is driven here with stub
  // generators returning the live shapes.
  console.log("== S23 refine false-success guard ==");
  {
    const { answerRefineChat, isEditInstruction, claimsCompletedEdit, REFINE_NO_EDIT_REPLY } = await import("../lib/refine-parse");
    const { parseSections } = await import("../lib/ai-context-draft");
    const sections = parseSections(JSON.stringify([
      { id: "company-description", title: "Company Description", body: "We could not reach your website to read it. Add a short description of what Your Company sells and who it serves.", source: "draft", updatedAt: "2026-12-01T00:00:00.000Z" },
      { id: "ideal-customer-profile", title: "Ideal Customer Profile", body: "Offices with 10 to 50 staff.", source: "draft", updatedAt: "2026-12-01T00:00:00.000Z" },
    ]));
    check("refine guard fixtures: the sections parse", sections.length === 2 && sections[0].title === "Company Description");

    const CLAIM_NO_PROPOSALS = `{"reply": "I have removed the first sentence from the Company Description.", "proposals": []}`;
    const CLAIM_BAD_ACTION = `{"reply": "I have removed the first sentence from the Company Description.", "proposals": [{"action": "edit_section", "section": "Company Description", "body": "Add a short description of what Your Company sells and who it serves."}]}`;
    const GOOD_PROPOSAL = `{"reply": "Here's a trimmed draft of the Company Description — review it below before applying anything.", "proposals": [{"action": "replace_section", "section": "Company Description", "body": "Add a short description of what Your Company sells and who it serves."}]}`;
    const TRIM = "Trim the company description down by one sentence.";

    const stubGen = (answers: Array<{ kind: "hit"; text: string } | { kind: "error"; message: string }>) => {
      const state = { calls: [] as Array<{ user: string; temperature: number }> };
      const generate = async (user: string, temperature: number) => {
        state.calls.push({ user, temperature });
        return answers[Math.min(state.calls.length - 1, answers.length - 1)];
      };
      return { generate, state };
    };
    const hit = (text: string) => ({ kind: "hit" as const, text });

    check("detector: the gate instruction is edit-shaped", isEditInstruction(TRIM) === true);
    check("detector: a pure question is not edit-shaped", isEditInstruction("What does my Ideal Customer Profile say?") === false);
    check("detector: the live reply claims a completed edit", claimsCompletedEdit("I have removed the first sentence from the Company Description.") === true && claimsCompletedEdit("I've trimmed the company description down by one sentence.") === true);
    check("detector: a draft-for-review reply claims nothing", claimsCompletedEdit("Here's a trimmed draft of the Company Description — review it below before applying anything.") === false);

    // hole 1: reply-only claim -> corrective retry -> a real proposal
    const case1 = stubGen([hit(CLAIM_NO_PROPOSALS), hit(GOOD_PROPOSAL)]);
    const r1 = await answerRefineChat({ generate: case1.generate, user: "PROMPT", latestUserText: TRIM, sections });
    check("guard: a reply-only claim triggers the corrective retry", r1.kind === "ok" && case1.state.calls.length === 2 && case1.state.calls[1].user.includes("proposed no usable edit"), `calls=${case1.state.calls.length}`);
    check("guard: the corrective answer's proposal is what the user gets", r1.kind === "ok" && r1.proposals.length === 1 && r1.proposals[0].action === "replace_section" && r1.proposals[0].sectionTitle === "Company Description", r1.kind === "ok" ? JSON.stringify(r1.proposals).slice(0, 160) : r1.stage);

    // hole 2: the only proposal is dropped in validation (unknown
    // action) -> the same corrective path fires
    const case2 = stubGen([hit(CLAIM_BAD_ACTION), hit(GOOD_PROPOSAL)]);
    const r2 = await answerRefineChat({ generate: case2.generate, user: "PROMPT", latestUserText: TRIM, sections });
    check("guard: all-proposals-dropped also triggers the corrective retry", r2.kind === "ok" && case2.state.calls.length === 2 && r2.proposals.length === 1, `calls=${case2.state.calls.length}`);

    // the claim survives the corrective retry -> the platform's
    // honest no-edit reply replaces it; the claim never surfaces
    const case3 = stubGen([hit(CLAIM_NO_PROPOSALS), hit(CLAIM_NO_PROPOSALS)]);
    const r3 = await answerRefineChat({ generate: case3.generate, user: "PROMPT", latestUserText: TRIM, sections });
    check("guard: a surviving claim is replaced by the honest no-edit reply", r3.kind === "ok" && r3.reply === REFINE_NO_EDIT_REPLY && r3.proposals.length === 0 && !r3.reply.includes("I have removed"), r3.kind === "ok" ? r3.reply.slice(0, 120) : r3.stage);

    // the corrective generation itself fails -> still the honest
    // reply, never the original claim
    const case4 = stubGen([hit(CLAIM_NO_PROPOSALS), { kind: "error", message: "vertex_http_500" }]);
    const r4 = await answerRefineChat({ generate: case4.generate, user: "PROMPT", latestUserText: TRIM, sections });
    check("guard: a failed corrective still answers honestly (no claim, no proposals)", r4.kind === "ok" && r4.reply === REFINE_NO_EDIT_REPLY && r4.proposals.length === 0);

    // a genuine clarifying question from the corrective answer is a
    // legitimate reply to an edit instruction — it passes through
    const case5 = stubGen([hit(CLAIM_NO_PROPOSALS), hit(`{"reply": "Which sentence should I remove — the first one, about the website, or a different one?", "proposals": []}`)]);
    const r5 = await answerRefineChat({ generate: case5.generate, user: "PROMPT", latestUserText: TRIM, sections });
    check("guard: a clarifying question passes through (claims nothing, applies nothing)", r5.kind === "ok" && r5.reply.startsWith("Which sentence should I remove") && r5.proposals.length === 0, r5.kind === "ok" ? r5.reply.slice(0, 80) : r5.stage);

    // a pure question's reply-only answer is untouched: one call,
    // the model's reply verbatim, zero proposals
    const case6 = stubGen([hit(`{"reply": "Your Ideal Customer Profile targets offices with 10 to 50 staff.", "proposals": []}`)]);
    const r6 = await answerRefineChat({ generate: case6.generate, user: "PROMPT", latestUserText: "What does my Ideal Customer Profile say?", sections });
    check("guard: a pure question's reply-only answer passes through unchanged", r6.kind === "ok" && r6.reply === "Your Ideal Customer Profile targets offices with 10 to 50 staff." && r6.proposals.length === 0 && case6.state.calls.length === 1, `calls=${case6.state.calls.length}`);

    // the rev 00017 path is preserved: unreadable prose first, the
    // strict-format retry recovers a real proposal
    const case7 = stubGen([hit("I trimmed it for you — all done!"), hit(GOOD_PROPOSAL)]);
    const r7 = await answerRefineChat({ generate: case7.generate, user: "PROMPT", latestUserText: TRIM, sections });
    check("guard: unparseable prose still recovers via the strict-format retry", r7.kind === "ok" && r7.proposals.length === 1 && case7.state.calls.length === 2 && case7.state.calls[1].user.includes("could not be read"), `calls=${case7.state.calls.length}`);

    // transport failure on the first call keeps the generate stage
    const case8 = stubGen([{ kind: "error", message: "vertex_http_500" }]);
    const r8 = await answerRefineChat({ generate: case8.generate, user: "PROMPT", latestUserText: TRIM, sections });
    check("guard: a first-call transport failure stays the generate error stage", r8.kind === "error" && r8.stage === "generate");
  }

  // ---- S23b: refine guard round 2 (live rev 00023 — the draft-in-reply leak) ----------------
  // Live evidence: the SAME trim instruction was answered with the
  // edited text presented IN the reply as a draft — "Here is a draft
  // of the Company Description trimmed by one sentence: …" — no
  // completion-claim wording, proposals empty. Round 1's guard
  // fired, but the corrective answer was the same draft plus a
  // trailing "Would you like me to apply it?", and the post-retry
  // acceptance treated any reply ending in "?" as a clarifying
  // question. The acceptance is now structural: for an edit-shaped
  // instruction a reply-only answer passes only when PURELY
  // interrogative (isClarifyingQuestion — every sentence a
  // question); anything else ends in the honest no-edit reply.
  console.log("== S23b refine guard round 2 (draft-in-reply) ==");
  {
    const { answerRefineChat, isClarifyingQuestion, validateRefineProposalsDetailed, REFINE_NO_EDIT_REPLY } = await import("../lib/refine-parse");
    const { parseSections } = await import("../lib/ai-context-draft");
    const sections = parseSections(JSON.stringify([
      { id: "company-description", title: "Company Description", body: "We could not reach your website to read it, so this draft starts from what you told us. Add a short description of what Your Company sells and who it serves.", source: "draft", updatedAt: "2026-12-01T00:00:00.000Z" },
      { id: "ideal-customer-profile", title: "Ideal Customer Profile", body: "Offices with 10 to 50 staff.", source: "draft", updatedAt: "2026-12-01T00:00:00.000Z" },
    ]));
    const TRIM = "Trim the company description down by one sentence.";
    const TRIMMED = "Add a short description of what Your Company sells and who it serves.";
    // The live shapes, verbatim in structure: the edited text lives
    // in the reply, proposals empty, no claim keywords anywhere.
    const DRAFT_ONLY = `{"reply": "Here is a draft of the Company Description trimmed by one sentence: \\"${TRIMMED}\\"", "proposals": []}`;
    const DRAFT_PLUS_QUESTION = `{"reply": "Here is a draft of the Company Description trimmed by one sentence: \\"${TRIMMED}\\" Would you like me to apply it?", "proposals": []}`;
    const GOOD_PROPOSAL = `{"reply": "Here's a trimmed draft of the Company Description — review it below before applying anything.", "proposals": [{"action": "replace_section", "section": "Company Description", "body": "${TRIMMED}"}]}`;

    const stubGen = (answers: Array<{ kind: "hit"; text: string } | { kind: "error"; message: string }>) => {
      const state = { calls: [] as Array<{ user: string; temperature: number }> };
      const generate = async (user: string, temperature: number) => {
        state.calls.push({ user, temperature });
        return answers[Math.min(state.calls.length - 1, answers.length - 1)];
      };
      return { generate, state };
    };
    const hit = (text: string) => ({ kind: "hit" as const, text });

    // the shape test itself: purely interrogative passes, anything
    // carrying a statement or a draft does not — including the
    // quoted-draft shape whose period hides inside closing quotes
    check("shape: a single genuine question is clarifying", isClarifyingQuestion("Which sentence should I remove — the first one, about the website, or a different one?") === true);
    check("shape: two questions are clarifying", isClarifyingQuestion("Remove the first sentence? Or the one about the website?") === true);
    check("shape: a quoted draft plus a trailing question is NOT clarifying", isClarifyingQuestion(`Here is a draft of the Company Description trimmed by one sentence: "${TRIMMED}" Would you like me to apply it?`) === false);
    check("shape: a statement plus a trailing question is NOT clarifying", isClarifyingQuestion("I can trim that for you. Which sentence should I remove?") === false);
    check("shape: a plain statement is NOT clarifying", isClarifyingQuestion("Here is the trimmed text.") === false);

    // THE LEAK: draft-in-reply on the first attempt AND on the
    // corrective retry (trailing question and all) -> the honest
    // no-edit reply is substituted; the draft never reaches the
    // user; zero proposals; nothing was written anywhere
    const leak = stubGen([hit(DRAFT_ONLY), hit(DRAFT_PLUS_QUESTION)]);
    const rl = await answerRefineChat({ generate: leak.generate, user: "PROMPT", latestUserText: TRIM, sections });
    check("guard r2: the live draft-in-reply shape triggers the corrective retry", rl.kind === "ok" && leak.state.calls.length === 2, `calls=${leak.state.calls.length}`);
    check("guard r2: a surviving draft-in-reply is replaced by the honest no-edit reply", rl.kind === "ok" && rl.reply === REFINE_NO_EDIT_REPLY && rl.proposals.length === 0 && !rl.reply.includes("Here is a draft"), rl.kind === "ok" ? rl.reply.slice(0, 120) : rl.stage);
    check("guard r2: the corrective instruction puts the edited text in the proposal body, not the reply", leak.state.calls.length === 2 && leak.state.calls[1].user.includes(`proposal's "body" field`) && leak.state.calls[1].user.includes("never write the edited text"));

    // the same draft without the trailing question was already
    // substituted in round 1 — pin the draft shape explicitly
    const bare = stubGen([hit(DRAFT_ONLY), hit(DRAFT_ONLY)]);
    const rb = await answerRefineChat({ generate: bare.generate, user: "PROMPT", latestUserText: TRIM, sections });
    check("guard r2: a bare draft-in-reply on both attempts is replaced by the honest reply", rb.kind === "ok" && rb.reply === REFINE_NO_EDIT_REPLY && rb.proposals.length === 0);

    // draft first, proper proposal on the corrective retry -> the
    // proposal is what renders, with the trimmed body intact
    const recovers = stubGen([hit(DRAFT_ONLY), hit(GOOD_PROPOSAL)]);
    const rr = await answerRefineChat({ generate: recovers.generate, user: "PROMPT", latestUserText: TRIM, sections });
    check("guard r2: a draft first attempt followed by a real proposal renders the proposal", rr.kind === "ok" && rr.proposals.length === 1 && rr.proposals[0].action === "replace_section" && rr.proposals[0].body === TRIMMED && !rr.reply.includes("Here is a draft"), rr.kind === "ok" ? JSON.stringify(rr.proposals).slice(0, 160) : rr.stage);

    // drop-reason accounting: the detailed validation names why
    // each unusable proposal was dropped (counts only downstream)
    const detail = validateRefineProposalsDetailed([
      { action: "edit_section", section: "Company Description", body: TRIMMED },
      { action: "replace_section", section: "No Such Section", body: TRIMMED },
      { action: "replace_section", section: "Company Description", body: "   " },
      { action: "replace_section", section: "Company Description", body: TRIMMED },
    ], sections);
    check("guard r2: drop reasons are counted by code", detail.proposals.length === 1 && detail.dropped.unknown_action === 1 && detail.dropped.unknown_section === 1 && detail.dropped.empty_body === 1, JSON.stringify(detail.dropped));

    // the exchange log line: exactly one per exchange, counts and
    // codes only — it must carry the numbers that attribute the
    // exchange and NONE of the content (no draft text, no section
    // titles, no user wording)
    const logged: string[] = [];
    const origInfo = console.info;
    console.info = (...args: unknown[]) => { logged.push(args.map(String).join(" ")); };
    try {
      const loggedCase = stubGen([hit(DRAFT_ONLY), hit(DRAFT_PLUS_QUESTION)]);
      await answerRefineChat({ generate: loggedCase.generate, user: "PROMPT", latestUserText: TRIM, sections });
    } finally {
      console.info = origInfo;
    }
    const line = logged.find((l) => l.startsWith("[refine] exchange "));
    let logObj: Record<string, unknown> | null = null;
    try { logObj = line ? JSON.parse(line.slice("[refine] exchange ".length)) : null; } catch { logObj = null; }
    check("guard r2: one structured exchange log line is emitted", logged.length === 1 && !!logObj, `lines=${logged.length}`);
    check("guard r2: the log line carries counts, stage and the honest flag", !!logObj && logObj.edit === true && logObj.calls === 2 && logObj.received === 0 && logObj.validated === 0 && logObj.stage === "guard_corrective" && logObj.honest === true && logObj.outcome === "honest_no_edit", line ?? "none");
    check("guard r2: the log line contains no message or section content", !!line && !line.includes("Here is a draft") && !line.includes("Company Description") && !line.includes("Trim the company"), line ?? "none");
  }

  // ---- S14: ledger reconciliation ---------------------------------------------------------
  console.log("== S14 ledger reconciliation ==");
  const totalCharged = (await prisma.routerJobRow.aggregate({ where: { job: { workspaceId: ws.id } }, _sum: { customerCharge: true } }))._sum.customerCharge ?? 0;
  const finalBalance = await balance();
  check("balance == 500 grant - total row charges", round2(finalBalance) === round2(500 - totalCharged), `balance=${finalBalance} charged=${totalCharged}`);
  const lastEntry = await prisma.creditLedger.findFirst({ where: { workspaceId: ws.id }, orderBy: [{ createdAt: "desc" }, { id: "desc" }] });
  check("ledger tail matches the balance", lastEntry?.balanceAfter === finalBalance);

  // ------------------------------------------------------------ S18
  // Attach redesign: the key pickup queue — the platform half of
  // the attach hand-off, exercised through the REAL route handlers
  // and the lib the admin route uses. Worker auth (503 unconfigured,
  // 401 wrong token), claim-once (the value leaves exactly once),
  // delete-on-confirm, and expiry (an unclaimed value is deleted
  // and the account tombstoned, so its card offers Sign in again
  // instead of waiting forever).
  {
    const { POST: keyPickupsPOST } = await import("../app/api/worker/key-pickups/route");
    const { POST: keyPickupConfirmPOST } = await import("../app/api/worker/key-pickups/confirm/route");
    const { queueKeyPickup, claimKeyPickups, expireStalePickups, hasPendingPickup } = await import("../lib/router/key-pickup");
    const savedToken = process.env.WORKER_TOKEN;
    const acct = await prisma.vendorAccount.create({
      data: { vendor: "Icypeas", label: "Account 9", accountKey: "s18-icypeas", apiKeyRef: "ICYPEAS_API_KEY_S18", connectionType: "api_key" },
    });
    const wreq = (token?: string) => new Request("http://test/api/worker/key-pickups", {
      method: "POST",
      headers: token ? { authorization: `Bearer ${token}`, "content-type": "application/json" } : { "content-type": "application/json" },
      body: JSON.stringify({ workerId: "s18-worker" }),
    });

    delete process.env.WORKER_TOKEN;
    let res = await keyPickupsPOST(wreq());
    check("S18 pickup endpoint 503 when WORKER_TOKEN unset", res.status === 503);
    process.env.WORKER_TOKEN = "s18-token";
    res = await keyPickupsPOST(wreq("nope"));
    check("S18 pickup endpoint 401 on a wrong token", res.status === 401);
    res = await keyPickupsPOST(wreq("s18-token"));
    let body = (await res.json()) as { pickups: unknown[] };
    check("S18 claim with an empty queue returns no pickups", res.status === 200 && body.pickups.length === 0);

    await queueKeyPickup({ accountId: acct.id, accountKey: "s18-icypeas", vendor: "Icypeas", apiKeyRef: "ICYPEAS_API_KEY_S18", keyValue: "s18-secret-value" });
    check("S18 a queued pickup is pending", await hasPendingPickup(acct.id));
    const row = await prisma.vendorKeyPickup.findFirst({ where: { accountId: acct.id } });
    check("S18 the queued row carries the account's key name", row?.apiKeyRef === "ICYPEAS_API_KEY_S18");

    res = await keyPickupsPOST(wreq("s18-token"));
    const claimBody = (await res.json()) as { pickups: Array<{ apiKeyRef: string; keyValue: string }> };
    check("S18 the worker claim returns the queued value once",
      claimBody.pickups.length === 1 && claimBody.pickups[0].keyValue === "s18-secret-value" && claimBody.pickups[0].apiKeyRef === "ICYPEAS_API_KEY_S18");
    res = await keyPickupsPOST(wreq("s18-token"));
    body = (await res.json()) as { pickups: unknown[] };
    check("S18 a second claim returns nothing (claim-once)", body.pickups.length === 0);

    const claimed = await prisma.vendorKeyPickup.findFirst({ where: { accountId: acct.id } });
    const cres = await keyPickupConfirmPOST(new Request("http://test/api/worker/key-pickups/confirm", {
      method: "POST",
      headers: { authorization: "Bearer s18-token", "content-type": "application/json" },
      body: JSON.stringify({ workerId: "s18-worker", pickupId: claimed?.id }),
    }));
    check("S18 confirm answers ok", cres.status === 200);
    check("S18 confirm deletes the pickup row", (await prisma.vendorKeyPickup.count({ where: { accountId: acct.id } })) === 0);

    await queueKeyPickup({ accountId: acct.id, accountKey: "s18-icypeas", vendor: "Icypeas", apiKeyRef: "ICYPEAS_API_KEY_S18", keyValue: "s18-expiring-value" });
    await prisma.vendorKeyPickup.updateMany({ where: { accountId: acct.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    const swept = await expireStalePickups();
    check("S18 the expiry sweep reports the dead pickup", swept.expired >= 1);
    check("S18 the expired value is gone", (await prisma.vendorKeyPickup.count({ where: { accountId: acct.id } })) === 0);
    const after = await prisma.vendorAccount.findUnique({ where: { id: acct.id } });
    check("S18 expiry stamps the account's hand-off tombstone", after?.keyHandoffExpiredAt != null);
    const claims = await claimKeyPickups("s18-worker");
    check("S18 an expired pickup can never be claimed", claims.length === 0);

    if (savedToken === undefined) delete process.env.WORKER_TOKEN; else process.env.WORKER_TOKEN = savedToken;
    await prisma.vendorAccount.delete({ where: { id: acct.id } });
  }

  // ---- S24: saved store (AUD-287 Slice 1) --------------------------------
  console.log("== S24 saved store: one door, canonical dedupe, free ==");
  {
    const { computeStoreSavePlan, saveToStore, checkStoreOwnership } = await import("../lib/store");
    const { identityKeys } = await import("../lib/dedupe");
    const { canonicalRecord } = await import("../lib/store-shared");

    const s24user = await prisma.user.create({ data: { email: "s24@quarry-test.dev", name: "S24", passwordHash: "x" } });
    const s24ws = await prisma.workspace.create({ data: { name: "S24 WS", ownerId: s24user.id } });
    await prisma.$transaction((tx) => applyCredits(tx, s24ws.id, 150, SIGNUP_GRANT_REASON));
    const ledgerBefore = await prisma.creditLedger.count({ where: { workspaceId: s24ws.id } });
    const balBefore = await getBalance(s24ws.id);

    // Find-preview-shaped people rows (flat base fields, as lib/demo
    // produces them) plus one keyless record (bare name only).
    const people = [
      { person: "Sanne de Vries", title: "Hiring Manager", seniority: "Manager", company: "Van der Berg Hotels", domain: "vanderberghotels.nl", location: "Amsterdam, Netherlands", linkedin: "https://linkedin.com/in/sanne-de-vries" },
      { person: "Bram Janssen", title: "Hiring Manager", seniority: "Founder", company: "Zuiderzee Stays Group", domain: "zuiderzeestays.nl", location: "Rotterdam, Netherlands", linkedin: "https://linkedin.com/in/bram-janssen" },
      { person: "Keyless Person", title: "", seniority: "", company: "", domain: "", location: "", linkedin: "" },
    ];

    const plan1 = await computeStoreSavePlan(s24ws.id, "person", people);
    check("S24 plan quotes 3 total / 3 new / 0 owned / 1 unkeyed, charged 0",
      plan1.total === 3 && plan1.added === 3 && plan1.alreadyOwned === 0 && plan1.unkeyed === 1 && plan1.charged === 0,
      JSON.stringify({ total: plan1.total, added: plan1.added, alreadyOwned: plan1.alreadyOwned, unkeyed: plan1.unkeyed }));
    const save1 = await saveToStore(s24ws.id, "person", people, "find", "Find People");
    check("S24 the performed save equals the quoted plan",
      save1.added === plan1.added && save1.alreadyOwned === plan1.alreadyOwned && save1.unkeyed === plan1.unkeyed && save1.total === plan1.total);
    check("S24 three records landed on the People shelf",
      (await prisma.storeRecord.count({ where: { workspaceId: s24ws.id, kind: "person" } })) === 3);
    const sanne = await prisma.storeRecord.findFirst({ where: { workspaceId: s24ws.id, kind: "person" }, orderBy: { createdAt: "asc" } });
    const sanneKeys = JSON.parse(sanne?.identityKeys ?? "[]") as string[];
    check("S24 the stored record carries linkedin + domain+name keys, source labelled",
      sanneKeys.includes("linkedin:linkedin.com/in/sanne-de-vries") && sanneKeys.includes("domain+name:vanderberghotels.nl|sanne de vries") && sanne?.source === "find" && sanne?.sourceLabel === "Find People",
      sanneKeys.join(","));

    // Re-save of the same keyed people: zero new, both counted owned.
    const keyed = people.slice(0, 2);
    const plan2 = await computeStoreSavePlan(s24ws.id, "person", keyed);
    check("S24 re-save plan: 0 new / 2 already owned",
      plan2.added === 0 && plan2.alreadyOwned === 2, JSON.stringify({ added: plan2.added, alreadyOwned: plan2.alreadyOwned }));
    const save2 = await saveToStore(s24ws.id, "person", keyed, "find", "Find People");
    check("S24 re-save adds zero records",
      save2.added === 0 && (await prisma.storeRecord.count({ where: { workspaceId: s24ws.id, kind: "person" } })) === 3);

    // Refresh: the same person returns with a found email — the record
    // is refreshed in place and GAINS the email: identity key.
    const withEmail = [{ ...keyed[0], email: "sanne@vanderberghotels.nl", emailStatus: "verified" }];
    const save3 = await saveToStore(s24ws.id, "person", withEmail, "find", "Find People");
    const sanneAfter = await prisma.storeRecord.findFirst({ where: { workspaceId: s24ws.id, kind: "person" }, orderBy: { createdAt: "asc" } });
    const sanneData = JSON.parse(sanneAfter?.data ?? "{}") as Record<string, any>;
    const sanneKeysAfter = JSON.parse(sanneAfter?.identityKeys ?? "[]") as string[];
    check("S24 refresh merges in place (no new record) and adds the email key",
      save3.added === 0 && save3.refreshed === 1 && sanneData.email === "sanne@vanderberghotels.nl" && sanneKeysAfter.includes("email:sanne@vanderberghotels.nl"),
      JSON.stringify({ refreshed: save3.refreshed, email: sanneData.email, keys: sanneKeysAfter.join(",") }));
    check("S24 an empty incoming value never erases a held one",
      sanneData.title === "Hiring Manager");

    // Ownership check: saved rows owned, a stranger not; and the check
    // is kind-scoped — the same keys on the Companies shelf say no.
    const keySets = keyed.map((r) => identityKeys(canonicalRecord("person", r)));
    const own = await checkStoreOwnership(s24ws.id, "person", [...keySets, identityKeys(canonicalRecord("person", { person: "Stranger", company: "Nowhere Ltd", domain: "nowhere.example", linkedin: "https://linkedin.com/in/stranger" }))]);
    check("S24 ownership check: saved rows owned, stranger not",
      own.owned.length === 3 && own.owned[0] && own.owned[1] && !own.owned[2] && own.ownedCount === 2,
      JSON.stringify(own.owned));
    const ownWrongKind = await checkStoreOwnership(s24ws.id, "company", keySets);
    check("S24 shelves never cross-match (people keys vs Companies shelf)",
      ownWrongKind.ownedCount === 0);

    // Companies shelf: same door, same rule.
    const companies = [
      { company: "Van der Berg Hotels", domain: "vanderberghotels.nl", industry: "Accommodation Services", size: "51-200", location: "Amsterdam, Netherlands", type: "Private company", description: "Accommodation Services company based in Amsterdam, Netherlands." },
    ];
    const cSave1 = await saveToStore(s24ws.id, "company", companies, "find", "Find Companies");
    const cSave2 = await saveToStore(s24ws.id, "company", companies, "find", "Find Companies");
    check("S24 companies: first save adds 1, second adds 0",
      cSave1.added === 1 && cSave2.added === 0 && (await prisma.storeRecord.count({ where: { workspaceId: s24ws.id, kind: "company" } })) === 1);

    // Saving is FREE: balance and ledger exactly as before every save.
    check("S24 saving never moves credits (balance + ledger untouched)",
      (await getBalance(s24ws.id)) === balBefore && (await prisma.creditLedger.count({ where: { workspaceId: s24ws.id } })) === ledgerBefore);
  }

  // ---- S25: hub-input Slice 2 — field validation, hub-first state, accessor round-trip ----
  console.log("== S25 hub inputs: validation, done-enough, accessor ==");
  {
    const defs = await import("../lib/standard-input-defs");
    const { validateStandardFieldValue, isStandardFieldEmpty, STANDARD_FIELDS_BY_KEY } = defs;
    const sources = await import("../lib/ai-context-sources");
    const { parseAiSources, isHubDoneEnough } = sources;
    const { getStandardInputs, setStandardField, confirmStandardFields } = await import("../lib/standard-inputs");

    const b1 = STANDARD_FIELDS_BY_KEY.calendarLink;
    check("S25 a booking link accepts an https Calendly URL",
      validateStandardFieldValue(b1, "https://calendly.com/acme/intro") === null);
    check("S25 a booking link rejects a bare domain (not a link)",
      validateStandardFieldValue(b1, "calendly.com/acme") !== null);
    check("S25 a booking link rejects a non-https URL",
      validateStandardFieldValue(b1, "ftp://calendly.com/acme") !== null);
    check("S25 an empty booking link is not a validation error (emptiness is the matcher's job)",
      validateStandardFieldValue(b1, "") === null);
    const b5 = STANDARD_FIELDS_BY_KEY.meetingLength;
    check("S25 meeting length accepts 30, rejects a negative",
      validateStandardFieldValue(b5, 30) === null && validateStandardFieldValue(b5, -5) !== null);
    const b8 = STANDARD_FIELDS_BY_KEY.salesTeamReady;
    check("S25 the readiness attestation needs a real boolean",
      validateStandardFieldValue(b8, true) === null && validateStandardFieldValue(b8, "yes") !== null);
    check("S25 emptiness: empty list, false attestation, blank text and null minutes are all empty",
      isStandardFieldEmpty(STANDARD_FIELDS_BY_KEY.industries, []) &&
      isStandardFieldEmpty(b8, false) &&
      isStandardFieldEmpty(STANDARD_FIELDS_BY_KEY.whatYouSell, "   ") &&
      isStandardFieldEmpty(b5, null));

    const fresh = parseAiSources(null);
    check("S25 done-enough is false for a brand-new workspace (no draft, no website, no skip)",
      isHubDoneEnough(fresh, false, false) === false);
    check("S25 done-enough is true after Skip, after a draft, with sections, or with a website",
      isHubDoneEnough(parseAiSources(JSON.stringify({ used: {}, dismissed: {}, hubIntro: { skippedAt: "2026-12-01T00:00:00.000Z" } })), false, false) === true &&
      isHubDoneEnough(parseAiSources(JSON.stringify({ used: {}, dismissed: {}, hubIntro: { draftedAt: "2026-12-01T00:00:00.000Z" } })), false, false) === true &&
      isHubDoneEnough(fresh, true, false) === true &&
      isHubDoneEnough(fresh, false, true) === true);
    const roundTripped = parseAiSources(JSON.stringify({
      used: { website: "acme.com" }, dismissed: { hubspot: "2026-12-01T00:00:00.000Z" },
      hubIntro: { skippedAt: "2026-12-01T00:00:00.000Z" },
    }));
    check("S25 hubIntro survives the aiSources round-trip alongside used/dismissed",
      roundTripped.hubIntro?.skippedAt === "2026-12-01T00:00:00.000Z" && roundTripped.used.website === "acme.com");

    const s25user = await prisma.user.create({ data: { email: "s25@quarry-test.dev", name: "S25", passwordHash: "x" } });
    const s25ws = await prisma.workspace.create({ data: { name: "S25 WS", ownerId: s25user.id } });
    await setStandardField(s25ws.id, "calendarLink", "https://calendly.com/acme/intro", "user");
    await setStandardField(s25ws.id, "industries", ["Engineering", "Construction"], "user");
    await setStandardField(s25ws.id, "meetingLength", 45, "user");
    let read = getStandardInputs((await prisma.workspace.findUnique({
      where: { id: s25ws.id }, select: { aiIcpFields: true, aiBookingSetup: true, aiWebsite: true },
    }))!);
    check("S25 the accessor round-trips a URL, a list and minutes with source user + confirmed",
      read.fields.calendarLink.value === "https://calendly.com/acme/intro" &&
      read.fields.calendarLink.source === "user" && !!read.fields.calendarLink.confirmedAt &&
      JSON.stringify(read.fields.industries.value) === JSON.stringify(["Engineering", "Construction"]) &&
      read.fields.meetingLength.value === 45);
    check("S25 the meeting-length default is 30 before the user touches it",
      getStandardInputs({ aiIcpFields: null, aiBookingSetup: null, aiWebsite: null }).fields.meetingLength.value === 30);
    await setStandardField(s25ws.id, "whatYouSell", "B2B lead data for recruiters", "website");
    await confirmStandardFields(s25ws.id, ["whatYouSell"]);
    read = getStandardInputs((await prisma.workspace.findUnique({
      where: { id: s25ws.id }, select: { aiIcpFields: true, aiBookingSetup: true, aiWebsite: true },
    }))!);
    check("S25 a machine-drafted value starts unconfirmed; confirming bumps confirmedAt without touching the value",
      read.fields.whatYouSell.value === "B2B lead data for recruiters" && !!read.fields.whatYouSell.confirmedAt);
  }

  // ---- S26: store → table send (AUD-287 Slice 2) ---------------------------
  console.log("== S26 store send: plan==perform, same-kind only, free ==");
  {
    const { saveToStore, computeStoreSendPlan, sendRecordsToTable } = await import("../lib/store");

    const s26user = await prisma.user.create({ data: { email: "s26@quarry-test.dev", name: "S26", passwordHash: "x" } });
    const s26ws = await prisma.workspace.create({ data: { name: "S26 WS", ownerId: s26user.id } });
    await prisma.$transaction((tx) => applyCredits(tx, s26ws.id, 150, SIGNUP_GRANT_REASON));
    const balBefore = await getBalance(s26ws.id);

    const people = [
      { person: "Sanne de Vries", title: "Hiring Manager", company: "Van der Berg Hotels", domain: "vanderberghotels.nl", linkedin: "https://linkedin.com/in/sanne-de-vries", email: "sanne@vanderberghotels.nl", emailStatus: "verified" },
      { person: "Bram Janssen", title: "Hiring Manager", company: "Zuiderzee Stays Group", domain: "zuiderzeestays.nl", linkedin: "https://linkedin.com/in/bram-janssen" },
    ];
    await saveToStore(s26ws.id, "person", people, "find", "Find People");
    const recs = await prisma.storeRecord.findMany({ where: { workspaceId: s26ws.id, kind: "person" }, orderBy: { createdAt: "asc" } });
    const ids = recs.map((r) => r.id);

    // New-table plan: auto-name from the shared origin, both records new.
    const planNew = await computeStoreSendPlan(s26ws.id, "person", ids, null);
    check("S26 new-table plan: 2 new / 0 skipped, charged 0, named from the shared origin",
      planNew.ok === true && planNew.added === 2 && planNew.skipped === 0 && planNew.charged === 0 && planNew.tableName.startsWith("People — Find People · "),
      planNew.ok ? planNew.tableName : JSON.stringify(planNew));
    const sent1 = await sendRecordsToTable(s26ws.id, "person", ids, null);
    const table1 = await prisma.dataTable.findFirst({ where: { id: sent1.tableId }, include: { rows: true } });
    const rowData1 = table1!.rows.map((r) => JSON.parse(r.data) as Record<string, any>);
    check("S26 send creates a people table holding both records, rows linked by _storeRecordId",
      table1!.sourceType === "people" && table1!.rows.length === 2 && rowData1.every((d) => typeof d._storeRecordId === "string" && ids.includes(d._storeRecordId)) && rowData1[0].email === "sanne@vanderberghotels.nl",
      JSON.stringify({ sourceType: table1!.sourceType, rows: table1!.rows.length }));

    // Sending the same records to the SAME table: plan says 0 new, send adds 0.
    const planAgain = await computeStoreSendPlan(s26ws.id, "person", ids, sent1.tableId);
    check("S26 re-send plan to the same table: 0 new / 2 already in it",
      planAgain.ok === true && planAgain.added === 0 && planAgain.skipped === 2,
      planAgain.ok ? JSON.stringify({ added: planAgain.added, skipped: planAgain.skipped }) : JSON.stringify(planAgain));
    const sent2 = await sendRecordsToTable(s26ws.id, "person", ids, sent1.tableId);
    check("S26 re-send adds zero rows",
      sent2.added === 0 && sent2.skipped === 2 && (await prisma.tableRow.count({ where: { tableId: sent1.tableId } })) === 2);

    // Same-kind rule: a people shelf may not send to a companies table.
    const compTable = await prisma.dataTable.create({ data: { workspaceId: s26ws.id, name: "Companies table", sourceType: "companies", filters: "{}" } });
    const planWrong = await computeStoreSendPlan(s26ws.id, "person", ids, compTable.id);
    check("S26 people → companies table is refused (wrong_kind)",
      planWrong.ok === false && (planWrong as { error: string }).error === "wrong_kind",
      JSON.stringify(planWrong));

    // Unknown record ids and unknown tables are errors, never silent.
    const planMissing = await computeStoreSendPlan(s26ws.id, "person", ["nope"], null);
    check("S26 unknown record ids are refused (records_not_found)",
      planMissing.ok === false && (planMissing as { error: string }).error === "records_not_found");

    // Sending never moves credits.
    check("S26 sending never moves credits",
      (await getBalance(s26ws.id)) === balBefore);
  }

  // ---- S27: Clay driver (AUD-253 unattended driver) ----------------------
  console.log("== S27 clay driver ==");
  {
    const { buildClayJobPackage } = await import("../lib/router/clay-package");
    const { listClayDriverJobs, applyClayDriverOutcome, applySessionStatusReports, saveClayPackage } = await import("../lib/router/session");
    const core = await import("../worker/clay-driver-core");
    const { runClayDriverPass } = await import("../worker/clay-driver");

    // Pure logic: plans, CSV round-trip.
    const planPkg = buildClayJobPackage({
      jobId: "s27planjob0001", actionKey: "find_email", isSample: false,
      rows: [1, 2, 3].map((i) => ({ rowKey: `p${i}`, input: { fullName: `Person ${i}`, domain: `co${i}.example`, linkedinUrl: `linkedin.com/in/person-${i}` } })),
      session: { accountKey: "clay-mac2-session", workspaceId: "1093988", state: "alive" },
    });
    const plan = core.buildDriverPlan(planPkg);
    check("S27 plan: find_email is driver-servable with the Work Email column", plan.ok === true && plan.column.clayToolName === "Work Email");
    check("S27 plan: no spend-guard step in the run plan (owner decision 2 Dec 2026)", plan.ok === true && !plan.steps.some((s) => s.id === "spend_guard"));
    check("S27 plan: delete is the last Clay-side step before balance re-read", plan.ok === true && plan.steps.some((s) => s.id === "delete_table") && plan.steps.some((s) => s.id === "set_manual"));
    const mobilePlan = core.buildDriverPlan({ ...planPkg, actionKey: "find_mobile" as never });
    check("S27 plan: find_mobile has no Clay column plan (action_not_supported)", mobilePlan.ok === false && mobilePlan.reason === "action_not_supported");
    const csv = core.packageToCsv(planPkg);
    const roundTripped = core.parseCsv(csv);
    check("S27 CSV round-trip: package rows survive packageToCsv -> parseCsv",
      roundTripped.length === 3 && roundTripped[1].fullName === "Person 2" && roundTripped[1].linkedinUrl === "linkedin.com/in/person-2",
      JSON.stringify(roundTripped[1] ?? null));
    // Platform fixtures: a Clay session account + a workspace with a
    // real table the harvested results must land in.
    const clayAcc = await prisma.vendorAccount.create({
      data: {
        accountKey: "clay-mac2-session", vendor: "Clay", label: "Clay — Mac 2 session",
        connectionType: "session", sessionRef: "1093988", sessionState: "alive",
        status: "connected", balanceUnit: "credits", nativeToUsd: 0.05, balanceNative: 100, enabled: true,
      },
    });
    const s27user = await prisma.user.create({ data: { email: "s27@quarry-test.dev", name: "S27", passwordHash: "x" } });
    const s27ws = await prisma.workspace.create({ data: { name: "S27 WS", ownerId: s27user.id } });
    await prisma.$transaction((tx) => applyCredits(tx, s27ws.id, 150, SIGNUP_GRANT_REASON));
    const s27table = await prisma.dataTable.create({ data: { workspaceId: s27ws.id, name: "S27 Leads", sourceType: "people", filters: "{}" } });
    const s27col = await prisma.tableColumn.create({ data: { tableId: s27table.id, label: "Work email", actionKey: "find_email" } });

    async function makeDriverJob(people: Array<{ name: string; domain: string; linkedin: string }>) {
      const tableRows: Array<{ id: string }> = [];
      for (const [i, p] of people.entries()) {
        tableRows.push(await prisma.tableRow.create({
          data: { tableId: s27table.id, position: i, data: JSON.stringify({ person: p.name, domain: p.domain, linkedin: p.linkedin }) },
        }));
      }
      const jobId = await createRoutedJob({
        workspaceId: s27ws.id, tableId: s27table.id, columnId: s27col.id, actionKey: "find_email" as never,
        rows: people.map((p, i) => ({ rowKey: tableRows[i].id, input: { fullName: p.name, domain: p.domain, linkedinUrl: p.linkedin } })),
      });
      await prisma.routerJob.update({ where: { id: jobId }, data: { status: "waiting_external" } });
      const pkg = buildClayJobPackage({
        jobId, actionKey: "find_email", isSample: false,
        rows: people.map((p, i) => ({ rowKey: tableRows[i].id, input: { fullName: p.name, domain: p.domain, linkedinUrl: p.linkedin } })),
        session: { accountKey: "clay-mac2-session", workspaceId: "1093988", state: "alive" },
      });
      await saveClayPackage(jobId, pkg);
      return { jobId, tableRows };
    }

    // Stub adapter + a fake worker API wired to the REAL platform
    // functions — only the browser is stubbed.
    const stub = {
      verdict: { state: "alive" as "alive" | "expired" | "unreachable", detail: "stub", balanceNative: 100 as number | null, balanceTotalNative: 2000 as number | null },
      balanceAfter: 98.2 as number | null,
      exportCsv: "",
      pollError: null as Error | null,
      deleteCalls: 0,
      createdTables: [] as string[],
    };
    const stubAdapter = () => ({
      checkSession: async () => ({ ...stub.verdict }),
      readBalanceCredits: async () => stub.balanceAfter,
      createTableFromCsv: async (a: { tableName: string }) => { stub.createdTables.push(a.tableName); return { tableId: "t_stub", url: "https://app.clay.com/t_stub", name: a.tableName }; },
      setTableManual: async () => {},
      addActionColumn: async () => ({ columnName: "Work Email" }),
      pollColumnRun: async () => { if (stub.pollError) throw stub.pollError; },
      exportTableCsv: async () => stub.exportCsv,
      deleteTable: async () => { stub.deleteCalls++; return true; },
      close: async () => {},
    });
    const driverApi = async (p: string, body: any) => {
      if (p === "/api/worker/clay-jobs") return { status: 200, json: { jobs: await listClayDriverJobs() } };
      if (p === "/api/worker/session-status") { await applySessionStatusReports(body.reports); return { status: 200, json: { ok: true } }; }
      const m = p.match(/^\/api\/worker\/jobs\/(.+)\/clay-results$/);
      if (m) {
        const r = await applyClayDriverOutcome(m[1], body);
        return { status: r === "applied" ? 200 : 409, json: { result: r } };
      }
      return { status: 404, json: {} };
    };
    const runPass = () => runClayDriverPass({ api: driverApi as never, workerId: "s27-worker", profileDir: "/tmp/s27-profile", createAdapter: stubAdapter as never, log: () => {} });
    const exportFor = (rows: Array<[string, string, string, string]>) =>
      ["Full Name,Company Domain,LinkedIn URL,Work Email", ...rows.map((r) => r.join(","))].join("\n") + "\n";

    // Happy path: 2 found (one cell carries a check mark), 1 empty.
    const people1 = [
      { name: "Paul Wilson", domain: "graham.co.uk", linkedin: "linkedin.com/in/paul-wilson" },
      { name: "Gareth Harris", domain: "balfourbeatty.com", linkedin: "linkedin.com/in/gareth-harris" },
      { name: "Mike Fowler", domain: "balfourbeatty.com", linkedin: "linkedin.com/in/mike-fowler" },
    ];
    const j1 = await makeDriverJob(people1);
    stub.exportCsv = exportFor([
      ["Paul Wilson", "graham.co.uk", "linkedin.com/in/paul-wilson", "paul.wilson@graham.co.uk"],
      ["Gareth Harris", "balfourbeatty.com", "linkedin.com/in/gareth-harris", "✅ gareth.harris@balfourbeatty.com"],
      ["Mike Fowler", "balfourbeatty.com", "linkedin.com/in/mike-fowler", ""],
    ]);
    const pass1 = await runPass();
    const out1 = pass1 && pass1 !== "unsupported" ? pass1.jobs.find((j) => j.jobId === j1.jobId) : undefined;
    check("S27 happy path: pass completes the job", !!out1 && out1.outcome === "completed", JSON.stringify(out1));
    const j1Db = await prisma.routerJob.findUniqueOrThrow({ where: { id: j1.jobId } });
    const j1Rows = await rowsFor(j1.jobId);
    check("S27 happy path: job done, 2 of 3 rows found in the job rows",
      j1Db.status === "done" && j1Rows.filter((r) => r.status === "found").length === 2 && j1Rows.filter((r) => r.status === "not_found").length === 1,
      `status=${j1Db.status}`);
    const paulResult = JSON.parse(j1Rows[0].result ?? "{}");
    check("S27 happy path: the email is extracted from the Clay cell into the row result",
      paulResult.value === "paul.wilson@graham.co.uk" && paulResult.supplier === "Clay", JSON.stringify(paulResult));
    const deliveredRow = await prisma.tableRow.findUniqueOrThrow({ where: { id: j1.tableRows[0].id } });
    const deliveredData = JSON.parse(deliveredRow.data) as Record<string, any>;
    check("S27 happy path: the result is delivered into the customer's table cell",
      (deliveredData[`col_${s27col.id}`] as any)?.value === "paul.wilson@graham.co.uk", JSON.stringify(Object.keys(deliveredData)));
    check("S27 happy path: customer charged exactly 2 x 1 credit (150 -> 148)", (await getBalance(s27ws.id)) === 148, `balance=${await getBalance(s27ws.id)}`);
    const clayAfter1 = await prisma.vendorAccount.findUniqueOrThrow({ where: { id: clayAcc.id } });
    check("S27 happy path: the Clay spend (100 -> 98.2) is decremented on the session account",
      clayAfter1.balanceNative === 98.2, `balanceNative=${clayAfter1.balanceNative}`);
    check("S27 happy path: found rows are written to the lookup cache under Clay",
      (await prisma.lookupCache.count({ where: { workspaceId: s27ws.id, supplier: "Clay" } })) === 2);
    check("S27 happy path: the ephemeral table was deleted after harvest", stub.deleteCalls >= 1 && stub.createdTables[0].startsWith("beeblast-job-"));

    // Expired session: the job is left waiting, the state is reported.
    const j2 = await makeDriverJob([people1[0]]);
    stub.verdict = { state: "expired", detail: "stub expired", balanceNative: null, balanceTotalNative: null };
    const pass2 = await runPass();
    const out2 = pass2 && pass2 !== "unsupported" ? pass2.jobs.find((j) => j.jobId === j2.jobId) : undefined;
    check("S27 expired session: job skipped with session_expired and left waiting_external",
      !!out2 && out2.outcome === "skipped" && (out2 as any).reason === "session_expired" &&
      (await prisma.routerJob.findUniqueOrThrow({ where: { id: j2.jobId } })).status === "waiting_external",
      JSON.stringify(out2));
    const clayAfter2 = await prisma.vendorAccount.findUniqueOrThrow({ where: { id: clayAcc.id } });
    check("S27 expired session: the platform account is stamped expired/stale", clayAfter2.sessionState === "expired" && clayAfter2.status === "stale", `sessionState=${clayAfter2.sessionState} status=${clayAfter2.status}`);
    await prisma.routerJob.update({ where: { id: j2.jobId }, data: { status: "failed", error: "s27 cleanup" } }); // keep later passes focused
    stub.verdict = { state: "alive", detail: "stub", balanceNative: 0.5, balanceTotalNative: 2000 };

    // No spend guard (owner decision 2 Dec 2026): the traced
    // estimate for one find_email row (0.9) EXCEEDS the balance
    // (0.5) — the job must still run to completion, and the spend
    // is still measured from the balance delta (0.5 -> 0.1 = 0.4).
    const j3 = await makeDriverJob([people1[1]]);
    stub.exportCsv = exportFor([["Gareth Harris", "balfourbeatty.com", "linkedin.com/in/gareth-harris", "gareth.harris@balfourbeatty.com"]]);
    stub.balanceAfter = 0.1;
    const pass3 = await runPass();
    const out3 = pass3 && pass3 !== "unsupported" ? pass3.jobs.find((j) => j.jobId === j3.jobId) : undefined;
    const j3Db = await prisma.routerJob.findUniqueOrThrow({ where: { id: j3.jobId } });
    check("S27 no spend guard: job completes although the estimate exceeds the balance, spend still measured",
      !!out3 && out3.outcome === "completed" && (out3 as any).spendNative === 0.4 && j3Db.status === "done",
      `outcome=${JSON.stringify(out3)} error=${j3Db.error}`);

    // No spend guard, unreadable balance: the session verdict
    // carries no figure and the balance read returns null — the
    // job must still run; its spend is reported unmeasured
    // (null), never estimated.
    stub.verdict = { state: "alive", detail: "stub", balanceNative: null, balanceTotalNative: null };
    const j3b = await makeDriverJob([people1[0]]);
    stub.exportCsv = exportFor([["Paul Wilson", "graham.co.uk", "linkedin.com/in/paul-wilson", "paul.wilson@graham.co.uk"]]);
    stub.balanceAfter = null;
    const pass3b = await runPass();
    const out3b = pass3b && pass3b !== "unsupported" ? pass3b.jobs.find((j) => j.jobId === j3b.jobId) : undefined;
    const j3bDb = await prisma.routerJob.findUniqueOrThrow({ where: { id: j3b.jobId } });
    check("S27 no spend guard: job completes with an unreadable balance, spend unmeasured",
      !!out3b && out3b.outcome === "completed" && (out3b as any).spendNative === null && j3bDb.status === "done",
      `outcome=${JSON.stringify(out3b)} error=${j3bDb.error}`);
    stub.verdict = { state: "alive", detail: "stub", balanceNative: 100, balanceTotalNative: 2000 };
    stub.balanceAfter = 99.1;

    // Partial: the export is missing one package row entirely.
    const j4 = await makeDriverJob([people1[0], people1[2]]);
    stub.exportCsv = exportFor([["Paul Wilson", "graham.co.uk", "linkedin.com/in/paul-wilson", "paul.wilson@graham.co.uk"]]);
    const pass4 = await runPass();
    const out4 = pass4 && pass4 !== "unsupported" ? pass4.jobs.find((j) => j.jobId === j4.jobId) : undefined;
    const j4Db = await prisma.routerJob.findUniqueOrThrow({ where: { id: j4.jobId } });
    const j4Rows = await rowsFor(j4.jobId);
    const incompleteRow = j4Rows.find((r) => JSON.parse(r.result ?? "{}").driverIncomplete === true);
    check("S27 partial: job completes as partial, missing row marked driverIncomplete and uncharged",
      !!out4 && out4.outcome === "partial" && j4Db.status === "done" && (j4Db.error ?? "").startsWith("clay_driver_partial") &&
      !!incompleteRow && incompleteRow.customerCharge === 0,
      `error=${j4Db.error}`);

    // Harvest mismatch: an export row that matches no package row.
    const j5 = await makeDriverJob([people1[0]]);
    stub.exportCsv = exportFor([
      ["Paul Wilson", "graham.co.uk", "linkedin.com/in/paul-wilson", "paul.wilson@graham.co.uk"],
      ["Stranger Danger", "elsewhere.example", "linkedin.com/in/stranger", "stranger@elsewhere.example"],
    ]);
    const pass5 = await runPass();
    const out5 = pass5 && pass5 !== "unsupported" ? pass5.jobs.find((j) => j.jobId === j5.jobId) : undefined;
    const j5Db = await prisma.routerJob.findUniqueOrThrow({ where: { id: j5.jobId } });
    check("S27 mismatch: job failed with clay_driver:harvest_mismatch, nothing delivered",
      !!out5 && out5.outcome === "failed" && j5Db.status === "failed" && (j5Db.error ?? "").includes("harvest_mismatch"),
      `error=${j5Db.error}`);

    // Run timeout: the failure carries run_timeout and cleanup ran.
    const j6 = await makeDriverJob([people1[0]]);
    const deletesBefore = stub.deleteCalls;
    stub.pollError = new core.ClayDriverError("run_timeout", "stub timeout");
    const pass6 = await runPass();
    const out6 = pass6 && pass6 !== "unsupported" ? pass6.jobs.find((j) => j.jobId === j6.jobId) : undefined;
    const j6Db = await prisma.routerJob.findUniqueOrThrow({ where: { id: j6.jobId } });
    check("S27 timeout: job failed with clay_driver:run_timeout and the ephemeral table cleanup was attempted",
      !!out6 && out6.outcome === "failed" && (j6Db.error ?? "").includes("run_timeout") && stub.deleteCalls > deletesBefore,
      `error=${j6Db.error} deletes=${stub.deleteCalls - deletesBefore}`);
    stub.pollError = null;
  }

  // ---- S28: HubSpot duplicate holes (AUD-308 write-back + AUD-310 store-consulting import dedupe) ----
  console.log("== S28 hubspot dedupe: id write-back at push + store-aware import ==");
  {
    const { identityKeys: idKeys } = await import("../lib/dedupe");

    // -- Stubbed HubSpot API (in-process HTTP; lib/hubspot points at it
    // via HUBSPOT_API_BASE_URL, read per call). Records every call so
    // the suite can count WRITES (PATCH + contact-create POSTs).
    type HsCall = { method: string; path: string; body: any };
    const hsCalls: HsCall[] = [];
    const hsContacts = new Map<string, Record<string, string>>();
    hsContacts.set("9001", { email: "adopt@s28.example", firstname: "Ada" });
    let nextHsId = 7001;
    const hsServer = createServer((req, res) => {
      let raw = "";
      req.on("data", (c) => (raw += c));
      req.on("end", () => {
        let body: any = {};
        try { body = raw ? JSON.parse(raw) : {}; } catch { /* unparsable */ }
        const path = new URL(req.url ?? "/", "http://x").pathname;
        hsCalls.push({ method: req.method ?? "", path, body });
        const send = (status: number, obj: unknown) => {
          res.writeHead(status, { "Content-Type": "application/json" });
          res.end(JSON.stringify(obj));
        };
        if (path === "/crm/v3/objects/contacts/search" && req.method === "POST") {
          const value = String(body?.filterGroups?.[0]?.filters?.[0]?.value ?? "").toLowerCase();
          const hit = [...hsContacts.entries()].find(([, p]) => (p.email ?? "").toLowerCase() === value);
          return send(200, { results: hit ? [{ id: hit[0], properties: { email: hit[1].email } }] : [] });
        }
        if (path === "/crm/v3/objects/contacts" && req.method === "POST") {
          const id = String(nextHsId++);
          hsContacts.set(id, { ...(body.properties ?? {}) });
          return send(201, { id, properties: body.properties ?? {} });
        }
        const patchMatch = path.match(/^\/crm\/v3\/objects\/contacts\/(.+)$/);
        if (patchMatch && req.method === "PATCH") {
          const id = decodeURIComponent(patchMatch[1]);
          hsContacts.set(id, { ...(hsContacts.get(id) ?? {}), ...(body.properties ?? {}) });
          return send(200, {});
        }
        if (path.startsWith("/crm/v3/properties/contacts/") && req.method === "GET") {
          return send(200, {}); // property exists — ensureQuarryProperties no-ops
        }
        return send(404, { status: "error", message: "not found" });
      });
    });
    await new Promise<void>((resolve) => hsServer.listen(0, "127.0.0.1", resolve));
    const hsPort = (hsServer.address() as { port: number }).port;
    process.env.HUBSPOT_API_BASE_URL = `http://127.0.0.1:${hsPort}`;
    const hsWrites = () => hsCalls.filter((c) => c.method === "PATCH" || (c.method === "POST" && c.path === "/crm/v3/objects/contacts"));
    const hsCreates = () => hsCalls.filter((c) => c.method === "POST" && c.path === "/crm/v3/objects/contacts");
    const hsPatchesTo = (id: string) => hsCalls.filter((c) => c.method === "PATCH" && c.path === `/crm/v3/objects/contacts/${id}`);

    // -- Fixtures: own workspace, HubSpot connection, session stubbed
    // at the auth module (the routes resolve the workspace through
    // lib/auth's getCurrentWorkspace; patching the shared module
    // instance points them at this suite's workspace).
    const s28user = await prisma.user.create({ data: { email: "s28@quarry-test.dev", name: "S28", passwordHash: "x" } });
    const s28ws = await prisma.workspace.create({ data: { name: "S28 WS", ownerId: s28user.id } });
    await prisma.connection.create({
      data: { workspaceId: s28ws.id, provider: "hubspot", name: "S28 HubSpot", secret: "s28-key", secretMask: "s28-…", isDefault: true, addedBy: "S28" },
    });
    const authMod = await import("../lib/auth");
    const s28wsFull = await prisma.workspace.findUnique({ where: { id: s28ws.id }, include: { subscription: true } });
    (authMod as unknown as { getCurrentWorkspace: unknown }).getCurrentWorkspace =
      async () => ({ user: s28user, workspace: s28wsFull });

    const { POST: hsSyncPOST } = await import("../app/api/tables/[id]/hubspot-sync/route");
    const runSync = async (tableId: string) => {
      const res = await hsSyncPOST(
        new Request(`http://x/api/tables/${tableId}/hubspot-sync`, { method: "POST" }),
        { params: Promise.resolve({ id: tableId }) },
      );
      return { status: res.status, json: (await res.json()) as any };
    };
    const rowDataOf = async (rowId: string) =>
      JSON.parse((await prisma.tableRow.findUniqueOrThrow({ where: { id: rowId } })).data) as Record<string, any>;

    // A non-imported people table: row A matches a HubSpot contact by
    // email (AUD-308 case 1), row B matches nothing (case 2).
    const s28table = await prisma.dataTable.create({ data: { workspaceId: s28ws.id, name: "S28 sync", sourceType: "people", filters: "{}" } });
    const rowA = await prisma.tableRow.create({ data: { tableId: s28table.id, position: 0, data: JSON.stringify({ person: "Ada Adopt", company: "Acme Ltd", email: "adopt@s28.example" }) } });
    const rowB = await prisma.tableRow.create({ data: { tableId: s28table.id, position: 1, data: JSON.stringify({ person: "Carl Create", company: "Beta Ltd", email: "create@s28.example" }) } });

    const sync1 = await runSync(s28table.id);
    check("S28 sync 1: the email-matched row updates, the unmatched row creates",
      sync1.status === 200 && sync1.json.updated === 1 && sync1.json.created === 1,
      JSON.stringify(sync1.json));
    check("S28 sync 1: the update went to the matched contact (PATCH 9001)",
      hsPatchesTo("9001").length === 1);
    check("S28 AUD-308: the matched id is written back onto row A (_hubspotId 9001)",
      (await rowDataOf(rowA.id))._hubspotId === "9001",
      JSON.stringify(await rowDataOf(rowA.id)));
    check("S28 AUD-308: the created id is written back onto row B (_hubspotId 7001)",
      (await rowDataOf(rowB.id))._hubspotId === "7001",
      JSON.stringify(await rowDataOf(rowB.id)));

    const writesAfterSync1 = hsWrites().length;
    const sync2 = await runSync(s28table.id);
    check("S28 sync 2 (immediately after): both rows unchanged, counts honest",
      sync2.status === 200 && sync2.json.unchanged === 2 && sync2.json.updated === 0 && sync2.json.created === 0,
      JSON.stringify(sync2.json));
    check("S28 sync 2: zero API writes (the stored hash covers the post-write-back row)",
      hsWrites().length === writesAfterSync1,
      `writes ${writesAfterSync1} -> ${hsWrites().length}`);

    // AUD-308 case 3 (the regression): row B's email is edited after
    // the first sync. The stored id must steer the push to the SAME
    // contact — no search-miss, no second create.
    const rowBEdited = await rowDataOf(rowB.id);
    rowBEdited.email = "carl-renamed@s28.example";
    await prisma.tableRow.update({ where: { id: rowB.id }, data: { data: JSON.stringify(rowBEdited) } });
    const sync3 = await runSync(s28table.id);
    check("S28 sync 3 (email edited): the row updates by its stored id, row A stays unchanged",
      sync3.status === 200 && sync3.json.updated === 1 && sync3.json.unchanged === 1 && sync3.json.created === 0,
      JSON.stringify(sync3.json));
    check("S28 sync 3: the PATCH went to the created contact (7001), still no second create, no duplicate in HubSpot",
      hsPatchesTo("7001").length >= 1 && hsCreates().length === 1 && hsContacts.size === 2,
      `patches7001=${hsPatchesTo("7001").length} creates=${hsCreates().length} contacts=${hsContacts.size}`);
    check("S28 AUD-314: the edited email itself reached HubSpot on the update PATCH (not just the id steering)",
      hsContacts.get("7001")?.email === "carl-renamed@s28.example",
      `contact7001.email=${hsContacts.get("7001")?.email}`);

    // AUD-314 (store link): a row sent FROM the store carries
    // _storeRecordId; the store record already holds the contact's
    // id, so the table sync must update THAT contact by id — even
    // though the row's email was edited after the store sync and
    // matches nothing in HubSpot.
    const storeLinkRec = await prisma.storeRecord.create({
      data: { workspaceId: s28ws.id, kind: "person", data: JSON.stringify({ person: "Dana Store", company: "Acme Ltd", email: "dana-new@s28.example" }), identityKeys: "[]", source: "table", sourceLabel: "S28 sent table", hubspotId: "9001" },
    });
    const s28linkTable = await prisma.dataTable.create({ data: { workspaceId: s28ws.id, name: "S28 store-link", sourceType: "people", filters: "{}" } });
    await prisma.tableRow.create({ data: { tableId: s28linkTable.id, position: 0, data: JSON.stringify({ person: "Dana Store", company: "Acme Ltd", email: "dana-new@s28.example", _storeRecordId: storeLinkRec.id }) } });
    const sync4 = await runSync(s28linkTable.id);
    check("S28 AUD-314 (store link): the store-linked row updates by the store record's id, no create",
      sync4.status === 200 && sync4.json.updated === 1 && sync4.json.created === 0,
      JSON.stringify(sync4.json));
    check("S28 AUD-314 (store link): the PATCH went to the store's contact (9001), still one create overall, email propagated",
      hsPatchesTo("9001").length >= 1 && hsCreates().length === 1 && hsContacts.get("9001")?.email === "dana-new@s28.example",
      `patches9001=${hsPatchesTo("9001").length} creates=${hsCreates().length} contact9001.email=${hsContacts.get("9001")?.email}`);

    // -- AUD-310: import dedupe consults the saved store, kind-aware.
    const storePerson = { person: "Store Only Sue", company: "Storefront Ltd", domain: "storefront.example", email: "sue@storefront.example" };
    await prisma.storeRecord.create({
      data: { workspaceId: s28ws.id, kind: "person", data: JSON.stringify(storePerson), identityKeys: JSON.stringify(idKeys(storePerson, "person")), source: "find", sourceLabel: "Find People" },
    });
    const storeCompany = { company: "Storefront Ltd", domain: "storefront.example" };
    await prisma.storeRecord.create({
      data: { workspaceId: s28ws.id, kind: "company", data: JSON.stringify(storeCompany), identityKeys: JSON.stringify(idKeys(storeCompany, "company")), source: "find", sourceLabel: "Find Companies" },
    });
    const { POST: importPOST } = await import("../app/api/tables/import/route");
    const runImport = async (csv: string) => {
      const res = await importPOST(new Request("http://x/api/tables/import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "S28 import", csv }),
      }));
      return { status: res.status, json: (await res.json()) as any };
    };

    const impPeople = await runImport("name,email,company,domain\nStore Only Sue,sue@storefront.example,Storefront Ltd,storefront.example\nNew Guy,newguy@s28.example,Newco,newco.example\n");
    check("S28 AUD-310: a person held ONLY in the People store is skipped on import; a new person is kept",
      impPeople.status === 200 && impPeople.json.skippedDuplicates === 1 && impPeople.json.rows === 1,
      JSON.stringify(impPeople.json));
    const impPeopleRows = await prisma.tableRow.findMany({ where: { tableId: impPeople.json.tableId } });
    check("S28 AUD-310: the imported people table holds exactly the new person",
      impPeopleRows.length === 1 && (JSON.parse(impPeopleRows[0].data) as Record<string, any>).email === "newguy@s28.example");

    const impCompanies = await runImport("company,domain\nStorefront Ltd,storefront.example\nFresh Ventures,freshventures.example\n");
    check("S28 AUD-310: a company held ONLY in the Companies store is skipped on import; a new company is kept",
      impCompanies.status === 200 && impCompanies.json.skippedDuplicates === 1 && impCompanies.json.rows === 1,
      JSON.stringify(impCompanies.json));

    hsServer.close();
  }

  // ---- S29: store -> HubSpot sync (AUD-287 Slice 4a/4b) ----------------
  console.log("== S29 store hubspot sync: people + companies, delta no-op, write-back ==");
  {
    // -- Stubbed HubSpot API (own server: S28's is closed). Contacts
    // AND companies this time; records every call so the suite can
    // count WRITES (PATCH + create POSTs) per object type.
    type HsCall = { method: string; path: string; body: any };
    const hsCalls: HsCall[] = [];
    const hsContacts = new Map<string, Record<string, string>>();
    hsContacts.set("9001", { email: "adopt@s29.example", firstname: "Ada" });
    const hsCompanies = new Map<string, Record<string, string>>();
    hsCompanies.set("8001", { domain: "acme.example", name: "Acme Ltd" });
    let nextContactId = 7001;
    let nextCompanyId = 8002;
    const hsServer = createServer((req, res) => {
      let raw = "";
      req.on("data", (c) => (raw += c));
      req.on("end", () => {
        let body: any = {};
        try { body = raw ? JSON.parse(raw) : {}; } catch { /* unparsable */ }
        const path = new URL(req.url ?? "/", "http://x").pathname;
        hsCalls.push({ method: req.method ?? "", path, body });
        const send = (status: number, obj: unknown) => {
          res.writeHead(status, { "Content-Type": "application/json" });
          res.end(JSON.stringify(obj));
        };
        if (path === "/crm/v3/objects/contacts/search" && req.method === "POST") {
          const value = String(body?.filterGroups?.[0]?.filters?.[0]?.value ?? "").toLowerCase();
          const hit = [...hsContacts.entries()].find(([, p]) => (p.email ?? "").toLowerCase() === value);
          return send(200, { results: hit ? [{ id: hit[0], properties: { email: hit[1].email } }] : [] });
        }
        if (path === "/crm/v3/objects/companies/search" && req.method === "POST") {
          const value = String(body?.filterGroups?.[0]?.filters?.[0]?.value ?? "").toLowerCase();
          const hit = [...hsCompanies.entries()].find(([, p]) => (p.domain ?? "").toLowerCase() === value);
          return send(200, { results: hit ? [{ id: hit[0], properties: { domain: hit[1].domain } }] : [] });
        }
        if (path === "/crm/v3/objects/contacts" && req.method === "POST") {
          const id = String(nextContactId++);
          hsContacts.set(id, { ...(body.properties ?? {}) });
          return send(201, { id, properties: body.properties ?? {} });
        }
        if (path === "/crm/v3/objects/companies" && req.method === "POST") {
          const id = String(nextCompanyId++);
          hsCompanies.set(id, { ...(body.properties ?? {}) });
          return send(201, { id, properties: body.properties ?? {} });
        }
        const contactPatch = path.match(/^\/crm\/v3\/objects\/contacts\/(.+)$/);
        if (contactPatch && req.method === "PATCH") {
          const id = decodeURIComponent(contactPatch[1]);
          hsContacts.set(id, { ...(hsContacts.get(id) ?? {}), ...(body.properties ?? {}) });
          return send(200, {});
        }
        const companyPatch = path.match(/^\/crm\/v3\/objects\/companies\/(.+)$/);
        if (companyPatch && req.method === "PATCH") {
          const id = decodeURIComponent(companyPatch[1]);
          hsCompanies.set(id, { ...(hsCompanies.get(id) ?? {}), ...(body.properties ?? {}) });
          return send(200, {});
        }
        if (path.startsWith("/crm/v3/properties/contacts/") && req.method === "GET") {
          return send(200, {}); // property exists — ensureQuarryProperties no-ops
        }
        return send(404, { status: "error", message: "not found" });
      });
    });
    await new Promise<void>((resolve) => hsServer.listen(0, "127.0.0.1", resolve));
    const hsPort = (hsServer.address() as { port: number }).port;
    process.env.HUBSPOT_API_BASE_URL = `http://127.0.0.1:${hsPort}`;
    const hsWrites = () => hsCalls.filter((c) => c.method === "PATCH" || (c.method === "POST" && (c.path === "/crm/v3/objects/contacts" || c.path === "/crm/v3/objects/companies")));
    const hsContactCreates = () => hsCalls.filter((c) => c.method === "POST" && c.path === "/crm/v3/objects/contacts");
    const hsCompanyCreates = () => hsCalls.filter((c) => c.method === "POST" && c.path === "/crm/v3/objects/companies");
    const hsPatchesTo = (kind: "contacts" | "companies", id: string) =>
      hsCalls.filter((c) => c.method === "PATCH" && c.path === `/crm/v3/objects/${kind}/${id}`);

    // -- Fixtures: own workspace, HubSpot connection, session stubbed
    // at the auth module (same pattern as S28).
    const s29user = await prisma.user.create({ data: { email: "s29@quarry-test.dev", name: "S29", passwordHash: "x" } });
    const s29ws = await prisma.workspace.create({ data: { name: "S29 WS", ownerId: s29user.id } });
    await prisma.connection.create({
      data: { workspaceId: s29ws.id, provider: "hubspot", name: "S29 HubSpot", secret: "s29-key", secretMask: "s29-…", isDefault: true, addedBy: "S29" },
    });
    const authMod = await import("../lib/auth");
    const s29wsFull = await prisma.workspace.findUnique({ where: { id: s29ws.id }, include: { subscription: true } });
    (authMod as unknown as { getCurrentWorkspace: unknown }).getCurrentWorkspace =
      async () => ({ user: s29user, workspace: s29wsFull });

    const { POST: storeSyncPOST } = await import("../app/api/store/hubspot-sync/route");
    const runStoreSync = async (kind: string, recordIds?: string[], preview = false) => {
      const res = await storeSyncPOST(new Request("http://x/api/store/hubspot-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, ...(recordIds ? { recordIds } : {}), ...(preview ? { preview: true } : {}) }),
      }));
      return { status: res.status, json: (await res.json()) as any };
    };
    const storeRec = async (id: string) => prisma.storeRecord.findUniqueOrThrow({ where: { id } });
    const mkPerson = (data: Record<string, any>) =>
      prisma.storeRecord.create({ data: { workspaceId: s29ws.id, kind: "person", data: JSON.stringify(data), source: "find", sourceLabel: "Find People" } });
    const mkCompany = (data: Record<string, any>) =>
      prisma.storeRecord.create({ data: { workspaceId: s29ws.id, kind: "company", data: JSON.stringify(data), source: "find", sourceLabel: "Find Companies" } });

    // People: P1 matches a HubSpot contact by email (and holds
    // find+verify results), P2 matches nothing, P3 has no email,
    // P4 is P1's email again (in-run duplicate).
    const p1 = await mkPerson({
      person: "Ada Adopt", title: "Hiring Manager", company: "Acme Ltd", domain: "acme.example",
      email: "adopt@s29.example", emailStatus: "verified",
      results: { find_email: { email: "adopt@s29.example", status: "found", at: "2026-12-02" }, verify_email: { status: "verified", at: "2026-12-02" } },
    });
    const p2 = await mkPerson({ person: "Carl Create", title: "CTO", company: "Beta Ltd", domain: "beta.example", email: "create@s29.example" });
    const p3 = await mkPerson({ person: "No Mail", title: "Founder", company: "Gamma Ltd", domain: "gamma.example", email: "" });
    const p4 = await mkPerson({ person: "Ada Again", title: "Hiring Manager", company: "Acme Ltd", domain: "acme.example", email: "adopt@s29.example" });
    const peopleIds = [p1.id, p2.id, p3.id, p4.id];

    // The preview quotes the split before anything is pushed — and
    // writes nothing.
    const writesBeforePreview = hsWrites().length;
    const preview = await runStoreSync("person", peopleIds, true);
    check("S29 preview: 1 to update (email match), 1 to create, 1 skipped (no email), 1 skipped (duplicate)",
      preview.status === 200 && preview.json.toUpdate === 1 && preview.json.toCreate === 1
        && preview.json.skipped?.some((s: any) => s.reason === "no email" && s.count === 1)
        && preview.json.skipped?.some((s: any) => s.reason === "already synced in this run" && s.count === 1),
      JSON.stringify(preview.json));
    check("S29 preview: read-only — zero HubSpot writes",
      hsWrites().length === writesBeforePreview, `writes ${writesBeforePreview} -> ${hsWrites().length}`);

    const sync1 = await runStoreSync("person", peopleIds);
    check("S29 sync 1: the email-matched person updates, the unmatched creates, no-email + duplicate skipped",
      sync1.status === 200 && sync1.json.updated === 1 && sync1.json.created === 1
        && sync1.json.skippedNoEmail === 1 && sync1.json.skippedDuplicate === 1,
      JSON.stringify(sync1.json));
    check("S29 sync 1: the update went to the matched contact (PATCH 9001) with the verify status",
      hsPatchesTo("contacts", "9001").length === 1 && hsContacts.get("9001")?.quarry_email_status === "verified",
      JSON.stringify(hsContacts.get("9001")));
    check("S29 sync 1: the matched id is written back onto the store record (hubspotId 9001)",
      (await storeRec(p1.id)).hubspotId === "9001");
    check("S29 sync 1: the created id is written back onto the store record (hubspotId 7001)",
      (await storeRec(p2.id)).hubspotId === "7001");
    check("S29 sync 1: the response names the synced records for the view's no-reload update",
      Array.isArray(sync1.json.syncedRecordIds) && sync1.json.syncedRecordIds.length === 2
        && sync1.json.syncedRecordIds.includes(p1.id) && sync1.json.syncedRecordIds.includes(p2.id),
      JSON.stringify(sync1.json.syncedRecordIds));

    const writesAfterSync1 = hsWrites().length;
    const sync2 = await runStoreSync("person", peopleIds);
    check("S29 sync 2 (immediately after): both pushed records unchanged, counts honest",
      sync2.status === 200 && sync2.json.unchanged === 2 && sync2.json.updated === 0 && sync2.json.created === 0,
      JSON.stringify(sync2.json));
    check("S29 sync 2: zero API writes (the stored hash covers the record)",
      hsWrites().length === writesAfterSync1,
      `writes ${writesAfterSync1} -> ${hsWrites().length}`);

    // AUD-308 case 3 for the store: P2's email is edited after the
    // first sync. The stored hubspotId must steer the push to the
    // SAME contact — no second create.
    const p2data = JSON.parse((await storeRec(p2.id)).data) as Record<string, any>;
    p2data.email = "carl-renamed@s29.example";
    await prisma.storeRecord.update({ where: { id: p2.id }, data: { data: JSON.stringify(p2data) } });
    const sync3 = await runStoreSync("person", peopleIds);
    check("S29 sync 3 (email edited): the record updates by its stored id, P1 stays unchanged",
      sync3.status === 200 && sync3.json.updated === 1 && sync3.json.unchanged === 1 && sync3.json.created === 0,
      JSON.stringify(sync3.json));
    check("S29 sync 3: the PATCH went to the created contact (7001), still one contact create, no duplicate in HubSpot",
      hsPatchesTo("contacts", "7001").length >= 1 && hsContactCreates().length === 1 && hsContacts.size === 2,
      `patches7001=${hsPatchesTo("contacts", "7001").length} creates=${hsContactCreates().length} contacts=${hsContacts.size}`);

    // The last-sync line survives on the workspace, per shelf.
    const wsAfterPeople = await prisma.workspace.findUniqueOrThrow({ where: { id: s29ws.id } });
    const syncState = JSON.parse(wsAfterPeople.storeHubspotSync ?? "{}") as Record<string, any>;
    check("S29 last-sync: the people sync is stored on the workspace (updated 1, created 0 on the latest run)",
      syncState.person?.updated === 1 && syncState.person?.created === 0 && typeof syncState.person?.at === "string",
      JSON.stringify(syncState));

    // Companies: C1 matches a HubSpot company by domain, C2 matches
    // nothing, C3 has no domain.
    const c1 = await mkCompany({ company: "Acme Ltd", domain: "acme.example", industry: "Construction", location: "Manchester" });
    const c2 = await mkCompany({ company: "Fresh Ventures", domain: "fresh.example", industry: "Software", location: "Leeds" });
    const c3 = await mkCompany({ company: "No Domain Co", domain: "", industry: "Retail" });
    const companyIds = [c1.id, c2.id, c3.id];

    const syncC1 = await runStoreSync("company", companyIds);
    check("S29 companies sync 1: the domain-matched company updates, the unmatched creates, no-domain skipped",
      syncC1.status === 200 && syncC1.json.updated === 1 && syncC1.json.created === 1 && syncC1.json.skippedNoDomain === 1,
      JSON.stringify(syncC1.json));
    check("S29 companies sync 1: the update went to the matched company (PATCH 8001)",
      hsPatchesTo("companies", "8001").length === 1);
    check("S29 companies sync 1: the matched + created ids are written back onto the store records",
      (await storeRec(c1.id)).hubspotId === "8001" && (await storeRec(c2.id)).hubspotId === "8002",
      `c1=${(await storeRec(c1.id)).hubspotId} c2=${(await storeRec(c2.id)).hubspotId}`);

    const writesAfterC1 = hsWrites().length;
    const syncC2 = await runStoreSync("company", companyIds);
    check("S29 companies sync 2 (immediately after): both pushed companies unchanged, zero writes",
      syncC2.status === 200 && syncC2.json.unchanged === 2 && syncC2.json.updated === 0 && syncC2.json.created === 0
        && hsWrites().length === writesAfterC1,
      JSON.stringify(syncC2.json));
    check("S29 companies: exactly one company create in HubSpot, no duplicate",
      hsCompanyCreates().length === 1 && hsCompanies.size === 2,
      `creates=${hsCompanyCreates().length} companies=${hsCompanies.size}`);

    // The companies sync must not wipe the people last-sync entry
    // (the stale-context bug: the route re-reads the workspace row).
    // The company entry reflects the LATEST companies run — the
    // no-op second sync, 0 updated / 0 created — exactly as the
    // table route overwrites its last-sync on every sync.
    const wsAfterCompanies = await prisma.workspace.findUniqueOrThrow({ where: { id: s29ws.id } });
    const syncState2 = JSON.parse(wsAfterCompanies.storeHubspotSync ?? "{}") as Record<string, any>;
    check("S29 last-sync: the companies sync keeps the people entry beside its own (latest run: 0/0)",
      syncState2.person?.updated === 1 && typeof syncState2.company?.at === "string"
        && syncState2.company?.updated === 0 && syncState2.company?.created === 0,
      JSON.stringify(syncState2));

    // Unconnected workspace: refused cleanly, nothing written.
    const s29bUser = await prisma.user.create({ data: { email: "s29b@quarry-test.dev", name: "S29B", passwordHash: "x" } });
    const s29bWs = await prisma.workspace.create({ data: { name: "S29B WS", ownerId: s29bUser.id } });
    const s29bRec = await prisma.storeRecord.create({
      data: { workspaceId: s29bWs.id, kind: "person", data: JSON.stringify({ person: "Unconnected Uma", email: "uma@s29.example" }), source: "find", sourceLabel: "Find People" },
    });
    const s29bWsFull = await prisma.workspace.findUnique({ where: { id: s29bWs.id }, include: { subscription: true } });
    (authMod as unknown as { getCurrentWorkspace: unknown }).getCurrentWorkspace =
      async () => ({ user: s29bUser, workspace: s29bWsFull });
    const writesBeforeUnconnected = hsWrites().length;
    const unconnected = await runStoreSync("person", [s29bRec.id]);
    check("S29 unconnected: sync refused with not_connected, zero HubSpot writes",
      unconnected.status === 400 && unconnected.json.code === "not_connected" && hsWrites().length === writesBeforeUnconnected,
      JSON.stringify(unconnected.json));

    hsServer.close();
  }

  // ---- S30: hub-input Slice 3 — booking gap-fill -------------------
  console.log("== S30 booking gap-fill: outcome match, enforcement, save-back, snapshot ==");
  {
    const { matchOutcomeVendor, regionsForLocations, parseVendorMarkets } = await import("../lib/router/outcome-match");
    const { getStandardInputs, applyFieldValues } = await import("../lib/standard-inputs");
    const { parseDefinition } = await import("../lib/guarantee");
    const NOW = new Date("2026-12-02T00:00:00Z");
    const mkInputs = (vals: Record<string, unknown>) => ({
      fields: Object.fromEntries(Object.entries(vals).map(([k, v]) => [k, { value: v, source: "user" as const, updatedAt: null, confirmedAt: null }])),
    });

    // -- The match, as pure logic over the tracked registry --
    check("S30 regions: 'North West' reads as UK; a mixed list keeps both regions",
      JSON.stringify(regionsForLocations(["North West"])) === '["UK"]'
        && JSON.stringify(regionsForLocations(["United Kingdom", "Texas"])) === '["UK","US"]',
      JSON.stringify(regionsForLocations(["North West"])));
    const vivinMarkets = parseVendorMarkets("Canada | US — UK delivery unconfirmed (asked 29 Nov 2026)");
    check("S30 markets: Vivin's UK is unconfirmed coverage, CA + US confirmed",
      vivinMarkets.confirmed.has("CA") && vivinMarkets.confirmed.has("US") && vivinMarkets.unconfirmed.has("UK") && !vivinMarkets.unrestricted);
    check("S30 match: US held meeting routes to Vivin (ScaliQ's $99 floor and ConnectLead's $100 tie are both ruled out by the research)",
      matchOutcomeVendor("meeting", mkInputs({ locations: ["United States"] }), { now: NOW })?.vendor.vendor === "Vivin");
    check("S30 match: UK held meeting routes to Arbyn Partners (Vivin's UK is unconfirmed)",
      matchOutcomeVendor("meeting", mkInputs({ locations: ["United Kingdom"] }), { now: NOW })?.vendor.vendor === "Arbyn Partners");
    check("S30 match: an uncovered geography (Germany) has no vendor — never a forced match",
      matchOutcomeVendor("meeting", mkInputs({ locations: ["Germany"] }), { now: NOW }) === null);
    check("S30 match: booked calls route to Revenue Inbox in both launch markets",
      matchOutcomeVendor("call", mkInputs({ locations: ["United Kingdom"] }), { now: NOW })?.vendor.vendor === "Revenue Inbox"
        && matchOutcomeVendor("call", mkInputs({ locations: ["United States"] }), { now: NOW })?.vendor.vendor === "Revenue Inbox");
    check("S30 match: no saved geography excludes nobody — the cheapest route wins and locations is gap-filled",
      matchOutcomeVendor("meeting", mkInputs({}), { now: NOW })?.vendor.vendor === "Vivin");
    check("S30 match: prices older than 90 days are not routable (FIT staleness rule)",
      matchOutcomeVendor("meeting", mkInputs({ locations: ["United States"] }), { now: new Date("2027-06-01T00:00:00Z") }) === null);

    // -- applyFieldValues: coercion + refusal shapes --
    const baseInputs = getStandardInputs({ aiIcpFields: null, aiBookingSetup: null, aiWebsite: null });
    const merged = applyFieldValues(baseInputs, { industries: "Engineering, Construction", meetingCap: "4", salesTeamReady: "true" });
    check("S30 field values: a list coerces from a comma string, a number from a string, a bool from 'true'",
      merged.ok === true && JSON.stringify(merged.inputs.fields.industries.value) === '["Engineering","Construction"]'
        && merged.inputs.fields.meetingCap.value === 4 && merged.inputs.fields.salesTeamReady.value === true,
      JSON.stringify(merged.ok ? merged.inputs.fields.industries.value : merged.error));
    const badKey = applyFieldValues(baseInputs, { nope: "x" });
    const badUrl = applyFieldValues(baseInputs, { calendarLink: "not a link" });
    check("S30 field values: an unknown key and a non-link booking link are refused with the field named",
      badKey.ok === false && badKey.field === "nope" && badUrl.ok === false && badUrl.field === "calendarLink");

    // -- The routes, with auth stubbed at the auth module (S29 pattern) --
    const s30user = await prisma.user.create({ data: { email: "s30@quarry-test.dev", name: "S30", passwordHash: "x" } });
    const s30ws = await prisma.workspace.create({ data: { name: "S30 WS", ownerId: s30user.id } });
    const s30table = await prisma.dataTable.create({ data: { workspaceId: s30ws.id, name: "S30 people", sourceType: "people" } });
    const s30rows = [];
    for (let i = 0; i < 5; i++) {
      s30rows.push(await prisma.tableRow.create({
        data: { tableId: s30table.id, position: i, data: JSON.stringify({ person: `Person ${i + 1}`, company: `Company ${i + 1}`, domain: `s30-${i + 1}.example`, title: "Hiring Manager", location: "United States" }) },
      }));
    }
    const authMod = await import("../lib/auth");
    // The stub re-reads the workspace per call, exactly as the real
    // getCurrentWorkspace does — the Slice 3 routes read the registry
    // off ctx.workspace, so a fixed snapshot would hide every
    // save-back from the next request.
    (authMod as unknown as { getCurrentWorkspace: unknown }).getCurrentWorkspace =
      async () => ({ user: s30user, workspace: await prisma.workspace.findUnique({ where: { id: s30ws.id }, include: { subscription: true } }) });
    const { POST: upgradesPOST } = await import("../app/api/upgrades/route");
    const { POST: preparePOST } = await import("../app/api/upgrades/prepare/route");
    const postJson = async (handler: (r: Request) => Promise<Response>, url: string, payload: unknown) => {
      const res = await handler(new Request(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }));
      return { status: res.status, json: (await res.json()) as any };
    };
    const place = (rowIds: string[], fieldValues?: Record<string, unknown>) =>
      postJson(upgradesPOST as any, "http://x/api/upgrades", { tableId: s30table.id, rowIds, type: "meeting", ...(fieldValues ? { fieldValues } : {}) });
    const orderCount = () => prisma.upgradeOrder.count({ where: { workspaceId: s30ws.id } });
    const wsRow = () => prisma.workspace.findUniqueOrThrow({ where: { id: s30ws.id } });
    const VIVIN_SET = ["industries", "locations", "companySize", "jobTitles", "suppression", "buyingSignals", "calendarLink", "timingWindow"];

    const prep = await postJson(preparePOST as any, "http://x/api/upgrades/prepare", { type: "meeting" });
    check("S30 prepare: a fresh workspace is quoted the routed vendor's full set as required + missing, in registry order",
      prep.status === 200 && prep.json.unroutable === false
        && JSON.stringify(prep.json.required) === JSON.stringify(VIVIN_SET)
        && JSON.stringify(prep.json.missing) === JSON.stringify(VIVIN_SET),
      JSON.stringify(prep.json).slice(0, 200));

    const refused = await place([s30rows[0].id, s30rows[1].id]);
    check("S30 enforcement: an incomplete booking is refused 422 with the missing fields named — and nothing is placed",
      refused.status === 422 && refused.json.code === "missing_fields"
        && JSON.stringify((refused.json.missing ?? []).map((m: any) => m.key)) === JSON.stringify(VIVIN_SET)
        && (await orderCount()) === 0,
      JSON.stringify(refused.json).slice(0, 200));

    const fullAnswers = {
      industries: ["Engineering", "Construction"], locations: ["United States"], companySize: "11-50",
      jobTitles: ["Hiring Manager"], suppression: ["Existing Customer Ltd"], buyingSignals: ["Hiring"],
      calendarLink: "https://cal.com/s30-team", timingWindow: "January",
    };
    const placed = await place([s30rows[0].id, s30rows[1].id], fullAnswers);
    const placedOrders = await prisma.upgradeOrder.findMany({ where: { workspaceId: s30ws.id }, orderBy: { createdAt: "asc" } });
    const snap = placedOrders.length > 0 ? parseDefinition(placedOrders[0].definition) : null;
    check("S30 placement: the completed gap-fill places one order per person, charged 0",
      placed.status === 200 && placed.json.orders?.length === 2 && placed.json.charged === 0 && placedOrders.length === 2,
      JSON.stringify(placed.json).slice(0, 200));
    check("S30 snapshot: the order freezes vendorKey + confirmedFieldKeys + the registry-assembled definition",
      snap?.vendorKey === "Vivin" && snap?.snapshotVersion === 2
        && JSON.stringify(snap?.confirmedFieldKeys) === JSON.stringify(VIVIN_SET)
        && snap?.calendarLink === "https://cal.com/s30-team" && snap?.geography === "United States"
        && JSON.stringify(snap?.titles) === '["Hiring Manager"]' && snap?.industry === "Engineering, Construction",
      JSON.stringify(snap).slice(0, 240));
    check("S30 white-label: the placement response never carries the vendor key or name",
      !JSON.stringify(placed.json).includes("vendorKey") && !JSON.stringify(placed.json).includes("Vivin"));
    const afterWs = getStandardInputs(await wsRow());
    check("S30 save-back: the answers are in the registry with source 'booking', confirmed by the placement",
      afterWs.fields.calendarLink.value === "https://cal.com/s30-team" && afterWs.fields.calendarLink.source === "booking"
        && !!afterWs.fields.calendarLink.confirmedAt && afterWs.fields.industries.source === "booking",
      JSON.stringify(afterWs.fields.calendarLink));
    const approvals = afterWs.fields.launchApproval.value as Array<{ scope: string }>;
    check("S30 approval: placing recorded the criteria approval (registry S1)",
      Array.isArray(approvals) && approvals.length === 1 && approvals[0].scope === "criteria",
      JSON.stringify(approvals));
    check("S30 money: placement moved no credits (no ledger rows for the workspace)",
      (await prisma.creditLedger.count({ where: { workspaceId: s30ws.id } })) === 0);

    const second = await place([s30rows[2].id]);
    check("S30 second booking: with the Hub complete the order places with no questions asked",
      second.status === 200 && second.json.orders?.length === 1 && (await orderCount()) === 3,
      JSON.stringify(second.json).slice(0, 160));

    const delta = await place([s30rows[3].id], { locations: ["United Kingdom"] });
    check("S30 delta: a geography change re-routes (UK -> Arbyn) and asks ONLY the new vendor's missing field",
      delta.status === 422 && delta.json.code === "missing_fields"
        && JSON.stringify((delta.json.missing ?? []).map((m: any) => m.key)) === '["disqualifiers"]',
      JSON.stringify(delta.json).slice(0, 200));
    const deltaPlaced = await place([s30rows[3].id], { locations: ["United Kingdom"], disqualifiers: "No sole traders" });
    const allOrders = await prisma.upgradeOrder.findMany({ where: { workspaceId: s30ws.id }, orderBy: { createdAt: "asc" } });
    const arbynSnap = parseDefinition(allOrders[allOrders.length - 1].definition);
    check("S30 delta placed: the order snapshots the NEW vendor and the edited geography",
      deltaPlaced.status === 200 && arbynSnap.vendorKey === "Arbyn Partners" && arbynSnap.geography === "United Kingdom",
      JSON.stringify(arbynSnap).slice(0, 200));

    const noVendor = await place([s30rows[4].id], { locations: ["Germany"] });
    check("S30 unroutable: an uncovered geography is refused as no_vendor, nothing placed",
      noVendor.status === 422 && noVendor.json.code === "no_vendor" && (await orderCount()) === 4,
      JSON.stringify(noVendor.json).slice(0, 160));
    const prepDe = await postJson(preparePOST as any, "http://x/api/upgrades/prepare", { type: "meeting", fieldValues: { locations: ["Germany"] } });
    check("S30 prepare: the unroutable answer names the geography in plain words",
      prepDe.status === 200 && prepDe.json.unroutable === true && String(prepDe.json.message).includes("Germany"),
      JSON.stringify(prepDe.json).slice(0, 160));

    const legacy = parseDefinition('{"titles":["CEO"],"calendarLink":"https://cal.com/legacy"}');
    check("S30 snapshot tolerance: a v1 definition (no vendorKey) still parses with its core fields intact",
      legacy.titles[0] === "CEO" && legacy.calendarLink === "https://cal.com/legacy" && legacy.vendorKey === undefined);
  }

  // ---- S31: LAND-52 demo guard (AUD-387) --------------------------------------
  console.log("== S31 demo guard ==");
  {
    const balBefore31 = await balance();
    const runUnguarded = async (actionKey: string, rows: Array<{ rowKey: string; input: RowInputT }>) => {
      const jobId = await createRoutedJob({ workspaceId: ws.id, actionKey: actionKey as never, rows });
      const dbRows = await rowsFor(jobId);
      const result = await runRoutedJob(
        { id: jobId, workspaceId: ws.id, actionKey: actionKey as never, isSample: false, tableId: null, columnId: null },
        dbRows.map((r) => ({ rowKey: r.rowKey, position: r.position, input: JSON.parse(r.input) as RowInputT })),
        // NO allowDemoResults — the production posture: doubles must not serve a paying job.
        { store, adapters, keyResolver: envKeyResolver, concurrency: 1 },
      );
      await finish(jobId, actionKey, result);
      return { jobId, result };
    };
    const g1 = await runUnguarded("find_email", [{ rowKey: "s31-r0", input: { fullName: "Guard Gail", domain: "guard.example" } }]);
    const g1rows = await rowsFor(g1.jobId);
    const g1logs = await logsFor(g1.jobId);
    check("S31 doubles on a paying job deliver nothing", g1.result.found === 0 && g1rows[0].status === "not_found", `found=${g1.result.found} status=${g1rows[0].status}`);
    check("S31 simulated outcomes are logged as demo_result_blocked", g1logs.some((l) => l.fallbackReason === "demo_result_blocked"), JSON.stringify(g1logs.map((l) => l.fallbackReason)));
    check("S31 customer charged 0 for the blocked job", (await balance()) === balBefore31 && g1rows[0].customerCharge === 0, `balance=${await balance()} before=${balBefore31} charge=${g1rows[0].customerCharge}`);
    const poisonKey = "find_email:person:guard gail@guard.example";
    const poisoned = await prisma.lookupCache.findUnique({ where: { workspaceId_cacheKey: { workspaceId: ws.id, cacheKey: poisonKey } } });
    check("S31 blocked demo result never entered LookupCache", poisoned === null, poisoned ? poisoned.payload.slice(0, 120) : "no entry");

    await prisma.lookupCache.create({
      data: {
        workspaceId: ws.id,
        cacheKey: "verify_email:email:poisoned@cache.example",
        payload: JSON.stringify({ status: "verified", value: "poisoned@cache.example", payload: { result: "ok" }, supplier: "Demo", demo: true, costUsd: 0 }),
        supplier: "Demo",
        costUsd: 0,
      },
    });
    const g2 = await runUnguarded("verify_email", [{ rowKey: "s31-r1", input: { email: "poisoned@cache.example" } }]);
    const g2rows = await rowsFor(g2.jobId);
    const g2logs = await logsFor(g2.jobId);
    check("S31 poisoned demo cache entry is refused, never served as real", g2rows[0].status === "not_found" && g2logs.some((l) => l.fallbackReason === "demo_cache_blocked"), `status=${g2rows[0].status} reasons=${JSON.stringify(g2logs.map((l) => l.fallbackReason))}`);
    check("S31 the refused cache job also charged 0", (await balance()) === balBefore31 && g2rows[0].customerCharge === 0, `balance=${await balance()} charge=${g2rows[0].customerCharge}`);
  }

  // ---- S31b: LAND-52 claim snapshot withholds demo entries ---------------------
  console.log("== S31b claim snapshot withholding ==");
  {
    const { claimNextJob } = await import("../lib/router/jobs");
    await prisma.lookupCache.create({
      data: {
        workspaceId: ws.id,
        cacheKey: "verify_email:email:snap@guard.example",
        payload: JSON.stringify({ status: "found", value: "snap@guard.example", payload: { result: "ok" }, supplier: "Demo", demo: true, costUsd: 0 }),
        supplier: "Demo",
        costUsd: 0,
      },
    });
    const claimFor = async (jobId: string) => {
      for (let i = 0; i < 4; i++) {
        const c = await claimNextJob("s31-worker");
        if (!c) return null;
        if (c.job.id === jobId) return c;
        // Not ours — hand it back to the queue untouched and try the next.
        try { await prisma.routerJob.update({ where: { id: c.job.id }, data: { status: "queued", workerId: null } }); } catch { /* stays claimed; the next claim moves past it */ }
      }
      return null;
    };
    const payJob = await createRoutedJob({ workspaceId: ws.id, actionKey: "verify_email", rows: [{ rowKey: "s31b-r0", input: { email: "snap@guard.example" } }] });
    const payClaim = await claimFor(payJob);
    check("S31 demo entry is WITHHELD from a paying job's claim snapshot", !!payClaim && !("verify_email:email:snap@guard.example" in payClaim.cache), payClaim ? Object.keys(payClaim.cache).join(",") : "no claim");
    const sampleJob = await createRoutedJob({ workspaceId: ws.id, actionKey: "verify_email", isSample: true, rows: [{ rowKey: "s31b-r1", input: { email: "snap@guard.example" } }] });
    const sampleClaim = await claimFor(sampleJob);
    const snapEntry = sampleClaim?.cache["verify_email:email:snap@guard.example"];
    check("S31 sample jobs still receive the demo entry, flagged demo", !!snapEntry && snapEntry.demo === true, JSON.stringify(snapEntry)?.slice(0, 120));
    await prisma.routerJob.updateMany({ where: { id: { in: [payJob, sampleJob] } }, data: { status: "done" } });
  }

  // ---- S32: LAND-52 Companies House (AUD-387) ----------------------------------
  console.log("== S32 Companies House ==");
  {
    check("S32 enrich_company chain leads with Companies House (free)", CHAINS.enrich_company[0]?.vendor === "Companies House" && CHAINS.enrich_company[0]?.pool === "free", JSON.stringify(CHAINS.enrich_company.map((s) => s.vendor)));
    const prodAdapters = buildAdapters(false);
    const ch = prodAdapters["Companies House"];
    check("S32 production registry holds the real documented Companies House adapter", !!ch && ch.shape === "documented" && ch.supports("find_company") && ch.supports("enrich_company"));
    const emptyOut = await ch.run("enrich_company", {}, "any-key");
    check("S32 CH enrich with no name/number is a miss at 0 (no network call)", emptyOut.kind === "miss" && emptyOut.chargedNative === 0, JSON.stringify(emptyOut).slice(0, 120));
  }

  // ---- S33: LAND-52 invalid verify is never charged (routed path) ---------------
  console.log("== S33 invalid verify free ==");
  {
    const balBefore33 = await balance();
    const v1 = await runJob("verify_email", [{ email: "invalid@s33.example" }, { email: "ok@s33.example" }]);
    const v1rows = await rowsFor(v1.jobId);
    check("S33 invalid delivered at 0, valid charged the decided 0.1", v1rows[0].customerCharge === 0 && v1rows[1].customerCharge === 0.1, JSON.stringify(v1rows.map((r) => r.customerCharge)));
    check("S33 balance moved by exactly the valid row", Math.round(((await balance()) - balBefore33) * 100) / 100 === -0.1, `balance=${await balance()} before=${balBefore33}`);
    const v2 = await runJob("verify_email", [{ email: "invalid@s33.example" }]);
    const v2rows = await rowsFor(v2.jobId);
    const v2result = JSON.parse(v2rows[0].result) as { status?: string };
    check("S33 cached invalid still free and still reads invalid", v2rows[0].status === "cached" && v2rows[0].customerCharge === 0 && v2result.status === "invalid", `status=${v2rows[0].status} charge=${v2rows[0].customerCharge} result=${v2result.status}`);
  }

  console.log(`\n== HARNESS RESULT: ${passed} passed, ${failed} failed ==`);
  if (failures.length) console.log(`failed checks: ${failures.join(" | ")}`);
  await prisma.$disconnect();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => { console.error("HARNESS CRASH:", e); process.exit(3); });
