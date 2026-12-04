import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { cleanLines, parseLines, parseNotes } from "@/lib/conversations";

export const dynamic = "force-dynamic";

async function load(id: string) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return { ctx: null, conv: null };
  const conv = await prisma.conversation.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
  return { ctx, conv };
}

function shape(c: NonNullable<Awaited<ReturnType<typeof load>>["conv"]>) {
  return {
    id: c.id, source: c.source, title: c.title, personName: c.personName, companyName: c.companyName,
    tableId: c.tableId, rowId: c.rowId, orderId: c.orderId, occurredAt: c.occurredAt, durationSec: c.durationSec,
    status: c.status, error: c.error, speakers: JSON.parse(c.speakers || "{}"),
    raw: parseLines(c.rawTranscript), clean: parseLines(c.cleanTranscript), notes: parseNotes(c.notes),
    notesEdited: !!c.notesEditedAt, sentAt: c.sentAt, hasAudio: c.audioBytes > 0 && !c.audioDeletedAt,
    audioDeleted: !!c.audioDeletedAt, createdBy: c.createdBy,
  };
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx, conv } = await load(id);
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!conv) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ conversation: shape(conv) });
}

// PATCH { notes?, speakers?, title?, personName?, companyName? }
// Renaming a speaker re-cleans the transcript; the raw one never changes.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx, conv } = await load(id);
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!conv) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  if (body.notes && typeof body.notes === "object") {
    data.notes = JSON.stringify(parseNotes(JSON.stringify(body.notes)));
    data.notesEditedAt = new Date();
  }
  if (body.speakers && typeof body.speakers === "object") {
    const names: Record<string, string> = {};
    for (const [k, v] of Object.entries(body.speakers as Record<string, unknown>)) {
      if (typeof v === "string" && v.trim()) names[k.slice(0, 40)] = v.trim().slice(0, 60);
    }
    data.speakers = JSON.stringify(names);
    data.cleanTranscript = JSON.stringify(cleanLines(parseLines(conv.rawTranscript), names));
  }
  for (const k of ["title", "personName", "companyName"] as const) {
    if (typeof body[k] === "string") data[k] = body[k].trim().slice(0, 160);
  }
  const updated = await prisma.conversation.update({ where: { id }, data });
  return NextResponse.json({ conversation: shape(updated) });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx, conv } = await load(id);
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!conv) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.conversation.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
