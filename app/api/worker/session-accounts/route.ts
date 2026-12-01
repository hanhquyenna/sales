import { NextResponse } from "next/server";
import { listSessionAccounts } from "../../../../lib/router/session";
import { workerAuthError } from "../../../../lib/router/worker-auth";

// POST /api/worker/session-accounts { workerId } — the session
// accounts (connectionType "session", e.g. Clay on Mac 2) this worker
// should health-check. The worker holds the actual browser sessions;
// the platform only knows the registrations. Returns an empty list
// when none are registered.
export async function POST(req: Request) {
  const authError = workerAuthError(req);
  if (authError) return authError;
  const { workerId } = await req.json().catch(() => ({}));
  if (!workerId || typeof workerId !== "string") {
    return NextResponse.json({ error: "workerId required" }, { status: 400 });
  }
  const accounts = await listSessionAccounts();
  return NextResponse.json({ accounts });
}
