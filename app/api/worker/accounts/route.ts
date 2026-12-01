import { NextResponse } from "next/server";
import { listWorkerAccounts } from "../../../../lib/router/account-sync";
import { workerAuthError } from "../../../../lib/router/worker-auth";

// POST /api/worker/accounts { workerId } — the API-key vendor accounts
// (connectionType "api_key", enabled) this worker should sync: key
// presence in its key file, the vendor check/balance call where one
// is documented, and a status report back (AUD-249a). The platform
// knows only registrations + key NAMES; the worker holds the values.
// Full account rows are returned so a pre-job sync pass can refresh
// the worker's claim snapshot before anything routes.
export async function POST(req: Request) {
  const authError = workerAuthError(req);
  if (authError) return authError;
  const { workerId } = await req.json().catch(() => ({}));
  if (!workerId || typeof workerId !== "string") {
    return NextResponse.json({ error: "workerId required" }, { status: 400 });
  }
  const accounts = await listWorkerAccounts();
  return NextResponse.json({ accounts });
}
