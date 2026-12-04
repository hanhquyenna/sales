import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { sendToTable } from "@/lib/conversations";

export const dynamic = "force-dynamic";

// POST { labels: string[], withTask: boolean } — step 4, only on the user's press.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const conv = await prisma.conversation.findFirst({ where: { id, workspaceId: ctx.workspace.id }, select: { id: true } });
  if (!conv) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const labels = Array.isArray(body.labels) ? body.labels.filter((x: unknown): x is string => typeof x === "string") : [];
  const r = await sendToTable(id, labels, body.withTask !== false);
  return NextResponse.json(r);
}
