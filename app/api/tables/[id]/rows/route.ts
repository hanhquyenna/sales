import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { autoRunNewRows } from "@/lib/auto-run";

// Row-level CRUD for one table (Clay parity: rows are real, editable
// data - add a row, edit a cell inline, delete a row from its menu).
// Only base fields are writable here; `col_<id>` run results are owned
// by the run route and are stripped from anything the client sends.

function cleanData(input: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!input || typeof input !== "object") return out;
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (k.startsWith("col_")) continue;
    if (typeof v === "string") out[k] = v;
    else if (typeof v === "number" || typeof v === "boolean") out[k] = String(v);
  }
  return out;
}

async function ownTable(wsId: string, tableId: string) {
  return prisma.dataTable.findFirst({ where: { id: tableId, workspaceId: wsId } });
}

// Read the table's rows in the grid's shape. Router-run results are
// written into the rows by the job (platform runner / worker), never
// returned to the run call, so the grid refetches through here when a
// background run finishes (AUD-271 gate W-01).
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id: tableId } = await params;
  const table = await ownTable(ctx.workspace.id, tableId);
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });
  const rows = await prisma.tableRow.findMany({
    where: { tableId },
    orderBy: { position: "asc" },
    select: { id: true, position: true, data: true },
  });
  return NextResponse.json({
    rows: rows.map((r) => ({ id: r.id, position: r.position, data: JSON.parse(r.data) })),
  });
}

// Add a row (optionally with base-field values). Appended at the end,
// unless `position` is given (AUD-220 "Insert row" from the cell menu):
// then the row lands at that position and the rows below shift down.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id: tableId } = await params;
  const table = await ownTable(ctx.workspace.id, tableId);
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const count = await prisma.tableRow.count({ where: { tableId } });
  const at = Number.isInteger(body?.position) ? Math.max(0, Math.min(Number(body.position), count)) : null;
  const row = await prisma.$transaction(async (tx) => {
    let pos: number;
    if (at === null) {
      const last = await tx.tableRow.findFirst({
        where: { tableId },
        orderBy: { position: "desc" },
        select: { position: true },
      });
      pos = (last?.position ?? -1) + 1;
    } else {
      pos = at;
      const below = await tx.tableRow.findMany({
        where: { tableId, position: { gte: pos } },
        orderBy: { position: "asc" },
        select: { id: true, position: true },
      });
      for (const r of below) {
        await tx.tableRow.update({ where: { id: r.id }, data: { position: r.position + 1 } });
      }
    }
    return tx.tableRow.create({
      data: {
        tableId,
        position: pos,
        data: JSON.stringify(cleanData(body?.data)),
      },
    });
  });
  // LAND-32: a new record in an Automatic table runs its action
  // columns (Clay's Auto-run). The summary rides the response so the
  // grid can say what ran and what it charged — never silent. A
  // failure here must not fail the row add itself; the row exists and
  // its cells can still be run manually.
  const autoRun = await autoRunNewRows(ctx.workspace.id, tableId, [row.id]).catch((e) => {
    console.error("auto-run after row add failed", e);
    return null;
  });
  return NextResponse.json({ row: { id: row.id, position: row.position, data: JSON.parse(row.data) }, autoRun });
}

// Edit a row's base fields (inline cell editing sends one field at a
// time; the merge keeps every other field and all run results intact).
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id: tableId } = await params;
  const table = await ownTable(ctx.workspace.id, tableId);
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const rowId = String(body?.rowId ?? "");
  const row = await prisma.tableRow.findFirst({ where: { id: rowId, tableId } });
  if (!row) return NextResponse.json({ error: "row not found" }, { status: 404 });
  const merged = { ...(JSON.parse(row.data) as Record<string, any>), ...cleanData(body?.data) };
  const updated = await prisma.tableRow.update({
    where: { id: row.id },
    data: { data: JSON.stringify(merged) },
  });
  return NextResponse.json({ row: { id: updated.id, position: updated.position, data: JSON.parse(updated.data) } });
}

// Delete a row, then renumber the remaining rows so positions stay
// contiguous (the grid numbers rows by position).
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id: tableId } = await params;
  const table = await ownTable(ctx.workspace.id, tableId);
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const rowId = String(body?.rowId ?? "");
  const row = await prisma.tableRow.findFirst({ where: { id: rowId, tableId } });
  if (!row) return NextResponse.json({ error: "row not found" }, { status: 404 });
  // BF-07: record the delete with the row's FULL data (base fields + run
  // results) and its position, so Undo — from the toast or from History —
  // restores exactly what was deleted.
  const label = (() => {
    try {
      const d = JSON.parse(row.data) as Record<string, unknown>;
      return String(d.person || d.company || `Row ${row.position + 1}`);
    } catch { return `Row ${row.position + 1}`; }
  })();
  const event = await prisma.activityEvent.create({
    data: {
      workspaceId: ctx.workspace.id,
      tableId,
      kind: "row_deleted",
      label: `Deleted row: ${label}`,
      data: JSON.stringify({ rowData: JSON.parse(row.data), position: row.position }),
    },
  });
  await prisma.$transaction(async (tx) => {
    await tx.tableRow.delete({ where: { id: row.id } });
    const rest = await tx.tableRow.findMany({
      where: { tableId },
      orderBy: { position: "asc" },
      select: { id: true, position: true },
    });
    for (let i = 0; i < rest.length; i++) {
      if (rest[i].position !== i) {
        await tx.tableRow.update({ where: { id: rest[i].id }, data: { position: i } });
      }
    }
  });
  return NextResponse.json({ ok: true, eventId: event.id });
}
