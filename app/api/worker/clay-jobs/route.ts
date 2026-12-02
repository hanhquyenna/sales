import { NextResponse } from "next/server";
import { listClayDriverJobs } from "../../../../lib/router/session";
import { workerAuthError } from "../../../../lib/router/worker-auth";

// POST /api/worker/clay-jobs { workerId } — the jobs the unattended
// Clay driver (worker/clay-driver.ts) can run now: status
// waiting_external WITH a guided-run package stored (AUD-253 seam).
// The packages were assembled by the worker itself when those jobs
// ended waiting_external; this list is the driver's work queue.
export async function POST(req: Request) {
  const authError = workerAuthError(req);
  if (authError) return authError;
  const { workerId } = await req.json().catch(() => ({}));
  if (!workerId || typeof workerId !== "string") {
    return NextResponse.json({ error: "workerId required" }, { status: 400 });
  }
  const jobs = await listClayDriverJobs();
  return NextResponse.json({ jobs });
}
