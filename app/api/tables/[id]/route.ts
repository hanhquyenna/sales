import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";

// AUD-317: the Find form's re-run mode reads the table's stored setup
// (its find filters record) to reopen the setup for that table. Only the
// fields the setup needs — rows go through /rows.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const table = await prisma.dataTable.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
    select: { id: true, name: true, sourceType: true, filters: true, _count: { select: { rows: true } } },
  });
  if (!table) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({
    table: { id: table.id, name: table.name, sourceType: table.sourceType, filters: table.filters, rows: table._count.rows },
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const table = await prisma.dataTable.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
  if (!table) return NextResponse.json({ error: "not found" }, { status: 404 });
  const updated = await prisma.dataTable.update({
    where: { id },
    data: {
      ...(typeof body.favorite === "boolean" ? { favorite: body.favorite } : {}),
      ...(typeof body.name === "string" && body.name.trim() ? { name: body.name.trim() } : {}),
      ...(body.columnState && typeof body.columnState === "object" ? { columnState: JSON.stringify(body.columnState) } : {}),
      // AUD-188/189/192: workbook description, tags, folder (Move).
      // LAND-32: Clay's per-table Auto-run settings (run-mode popover).
      ...(body.runMode === "manual" || body.runMode === "automatic" ? { runMode: body.runMode } : {}),
      ...(typeof body.keepExistingResults === "boolean" ? { keepExistingResults: body.keepExistingResults } : {}),
      ...(typeof body.description === "string" ? { description: body.description.trim() || null } : {}),
      ...(Array.isArray(body.tags) ? { tags: JSON.stringify(body.tags.filter((t: unknown) => typeof t === "string" && t.trim()).map((t: string) => t.trim()).slice(0, 20)) } : {}),
      ...(body.folderId === null ? { folderId: null } : typeof body.folderId === "string" && body.folderId.trim() ? { folderId: body.folderId.trim() } : {}),
    },
  });
  return NextResponse.json({ table: updated });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const table = await prisma.dataTable.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
  if (!table) return NextResponse.json({ error: "not found" }, { status: 404 });
  await prisma.dataTable.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
