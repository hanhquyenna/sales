import { prisma } from "@/lib/prisma";
import { isStale } from "@/lib/monitor";
import AdminJobs, { type JobRow } from "@/components/app/AdminJobs";

export const dynamic = "force-dynamic";

export default async function AdminJobsPage() {
  const jobs = await prisma.job.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  const wsIds = [...new Set(jobs.map((j) => j.workspaceId))];
  const workspaces = await prisma.workspace.findMany({ where: { id: { in: wsIds } }, select: { id: true, name: true } });
  const wsName = new Map(workspaces.map((w) => [w.id, w.name]));
  const rows: JobRow[] = jobs.map((j) => ({
    id: j.id, type: j.type, status: j.status, vendor: j.vendor,
    workspaceName: wsName.get(j.workspaceId) ?? j.workspaceId,
    assignedTo: j.assignedTo, lastUpdateAt: j.lastUpdateAt.toISOString(),
    slaDueAt: j.slaDueAt?.toISOString() ?? null,
    stale: isStale(j.lastUpdateAt, j.status, j.slaDueAt),
    createdAt: j.createdAt.toISOString(),
    error: j.error,
  }));
  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-tight">Jobs - monitoring</h1>
      <p className="mt-1 text-sm text-ink-soft">Every run action enqueues a Job. Reports append to the audit history and refresh the heartbeat; stale or failed rows are highlighted red.</p>
      <div className="mt-5"><AdminJobs jobs={rows} /></div>
    </div>
  );
}
