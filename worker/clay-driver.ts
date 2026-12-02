import type { ClayJobPackage } from "../lib/router/clay-package";
import type { WorkerReport } from "../lib/router/store-memory";
import type { ClaySessionVerdict } from "./clay-session";
import {
  buildDriverPlan,
  buildDriverReport,
  checkSpendGuard,
  driverReasonOf,
  mapHarvest,
  packageToCsv,
  parseCsv,
  ClayDriverError,
  type ClayColumnPlan,
  type ClayDriverReason,
  type DriverAccountRef,
} from "./clay-driver-core";

// Clay driver — ORCHESTRATION (AUD-253 unattended driver). The pass
// discovers jobs the platform holds in waiting_external WITH a
// guided-run package (the seam lib/router/clay-package.ts assembles),
// runs each one in Clay through the adapter, and posts the outcome
// back to /api/worker/jobs/<id>/clay-results, which applies it
// through the same write-back as any API-vendor report.
//
// Serial by construction: the Clay profile is a single browser, so
// jobs run ONE at a time, oldest first. Honesty rules:
//  - a session that is not verifiably alive runs NOTHING (the job
//    stays waiting_external for the next pass);
//  - a refused/failed job carries its specific reason — nothing is
//    invented, no partial result is dressed up as complete;
//  - the ephemeral table is deleted after harvest (AUD-253); a
//    delete failure is flagged on the report, never hidden.

export interface ClayTableRef {
  tableId: string | null;
  url: string;
  name: string;
}

// The browser surface the driver needs. The Playwright
// implementation is clay-driver-browser.ts; the harness drives a
// stub implementing this same interface.
export interface ClayDriverAdapter {
  checkSession(workspaceId: string | null): Promise<ClaySessionVerdict>;
  readBalanceCredits(): Promise<number | null>;
  createTableFromCsv(args: { workspaceId: string | null; tableName: string; csv: string }): Promise<ClayTableRef>;
  setTableManual(table: ClayTableRef): Promise<void>;
  addActionColumn(table: ClayTableRef, plan: ClayColumnPlan): Promise<{ columnName: string }>;
  pollColumnRun(table: ClayTableRef, columnName: string, timeoutMs: number): Promise<void>;
  exportTableCsv(table: ClayTableRef): Promise<string>;
  deleteTable(table: ClayTableRef): Promise<boolean>;
  close(): Promise<void>;
}

export interface ClayDriverJob {
  jobId: string;
  actionKey: ClayJobPackage["actionKey"];
  isSample: boolean;
  tableName: string | null;
  package: ClayJobPackage;
  account: (DriverAccountRef & { sessionRef: string | null }) | null;
}

export type ClayDriverJobOutcome =
  | { jobId: string; outcome: "completed" | "partial"; found: number; total: number; spendNative: number | null }
  | { jobId: string; outcome: "skipped"; reason: ClayDriverReason; detail: string }
  | { jobId: string; outcome: "failed"; reason: ClayDriverReason; detail: string };

export interface ClayDriverPassResult {
  jobs: ClayDriverJobOutcome[];
}

type ApiFn = (path: string, body: unknown) => Promise<{ status: number; json: any }>;

export interface ClayDriverDeps {
  api: ApiFn;
  workerId: string;
  profileDir: string;
  createAdapter: (profileDir: string) => ClayDriverAdapter;
  log: (msg: string) => void;
  pollTimeoutMs?: number;
  now?: () => number;
}

const DEFAULT_POLL_TIMEOUT_MS = 600_000; // 10 min — job packages are row-scoped and small

async function postFailure(deps: ClayDriverDeps, jobId: string, reason: ClayDriverReason, detail: string): Promise<ClayDriverJobOutcome> {
  const posted = await deps.api(`/api/worker/jobs/${jobId}/clay-results`, {
    workerId: deps.workerId,
    outcome: "failed",
    failureReason: reason,
    detail,
  });
  if (posted.status !== 200) {
    deps.log(`Clay driver: job ${jobId} failure post rejected (HTTP ${posted.status}) — the job stays waiting_external.`);
    return { jobId, outcome: "skipped", reason: "platform_rejected", detail: `failure post HTTP ${posted.status}` };
  }
  return { jobId, outcome: "failed", reason, detail };
}

async function runOneJob(deps: ClayDriverDeps, job: ClayDriverJob): Promise<ClayDriverJobOutcome> {
  const { log } = deps;
  const pkg = job.package;
  const startedAt = (deps.now ?? Date.now)();

  if (!job.account || !pkg.sessionAccountKey) {
    return { jobId: job.jobId, outcome: "skipped", reason: "package_not_ready", detail: "No Clay session account is registered for this package" };
  }
  const account: DriverAccountRef & { sessionRef: string | null } = job.account;
  const planResult = buildDriverPlan(pkg);
  if (!planResult.ok) {
    // A package the driver can never serve (unsupported action, no
    // rows): fail it terminally with the reason rather than letting
    // it wait forever.
    return postFailure(deps, job.jobId, planResult.reason, planResult.detail);
  }
  const plan = planResult.column;

  const adapter = deps.createAdapter(deps.profileDir);
  let table: ClayTableRef | null = null;
  try {
    // 1–2. Session pre-check + balance (the verdict's own balance
    // read is reused; a separate read only happens when the check
    // reached the shell without a visible figure).
    const verdict = await adapter.checkSession(account.sessionRef ?? pkg.clayWorkspaceId);
    if (verdict.state !== "alive") {
      // Report the fresh state so Admin + the router see it, then
      // leave the job waiting — a later pass retries when the
      // session is back.
      await deps.api("/api/worker/session-status", {
        workerId: deps.workerId,
        reports: [{ accountKey: account.accountKey, sessionState: verdict.state, detail: verdict.detail }],
      }).catch(() => {});
      return {
        jobId: job.jobId,
        outcome: "skipped",
        reason: verdict.state === "expired" ? "session_expired" : "session_unreachable",
        detail: verdict.detail,
      };
    }
    const balanceBefore = verdict.balanceNative ?? (await adapter.readBalanceCredits());
    // 3. Spend guard.
    const guard = checkSpendGuard({ plan, rowCount: pkg.rows.length, balanceNative: balanceBefore });
    if (!guard.ok) {
      if (guard.reason === "balance_unreadable") {
        return { jobId: job.jobId, outcome: "skipped", reason: guard.reason, detail: guard.detail };
      }
      return postFailure(deps, job.jobId, guard.reason, guard.detail);
    }

    // 4–5. Ephemeral table + Manual mode.
    try {
      table = await adapter.createTableFromCsv({
        workspaceId: account.sessionRef ?? pkg.clayWorkspaceId,
        tableName: pkg.ephemeralTable.name,
        csv: packageToCsv(pkg),
      });
    } catch (e) {
      throw new ClayDriverError("table_create_failed", `Ephemeral table creation failed: ${(e as Error)?.message ?? e}`);
    }
    try {
      await adapter.setTableManual(table);
    } catch (e) {
      throw new ClayDriverError("manual_mode_failed", `Could not turn auto-run off on the ephemeral table: ${(e as Error)?.message ?? e}`);
    }

    // 6–7. The one action column + its run.
    let columnName: string;
    try {
      const added = await adapter.addActionColumn(table, plan);
      columnName = added.columnName;
    } catch (e) {
      throw new ClayDriverError("column_add_failed", `Could not add/run the "${plan.clayToolName}" column: ${(e as Error)?.message ?? e}`);
    }
    await adapter.pollColumnRun(table, columnName, deps.pollTimeoutMs ?? DEFAULT_POLL_TIMEOUT_MS);

    // 8. Harvest.
    let csv: string;
    try {
      csv = await adapter.exportTableCsv(table);
    } catch (e) {
      throw new ClayDriverError("harvest_failed", `CSV export of the ephemeral table failed: ${(e as Error)?.message ?? e}`);
    }
    const clayRows = parseCsv(csv);
    const harvest = mapHarvest(pkg, plan, clayRows);
    if (harvest.unmatchedClayRows > 0) {
      throw new ClayDriverError("harvest_mismatch", `${harvest.unmatchedClayRows} exported row(s) match no package row — refusing to guess the mapping`);
    }

    // 9. Delete the ephemeral table (AUD-253) and verify.
    let tableDeleted = false;
    try {
      tableDeleted = await adapter.deleteTable(table);
    } catch {
      tableDeleted = false;
    }
    if (!tableDeleted) log(`Clay driver: WARNING — ephemeral table "${pkg.ephemeralTable.name}" could not be deleted/verified gone (job ${job.jobId}); flagged on the report.`);

    // 10. Spend = balance delta (unmeasured when the after-read fails).
    const balanceAfter = await adapter.readBalanceCredits().catch(() => null);
    const spendNative = balanceBefore != null && balanceAfter != null
      ? Math.max(0, Math.round((balanceBefore - balanceAfter) * 100) / 100)
      : null;

    // 11. Report.
    const incomplete = harvest.missingRowKeys.map((rowKey) => ({ rowKey, reason: "row_absent_from_clay_export" }));
    const report: WorkerReport = buildDriverReport({
      pkg,
      workerId: deps.workerId,
      account,
      tableName: job.tableName,
      harvested: harvest.harvested,
      incomplete,
      spendNative,
      tableDeleted,
      durationMs: (deps.now ?? Date.now)() - startedAt,
    });
    const outcome = incomplete.length > 0 ? "partial" : "completed";
    const posted = await deps.api(`/api/worker/jobs/${job.jobId}/clay-results`, {
      workerId: deps.workerId,
      outcome,
      report,
      ...(incomplete.length > 0 ? { incompleteReason: incomplete.map((i) => i.reason).join(",") } : {}),
    });
    if (posted.status !== 200) {
      log(`Clay driver: job ${job.jobId} results post rejected (HTTP ${posted.status} ${JSON.stringify(posted.json)}) — the job stays waiting_external and a later pass will re-run it.`);
      return { jobId: job.jobId, outcome: "skipped", reason: "platform_rejected", detail: `results post HTTP ${posted.status}` };
    }
    return { jobId: job.jobId, outcome, found: report.found, total: report.total, spendNative };
  } catch (e) {
    const reason = driverReasonOf(e);
    // Best-effort cleanup: an ephemeral table left behind violates
    // AUD-253, so a failed run still tries to delete it.
    if (table) {
      const cleaned = await adapter.deleteTable(table).catch(() => false);
      if (!cleaned) log(`Clay driver: WARNING — cleanup delete of "${pkg.ephemeralTable.name}" failed after a ${reason} failure (job ${job.jobId}).`);
    }
    return postFailure(deps, job.jobId, reason, (e as Error)?.message ?? String(e));
  } finally {
    await adapter.close().catch(() => {});
  }
}

// One driver pass: discover packaged waiting_external jobs and run
// them serially. Returns "unsupported" when the platform predates
// the clay-jobs endpoint (404) so the caller can latch it off.
export async function runClayDriverPass(deps: ClayDriverDeps): Promise<ClayDriverPassResult | "unsupported" | null> {
  const list = await deps.api("/api/worker/clay-jobs", { workerId: deps.workerId });
  if (list.status === 404) return "unsupported";
  if (list.status !== 200 || !Array.isArray(list.json?.jobs)) {
    deps.log(`Clay driver: job list failed (HTTP ${list.status}) — skipping this pass.`);
    return null;
  }
  const jobs = list.json.jobs as ClayDriverJob[];
  const outcomes: ClayDriverJobOutcome[] = [];
  for (const job of jobs) {
    try {
      const outcome = await runOneJob(deps, job);
      outcomes.push(outcome);
      deps.log(`Clay driver: job ${job.jobId} -> ${outcome.outcome}${outcome.outcome === "failed" || outcome.outcome === "skipped" ? ` (${outcome.reason})` : ""}.`);
    } catch (e: any) {
      deps.log(`Clay driver: job ${job.jobId} errored unexpectedly: ${e?.message ?? e} — left waiting_external.`);
      outcomes.push({ jobId: job.jobId, outcome: "skipped", reason: "driver_error", detail: String(e?.message ?? e) });
    }
  }
  return { jobs: outcomes };
}
