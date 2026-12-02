import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { ACTIONS, type ActionKey } from "@/lib/pricing";
import { parseAiWriteConfig } from "@/lib/ai-write";
import { parseHttpApiConfig } from "@/lib/http-api-config";
import { autoRunNewColumn, autoRunColumnConfigChange } from "@/lib/auto-run";

async function ownTable(wsId: string, tableId: string) {
  return prisma.dataTable.findFirst({ where: { id: tableId, workspaceId: wsId } });
}

// Rewrite every row of a table with a transform over its parsed data.
// Used by the column operations that touch row payloads (duplicate /
// delete of a column, base or action).
async function mapRows(tableId: string, fn: (data: Record<string, any>) => Record<string, any>) {
  const rows = await prisma.tableRow.findMany({ where: { tableId }, select: { id: true, data: true } });
  await prisma.$transaction(
    rows.map((r) =>
      prisma.tableRow.update({ where: { id: r.id }, data: { data: JSON.stringify(fn(JSON.parse(r.data))) } }),
    ),
  );
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const table = await ownTable(ctx.workspace.id, id);
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });

  // Duplicate an action column: new column, same action, and the existing
  // per-row results copied over so the copy starts from the same data.
  if (typeof body.duplicateColumnId === "string") {
    const src = await prisma.tableColumn.findFirst({ where: { id: body.duplicateColumnId, tableId: id } });
    if (!src) return NextResponse.json({ error: "column not found" }, { status: 404 });
    const column = await prisma.tableColumn.create({
      data: { tableId: id, actionKey: src.actionKey, label: `${src.label} copy`, config: src.config },
    });
    await mapRows(id, (d) => {
      if (d[`col_${src.id}`] !== undefined) d[`col_${column.id}`] = d[`col_${src.id}`];
      return d;
    });
    return NextResponse.json({ column });
  }

  // Duplicate a base (data) column under a new key: values copied per row.
  if (typeof body.duplicateBaseKey === "string" && typeof body.newKey === "string") {
    if (body.newKey.startsWith("col_") || body.newKey.startsWith("_")) {
      return NextResponse.json({ error: "invalid column key" }, { status: 400 });
    }
    await mapRows(id, (d) => {
      if (d[body.duplicateBaseKey] !== undefined) d[body.newKey] = d[body.duplicateBaseKey];
      return d;
    });
    return NextResponse.json({ ok: true, key: body.newKey });
  }

  // LAND-44: apply a saved function (see app/api/functions). The new
  // column carries the function's action + config verbatim and its
  // name; from here it is an ordinary column — same sellable check and
  // Auto-run behaviour as a manual add below, so it runs and charges
  // exactly like one (lib/pricing.ts is the only price truth).
  if (typeof body.functionId === "string") {
    const fn = await prisma.savedFunction.findFirst({
      where: { id: body.functionId, workspaceId: ctx.workspace.id },
    });
    if (!fn) return NextResponse.json({ error: "function not found" }, { status: 404 });
    const def = ACTIONS[fn.actionKey as ActionKey];
    if (!def) return NextResponse.json({ error: "unknown action" }, { status: 400 });
    if (!def.sellable) return NextResponse.json({ error: "This action is not available yet" }, { status: 400 });
    const column = await prisma.tableColumn.create({
      data: { tableId: id, actionKey: def.key, label: fn.name, config: fn.config },
    });
    const autoRun = body.suppressAutoRun === true
      ? null
      : await autoRunNewColumn(ctx.workspace.id, id, column.id).catch((e) => {
          console.error("auto-run after function apply failed", e);
          return null;
        });
    return NextResponse.json({ column, autoRun });
  }

  const { actionKey } = body as { actionKey?: string };
  const def = ACTIONS[actionKey as ActionKey];
  if (!def) return NextResponse.json({ error: "unknown action" }, { status: 400 });
  if (!def.sellable) return NextResponse.json({ error: "This action is not available yet" }, { status: 400 });
  // AUD-271: a Write with AI column may be created with its config
  // (brief etc.); the config is normalised server-side so a stored
  // config is always a valid AiWriteConfig.
  // LAND-45: same treatment for an HTTP API column (endpoint setup) —
  // normalised through parseHttpApiConfig so a stored config is
  // always a valid HttpApiConfig. The config (including the user's
  // own API key in a header) is workspace-scoped end to end: it is
  // only ever read back through this workspace's own table routes.
  const config = body.config && typeof body.config === "object" && def.key === "ai_write"
    ? JSON.stringify(parseAiWriteConfig(JSON.stringify(body.config)))
    : body.config && typeof body.config === "object" && def.key === "http_api"
      ? JSON.stringify(parseHttpApiConfig(JSON.stringify(body.config)))
      : "{}";
  const column = await prisma.tableColumn.create({
    data: { tableId: id, actionKey: def.key, label: def.label, config },
  });
  // LAND-32: a new column's cells are new cells — in an Automatic
  // table they run (Clay's Auto-run). The Find save flow opts out
  // (suppressAutoRun): it creates the save panel's columns on a
  // just-created table and runs them itself, cell by cell, quoting
  // the total before it starts — a second run here would double the
  // charge (the re-run would hit the cache at the cached price).
  const autoRun = body.suppressAutoRun === true
    ? null
    : await autoRunNewColumn(ctx.workspace.id, id, column.id).catch((e) => {
        console.error("auto-run after column add failed", e);
        return null;
      });
  return NextResponse.json({ column, autoRun });
}

// Rename an action column (base-column labels live in the table's
// columnState, saved through PATCH /api/tables/[id]). AUD-271: a
// Write with AI column's config (brief etc.) is saved through the
// same PATCH — send { columnId, config } with or without a label.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const table = await ownTable(ctx.workspace.id, id);
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });
  if (typeof body.columnId !== "string") {
    return NextResponse.json({ error: "columnId required" }, { status: 400 });
  }
  const hasLabel = typeof body.label === "string" && !!body.label.trim();
  const hasConfig = body.config && typeof body.config === "object";
  if (!hasLabel && !hasConfig) {
    return NextResponse.json({ error: "label or config required" }, { status: 400 });
  }
  const existing = await prisma.tableColumn.findFirst({ where: { id: body.columnId, tableId: id } });
  if (!existing) return NextResponse.json({ error: "column not found" }, { status: 404 });
  const nextConfig = hasConfig && existing.actionKey === "ai_write"
    ? JSON.stringify(parseAiWriteConfig(JSON.stringify(body.config)))
    : hasConfig && existing.actionKey === "http_api"
      ? JSON.stringify(parseHttpApiConfig(JSON.stringify(body.config)))
      : existing.config;
  const column = await prisma.tableColumn.updateMany({
    where: { id: body.columnId, tableId: id },
    data: {
      ...(hasLabel ? { label: body.label.trim() } : {}),
      ...(hasConfig ? { config: nextConfig } : {}),
    },
  });
  if (column.count === 0) return NextResponse.json({ error: "column not found" }, { status: 404 });
  // LAND-32: a Write with AI column whose config actually changed has
  // new dependencies — in an Automatic table its cells re-run (Clay:
  // "Columns won't re-run when configurations change" is what turning
  // Auto-run OFF means). The helper scopes the re-run by the table's
  // Keep existing results setting and no-ops when the column has
  // never produced a result (a first-time setup is not a re-run).
  const autoRun = hasConfig && (existing.actionKey === "ai_write" || existing.actionKey === "http_api") && nextConfig !== existing.config
    ? await autoRunColumnConfigChange(ctx.workspace.id, id, body.columnId).catch((e) => {
        console.error("auto-run after column config change failed", e);
        return null;
      })
    : null;
  return NextResponse.json({ ok: true, autoRun });
}

// Delete a column: an action column (its TableColumn row plus the per-row
// col_<id> results) or a base column (the key stripped from every row).
// The table's columnState cleanup is the client's job (it owns the list).
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const table = await ownTable(ctx.workspace.id, id);
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });
  if (typeof body.columnId === "string") {
    const gone = await prisma.tableColumn.deleteMany({ where: { id: body.columnId, tableId: id } });
    if (gone.count === 0) return NextResponse.json({ error: "column not found" }, { status: 404 });
    await mapRows(id, (d) => { delete d[`col_${body.columnId}`]; return d; });
    return NextResponse.json({ ok: true });
  }
  if (typeof body.baseKey === "string") {
    await mapRows(id, (d) => { delete d[body.baseKey]; return d; });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "columnId or baseKey required" }, { status: 400 });
}
