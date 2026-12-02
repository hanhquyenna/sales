import { NextResponse } from "next/server";
import { applyClayDriverOutcome, type ClayDriverOutcomeBody } from "../../../../../../lib/router/session";
import { workerAuthError } from "../../../../../../lib/router/worker-auth";

// POST /api/worker/jobs/[id]/clay-results { workerId, outcome,
// report?, failureReason?, incompleteReason? } — the Clay driver
// posts the outcome of running a job's package in Clay. A
// completed/partial outcome applies the driver's WorkerReport
// through applyWorkerReport (the same write-back as the /report
// route — which itself refuses waiting_external jobs, because an
// engine report for them already landed; this route is the driver's
// door into the same machinery). A failed outcome fails the job
// with the driver's reason recorded on it.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authError = workerAuthError(req);
  if (authError) return authError;
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as ClayDriverOutcomeBody | null;
  if (!body || typeof body !== "object" || !["completed", "partial", "failed"].includes(body.outcome)) {
    return NextResponse.json({ error: "invalid_outcome" }, { status: 400 });
  }
  if (body.outcome === "failed") {
    if (typeof body.failureReason !== "string" || body.failureReason === "") {
      return NextResponse.json({ error: "failureReason required" }, { status: 400 });
    }
  } else {
    const report = body.report;
    if (!report || typeof report !== "object" || !Array.isArray(report.rows) || !Array.isArray(report.steps)) {
      return NextResponse.json({ error: "invalid_report" }, { status: 400 });
    }
  }
  const result = await applyClayDriverOutcome(id, body);
  if (result === "job_not_found") return NextResponse.json({ error: "job_not_found" }, { status: 404 });
  if (result === "job_not_waiting_external") return NextResponse.json({ error: "job_not_waiting_external" }, { status: 409 });
  if (result === "no_package") return NextResponse.json({ error: "no_package" }, { status: 409 });
  return NextResponse.json({ ok: true });
}
