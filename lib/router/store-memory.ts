import { cacheKeyFor } from "./cache-key";
import { parseActionHealth } from "./types";
import type { ClaimedJob } from "./jobs";
import type {
  AccountState,
  RouterActionKey,
  RouterStore,
  RoutedJobInfo,
  RoutedRow,
  RowInput,
  StepRecord,
} from "./types";

// In-memory RouterStore for the headless worker. Built from the claim
// snapshot (accounts, prices, cache, other jobs' holds, customer
// balance); every mutation the engine makes is recorded into a
// WorkerReport which the worker posts back and the platform applies
// transactionally (lib/router/report.ts). The worker never writes the
// platform database directly.

export interface WorkerReport {
  workerId: string;
  found: number;
  total: number;
  waitingExternal: boolean;
  durationMs: number;
  rowsPerSec: number;
  rows: Array<{ rowKey: string; status: string; result: Record<string, unknown>; vendorUsed: string | null; customerCharge: number }>;
  steps: Array<StepRecord & { actionKey: RouterActionKey }>;
  spends: Array<{ accountId: string; accountKey: string; pool: "free" | "paid"; native: number }>;
  charges: Array<{ rowKey: string; amount: number; reason: string }>;
  badResults: string[]; // accountIds
  disabled: Array<{ accountId: string; reason: string }>;
  cacheWrites: Array<{ cacheKey: string; result: Record<string, unknown>; supplier: string; costUsd: number }>;
  reservations: Array<{ accountId: string; accountKey: string; actionKey: RouterActionKey; pool: "free" | "paid"; amountNative: number; consumedNative: number }>;
}

interface LocalReservation {
  id: string;
  accountId: string;
  accountKey: string;
  actionKey: RouterActionKey;
  pool: "free" | "paid";
  amountNative: number;
  consumedNative: number;
  state: "held" | "settled";
}

export class MemoryStore implements RouterStore {
  private accounts: AccountState[];
  private prices: Map<string, number>;
  private cacheSnapshot: ClaimedJob["cache"];
  private heldByOthers: Map<string, number>;
  private reservations: LocalReservation[] = [];
  private balance: number;
  readonly report: WorkerReport;

  constructor(claim: ClaimedJob, workerId: string) {
    this.accounts = claim.accounts.map((a: any) => ({
      id: a.id,
      accountKey: a.accountKey ?? a.id,
      vendor: a.vendor,
      label: a.label,
      enabled: a.enabled,
      connectionType: a.connectionType ?? "api_key",
      apiKeyRef: a.apiKeyRef,
      sessionRef: a.sessionRef ?? null,
      sessionState: a.sessionState ?? "",
      sessionCheckedAt: a.sessionCheckedAt ? new Date(a.sessionCheckedAt) : null,
      sessionDetail: a.sessionDetail ?? "",
      balanceNative: a.balanceNative,
      freeBalanceNative: a.freeBalanceNative,
      balanceUnit: a.balanceUnit,
      nativeToUsd: a.nativeToUsd,
      status: a.status,
      lastSyncedAt: a.lastSyncedAt ? new Date(a.lastSyncedAt) : null,
      healthState: a.healthState ?? "",
      healthDetail: a.healthDetail ?? "",
      actionHealth: parseActionHealth(typeof a.actionHealth === "string" ? a.actionHealth : JSON.stringify(a.actionHealth ?? {})),
    }));
    this.prices = new Map(claim.prices.map((p) => [`${p.vendor}|${p.actionKey}`, p.priceUsd]));
    this.cacheSnapshot = claim.cache;
    this.heldByOthers = new Map(Object.entries(claim.heldByOthers));
    this.balance = claim.customerBalance;
    this.report = {
      workerId,
      found: 0,
      total: 0,
      waitingExternal: false,
      durationMs: 0,
      rowsPerSec: 0,
      rows: [],
      steps: [],
      spends: [],
      charges: [],
      badResults: [],
      disabled: [],
      cacheWrites: [],
      reservations: [],
    };
  }

  // AUD-249a: after the worker's pre-job sync pass, the platform's
  // account rows are fresher than the claim snapshot (health stamps
  // and synced balances landed after the claim was built). Merge the
  // fresh state into the snapshot so THIS job already routes on it —
  // the §J rule is a fresh check of the account before it is used.
  applyAccountSync(rows: Array<Record<string, any>>): void {
    for (const row of rows) {
      const acc = this.accounts.find((a) => a.id === row.id);
      if (!acc) continue;
      acc.healthState = row.healthState ?? acc.healthState;
      acc.healthDetail = row.healthDetail ?? acc.healthDetail;
      acc.actionHealth = parseActionHealth(typeof row.actionHealth === "string" ? row.actionHealth : JSON.stringify(row.actionHealth ?? {}));
      if (row.balanceNative !== undefined) acc.balanceNative = row.balanceNative;
      if (row.freeBalanceNative !== undefined) acc.freeBalanceNative = row.freeBalanceNative;
      if (row.status !== undefined) acc.status = row.status;
      if (row.enabled !== undefined) acc.enabled = row.enabled;
      acc.lastSyncedAt = row.lastSyncedAt ? new Date(row.lastSyncedAt) : acc.lastSyncedAt;
    }
  }

  async listAccounts(vendor: string): Promise<AccountState[]> {
    return this.accounts.filter((a) => a.vendor === vendor);
  }

  async priceUsd(vendor: string, action: RouterActionKey): Promise<number | null> {
    return this.prices.get(`${vendor}|${action}`) ?? null;
  }

  async getCache(_workspaceId: string, action: RouterActionKey, input: RowInput) {
    return this.cacheSnapshot[cacheKeyFor(action, input)] ?? null;
  }

  async putCache(_workspaceId: string, action: RouterActionKey, input: RowInput, result: Record<string, unknown>, supplier: string, costUsd: number) {
    this.report.cacheWrites.push({ cacheKey: cacheKeyFor(action, input), result, supplier, costUsd });
  }

  async heldNative(accountId: string, pool: "free" | "paid"): Promise<number> {
    const others = this.heldByOthers.get(`${accountId}|${pool}`) ?? 0;
    const own = this.reservations
      .filter((r) => r.accountId === accountId && r.pool === pool && r.state === "held")
      .reduce((s, r) => s + Math.max(0, r.amountNative - r.consumedNative), 0);
    return others + own;
  }

  async reserve(jobId: string, account: AccountState, action: RouterActionKey, pool: "free" | "paid", amountNative: number): Promise<string> {
    const id = `local-${this.reservations.length + 1}`;
    this.reservations.push({ id, accountId: account.id, accountKey: account.accountKey, actionKey: action, pool, amountNative, consumedNative: 0, state: "held" });
    return id;
  }

  async consumeReservation(reservationId: string, native: number): Promise<void> {
    const r = this.reservations.find((x) => x.id === reservationId);
    if (r) r.consumedNative += native;
  }

  async settleJobReservations(_jobId: string): Promise<void> {
    for (const r of this.reservations) {
      r.state = "settled";
      this.report.reservations.push({
        accountId: r.accountId,
        accountKey: r.accountKey,
        actionKey: r.actionKey,
        pool: r.pool,
        amountNative: r.amountNative,
        consumedNative: r.consumedNative,
      });
    }
  }

  async decrementBalance(accountId: string, pool: "free" | "paid", native: number): Promise<void> {
    const acc = this.accounts.find((a) => a.id === accountId);
    if (!acc) return;
    if (pool === "free") acc.freeBalanceNative = Math.max(0, (acc.freeBalanceNative ?? 0) - native);
    else acc.balanceNative = Math.max(0, (acc.balanceNative ?? 0) - native);
    const existing = this.report.spends.find((s) => s.accountId === accountId && s.pool === pool);
    if (existing) existing.native += native;
    else this.report.spends.push({ accountId, accountKey: acc.accountKey, pool, native });
  }

  async disableAccount(accountId: string, reason: string): Promise<void> {
    const acc = this.accounts.find((a) => a.id === accountId);
    if (acc) {
      acc.status = "disabled";
      acc.enabled = false;
    }
    this.report.disabled.push({ accountId, reason });
  }

  async markAccountStale(accountId: string): Promise<void> {
    const acc = this.accounts.find((a) => a.id === accountId);
    if (acc && acc.status === "connected") acc.status = "stale";
  }

  async recordBadResult(accountId: string): Promise<void> {
    this.report.badResults.push(accountId);
  }

  async logStep(_jobId: string, action: RouterActionKey, rec: StepRecord): Promise<void> {
    this.report.steps.push({ ...rec, actionKey: action });
  }

  private cursors = new Map<string, number>();
  async getRotationCursor(key: string): Promise<number> {
    return this.cursors.get(key) ?? 0;
  }
  async setRotationCursor(key: string, n: number): Promise<void> {
    this.cursors.set(key, n);
  }

  async chargeCustomer(_job: RoutedJobInfo, row: RoutedRow, amountCredits: number, reason: string): Promise<void> {
    if (amountCredits <= 0) return;
    if (this.balance < amountCredits) throw new Error("insufficient_credits");
    this.balance -= amountCredits;
    this.report.charges.push({ rowKey: row.rowKey, amount: amountCredits, reason });
  }

  async customerBalance(_workspaceId: string): Promise<number> {
    return this.balance;
  }

  async saveRowResult(_jobId: string, row: RoutedRow, r: { status: "found" | "not_found" | "cached"; result: Record<string, unknown>; vendorUsed: string | null; customerCharge: number }): Promise<void> {
    this.report.rows.push({ rowKey: row.rowKey, status: r.status, result: r.result, vendorUsed: r.vendorUsed, customerCharge: r.customerCharge });
  }

  finish(result: { found: number; total: number; waitingExternal: boolean; durationMs: number; rowsPerSec: number }): WorkerReport {
    this.report.found = result.found;
    this.report.total = result.total;
    this.report.waitingExternal = result.waitingExternal;
    this.report.durationMs = result.durationMs;
    this.report.rowsPerSec = result.rowsPerSec;
    return this.report;
  }
}
