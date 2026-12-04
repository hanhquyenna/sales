import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { importMeetingTranscript } from "@/lib/conversations-meet";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// GET: the conversation already made from this meeting, if any.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const conv = await prisma.conversation.findFirst({ where: { workspaceId: ctx.workspace.id, orderId: id }, select: { id: true, status: true } });
  return NextResponse.json({ conversation: conv });
}

// POST: pull the Google Meet transcript into Conversations.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const r = await importMeetingTranscript(ctx.workspace.id, id, ctx.user.name);
  if (!r.ok) return NextResponse.json({ error: r.reason }, { status: 422 });
  return NextResponse.json({ conversationId: r.conversationId, already: !!r.already });
}
