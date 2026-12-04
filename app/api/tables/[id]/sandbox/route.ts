import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";

// Sandbox Mode (Clay flow): entering creates a sandbox COPY of the table
// (its own table, name suffixed " (Sandbox)", sandboxOf = original id).
// Edits land in the copy only. Publish moves the copy's rows + columns
// into the original and deletes the copy; Exit deletes the copy.
// Copy rows remember their origin row id in a hidden `_originId` data key
// so Review changes can diff copy vs original; the key is stripped when
// the rows are published back.

const ORIGIN = "_originId";

async function ownTable(wsId: string, tableId: string) {
  return prisma.dataTable.findFirst({ where: { id: tableId, workspaceId: wsId } });
}

function stripOrigin(data: Record<string, any>): Record<string, any> {
  const rest = { ...data };
  delete rest[ORIGIN];
  return rest;
}

// POST { action: "create" }  - from the ORIGINAL table: make (or return)
//                              its sandbox copy.
// POST { action: "review" }  - from the COPY: diff vs the original.
// POST { action: "publish" } - from the COPY: replace the original's rows
//                              and columns with the copy's, delete the copy.
// POST { action: "exit" }    - from the COPY: discard the copy.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const { action } = await req.json().catch(() => ({}));
  const table = await ownTable(ctx.workspace.id, id);
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });

  if (action === "create") {
    if (table.sandboxOf) return NextResponse.json({ error: "This table is already a sandbox copy." }, { status: 400 });
    const existing = await prisma.dataTable.findFirst({ where: { workspaceId: ctx.workspace.id, sandboxOf: id } });
    if (existing) return NextResponse.json({ sandboxId: existing.id, existed: true });
    const [rows, columns] = await Promise.all([
      prisma.tableRow.findMany({ where: { tableId: id }, orderBy: { position: "asc" } }),
      prisma.tableColumn.findMany({ where: { tableId: id }, orderBy: { createdAt: "asc" } }),
    ]);
    const copy = await prisma.$transaction(async (tx) => {
      const t = await tx.dataTable.create({
        data: {
          workspaceId: ctx.workspace.id,
          name: `${table.name} (test copy)`,
          sourceType: table.sourceType,
          filters: table.filters,
          columnState: table.columnState,
          sandboxOf: id,
        },
      });
      for (const c of columns) {
        await tx.tableColumn.create({ data: { tableId: t.id, actionKey: c.actionKey, label: c.label } });
      }
      // Action-column results in row data are keyed col_<oldColumnId>;
      // remap them onto the copy's new column ids by creation order.
      const newCols = await tx.tableColumn.findMany({ where: { tableId: t.id }, orderBy: { createdAt: "asc" } });
      const idMap = new Map(columns.map((c, i) => [c.id, newCols[i]?.id]));
      for (const r of rows) {
        const data = JSON.parse(r.data) as Record<string, any>;
        const remapped: Record<string, any> = { [ORIGIN]: r.id };
        for (const [k, v] of Object.entries(data)) {
          if (k.startsWith("col_")) {
            const nid = idMap.get(k.slice(4));
            if (nid) remapped[`col_${nid}`] = v;
          } else remapped[k] = v;
        }
        await tx.tableRow.create({ data: { tableId: t.id, position: r.position, data: JSON.stringify(remapped) } });
      }
      return t;
    });
    return NextResponse.json({ sandboxId: copy.id });
  }

  // Everything below acts on a sandbox copy.
  if (!table.sandboxOf) return NextResponse.json({ error: "This table is not a sandbox copy." }, { status: 400 });
  const original = await ownTable(ctx.workspace.id, table.sandboxOf);
  if (!original) return NextResponse.json({ error: "original table not found" }, { status: 404 });

  if (action === "review") {
    const [origRows, copyRows] = await Promise.all([
      prisma.tableRow.findMany({ where: { tableId: original.id }, orderBy: { position: "asc" } }),
      prisma.tableRow.findMany({ where: { tableId: id }, orderBy: { position: "asc" } }),
    ]);
    const origById = new Map(origRows.map((r) => [r.id, r]));
    const seenOrigins = new Set<string>();
    const changes: Array<{ kind: "added" | "changed" | "removed"; position: number; summary: string }> = [];
    const label = (d: Record<string, any>) => String(d.person || d.company || d.name || "Row");
    for (const r of copyRows) {
      const data = JSON.parse(r.data) as Record<string, any>;
      const originId = data[ORIGIN] as string | undefined;
      if (!originId || !origById.has(originId)) {
        changes.push({ kind: "added", position: r.position, summary: `Added row: ${label(data)}` });
        continue;
      }
      seenOrigins.add(originId);
      const orig = origById.get(originId)!;
      const before = JSON.stringify(JSON.parse(orig.data));
      const after = JSON.stringify(stripOrigin(data));
      if (before !== after) changes.push({ kind: "changed", position: r.position, summary: `Changed row: ${label(data)}` });
    }
    for (const r of origRows) {
      if (!seenOrigins.has(r.id)) {
        const data = JSON.parse(r.data) as Record<string, any>;
        changes.push({ kind: "removed", position: r.position, summary: `Removed row: ${label(data)}` });
      }
    }
    return NextResponse.json({ changes, total: changes.length });
  }

  if (action === "publish") {
    await prisma.$transaction(async (tx) => {
      const copyRows = await tx.tableRow.findMany({ where: { tableId: id }, orderBy: { position: "asc" } });
      const copyCols = await tx.tableColumn.findMany({ where: { tableId: id }, orderBy: { createdAt: "asc" } });
      const origCols = await tx.tableColumn.findMany({ where: { tableId: original.id }, orderBy: { createdAt: "asc" } });
      // Map the copy's action-column result keys back onto the original's
      // column ids where the column still exists by position; columns the
      // sandbox added keep their own ids by moving the column row itself.
      await tx.tableRow.deleteMany({ where: { tableId: original.id } });
      for (const r of copyRows) {
        const data = stripOrigin(JSON.parse(r.data) as Record<string, any>);
        await tx.tableRow.create({ data: { tableId: original.id, position: r.position, data: JSON.stringify(data) } });
      }
      // Columns: move the copy's column rows onto the original (ids are
      // preserved by the move, so col_<id> keys in the published rows
      // stay valid), after removing the original's own column rows.
      await tx.tableColumn.deleteMany({ where: { tableId: original.id } });
      for (const c of copyCols) {
        await tx.tableColumn.update({ where: { id: c.id }, data: { tableId: original.id } });
      }
      void origCols;
      await tx.dataTable.update({ where: { id: original.id }, data: { columnState: table.columnState } });
      await tx.dataTable.delete({ where: { id } });
    });
    return NextResponse.json({ ok: true, tableId: original.id });
  }

  if (action === "exit") {
    await prisma.dataTable.delete({ where: { id } });
    return NextResponse.json({ ok: true, tableId: original.id });
  }

  return NextResponse.json({ error: "unknown action" }, { status: 400 });
}
