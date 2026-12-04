import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { audioMimeFor, MAX_AUDIO_BYTES, parseLines, parseNotes, parseRecordingSettings, sweepOldAudio, type TranscriptLine } from "@/lib/conversations";

export const dynamic = "force-dynamic";

// GET /api/conversations?source=call|meeting|upload|check&q=...&person=...
export async function GET(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const ws = ctx.workspace.id;
  const url = new URL(req.url);
  const source = url.searchParams.get("source") ?? "all";
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
  const person = (url.searchParams.get("person") ?? "").trim();

  const rs = parseRecordingSettings((await prisma.workspace.findUnique({ where: { id: ws }, select: { recordingSettings: true } }))?.recordingSettings);
  await sweepOldAudio(ws, rs.keepDays).catch(() => 0);

  const where: Record<string, unknown> = { workspaceId: ws };
  if (["call", "meeting", "upload"].includes(source)) where.source = source;
  if (source === "check") { where.status = "notes_ready"; where.sentAt = null; }
  if (person) where.personName = person;
  const rows = await prisma.conversation.findMany({
    where,
    orderBy: { occurredAt: "desc" },
    take: 300,
    select: { id: true, source: true, title: true, personName: true, companyName: true, occurredAt: true, durationSec: true, status: true, sentAt: true, notes: true, rawTranscript: q ? true : false, cleanTranscript: q ? true : false },
  });
  let list = rows;
  let hits: Record<string, string> = {};
  if (q) {
    // Search what was said: transcript lines and notes.
    hits = {};
    list = rows.filter((r) => {
      const lines: TranscriptLine[] = [...parseLines(r.cleanTranscript as string | undefined), ...parseLines(r.rawTranscript as string | undefined)];
      const line = lines.find((l) => l.text.toLowerCase().includes(q));
      if (line) { hits[r.id] = line.text.slice(0, 160); return true; }
      const n = parseNotes(r.notes);
      const inNotes = [n.summary, ...n.needs, ...n.objections, ...n.whoDecides, ...n.nextStep].find((x) => x.toLowerCase().includes(q));
      if (inNotes) { hits[r.id] = inNotes.slice(0, 160); return true; }
      return `${r.personName} ${r.companyName} ${r.title}`.toLowerCase().includes(q);
    });
  }
  const counts = await prisma.conversation.groupBy({ by: ["source"], where: { workspaceId: ws }, _count: { _all: true } });
  const check = await prisma.conversation.count({ where: { workspaceId: ws, status: "notes_ready", sentAt: null } });
  const c = Object.fromEntries(counts.map((x) => [x.source, x._count._all]));
  return NextResponse.json({
    conversations: list.map((r) => {
      const n = parseNotes(r.notes);
      return {
        id: r.id, source: r.source, title: r.title, personName: r.personName, companyName: r.companyName,
        occurredAt: r.occurredAt, durationSec: r.durationSec, status: r.status, sent: !!r.sentAt,
        takeaway: n.nextStep[0] || n.summary.split(/(?<=[.!?])\s/)[0] || "", hit: hits[r.id] ?? "",
      };
    }),
    counts: { all: (c.call ?? 0) + (c.meeting ?? 0) + (c.upload ?? 0), call: c.call ?? 0, meeting: c.meeting ?? 0, upload: c.upload ?? 0, check },
  });
}

// A pasted or uploaded transcript file: "Name: words" lines, or WebVTT/SRT.
function linesFromText(text: string): TranscriptLine[] {
  const out: TranscriptLine[] = [];
  let t = 0;
  let pendingTime = 0;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line === "WEBVTT" || /^\d+$/.test(line)) continue;
    const ts = line.match(/^(\d{1,2}:)?(\d{1,2}):(\d{2})(?:[.,]\d+)?\s*-->/);
    if (ts) {
      const [, h, m, s] = ts;
      pendingTime = (h ? parseInt(h) * 3600 : 0) + parseInt(m) * 60 + parseInt(s);
      continue;
    }
    const m = line.match(/^(?:\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s*)?(?:<v\s+)?([^:>]{1,40})[:>]\s*(.+)$/);
    if (m) {
      if (m[1]) {
        const p = m[1].split(":").map(Number);
        t = p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1];
      } else t = pendingTime || t;
      out.push({ t, speaker: m[2].trim(), text: m[3].replace(/<\/v>$/, "").trim() });
    } else if (out.length) {
      out[out.length - 1].text += ` ${line}`;
    } else {
      out.push({ t, speaker: "Speaker 1", text: line });
    }
  }
  return out;
}

// POST multipart: file (audio, or a .txt/.vtt/.srt transcript), personName,
// companyName, title, tableId, rowId, occurredAt. Saves step 1 (raw) and
// returns the id; the client then calls /process for steps 2 and 3.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const ws = ctx.workspace.id;
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Send the recording as a file." }, { status: 400 });
  const file = form.get("file");
  const pasted = String(form.get("transcript") ?? "").trim();
  const str = (k: string, n = 120) => String(form.get(k) ?? "").trim().slice(0, n);
  const personName = str("personName");
  const companyName = str("companyName");
  let tableId: string | null = str("tableId") || null;
  let rowId: string | null = str("rowId") || null;
  if (tableId) {
    const t = await prisma.dataTable.findFirst({ where: { id: tableId, workspaceId: ws }, select: { id: true } });
    if (!t) { tableId = null; rowId = null; }
  }
  const occurred = str("occurredAt") ? new Date(str("occurredAt")) : new Date();
  const base = {
    workspaceId: ws, source: "upload", personName, companyName, tableId, rowId,
    title: str("title", 160) || (personName ? `Conversation with ${personName}` : "Uploaded conversation"),
    occurredAt: Number.isNaN(occurred.getTime()) ? new Date() : occurred,
    createdBy: ctx.user.name,
  };

  if (pasted) {
    const lines = linesFromText(pasted);
    if (!lines.length) return NextResponse.json({ error: "No transcript lines found." }, { status: 400 });
    const c = await prisma.conversation.create({ data: { ...base, rawTranscript: JSON.stringify(lines), durationSec: lines[lines.length - 1].t } });
    return NextResponse.json({ id: c.id });
  }
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Choose a recording first." }, { status: 400 });
  const name = file.name || "recording";
  if (/\.(txt|vtt|srt)$/i.test(name)) {
    const lines = linesFromText(await file.text());
    if (!lines.length) return NextResponse.json({ error: "No transcript lines found in that file." }, { status: 400 });
    const c = await prisma.conversation.create({ data: { ...base, title: base.title, rawTranscript: JSON.stringify(lines), durationSec: lines[lines.length - 1].t } });
    return NextResponse.json({ id: c.id });
  }
  const mime = audioMimeFor(name, file.type);
  if (!mime) return NextResponse.json({ error: "Use an audio or video file (MP3, M4A, WAV, MP4) or a transcript (TXT, VTT)." }, { status: 400 });
  if (file.size > MAX_AUDIO_BYTES) return NextResponse.json({ error: "That recording is over 20 MB. Try a shorter one, or an MP3 instead of WAV." }, { status: 400 });
  const bytes = Buffer.from(await file.arrayBuffer());
  const c = await prisma.conversation.create({
    data: { ...base, audioMime: mime, audioBytes: bytes.length, audio: { create: { data: bytes } } },
  });
  return NextResponse.json({ id: c.id });
}
