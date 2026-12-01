import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";

// BF-07: the table's real History — destructive actions (row deletes and
// their restores) with the payload needed to undo them, newest first.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id: tableId } = await params;
  const table = await prisma.dataTable.findFirst({ where: { id: tableId, workspaceId: ctx.workspace.id } });
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });
  const events = await prisma.activityEvent.findMany({
    where: { workspaceId: ctx.workspace.id, tableId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, kind: true, label: true, createdAt: true },
  });
  return NextResponse.json({ events });
}
