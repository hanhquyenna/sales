import { NextResponse } from "next/server";
import { claimNextJob } from "../../../../lib/router/jobs";
import { workerAuthError } from "../../../../lib/router/worker-auth";

// POST /api/worker/claim { workerId } — claim the oldest queued router
// job. Returns the job, its rows, the vendor-account snapshot for the
// job's chain, tracked prices, pre-resolved cache entries, other jobs'
// holds and the customer's balance. 204 when the queue is empty.
export async function POST(req: Request) {
  const authError = workerAuthError(req);
  if (authError) return authError;
  const { workerId } = await req.json().catch(() => ({}));
  if (!workerId || typeof workerId !== "string") {
    return NextResponse.json({ error: "workerId required" }, { status: 400 });
  }
  const claim = await claimNextJob(workerId);
  if (!claim) return new NextResponse(null, { status: 204 });
  return NextResponse.json(claim);
}
