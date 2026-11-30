import { NextResponse } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { applyWorkerReport } from "../../../../../../lib/router/report";
import type { WorkerReport } from "../../../../../../lib/router/store-memory";
import { workerAuthError } from "../../../../../../lib/router/worker-auth";

// POST /api/worker/jobs/[id]/report — the worker posts its full report
// (per-row results, routing steps, spends, charges, reservations); the
// platform applies it transactionally (lib/router/report.ts) and the
// job completes with its coverage + timing summary.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authError = workerAuthError(req);
  if (authError) return authError;
  const { id } = await params;
  const report = (await req.json().catch(() => null)) as WorkerReport | null;
  if (!report || typeof report !== "object" || !Array.isArray(report.rows) || !Array.isArray(report.steps)) {
    return NextResponse.json({ error: "invalid_report" }, { status: 400 });
  }
  const job = await prisma.routerJob.findUnique({ where: { id } });
  if (!job) return NextResponse.json({ error: "job_not_found" }, { status: 404 });
  if (job.workerId && report.workerId && job.workerId !== report.workerId) {
    return NextResponse.json({ error: "job_claimed_by_another_worker" }, { status: 409 });
  }
  if (job.status === "done" || job.status === "waiting_external") {
    return NextResponse.json({ error: "job_already_completed" }, { status: 409 });
  }
  await applyWorkerReport(id, report);
  const updated = await prisma.routerJob.findUnique({ where: { id } });
  return NextResponse.json({ ok: true, status: updated?.status, foundRows: updated?.foundRows, totalRows: updated?.totalRows });
}
