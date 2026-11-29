import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";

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
  return NextResponse.json({ jobs: filtered });
}
