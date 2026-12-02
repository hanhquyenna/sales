import { prisma } from "../prisma";
import { DbStore } from "./store-db";
import type { ClayJobPackage } from "./clay-package";
import { failJob } from "./jobs";
import { applyWorkerReport } from "./report";
import type { WorkerReport } from "./store-memory";
import type { RouterActionKey } from "./types";

// Platform side of the session-account sync (spec §L, AUD-249a for
// the session kind). The worker on Mac 2 is the only writer of
// session state: it discovers the registered session accounts, checks
// each held session locally (the session never leaves that machine),
// and reports liveness + the vendor-side balance back here. Nothing
// in this file — or anywhere on the platform — ever sees a session
// cookie or a credential.

export interface SessionAccountView {
  accountKey: string;
  vendor: string;
  label: string;
  sessionRef: string | null; // e.g. Clay workspace id
}

export async function listSessionAccounts(): Promise<SessionAccountView[]> {
  const rows = await prisma.vendorAccount.findMany({
    where: { connectionType: "session", enabled: true },
    orderBy: { createdAt: "asc" },
  });
  return rows.map((a) => ({
    accountKey: a.accountKey ?? a.id,
    vendor: a.vendor,
    label: a.label,
    sessionRef: a.sessionRef,
  }));
}

export type SessionState = "alive" | "expired" | "unreachable";

export interface SessionStatusReport {
  accountKey: string;
  sessionState: SessionState;
  detail?: string;
  // Vendor-side balance in native units (Clay: credits remaining),
  // plus the pool total when the vendor shows one ("671 / 2K") so the
  // quota bar's baseline is the plan total, not the remainder.
  balanceNative?: number | null;
  balanceTotalNative?: number | null;
}

const STATE_REASON: Record<SessionState, string> = {
  alive: "",
  expired: "Session expired — sign-in needed on the worker machine",
  unreachable: "Session could not be checked from the worker",
};

// Apply one batch of worker session reports. Returns the accountKeys
// applied and the ones skipped (unknown key, or not a session
// account) so the worker can log drift between the two sides.
export async function applySessionStatusReports(
  reports: SessionStatusReport[],
): Promise<{ applied: string[]; unknown: string[] }> {
  const applied: string[] = [];
  const unknown: string[] = [];
  const store = new DbStore();
  for (const r of reports) {
    const account = await prisma.vendorAccount.findUnique({ where: { accountKey: r.accountKey } });
    if (!account || account.connectionType !== "session") {
      unknown.push(r.accountKey);
      continue;
    }
    const detail = (r.detail ?? "").slice(0, 300);
    await prisma.vendorAccount.update({
      where: { id: account.id },
      data: {
        sessionState: r.sessionState,
        sessionCheckedAt: new Date(),
        sessionDetail: detail,
        // §L: a failed check flags the account unhealthy (Admin shows
        // it, the guided-run gate reads sessionState); a live check
        // marks it connected. "stale" is the existing unhealthy-but-
        // not-dead status the admin pill already renders.
        status: r.sessionState === "alive" ? "connected" : "stale",
        statusReason: r.sessionState === "alive" ? "" : detail || STATE_REASON[r.sessionState],
      },
    });
    // Balances only ever move on a LIVE check — an expired or
    // unreachable session reports no numbers, and stale figures are
    // never dressed up as fresh ones.
    if (r.sessionState === "alive" && typeof r.balanceNative === "number" && r.balanceNative >= 0) {
      await store.recordSyncedBalance(account.id, { balanceNative: r.balanceNative, source: "session" });
      // recordSyncedBalance sets the quota baseline to the balance
      // itself; when the vendor reported a pool total ("671 / 2K"),
      // the baseline is that total.
      if (typeof r.balanceTotalNative === "number" && r.balanceTotalNative > r.balanceNative) {
        await prisma.vendorAccount.update({
          where: { id: account.id },
          data: { balanceBaselineNative: r.balanceTotalNative },
        });
      }
    }
    applied.push(r.accountKey);
  }
  return { applied, unknown };
}

// Store a worker-assembled Clay guided-run package on its job. Only a
// job that ended waiting_external (the Clay route was the last
// resort) may receive one.
export async function saveClayPackage(jobId: string, pkg: ClayJobPackage): Promise<"saved" | "job_not_found" | "job_not_waiting_external"> {
  const job = await prisma.routerJob.findUnique({ where: { id: jobId } });
  if (!job) return "job_not_found";
  if (job.status !== "waiting_external") return "job_not_waiting_external";
  await prisma.routerJob.update({
    where: { id: jobId },
    data: { clayPackage: JSON.stringify(pkg), clayPackageAt: new Date() },
  });
  return "saved";
}

// ---- Clay driver (AUD-253 unattended driver, owner order 2 Dec
// 2026): the worker-side driver discovers the jobs below, runs each
// package in Clay on Mac 2, and posts the outcome back. Results go
// through applyWorkerReport — the exact write-back API-vendor jobs
// use — so harvested rows land in the customer's table, charges post
// to the ledger, and the job completes. A failed run fails the job
// with the driver's reason on it; nothing is silently retried or
// dressed up.

export interface ClayDriverJobView {
  jobId: string;
  actionKey: RouterActionKey;
  isSample: boolean;
  tableName: string | null;
  package: ClayJobPackage;
  account: { id: string; accountKey: string; sessionRef: string | null } | null;
}

export async function listClayDriverJobs(): Promise<ClayDriverJobView[]> {
  const jobs = await prisma.routerJob.findMany({
    where: { status: "waiting_external", clayPackage: { not: null } },
    orderBy: { createdAt: "asc" },
  });
  const views: ClayDriverJobView[] = [];
  for (const job of jobs) {
    let pkg: ClayJobPackage | null = null;
    try {
      pkg = JSON.parse(job.clayPackage as string) as ClayJobPackage;
    } catch { /* unreadable package: not driver-servable */ }
    if (!pkg || pkg.kind !== "clay-guided-run") continue;
    let account: ClayDriverJobView["account"] = null;
    if (pkg.sessionAccountKey) {
      const acc = await prisma.vendorAccount.findUnique({ where: { accountKey: pkg.sessionAccountKey } });
      if (acc) account = { id: acc.id, accountKey: acc.accountKey ?? acc.id, sessionRef: acc.sessionRef };
    }
    const table = job.tableId
      ? await prisma.dataTable.findUnique({ where: { id: job.tableId }, select: { name: true } })
      : null;
    views.push({
      jobId: job.id,
      actionKey: job.actionKey as RouterActionKey,
      isSample: job.isSample,
      tableName: table?.name ?? null,
      package: pkg,
      account,
    });
  }
  return views;
}

export type ClayDriverOutcomeBody =
  | { outcome: "completed" | "partial"; report: WorkerReport; incompleteReason?: string }
  | { outcome: "failed"; failureReason: string; detail?: string };

export async function applyClayDriverOutcome(
  jobId: string,
  body: ClayDriverOutcomeBody,
): Promise<"applied" | "job_not_found" | "job_not_waiting_external" | "no_package"> {
  const job = await prisma.routerJob.findUnique({ where: { id: jobId } });
  if (!job) return "job_not_found";
  if (job.status !== "waiting_external") return "job_not_waiting_external";
  if (!job.clayPackage) return "no_package";
  if (body.outcome === "failed") {
    await failJob(jobId, `clay_driver:${body.failureReason}${body.detail ? ` — ${body.detail.slice(0, 240)}` : ""}`);
    return "applied";
  }
  await applyWorkerReport(jobId, body.report);
  if (body.outcome === "partial") {
    await prisma.routerJob.update({
      where: { id: jobId },
      data: { error: `clay_driver_partial:${(body.incompleteReason ?? "incomplete").slice(0, 240)}` },
    });
  }
  return "applied";
}
