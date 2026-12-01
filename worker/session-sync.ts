import { checkClaySession, type ClaySessionVerdict } from "./clay-session";

// Session sync loop (spec §L): the worker discovers the platform's
// session-account registrations, checks each held session LOCALLY
// (sessions never leave this machine), and reports liveness +
// vendor-side balances back. Sync failures are logged and skipped —
// a broken session check must never disturb job processing.

export interface SessionAccount {
  accountKey: string;
  vendor: string;
  label: string;
  sessionRef: string | null;
}

export interface SessionSyncResult {
  accounts: SessionAccount[];
  verdicts: Map<string, ClaySessionVerdict>;
}

type ApiFn = (path: string, body: unknown) => Promise<{ status: number; json: any }>;

export async function runSessionSync(deps: {
  api: ApiFn;
  workerId: string;
  profileDir: string;
  log: (msg: string) => void;
}): Promise<SessionSyncResult | "unsupported" | null> {
  const { api, workerId, profileDir, log } = deps;
  const list = await api("/api/worker/session-accounts", { workerId });
  if (list.status === 404) return "unsupported"; // platform predates session accounts
  if (list.status !== 200 || !Array.isArray(list.json?.accounts)) {
    log(`Session sync: account list failed (HTTP ${list.status}) — skipping this pass.`);
    return null;
  }
  const accounts = list.json.accounts as SessionAccount[];
  const verdicts = new Map<string, ClaySessionVerdict>();
  const reports = [];
  for (const account of accounts) {
    const verdict = account.vendor === "Clay"
      ? await checkClaySession({ profileDir, workspaceId: account.sessionRef })
      : {
          state: "unreachable" as const,
          detail: `No session checker for vendor "${account.vendor}" runs on this worker`,
          balanceNative: null,
          balanceTotalNative: null,
        };
    verdicts.set(account.accountKey, verdict);
    reports.push({
      accountKey: account.accountKey,
      sessionState: verdict.state,
      detail: verdict.detail,
      ...(verdict.balanceNative != null ? { balanceNative: verdict.balanceNative } : {}),
      ...(verdict.balanceTotalNative != null ? { balanceTotalNative: verdict.balanceTotalNative } : {}),
    });
    log(`Session check ${account.accountKey} (${account.vendor}): ${verdict.state}${verdict.balanceNative != null ? `, ${verdict.balanceNative} credits held` : ""}.`);
  }
  if (reports.length > 0) {
    const posted = await api("/api/worker/session-status", { workerId, reports });
    if (posted.status !== 200) {
      log(`Session sync: status report failed (HTTP ${posted.status}) — the platform did not record this pass.`);
    }
  }
  return { accounts, verdicts };
}
