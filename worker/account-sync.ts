import { buildAdapters } from "../lib/router/adapters";

// Account sync loop (AUD-249a): the worker discovers the platform's
// API-key account registrations, checks each one LOCALLY — key
// presence in this machine's key file (values never leave the
// process), the vendor's documented key-check call where the adapter
// has one, and the balance where the vendor exposes one — and
// reports the outcome back. A failed check is reported as a failure:
// the platform marks the account unhealthy and the router skips it
// until a later sync passes. Sync errors here are logged and
// skipped — a broken sync must never disturb job processing.

export interface WorkerAccount {
  id: string;
  accountKey: string;
  vendor: string;
  label: string;
  apiKeyRef: string | null;
  [key: string]: unknown;
}

export interface AccountSyncResult {
  accounts: WorkerAccount[]; // platform rows re-read AFTER the reports applied — the fresh state a pre-job pass merges into the claim snapshot
  reports: number;
}

type ApiFn = (path: string, body: unknown) => Promise<{ status: number; json: any }>;

interface AccountReport {
  accountKey: string;
  keyPresent: boolean;
  keyCheck: "verified" | "present" | "invalid" | "unreachable" | "none";
  detail?: string;
  // AUD-279: the platform accepts an optional identity (the email /
  // profile the vendor account is registered under) and stores it on
  // the account. No adapter exposes one today — checkKey/syncBalance
  // are the only documented calls — so nothing emits this yet; the
  // field exists so the first adapter that can read it only has to
  // set it here.
  identity?: string;
  balanceNative?: number | null;
  freeBalanceNative?: number | null;
  freeResetsAt?: string | null;
}

export async function runAccountSync(deps: {
  api: ApiFn;
  workerId: string;
  testDoubles: boolean;
  log: (msg: string) => void;
}): Promise<AccountSyncResult | "unsupported" | null> {
  const { api, workerId, testDoubles, log } = deps;
  const list = await api("/api/worker/accounts", { workerId });
  if (list.status === 404) return "unsupported"; // platform predates account sync
  if (list.status !== 200 || !Array.isArray(list.json?.accounts)) {
    log(`Account sync: account list failed (HTTP ${list.status}) — skipping this pass.`);
    return null;
  }
  const accounts = list.json.accounts as WorkerAccount[];
  const adapters = buildAdapters(testDoubles);
  const reports: AccountReport[] = [];

  for (const account of accounts) {
    const ref = account.apiKeyRef;
    if (!ref) {
      reports.push({
        accountKey: account.accountKey,
        keyPresent: false,
        keyCheck: "none",
        detail: "No key name registered for this account",
      });
      log(`Account check ${account.accountKey} (${account.vendor}): no key name registered.`);
      continue;
    }
    const key = process.env[ref];
    if (!key) {
      reports.push({
        accountKey: account.accountKey,
        keyPresent: false,
        keyCheck: "none",
        detail: `Key ${ref} is not in the key file on this worker`,
      });
      log(`Account check ${account.accountKey} (${account.vendor}): key ${ref} not in the key file.`);
      continue;
    }
    const adapter = adapters[account.vendor];
    let report: AccountReport = {
      accountKey: account.accountKey,
      keyPresent: true,
      keyCheck: "present",
      detail: `${ref} is in the key file; ${account.vendor} offers no key-check call, so acceptance is proven by the first routed call`,
    };
    if (adapter?.checkKey) {
      const verdict = await adapter.checkKey(key).catch(() => ({ ok: false as const, kind: "error" as const, detail: "Key check errored on the worker" }));
      if (!verdict.ok) {
        report = {
          accountKey: account.accountKey,
          keyPresent: true,
          keyCheck: verdict.kind === "key_invalid" ? "invalid" : verdict.kind === "unreachable" ? "unreachable" : "unreachable",
          detail: verdict.detail,
        };
        reports.push(report);
        log(`Account check ${account.accountKey} (${account.vendor}): FAILED — ${verdict.detail}.`);
        continue;
      }
      report = { accountKey: account.accountKey, keyPresent: true, keyCheck: "verified", detail: `${account.vendor} accepted the key` };
    }
    if (adapter?.syncBalance) {
      const bal = await adapter.syncBalance(key).catch(() => null);
      if (bal) {
        if (typeof bal.balanceNative === "number") report.balanceNative = bal.balanceNative;
        if (typeof bal.freeBalanceNative === "number") report.freeBalanceNative = bal.freeBalanceNative;
        if (typeof bal.freeResetsAt === "string") report.freeResetsAt = bal.freeResetsAt;
      }
    }
    reports.push(report);
    log(`Account check ${account.accountKey} (${account.vendor}): ${report.keyCheck}${report.balanceNative != null ? `, paid balance ${report.balanceNative}` : ""}${report.freeBalanceNative != null ? `, free pool ${report.freeBalanceNative}` : ""}.`);
  }

  if (reports.length > 0) {
    const posted = await api("/api/worker/account-status", { workerId, reports });
    if (posted.status !== 200) {
      log(`Account sync: status report failed (HTTP ${posted.status}) — the platform did not record this pass.`);
      return null;
    }
    // Re-read so callers (the pre-job merge) get the state the
    // reports just produced, not the pre-report snapshot.
    const fresh = await api("/api/worker/accounts", { workerId });
    if (fresh.status === 200 && Array.isArray(fresh.json?.accounts)) {
      return { accounts: fresh.json.accounts as WorkerAccount[], reports: reports.length };
    }
  }
  return { accounts, reports: reports.length };
}
