import { prisma } from "../prisma";
import { applyCredits, getBalance, roundCredits } from "../credits";
import { CREDIT_USD } from "../pricing";
import { cacheKeyFor } from "./cache-key";
import { parseActionHealth } from "./types";
import { writeBackRunResult } from "../store";
import type { AccountState, RouterActionKey, RouterStore, RoutedJobInfo, RoutedRow, RowInput, StepRecord } from "./types";

// Prisma-backed RouterStore: used by the platform (job creation, worker
// report application) and by the verification harness. All mutations go
// through here so the ledger, balances, reservations and routing log
// stay consistent in one place.

function toAccountState(a: any): AccountState {
  return {
    id: a.id,
    accountKey: a.accountKey ?? a.id,
    vendor: a.vendor,
    label: a.label,
    enabled: a.enabled,
    connectionType: a.connectionType ?? "api_key",
    apiKeyRef: a.apiKeyRef,
    sessionRef: a.sessionRef ?? null,
    sessionState: a.sessionState ?? "",
    sessionCheckedAt: a.sessionCheckedAt ?? null,
    sessionDetail: a.sessionDetail ?? "",
    balanceNative: a.balanceNative,
    freeBalanceNative: a.freeBalanceNative,
    balanceUnit: a.balanceUnit,
    nativeToUsd: a.nativeToUsd,
    status: a.status,
    lastSyncedAt: a.lastSyncedAt,
    healthState: a.healthState ?? "",
    healthDetail: a.healthDetail ?? "",
    actionHealth: parseActionHealth(a.actionHealth),
  };
}

export class DbStore implements RouterStore {
  async listAccounts(vendor: string): Promise<AccountState[]> {
    const rows = await prisma.vendorAccount.findMany({
      where: { vendor },
      orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
    });
    return rows.map(toAccountState);
  }

  async priceUsd(vendor: string, action: RouterActionKey): Promise<number | null> {
    const row = await prisma.vendorPrice.findFirst({
      where: { vendor, actionKey: action, price: { not: null } },
      orderBy: { price: "asc" },
    });
    if (!row || row.price == null) return null;
    if (row.currency !== "USD") return null; // no FX rate is ever invented
    return row.price;
  }

  async getCache(workspaceId: string, action: RouterActionKey, input: RowInput) {
    const cacheKey = cacheKeyFor(action, input);
    const row = await prisma.lookupCache.findUnique({ where: { workspaceId_cacheKey: { workspaceId, cacheKey } } });
    if (!row) return null;
    try {
      const parsed = JSON.parse(row.payload);
      // LAND-52: demo detection matches the claim snapshot's — the
      // stored flag, or the DemoAdapter's name in the payload or the
      // supplier column (legacy run-cell entries).
      return { payload: parsed?.payload ?? parsed, value: parsed?.value, supplier: row.supplier, status: typeof parsed?.status === "string" ? parsed.status : undefined, demo: parsed?.demo === true || parsed?.supplier === "Demo" || row.supplier === "Demo" };
    } catch {
      return null;
    }
  }

  async putCache(workspaceId: string, action: RouterActionKey, input: RowInput, result: Record<string, unknown>, supplier: string, costUsd: number) {
    const cacheKey = cacheKeyFor(action, input);
    const payload = JSON.stringify(result);
    await prisma.lookupCache.upsert({
      where: { workspaceId_cacheKey: { workspaceId, cacheKey } },
      create: { workspaceId, cacheKey, payload, supplier, costUsd },
      update: { payload, supplier, costUsd },
    });
  }

  async heldNative(accountId: string, pool: "free" | "paid"): Promise<number> {
    const rows = await prisma.jobReservation.findMany({ where: { vendorAccountId: accountId, pool, state: "held" } });
    return rows.reduce((sum, r) => sum + Math.max(0, r.amountNative - r.consumedNative), 0);
  }

  async reserve(jobId: string, account: AccountState, action: RouterActionKey, pool: "free" | "paid", amountNative: number): Promise<string> {
    const row = await prisma.jobReservation.create({
      data: { jobId, vendorAccountId: account.id, accountKey: account.accountKey, actionKey: action, pool, amountNative, state: "held" },
    });
    return row.id;
  }

  async consumeReservation(reservationId: string, native: number): Promise<void> {
    if (native <= 0) return;
    await prisma.jobReservation.update({ where: { id: reservationId }, data: { consumedNative: { increment: native } } });
  }

  async settleJobReservations(jobId: string): Promise<void> {
    const held = await prisma.jobReservation.findMany({ where: { jobId, state: "held" } });
    for (const r of held) {
      await prisma.jobReservation.update({
        where: { id: r.id },
        data: { state: r.consumedNative > 0 ? "consumed" : "released" },
      });
    }
  }

  async decrementBalance(accountId: string, pool: "free" | "paid", native: number): Promise<void> {
    if (native <= 0) return;
    await prisma.$transaction(async (tx) => {
      const acc = await tx.vendorAccount.findUnique({ where: { id: accountId } });
      if (!acc) return;
      if (pool === "free") {
        const next = Math.max(0, (acc.freeBalanceNative ?? 0) - native);
        await tx.vendorAccount.update({ where: { id: accountId }, data: { freeBalanceNative: next } });
      } else {
        const next = Math.max(0, (acc.balanceNative ?? 0) - native);
        await tx.vendorAccount.update({ where: { id: accountId }, data: { balanceNative: next } });
      }
    });
  }

  async disableAccount(accountId: string, reason: string): Promise<void> {
    await prisma.vendorAccount.update({
      where: { id: accountId },
      data: { status: "disabled", enabled: false, statusReason: reason },
    });
  }

  async markAccountStale(accountId: string): Promise<void> {
    await prisma.vendorAccount.updateMany({ where: { id: accountId, status: "connected" }, data: { status: "stale" } });
  }

  async recordBadResult(accountId: string): Promise<void> {
    await prisma.vendorAccount.update({ where: { id: accountId }, data: { badResults: { increment: 1 } } });
  }

  // A real balance refresh (vendor API sync or a dashboard recording):
  // sets the current balance AND the quota-bar baseline, stamps the
  // sync time/source and marks the account connected. This is the only
  // path that moves the baseline — router decrements never do.
  async recordSyncedBalance(
    accountId: string,
    data: { balanceNative?: number | null; freeBalanceNative?: number | null; source: "api" | "dashboard" | "session" },
  ): Promise<void> {
    await prisma.vendorAccount.update({
      where: { id: accountId },
      data: {
        ...(data.balanceNative !== undefined ? { balanceNative: data.balanceNative, balanceBaselineNative: data.balanceNative } : {}),
        ...(data.freeBalanceNative !== undefined ? { freeBalanceNative: data.freeBalanceNative, freeBaselineNative: data.freeBalanceNative } : {}),
        lastSyncedAt: new Date(),
        syncSource: data.source,
        status: "connected",
        statusReason: "",
      },
    });
  }

  async logStep(jobId: string, action: RouterActionKey, rec: StepRecord): Promise<void> {
    let nativeToUsd: number | null = null;
    if (rec.accountId) {
      const acc = await prisma.vendorAccount.findUnique({ where: { id: rec.accountId }, select: { nativeToUsd: true } });
      nativeToUsd = acc?.nativeToUsd ?? null;
    }
    const costUsd = nativeToUsd != null ? rec.costNative * nativeToUsd : 0;
    await prisma.routingLog.create({
      data: {
        jobId,
        rowKey: rec.rowKey,
        step: rec.step,
        vendor: rec.vendor,
        vendorAccountId: rec.accountId,
        accountKey: rec.accountKey,
        tier: rec.tier,
        actionKey: action,
        outcome: rec.outcome,
        fallbackReason: rec.fallbackReason,
        costNative: rec.costNative,
        costUsd,
        costOurCredits: roundCredits(costUsd / CREDIT_USD),
      },
    });
  }

  async getRotationCursor(key: string): Promise<number> {
    const row = await prisma.appMeta.findUnique({ where: { key } });
    const n = row?.value ? parseInt(row.value, 10) : 0;
    return Number.isFinite(n) ? n : 0;
  }

  async setRotationCursor(key: string, n: number): Promise<void> {
    await prisma.appMeta.upsert({ where: { key }, create: { key, value: String(n) }, update: { value: String(n) } });
  }

  async chargeCustomer(job: RoutedJobInfo, _row: RoutedRow, amountCredits: number, reason: string): Promise<void> {
    if (amountCredits <= 0) return;
    await prisma.$transaction(async (tx) => {
      await applyCredits(tx, job.workspaceId, -amountCredits, reason);
    });
  }

  async customerBalance(workspaceId: string): Promise<number> {
    return getBalance(workspaceId);
  }

  async saveRowResult(jobId: string, row: RoutedRow, r: { status: "found" | "not_found" | "cached"; result: Record<string, unknown>; vendorUsed: string | null; customerCharge: number }): Promise<void> {
    await prisma.routerJobRow.update({
      where: { jobId_rowKey: { jobId, rowKey: row.rowKey } },
      data: { status: r.status, result: JSON.stringify(r.result), vendorUsed: r.vendorUsed, customerCharge: r.customerCharge },
    });
    // Deliver into the customer's table, exactly where the in-process
    // runner writes column results (data[`col_<columnId>`]).
    const job = await prisma.routerJob.findUnique({ where: { id: jobId } });
    if (job?.tableId && job?.columnId) {
      const tableRow = await prisma.tableRow.findFirst({ where: { id: row.rowKey, tableId: job.tableId } });
      if (tableRow) {
        const data = JSON.parse(tableRow.data) as Record<string, unknown>;
        data[`col_${job.columnId}`] = r.result;
        await prisma.tableRow.update({ where: { id: tableRow.id }, data: { data: JSON.stringify(data) } });
        // AUD-287 Slice 3: the RouterJob path finalises results too
        // (ai_write and external-worker reports) — a linked row's
        // result writes back into its store record, same as the
        // per-row run route. ai_write is not a write-back action, so
        // writeBackRunResult no-ops for it.
        const column = await prisma.tableColumn.findFirst({ where: { id: job.columnId } });
        if (column) {
          await writeBackRunResult(job.workspaceId, data as Record<string, any>, column.actionKey, r.result as Record<string, any>);
        }
      }
    }
  }
}
