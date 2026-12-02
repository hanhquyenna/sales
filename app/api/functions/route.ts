import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { ACTIONS, type ActionKey } from "@/lib/pricing";

// LAND-44 (alignment item 9): saved functions — Clay's "Save as
// function". A function is a workspace-scoped copy of one column's
// configuration (its actionKey + config, read server-side from the
// source column — the client never supplies the config, so a function
// always carries exactly what the column had). Saving is free.
// Applying a function lives in POST /api/tables/[id]/columns
// ({ functionId }) so it shares the manual add's sellable check and
// Auto-run behaviour, and a function-created column runs and charges
// exactly like any other column. Workspace isolation is total: every
// query is scoped to the caller's workspace.

function shape(fn: { id: string; name: string; actionKey: string; config: string; createdAt: Date }) {
  return { id: fn.id, name: fn.name, actionKey: fn.actionKey, config: fn.config, createdAt: fn.createdAt };
}

export async function GET() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const functions = await prisma.savedFunction.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ functions: functions.map(shape) });
}

export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (typeof body.tableId !== "string" || typeof body.columnId !== "string") {
    return NextResponse.json({ error: "tableId and columnId required" }, { status: 400 });
  }
  const table = await prisma.dataTable.findFirst({
    where: { id: body.tableId, workspaceId: ctx.workspace.id },
  });
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });
  const column = await prisma.tableColumn.findFirst({
    where: { id: body.columnId, tableId: table.id },
  });
  if (!column) return NextResponse.json({ error: "column not found" }, { status: 404 });
  if (!ACTIONS[column.actionKey as ActionKey]) {
    return NextResponse.json({ error: "unknown action" }, { status: 400 });
  }
  const name = typeof body.name === "string" && body.name.trim() ? body.name.trim() : column.label;
  const fn = await prisma.savedFunction.create({
    data: {
      workspaceId: ctx.workspace.id,
      name,
      actionKey: column.actionKey,
      config: column.config,
    },
  });
  return NextResponse.json({ function: shape(fn) });
}

export async function DELETE(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (typeof body.id !== "string") {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }
  const gone = await prisma.savedFunction.deleteMany({
    where: { id: body.id, workspaceId: ctx.workspace.id },
  });
  if (gone.count === 0) return NextResponse.json({ error: "function not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
