import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";

// The table History panel's Jobs list. Two job families exist: the
// in-process Job rows (imports, syncs, upgrades, finds) and the
// RouterJobs the worker executes (Write with AI + — LAND-52 — every
// data-action run). Until LAND-52 the routed family never appeared
// here, so a completed column run left no trace in History; the two
// are merged below onto the Job shape the panel renders.
export async function GET(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const tableId = url.searchParams.get("tableId");
  const jobs = await prisma.job.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const filtered = tableId
    ? jobs.filter((j) => {
        try { return JSON.parse(j.payload).tableId === tableId; } catch { return false; }
      })
    : jobs;

  const routed = await prisma.routerJob.findMany({
    where: { workspaceId: ctx.workspace.id, ...(tableId ? { tableId } : {}) },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const vendorByJob = new Map<string, string>();
  if (routed.length > 0) {
    const hits = await prisma.routingLog.findMany({
      where: { jobId: { in: routed.map((j) => j.id) }, outcome: "hit" },
      select: { jobId: true, vendor: true },
    });
    for (const h of hits) {
      const prev = vendorByJob.get(h.jobId);
      vendorByJob.set(h.jobId, prev ? (prev.split(", ").includes(h.vendor) ? prev : `${prev}, ${h.vendor}`) : h.vendor);
    }
  }
  const routedMapped = routed.map((j) => ({
    id: `rj:${j.id}`,
    workspaceId: j.workspaceId,
    type: j.actionKey,
    payload: "{}",
    status:
      j.status === "done" ? "done"
      : j.status === "failed" ? "failed"
      : j.status === "claimed" || j.status === "queued" ? "queued"
      : "running", // running + waiting_external both read as in-flight
    vendor: vendorByJob.get(j.id) ?? null,
    costUsd: null,
    error: j.error,
    createdAt: j.createdAt,
  }));

  const merged = [...filtered, ...routedMapped]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 100);
  return NextResponse.json({ jobs: merged });
}
