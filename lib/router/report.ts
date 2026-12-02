import { prisma } from "../prisma";
import { applyCredits } from "../credits";
import { DbStore } from "./store-db";
import type { WorkerReport } from "./store-memory";
import { completeJob } from "./jobs";

// Applies a worker's report to the platform database in one
// transaction: vendor spends drain account balances (local decrement —
// the quota bar moves immediately, before any vendor sync), routing
// steps land in the log, customer charges post to the ledger, row
// results are delivered into the customer's table, claim-time and
// worker-reported reservations settle, and the job completes with its
// coverage + timing summary.

export async function applyWorkerReport(jobId: string, report: WorkerReport): Promise<void> {
  const job = await prisma.routerJob.findUnique({ where: { id: jobId } });
  if (!job) throw new Error("job_not_found");
  const store = new DbStore();

  // Balances + quality + account state (each is its own small update;
  // the DbStore primitives keep the shapes identical to in-process runs).
  for (const spend of report.spends) {
    await store.decrementBalance(spend.accountId, spend.pool, spend.native);
  }
  for (const accountId of report.badResults) {
    await store.recordBadResult(accountId);
  }
  for (const d of report.disabled) {
    await store.disableAccount(d.accountId, d.reason);
  }

  await prisma.$transaction(async (tx) => {
    // Routing log.
    let totalCostUsd = 0;
    for (const s of report.steps) {
      const acc = s.accountId
        ? await tx.vendorAccount.findUnique({ where: { id: s.accountId }, select: { nativeToUsd: true } })
        : null;
      const costUsd = acc?.nativeToUsd != null ? s.costNative * acc.nativeToUsd : 0;
      totalCostUsd += costUsd;
      await tx.routingLog.create({
        data: {
          jobId,
          rowKey: s.rowKey,
          step: s.step,
          vendor: s.vendor,
          vendorAccountId: s.accountId,
          accountKey: s.accountKey,
          tier: s.tier,
          actionKey: s.actionKey,
          outcome: s.outcome,
          fallbackReason: s.fallbackReason,
          costNative: s.costNative,
          costUsd,
          costOurCredits: Math.round((costUsd / 0.1) * 100) / 100,
        },
      });
    }
    // Job-level summary row: total vendor cost + timing (speed is
    // measured, not assumed — duration also lands on the RouterJob).
    await tx.routingLog.create({
      data: {
        jobId,
        rowKey: null,
        step: 0,
        vendor: "-",
        tier: 0,
        actionKey: job.actionKey,
        outcome: "summary",
        fallbackReason: "",
        costNative: 0,
        costUsd: totalCostUsd,
        costOurCredits: Math.round((totalCostUsd / 0.1) * 100) / 100,
      },
    });
    // Reservations the worker held locally become platform rows in
    // their settled state; platform-side holds (claim time) settle too.
    for (const r of report.reservations) {
      await tx.jobReservation.create({
        data: {
          jobId,
          vendorAccountId: r.accountId,
          accountKey: r.accountKey,
          actionKey: r.actionKey,
          pool: r.pool,
          amountNative: r.amountNative,
          consumedNative: r.consumedNative,
          state: r.consumedNative > 0 ? "consumed" : "released",
        },
      });
    }
    // Customer charges → ledger. A charge that would overdraw is
    // skipped and noted on the job rather than breaking the report.
    let chargeError: string | null = null;
    const rowByKey = new Map(report.rows.map((r) => [r.rowKey, r]));
    for (const charge of report.charges) {
      // LAND-52 (AUD-387) billing-path guard: a result still flagged
      // demo on a non-sample job is NEVER charged, whatever the
      // report says — the engine already refuses to deliver one, and
      // this is the second lock on the same door (a misconfigured
      // worker cannot turn simulated results into ledger entries).
      const row = rowByKey.get(charge.rowKey);
      if (!job.isSample && (row?.result as { demo?: unknown } | undefined)?.demo === true) {
        if (row) row.customerCharge = 0;
        continue;
      }
      try {
        await applyCredits(tx, job.workspaceId, -charge.amount, charge.reason);
      } catch {
        chargeError = `charge_failed:${charge.rowKey}`;
        const row = rowByKey.get(charge.rowKey);
        if (row) row.customerCharge = 0;
      }
    }
    if (chargeError) {
      await tx.routerJob.update({ where: { id: jobId }, data: { error: chargeError } });
    }
  });

  // Row results (also delivers into the customer's table).
  const jobRows = await prisma.routerJobRow.findMany({ where: { jobId } });
  const posByKey = new Map(jobRows.map((r) => [r.rowKey, r.position]));
  for (const r of report.rows) {
    await store.saveRowResult(jobId, { rowKey: r.rowKey, position: posByKey.get(r.rowKey) ?? 0, input: {} }, {
      status: r.status as "found" | "not_found" | "cached",
      // LAND-49/52: stamp what this result cost the customer onto the
      // stored copy, like the in-process runner did — a later Report
      // refunds exactly this (lib/report-shared.ts).
      result: { ...(r.result as Record<string, unknown>), chargedCredits: r.customerCharge },
      vendorUsed: r.vendorUsed,
      customerCharge: r.customerCharge,
    });
  }

  // Cache writes from the run.
  for (const w of report.cacheWrites) {
    await prisma.lookupCache.upsert({
      where: { workspaceId_cacheKey: { workspaceId: job.workspaceId, cacheKey: w.cacheKey } },
      create: { workspaceId: job.workspaceId, cacheKey: w.cacheKey, payload: JSON.stringify(w.result), supplier: w.supplier, costUsd: w.costUsd },
      update: { payload: JSON.stringify(w.result), supplier: w.supplier, costUsd: w.costUsd },
    });
  }

  await store.settleJobReservations(jobId);
  await prisma.routerJob.update({
    where: { id: jobId },
    data: { durationMs: report.durationMs, rowsPerSec: report.rowsPerSec },
  });
  await completeJob(jobId, { found: report.found, total: report.total, waitingExternal: report.waitingExternal });
}
