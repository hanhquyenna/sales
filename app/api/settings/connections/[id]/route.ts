import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { maskSecret } from "@/lib/connections";

// PATCH: rename, replace the key, or set as default.
// DELETE: disconnect (removes the stored key entirely).
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const row = await prisma.connection.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
  const body = await req.json().catch(() => ({}));

  if (body.setDefault === true) {
    await prisma.$transaction([
      prisma.connection.updateMany({
        where: { workspaceId: ctx.workspace.id },
        data: { isDefault: false },
      }),
      prisma.connection.update({ where: { id }, data: { isDefault: true } }),
    ]);
    return NextResponse.json({ ok: true });
  }

  const data: { name?: string; secret?: string; secretMask?: string } = {};
  if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim();
  if (typeof body.secret === "string" && body.secret.trim()) {
    const secret = body.secret.trim();
    data.secret = secret;
    data.secretMask = maskSecret(secret);
  }
  if (!Object.keys(data).length) {
    return NextResponse.json({ error: "nothing to update" }, { status: 400 });
  }
  const updated = await prisma.connection.update({ where: { id }, data });
  return NextResponse.json({
    connection: {
      id: updated.id, provider: updated.provider, name: updated.name,
      accountType: updated.accountType, secretMask: updated.secretMask,
      isDefault: updated.isDefault, addedBy: updated.addedBy,
      createdAt: updated.createdAt.toISOString(), status: "Connected" as const,
    },
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const row = await prisma.connection.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
  await prisma.connection.delete({ where: { id } });
  // Keep exactly one default: promote the oldest remaining connection.
  if (row.isDefault) {
    const next = await prisma.connection.findFirst({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { createdAt: "asc" },
    });
    if (next) await prisma.connection.update({ where: { id: next.id }, data: { isDefault: true } });
  }
  return NextResponse.json({ ok: true });
}
