import { NextResponse } from "next/server";
import { applyAccountStatusReports, type AccountStatusReport } from "../../../../lib/router/account-sync";
import { workerAuthError } from "../../../../lib/router/worker-auth";

// POST /api/worker/account-status { workerId, reports: [...] } — the
// worker's API-key account sync reports (AUD-249a): per account, key
// presence in the worker's key file, the vendor key-check outcome,
// balances where the vendor exposes them, and per-action check
// results. The platform stamps health + balances; a failed sync
// marks the account unhealthy and the router skips it.
const KEY_CHECKS = new Set(["verified", "present", "invalid", "unreachable", "none"]);

export async function POST(req: Request) {
  const authError = workerAuthError(req);
  if (authError) return authError;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || !Array.isArray(body.reports)) {
    return NextResponse.json({ error: "invalid_reports" }, { status: 400 });
  }
  const reports: AccountStatusReport[] = [];
  for (const r of body.reports as Array<Record<string, unknown>>) {
    if (!r || typeof r.accountKey !== "string" || !r.accountKey) {
      return NextResponse.json({ error: "invalid_reports" }, { status: 400 });
    }
    if (typeof r.keyPresent !== "boolean" || typeof r.keyCheck !== "string" || !KEY_CHECKS.has(r.keyCheck)) {
      return NextResponse.json({ error: "invalid_reports" }, { status: 400 });
    }
    const actionChecks: AccountStatusReport["actionChecks"] = [];
    if (Array.isArray(r.actionChecks)) {
      for (const c of r.actionChecks as Array<Record<string, unknown>>) {
        if (!c || typeof c.action !== "string" || typeof c.ok !== "boolean") {
          return NextResponse.json({ error: "invalid_reports" }, { status: 400 });
        }
        actionChecks.push({
          action: c.action,
          ok: c.ok,
          ...(typeof c.detail === "string" ? { detail: c.detail } : {}),
        });
      }
    }
    reports.push({
      accountKey: r.accountKey,
      keyPresent: r.keyPresent,
      keyCheck: r.keyCheck as AccountStatusReport["keyCheck"],
      ...(typeof r.detail === "string" ? { detail: r.detail } : {}),
      ...(typeof r.identity === "string" && r.identity.trim() ? { identity: r.identity.trim().slice(0, 200) } : {}),
      ...(typeof r.balanceNative === "number" ? { balanceNative: r.balanceNative } : {}),
      ...(typeof r.freeBalanceNative === "number" ? { freeBalanceNative: r.freeBalanceNative } : {}),
      ...(typeof r.freeResetsAt === "string" ? { freeResetsAt: r.freeResetsAt } : {}),
      ...(actionChecks.length ? { actionChecks } : {}),
    });
  }
  const result = await applyAccountStatusReports(reports);
  return NextResponse.json({ ok: true, ...result });
}
