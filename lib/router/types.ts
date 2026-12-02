// Router core types (30 Nov 2026, spec: backend-automation-plan-20261130
// §C–§F). Routing is ACCOUNT-level, 9Router-style: every chain step
// resolves to one or more vendor ACCOUNTS, each with its own balance,
// key and status; the router falls back account-to-account within a
// vendor before moving to the next vendor.

export type RouterActionKey =
  | "find_company"
  | "find_people"
  | "find_email"
  | "verify_email"
  | "enrich_person"
  | "enrich_company"
  | "find_mobile"
  // AUD-271: platform-run action (Vertex AI via the Cloud Run identity);
  // it has NO vendor chain and is never claimed by the external worker.
  | "ai_write";

export interface RowInput {
  firstName?: string;
  lastName?: string;
  fullName?: string;
  email?: string;
  domain?: string;
  company?: string;
  linkedinUrl?: string;
  companyNumber?: string;
  query?: string;
  // AUD-271 (ai_write): the lead's personalisation fields (identity +
  // base scalars + enrichment scalars, whitelisted at job creation) and
  // the pre-computed cache digest (brief + context + lead). Only the
  // fields the writing job needs — AUD-253 payload discipline.
  title?: string;
  fields?: Record<string, string>;
  aiCacheKey?: string;
}

export type AdapterErrorKind =
  | "timeout"
  | "rate_limited"
  | "key_invalid"
  | "insufficient_balance"
  | "offline"
  | "unsupported"
  | "error";

export interface AdapterOutcome {
  kind: "hit" | "miss" | "error";
  errorKind?: AdapterErrorKind;
  value?: string;
  payload: Record<string, unknown>;
  confidence?: number; // 0..1 when the vendor reports one
  chargedNative: number; // native units the vendor charged for this attempt
  demo?: boolean; // true when produced by a test double
}

export interface VendorAdapter {
  vendor: string;
  // "documented" = request/response shape comes from a research file on
  // disk (named in adapters.ts). "unverified" = no shape on disk: the
  // adapter never calls the vendor in production; it only runs as a
  // test double when the engine is built with testDoubles on.
  shape: "documented" | "unverified";
  requiresKey: boolean;
  supports(action: RouterActionKey): boolean;
  run(action: RouterActionKey, input: RowInput, key: string | undefined): Promise<AdapterOutcome>;
  syncBalance?(key: string): Promise<{ balanceNative: number | null; freeBalanceNative: number | null; freeResetsAt?: string | null } | null>;
  // Worker sync key check (AUD-249a): a DOCUMENTED, non-charging call
  // that proves the vendor accepts this key. Adapters implement it
  // only where the research files document such a call (Companies
  // House's free search). Absent = the worker can confirm presence in
  // the key file only, and reports exactly that.
  checkKey?(key: string): Promise<{ ok: true } | { ok: false; kind: "key_invalid" | "unreachable" | "error"; detail: string }>;
}

// The engine's view of one vendor account (one route stop).
export interface AccountState {
  id: string;
  accountKey: string;
  vendor: string;
  label: string;
  enabled: boolean;
  // Connection kind (§L / AUD-249b): "api_key" | "oauth" | "session".
  // Session accounts (Clay) hold no key; their liveness arrives via
  // worker session reports and lives in the session* fields below.
  connectionType: string;
  apiKeyRef: string | null;
  sessionRef: string | null; // e.g. Clay workspace id (session accounts)
  sessionState: string; // "" never checked | alive | expired | unreachable
  sessionCheckedAt: Date | null;
  sessionDetail: string;
  balanceNative: number | null; // paid pool, native units; null = not tracked
  freeBalanceNative: number | null; // free/trial pool; null = no free pool tracked
  balanceUnit: string;
  nativeToUsd: number | null;
  status: string; // connected | not_configured | disabled | stale
  lastSyncedAt: Date | null;
  // Worker sync health (AUD-249a): "" = no sync report yet (the router
  // still tries the account — health is unknown, not bad); "unhealthy"
  // = the last sync FAILED (key missing/rejected, vendor unreachable)
  // and the router skips the account until a sync reports it healthy.
  healthState: string; // "" | healthy | unhealthy
  healthDetail: string;
  // Per-action health: only UNHEALTHY actions are present; the router
  // skips this account for those actions and uses it for the rest.
  actionHealth: Record<string, { detail: string; at: string }>;
}

export interface RoutedJobInfo {
  id: string;
  workspaceId: string;
  actionKey: RouterActionKey;
  isSample: boolean;
  // Internal platform job (Knowledge Hub profile enrich): the customer
  // is never charged, but routing is NOT restricted to free pools the
  // way a sample is — the vendor cost is the platform's own.
  isInternal?: boolean;
  tableId: string | null;
  // SP-20(a): the table's name, so run charges can name the table in
  // the ledger reason. Set by the claim path; null for jobs with no table.
  tableName?: string | null;
  columnId: string | null;
}

export interface RoutedRow {
  rowKey: string;
  position: number;
  input: RowInput;
}

export interface StepRecord {
  rowKey: string | null;
  step: number;
  vendor: string;
  accountId: string | null;
  accountKey: string | null;
  tier: number;
  outcome: "hit" | "miss" | "error" | "skipped" | "not_found";
  fallbackReason: string;
  costNative: number;
}

// Everything the engine needs from the outside world. DbStore implements
// this against Prisma (platform + harness); MemoryStore implements it
// in the worker from the claim snapshot and records a report the
// platform applies on completion.
export interface RouterStore {
  listAccounts(vendor: string): Promise<AccountState[]>;
  priceUsd(vendor: string, action: RouterActionKey): Promise<number | null>;
  // LAND-52 (AUD-387): the cached entry also carries the stored
  // result's own status + demo flag. The demo flag is load-bearing:
  // entries written by the retired in-process runner (lib/run-cell)
  // include simulated results (demo: true), and the engine must never
  // serve one of those to a non-sample job as if it were real.
  getCache(workspaceId: string, action: RouterActionKey, input: RowInput): Promise<{ payload: Record<string, unknown>; value?: string; supplier: string; status?: string; demo?: boolean } | null>;
  putCache(workspaceId: string, action: RouterActionKey, input: RowInput, result: Record<string, unknown>, supplier: string, costUsd: number): Promise<void>;
  heldNative(accountId: string, pool: "free" | "paid"): Promise<number>;
  reserve(jobId: string, account: AccountState, action: RouterActionKey, pool: "free" | "paid", amountNative: number): Promise<string>;
  consumeReservation(reservationId: string, native: number): Promise<void>;
  settleJobReservations(jobId: string): Promise<void>;
  decrementBalance(accountId: string, pool: "free" | "paid", native: number): Promise<void>;
  disableAccount(accountId: string, reason: string): Promise<void>;
  markAccountStale(accountId: string): Promise<void>;
  recordBadResult(accountId: string): Promise<void>;
  logStep(jobId: string, action: RouterActionKey, rec: StepRecord): Promise<void>;
  getRotationCursor(key: string): Promise<number>;
  setRotationCursor(key: string, n: number): Promise<void>;
  chargeCustomer(job: RoutedJobInfo, row: RoutedRow, amountCredits: number, reason: string): Promise<void>;
  customerBalance(workspaceId: string): Promise<number>;
  saveRowResult(jobId: string, row: RoutedRow, r: { status: "found" | "not_found" | "cached"; result: Record<string, unknown>; vendorUsed: string | null; customerCharge: number }): Promise<void>;
}

// Parse the VendorAccount.actionHealth JSON column: a map of
// actionKey -> { detail, at } holding only UNHEALTHY actions. Shared
// by both stores; kept dependency-free so the worker bundle can use it.
export function parseActionHealth(raw: string | null | undefined): Record<string, { detail: string; at: string }> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, { detail?: unknown; at?: unknown }>;
    const out: Record<string, { detail: string; at: string }> = {};
    for (const [k, v] of Object.entries(parsed ?? {})) {
      if (v && typeof v === "object") out[k] = { detail: String(v.detail ?? ""), at: String(v.at ?? "") };
    }
    return out;
  } catch {
    return {};
  }
}

export type KeyResolver = (account: AccountState) => string | undefined;

export const envKeyResolver: KeyResolver = (account) =>
  account.apiKeyRef ? process.env[account.apiKeyRef] : undefined;
