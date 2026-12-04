import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { parseRecordingSettings } from "@/lib/conversations";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const ws = await prisma.workspace.findUnique({ where: { id: ctx.workspace.id }, select: { recordingSettings: true } });
  return NextResponse.json({ settings: parseRecordingSettings(ws?.recordingSettings), callingReady: !!process.env.TWILIO_ACCOUNT_SID });
}

// POST: a partial settings object, merged over what is saved.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const ws = await prisma.workspace.findUnique({ where: { id: ctx.workspace.id }, select: { recordingSettings: true } });
  const cur = parseRecordingSettings(ws?.recordingSettings);
  const next = parseRecordingSettings(JSON.stringify({ ...cur, ...body, listen: { ...cur.listen, ...(body?.listen ?? {}) } }));
  await prisma.workspace.update({ where: { id: ctx.workspace.id }, data: { recordingSettings: JSON.stringify(next) } });
  return NextResponse.json({ settings: next });
}
