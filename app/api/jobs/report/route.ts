import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { appendHistory } from "@/lib/monitor";

// Report endpoint for Jobs (admin/operator). Appends to statusHistory and
// refreshes the heartbeat. External agents will call the same shape later.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { jobId, status, note, assignedTo, vendor } = await req.json().catch(() => ({}));
  if (!jobId) return NextResponse.json({ error: "jobId required" }, { status: 400 });
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) return NextResponse.json({ error: "job not found" }, { status: 404 });
  // Same rule as upgrade reports: operator reporting is admin/operator-only.
  if (user.role !== "admin" && user.role !== "operator") {
    return NextResponse.json({ error: "forbidden - operator reports are admin/operator only" }, { status: 403 });
  }
  const now = new Date();
  const updated = await prisma.job.update({
    where: { id: job.id },
    data: {
      status: status ?? job.status,
      assignedTo: assignedTo ?? job.assignedTo,
      vendor: vendor ?? job.vendor,
      lastUpdateAt: now,
      statusHistory: appendHistory(job.statusHistory, {
        status: status ?? job.status,
        at: now.toISOString(),
        note: note ?? "",
        actor: user.name,
      }),
    },
  });
  return NextResponse.json({ job: updated });
}
