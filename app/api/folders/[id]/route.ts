import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";

async function ownFolder(ctx: Awaited<ReturnType<typeof getCurrentWorkspace>>, id: string) {
  if (!ctx) return null;
  return prisma.folder.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const folder = await ownFolder(ctx, id);
  if (!folder) return NextResponse.json({ error: "not found" }, { status: 404 });
  const { name } = await req.json().catch(() => ({}));
  if (typeof name !== "string" || !name.trim()) {
    return NextResponse.json({ error: "name_required" }, { status: 400 });
  }
  const updated = await prisma.folder.update({ where: { id }, data: { name: name.trim().slice(0, 100) } });
  return NextResponse.json({ folder: updated });
}

// Deleting a folder never deletes its tables — they move back to All Files.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const folder = await ownFolder(ctx, id);
  if (!folder) return NextResponse.json({ error: "not found" }, { status: 404 });
  await prisma.$transaction([
    prisma.dataTable.updateMany({ where: { folderId: id, workspaceId: ctx.workspace.id }, data: { folderId: null } }),
    prisma.folder.delete({ where: { id } }),
  ]);
  return NextResponse.json({ ok: true });
}
