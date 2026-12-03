import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { parseTaskPatch } from "@/lib/tasks";

export const dynamic = "force-dynamic";

// PATCH /api/tasks/:id — { completed?: boolean, title?, type?, dueAt?, assignedTo? }
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const existing = await prisma.task.findFirst({ where: { id, workspaceId: ctx.workspace.id }, select: { id: true } });
  if (!existing) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = await req.json().catch(() => null);
  const parsed = parseTaskPatch(body, new Date());
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const task = await prisma.task.update({ where: { id }, data: parsed.patch });
  return NextResponse.json({ task });
}
