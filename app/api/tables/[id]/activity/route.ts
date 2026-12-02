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
  // LAND-33 (AUD-332): a delete that has already been undone must not
  // offer Undo again — restoring it twice would duplicate the row. Flag
  // each row_deleted event whose restore is on record (the restore route
  // stores restoredEventId in the row_restored event's data).
  const restores = await prisma.activityEvent.findMany({
    where: { workspaceId: ctx.workspace.id, tableId, kind: "row_restored" },
    select: { data: true },
    take: 200,
  });
  const restoredIds = new Set<string>();
  for (const r of restores) {
    try {
      const d = JSON.parse(r.data) as { restoredEventId?: unknown };
      if (typeof d.restoredEventId === "string") restoredIds.add(d.restoredEventId);
    } catch { /* unparseable restore record — nothing to flag */ }
  }
  return NextResponse.json({
    events: events.map((e) => (e.kind === "row_deleted" ? { ...e, restored: restoredIds.has(e.id) } : e)),
  });
}
