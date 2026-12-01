import { NextResponse } from "next/server";
import { heartbeatJob } from "../../../../../../lib/router/jobs";
import { workerAuthError } from "../../../../../../lib/router/worker-auth";

// POST /api/worker/jobs/[id]/heartbeat { workerId }
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authError = workerAuthError(req);
  if (authError) return authError;
  const { id } = await params;
  const { workerId } = await req.json().catch(() => ({}));
  if (!workerId) return NextResponse.json({ error: "workerId required" }, { status: 400 });
  const ok = await heartbeatJob(id, String(workerId));
  if (!ok) return NextResponse.json({ error: "job_not_claimed_by_worker" }, { status: 409 });
  return NextResponse.json({ ok: true });
}
