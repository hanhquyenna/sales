import { prisma } from "../prisma";
import { DbStore } from "./store-db";
import { parseActionHealth } from "./types";

// Platform side of the API-key account sync (AUD-249a). The worker on
// Mac 2 is the only writer of account health: it holds the key file,
// checks each registered account's key IN PLACE (values never leave
// that machine), runs the vendor check/balance call where the adapter
// documents one, and reports the outcome here. Nothing in this file —
// or anywhere on the platform — ever sees a key value.
//
// Semantics (owner spec §J + AUD-249 expanded):
//  - every report stamps healthCheckedAt;
//  - a FAILED sync (key missing from the file, key rejected, vendor
//    unreachable) marks the account UNHEALTHY — the router skips it
//    and Admin shows the failure as live state;
//  - a passing sync marks it healthy; reported balances are applied
//    through recordSyncedBalance (baseline moves only here and on a
//    dashboard recording — router decrements never touch it);
//  - per-action failures land in actionHealth: the router skips the
//    account for those actions only (9Router per-model locks).

export interface WorkerAccountView {
  [key: string]: unknown;
}

export async function listWorkerAccounts(): Promise<WorkerAccountView[]> {
  const rows = await prisma.vendorAccount.findMany({
    where: { connectionType: "api_key", enabled: true },
    orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((a) => ({
    ...a,
    lastSyncedAt: a.lastSyncedAt?.toISOString() ?? null,
    healthCheckedAt: a.healthCheckedAt?.toISOString() ?? null,
    sessionCheckedAt: a.sessionCheckedAt?.toISOString() ?? null,
    createdAt: a.createdAt?.toISOString() ?? null,
    updatedAt: a.updatedAt?.toISOString() ?? null,
    freeResetsAt: a.freeResetsAt?.toISOString() ?? null,
  }));
}

export type AccountKeyCheck = "verified" | "present" | "invalid" | "unreachable" | "none";

export interface AccountStatusReport {
  accountKey: string;
  keyPresent: boolean;
  // verified = the vendor accepted the key on a documented check call;
  // present = the key is in the file but the vendor offers no check
  // call, so acceptance is proven by the first real job call instead;
  // invalid / unreachable = the check ran and failed; none = no check
  // could run (no key name registered, or the key is not in the file).
  keyCheck: AccountKeyCheck;
  detail?: string;
  // Optional account identity (AUD-279): the email / profile name the
  // vendor account is registered under, when a sync source can read
  // it. Stored verbatim (capped) and shown on the account card; an
  // absent or empty value never clears an identity already on record.
  identity?: string;
  balanceNative?: number | null;
  freeBalanceNative?: number | null;
  freeResetsAt?: string | null; // ISO timestamp, when the vendor reports one
  actionChecks?: Array<{ action: string; ok: boolean; detail?: string }>;
}

export async function applyAccountStatusReports(
  reports: AccountStatusReport[],
): Promise<{ applied: string[]; unknown: string[] }> {
  const applied: string[] = [];
  const unknown: string[] = [];
  const store = new DbStore();
  for (const r of reports) {
    const account = await prisma.vendorAccount.findUnique({ where: { accountKey: r.accountKey } });
    if (!account || account.connectionType !== "api_key") {
      unknown.push(r.accountKey);
      continue;
    }
    const now = new Date();
    const detail = (r.detail ?? "").slice(0, 300);
    // Worker-reported identity (AUD-279): stored only when the report
    // actually carries one — a report without identity never clears
    // the value an admin entered or an earlier sync reported.
    const identityData = r.identity && r.identity.trim() ? { identity: r.identity.trim().slice(0, 200) } : {};
    const failed = !r.keyPresent || r.keyCheck === "invalid" || r.keyCheck === "unreachable";

    // Per-action health merge: a passing check clears the entry, a
    // failing one (re)writes it with the worker's detail + timestamp.
    const actionHealth = parseActionHealth(account.actionHealth);
    for (const c of r.actionChecks ?? []) {
      if (!c || typeof c.action !== "string" || !c.action) continue;
      if (c.ok) delete actionHealth[c.action];
      else actionHealth[c.action] = { detail: (c.detail ?? "").slice(0, 300), at: now.toISOString() };
    }

    if (failed) {
      await prisma.vendorAccount.update({
        where: { id: account.id },
        data: {
          healthState: "unhealthy",
          healthDetail: detail,
          healthCheckedAt: now,
          ...identityData,
          actionHealth: JSON.stringify(actionHealth),
          // A failed sync flags the account (Admin shows it, the
          // router skips on healthState). An admin/engine-disabled
          // account keeps its stronger "disabled" status.
          ...(account.status !== "disabled"
            ? { status: "stale", statusReason: detail }
            : {}),
        },
      });
    } else {
      // Balances move only on a passing sync that actually read them.
      const hasBalances = typeof r.balanceNative === "number" || typeof r.freeBalanceNative === "number";
      if (hasBalances) {
        await store.recordSyncedBalance(account.id, {
          ...(typeof r.balanceNative === "number" ? { balanceNative: r.balanceNative } : {}),
          ...(typeof r.freeBalanceNative === "number" ? { freeBalanceNative: r.freeBalanceNative } : {}),
          source: "api",
        });
      }
      const freeResetsAt = r.freeResetsAt ? new Date(r.freeResetsAt) : null;
      await prisma.vendorAccount.update({
        where: { id: account.id },
        data: {
          healthState: "healthy",
          healthDetail: detail,
          healthCheckedAt: now,
          ...identityData,
          actionHealth: JSON.stringify(actionHealth),
          // The key state WAS refreshed by this report even when the
          // vendor exposes no balance to read.
          lastSyncedAt: now,
          syncSource: "api",
          status: "connected",
          statusReason: "",
          // A passing sync resolves any attach hand-off tombstone:
          // the key demonstrably arrived and works.
          keyHandoffExpiredAt: null,
          ...(freeResetsAt && !Number.isNaN(freeResetsAt.getTime()) ? { freeResetsAt } : {}),
        },
      });
    }
    applied.push(r.accountKey);
  }
  return { applied, unknown };
}
