import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";

// BF-07: Undo for a deleted row. The delete recorded an ActivityEvent
// carrying the row's FULL data (base fields + run results) and its
// position; this route re-creates the row from that payload — nothing
// is re-derived, nothing is lost — and records the restore so History
// stays honest. The row gets a new id (the old one is gone); its
// position is restored, rows below shift down.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id: tableId } = await params;
  const table = await prisma.dataTable.findFirst({ where: { id: tableId, workspaceId: ctx.workspace.id } });
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const eventId = String(body?.eventId ?? "");
  const event = await prisma.activityEvent.findFirst({
    where: { id: eventId, workspaceId: ctx.workspace.id, tableId, kind: "row_deleted" },
  });
  if (!event) return NextResponse.json({ error: "Nothing to restore — that delete is not on record." }, { status: 404 });
  // LAND-33 (AUD-332): restoring the same delete twice would duplicate
  // the row. A restore is on record as a row_restored event carrying
  // restoredEventId — refuse a second one.
  const priorRestores = await prisma.activityEvent.findMany({
    where: { workspaceId: ctx.workspace.id, tableId, kind: "row_restored" },
    select: { data: true },
    take: 200,
  });
  const alreadyRestored = priorRestores.some((r) => {
    try { return (JSON.parse(r.data) as { restoredEventId?: unknown }).restoredEventId === event.id; } catch { return false; }
  });
  if (alreadyRestored) return NextResponse.json({ error: "That row was already restored." }, { status: 409 });
  let payload: { rowData?: Record<string, unknown>; position?: number };
  try { payload = JSON.parse(event.data); } catch { return NextResponse.json({ error: "That delete cannot be restored." }, { status: 400 }); }
  if (!payload.rowData || typeof payload.rowData !== "object") {
    return NextResponse.json({ error: "That delete cannot be restored." }, { status: 400 });
  }
  const count = await prisma.tableRow.count({ where: { tableId } });
  const at = Math.max(0, Math.min(Number.isInteger(payload.position) ? payload.position! : count, count));
  const row = await prisma.$transaction(async (tx) => {
    const below = await tx.tableRow.findMany({
      where: { tableId, position: { gte: at } },
      orderBy: { position: "asc" },
      select: { id: true, position: true },
    });
    for (const r of below) {
      await tx.tableRow.update({ where: { id: r.id }, data: { position: r.position + 1 } });
    }
    return tx.tableRow.create({
      data: { tableId, position: at, data: JSON.stringify(payload.rowData) },
    });
  });
  await prisma.activityEvent.create({
    data: {
      workspaceId: ctx.workspace.id,
      tableId,
      kind: "row_restored",
      label: `Restored row: ${event.label.replace(/^Deleted row: /, "")}`,
      data: JSON.stringify({ restoredEventId: event.id }),
    },
  });
  return NextResponse.json({ row: { id: row.id, position: row.position, data: JSON.parse(row.data) } });
}
