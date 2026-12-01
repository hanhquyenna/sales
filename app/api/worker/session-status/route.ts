import { NextResponse } from "next/server";
import { applySessionStatusReports, type SessionStatusReport } from "../../../../lib/router/session";
import { workerAuthError } from "../../../../lib/router/worker-auth";

// POST /api/worker/session-status { workerId, reports: [...] } — the
// worker's session health reports (spec §L): per session account,
// whether the held session is alive / expired / unreachable, when it
// was checked (server stamps its own time), an optional one-line
// detail, and — on a live check only — the vendor-side balance
// (Clay credits remaining, plus the pool total when shown).
export async function POST(req: Request) {
  const authError = workerAuthError(req);
  if (authError) return authError;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || !Array.isArray(body.reports)) {
    return NextResponse.json({ error: "invalid_reports" }, { status: 400 });
  }
  const reports: SessionStatusReport[] = [];
  for (const r of body.reports as Array<Record<string, unknown>>) {
    if (!r || typeof r.accountKey !== "string" || !r.accountKey) {
      return NextResponse.json({ error: "invalid_reports" }, { status: 400 });
    }
    if (r.sessionState !== "alive" && r.sessionState !== "expired" && r.sessionState !== "unreachable") {
      return NextResponse.json({ error: "invalid_reports" }, { status: 400 });
    }
    reports.push({
      accountKey: r.accountKey,
      sessionState: r.sessionState,
      ...(typeof r.detail === "string" ? { detail: r.detail } : {}),
      ...(typeof r.balanceNative === "number" ? { balanceNative: r.balanceNative } : {}),
      ...(typeof r.balanceTotalNative === "number" ? { balanceTotalNative: r.balanceTotalNative } : {}),
    });
  }
  const result = await applySessionStatusReports(reports);
  return NextResponse.json({ ok: true, ...result });
}
