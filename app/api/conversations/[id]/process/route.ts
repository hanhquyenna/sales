import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { processConversation } from "@/lib/conversations";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// POST: run steps 2 and 3 (transcribing first when only audio is saved).
// Runs inside the request so it finishes on servers that pause between
// requests; the list shows "Cleaning" meanwhile.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const conv = await prisma.conversation.findFirst({ where: { id, workspaceId: ctx.workspace.id }, select: { id: true } });
  if (!conv) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await processConversation(id);
  const after = await prisma.conversation.findUnique({ where: { id }, select: { status: true, error: true } });
  return NextResponse.json({ status: after?.status, error: after?.error ?? "" });
}
