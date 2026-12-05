// Conversations: one feature, three ways in (a call made in BeeBlast, a
// meeting pulled in after it ends, an uploaded recording), and always
// the same four steps:
//   1. Saved    — the raw audio and the word-for-word transcript. Never
//                 changed afterwards, so nothing is ever lost.
//   2. Cleaned  — filler words removed, speakers named, short turns joined.
//   3. Notes    — AI writes the note: summary, needs, objections, who
//                 decides, next step, promises, facts for the table.
//   4. Sent     — only when the user presses Send: facts become table
//                 values and the follow-up becomes a task.
import { prisma } from "./prisma";
import { buildPlatformAi } from "./ai-vertex";

export type ConversationSource = "call" | "meeting" | "upload";
export type ConversationStatus = "saved" | "cleaning" | "notes_ready" | "failed";

export interface TranscriptLine {
  t: number; // seconds from the start
  speaker: string;
  text: string;
}

export interface ConversationNotes {
  summary: string;
  needs: string[];
  objections: string[];
  whoDecides: string[];
  nextStep: string[];
  promises: string[];
  facts: { label: string; value: string }[];
  followUp?: { title: string; dueAt: string | null };
}

export interface RecordingSettings {
  recordCalls: boolean;
  pullMeetings: boolean;
  meetingBots: boolean;
  announce: boolean;
  announceText: string;
  autoNotes: boolean;
  autoSend: boolean;
  keepDays: number;
  listen: { owner: boolean; managers: boolean; team: "audio" | "notes" | "none" };
}

export const DEFAULT_RECORDING_SETTINGS: RecordingSettings = {
  recordCalls: true,
  pullMeetings: true,
  meetingBots: false,
  announce: true,
  announceText: "This call is recorded for notes and training.",
  autoNotes: true,
  autoSend: false,
  keepDays: 180,
  listen: { owner: true, managers: true, team: "notes" },
};

export const KEEP_DAY_CHOICES = [30, 90, 180, 365];
export const MAX_AUDIO_BYTES = 20 * 1024 * 1024; // what the AI accepts inline
export const AUDIO_TYPES: Record<string, string> = {
  mp3: "audio/mpeg", m4a: "audio/mp4", mp4: "audio/mp4", wav: "audio/wav", webm: "audio/webm",
  ogg: "audio/ogg", aac: "audio/aac", flac: "audio/flac", mpeg: "audio/mpeg",
};

export function audioMimeFor(name: string, given: string): string | null {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  if (AUDIO_TYPES[ext]) return AUDIO_TYPES[ext];
  if (/^(audio|video)\//.test(given)) return given.startsWith("video/") ? "audio/mp4" : given;
  return null;
}

export function parseRecordingSettings(raw: string | null | undefined): RecordingSettings {
  try {
    const v = JSON.parse(raw || "{}");
    const d = DEFAULT_RECORDING_SETTINGS;
    const b = (x: unknown, def: boolean) => (typeof x === "boolean" ? x : def);
    return {
      recordCalls: b(v.recordCalls, d.recordCalls),
      pullMeetings: b(v.pullMeetings, d.pullMeetings),
      meetingBots: b(v.meetingBots, d.meetingBots),
      announce: b(v.announce, d.announce),
      announceText: typeof v.announceText === "string" && v.announceText.trim() ? v.announceText.trim().slice(0, 200) : d.announceText,
      autoNotes: b(v.autoNotes, d.autoNotes),
      autoSend: b(v.autoSend, d.autoSend),
      keepDays: KEEP_DAY_CHOICES.includes(Number(v.keepDays)) ? Number(v.keepDays) : d.keepDays,
      listen: {
        owner: b(v.listen?.owner, true),
        managers: b(v.listen?.managers, true),
        team: ["audio", "notes", "none"].includes(v.listen?.team) ? v.listen.team : d.listen.team,
      },
    };
  } catch {
    return { ...DEFAULT_RECORDING_SETTINGS };
  }
}

export function parseLines(raw: string | null | undefined): TranscriptLine[] {
  try {
    const v = JSON.parse(raw || "[]");
    if (!Array.isArray(v)) return [];
    return v
      .map((l) => ({ t: Math.max(0, Number(l?.t) || 0), speaker: String(l?.speaker ?? "").slice(0, 80) || "Speaker", text: String(l?.text ?? "").slice(0, 4000) }))
      .filter((l) => l.text.trim());
  } catch {
    return [];
  }
}

const strList = (v: unknown, n = 8): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!x.trim()).map((x) => x.trim().slice(0, 300)).slice(0, n) : [];

export function parseNotes(raw: string | null | undefined): ConversationNotes {
  let v: Record<string, unknown> = {};
  try { v = JSON.parse(raw || "{}"); } catch { /* empty */ }
  const facts = Array.isArray(v.facts)
    ? (v.facts as unknown[]).map((f) => {
        const o = (f ?? {}) as Record<string, unknown>;
        return { label: String(o.label ?? "").trim().slice(0, 60), value: String(o.value ?? "").trim().slice(0, 200) };
      }).filter((f) => f.label && f.value).slice(0, 12)
    : [];
  const fu = (v.followUp ?? null) as Record<string, unknown> | null;
  return {
    summary: typeof v.summary === "string" ? v.summary.slice(0, 1500) : "",
    needs: strList(v.needs),
    objections: strList(v.objections),
    whoDecides: strList(v.whoDecides),
    nextStep: strList(v.nextStep),
    promises: strList(v.promises),
    facts,
    followUp: fu && typeof fu.title === "string" && fu.title.trim()
      ? { title: fu.title.trim().slice(0, 200), dueAt: typeof fu.dueAt === "string" && !Number.isNaN(Date.parse(fu.dueAt)) ? new Date(fu.dueAt).toISOString() : null }
      : undefined,
  };
}

// ---- Step 2: clean ----
// Deterministic, so the clean transcript never says anything the raw
// one didn't: filler words out, repeated words collapsed, a speaker's
// back-to-back turns joined, and speaker names applied.
const FILLERS = /\b(um+|uh+|erm+|er|ah+|hmm+|you know|i mean|kind of|sort of|like,)\b[,.]?\s*/gi;

export function cleanLines(raw: TranscriptLine[], names: Record<string, string>): TranscriptLine[] {
  const out: TranscriptLine[] = [];
  for (const l of raw) {
    let text = l.text.replace(FILLERS, "").replace(/\b(\w+)( \1\b)+/gi, "$1").replace(/\s+,/g, ",").replace(/\s{2,}/g, " ").trim();
    if (!text) continue;
    text = (text.charAt(0).toUpperCase() + text.slice(1)).replace(/([.!?]\s+)([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());
    const speaker = names[l.speaker] || l.speaker;
    const prev = out[out.length - 1];
    if (prev && prev.speaker === speaker && l.t - prev.t < 30) prev.text = `${prev.text} ${text}`;
    else out.push({ t: l.t, speaker, text });
  }
  return out;
}

export function fmtTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function transcriptText(lines: TranscriptLine[]): string {
  return lines.map((l) => `[${fmtTime(l.t)}] ${l.speaker}: ${l.text}`).join("\n");
}

function jsonFrom(text: string): Record<string, unknown> | null {
  const raw = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  const a = raw.indexOf("{");
  const b = raw.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(raw.slice(a, b + 1)); } catch { return null; }
}

const TRANSCRIBE_PROMPT = `Transcribe this recording word for word, in order.
Label each speaker "Speaker 1", "Speaker 2" and so on, consistently.
Answer with ONE JSON object and nothing else:
{"durationSec": <length of the recording in seconds>, "lines": [{"t": <start second>, "speaker": "Speaker 1", "text": "..."}]}
Start a new line whenever the speaker changes. Keep every word, including ums. Write numbers as spoken.`;

const NOTES_SYSTEM = `You write the notes for a sales call or meeting, from its transcript. Use only what was said. Never invent.
Plain, short sentences. No jargon: never write ICP, persona, stakeholder, decision-maker, pain point, leverage, synergy, value proposition.
Answer with ONE JSON object and nothing else:
{
 "speakers": {"Speaker 1": "real first and last name if said, else a role like 'Our rep'"},
 "summary": "2-3 sentences",
 "needs": ["what they need"],
 "objections": ["worries or pushback"],
 "whoDecides": ["who signs off"],
 "nextStep": ["agreed next steps"],
 "promises": ["anything our side promised to do"],
 "facts": [{"label": "short column name, e.g. Uses agency", "value": "short value"}],
 "followUp": {"title": "the next action as a task", "dueAt": "ISO date-time if a time was agreed, else null"}
}
Use [] or "" when the transcript has nothing for a field. At most 8 facts. Prefer column names from TABLE COLUMNS when they fit.`;

// A rough note when the AI is off or its answer can't be read, so the
// steps still finish and the user has something to edit.
function fallbackNotes(lines: TranscriptLine[]): ConversationNotes {
  const text = lines.map((l) => l.text);
  const pick = (re: RegExp) => text.filter((t) => re.test(t)).slice(0, 3);
  return {
    summary: text.slice(0, 2).join(" ").slice(0, 400),
    needs: pick(/\b(need|looking for|want|have to)\b/i),
    objections: pick(/\b(but|worried|expensive|pricey|cost|slow|already)\b/i),
    whoDecides: pick(/\b(signs? off|decides?|approv|procurement|boss|board)\b/i),
    nextStep: pick(/\b(next|follow up|thursday|friday|monday|tuesday|wednesday|call back|send)\b/i),
    promises: [],
    facts: [],
  };
}

export async function transcribe(bytes: Buffer, mime: string): Promise<{ lines: TranscriptLine[]; durationSec: number } | { error: string }> {
  const ai = buildPlatformAi();
  if (!ai.available()) return { error: "Transcripts aren't switched on yet." };
  const out = await ai.transcribeAudio(bytes, mime, TRANSCRIBE_PROMPT);
  if (out.kind !== "hit") return { error: "We couldn't hear this recording. Try another file." };
  const j = jsonFrom(out.text);
  const lines = parseLines(JSON.stringify(j?.lines ?? []));
  if (!lines.length) return { error: "No speech found in this recording." };
  const durationSec = Math.max(Number(j?.durationSec) || 0, lines[lines.length - 1].t);
  return { lines, durationSec: Math.round(durationSec) };
}

export async function writeNotes(lines: TranscriptLine[], ctx: { personName: string; companyName: string; columns: string[] }): Promise<{ notes: ConversationNotes; speakers: Record<string, string> }> {
  const ai = buildPlatformAi();
  if (ai.available()) {
    const user = `PERSON: ${ctx.personName || "unknown"}\nCOMPANY: ${ctx.companyName || "unknown"}\nTODAY: ${new Date().toISOString()}\nTABLE COLUMNS: ${ctx.columns.slice(0, 40).join(", ") || "none"}\n\nTRANSCRIPT:\n${transcriptText(lines).slice(0, 60_000)}`;
    const out = await ai.generateText({ system: NOTES_SYSTEM, user, maxOutputTokens: 3000, temperature: 0.2 }).catch(() => null);
    if (out && out.kind === "hit" && !out.demo) {
      const j = jsonFrom(out.text);
      if (j) {
        const speakers: Record<string, string> = {};
        if (j.speakers && typeof j.speakers === "object") {
          for (const [k, v] of Object.entries(j.speakers as Record<string, unknown>)) {
            if (typeof v === "string" && v.trim()) speakers[k.slice(0, 40)] = v.trim().slice(0, 60);
          }
        }
        return { notes: parseNotes(JSON.stringify(j)), speakers };
      }
    }
  }
  return { notes: fallbackNotes(lines), speakers: {} };
}

/** Run steps 2 and 3 (and step 1's transcript when only audio is saved). */
export async function processConversation(id: string): Promise<void> {
  const conv = await prisma.conversation.findUnique({ where: { id }, include: { audio: true } });
  if (!conv) return;
  await prisma.conversation.update({ where: { id }, data: { status: "cleaning", error: "" } });
  try {
    let raw = parseLines(conv.rawTranscript);
    let durationSec = conv.durationSec;
    if (!raw.length) {
      if (!conv.audio) throw new Error("There's no recording or transcript to work from.");
      const t = await transcribe(Buffer.from(conv.audio.data), conv.audioMime || "audio/mpeg");
      if ("error" in t) throw new Error(t.error);
      raw = t.lines;
      durationSec = durationSec || t.durationSec;
      // Step 1 finishes the moment the words exist: saved untouched.
      await prisma.conversation.update({ where: { id }, data: { rawTranscript: JSON.stringify(raw), durationSec } });
    }
    let columns: string[] = [];
    if (conv.tableId) {
      const cols = await prisma.tableColumn.findMany({ where: { tableId: conv.tableId }, select: { label: true } });
      const row = conv.rowId ? await prisma.tableRow.findUnique({ where: { id: conv.rowId }, select: { data: true } }) : null;
      const base = row ? Object.keys(JSON.parse(row.data || "{}")).filter((k) => !k.startsWith("col_") && !k.startsWith("_")) : [];
      columns = [...cols.map((c) => c.label), ...base];
    }
    const settings = await prisma.workspace.findUnique({ where: { id: conv.workspaceId }, select: { recordingSettings: true } });
    const rs = parseRecordingSettings(settings?.recordingSettings);
    const existingNames = JSON.parse(conv.speakers || "{}") as Record<string, string>;
    let notes = parseNotes(conv.notes);
    let names = existingNames;
    if (rs.autoNotes || conv.source === "upload") {
      const r = await writeNotes(cleanLines(raw, {}), { personName: conv.personName, companyName: conv.companyName, columns });
      notes = r.notes;
      names = { ...r.speakers, ...existingNames };
    }
    const clean = cleanLines(raw, names);
    await prisma.conversation.update({
      where: { id },
      data: { speakers: JSON.stringify(names), cleanTranscript: JSON.stringify(clean), notes: JSON.stringify(notes), status: "notes_ready", durationSec },
    });
    if (rs.autoSend && (conv.rowId || notes.followUp)) {
      await sendToTable(id, notes.facts.map((f) => f.label), true).catch(() => null);
    }
  } catch (e) {
    await prisma.conversation.update({
      where: { id },
      data: { status: "failed", error: e instanceof Error ? e.message.slice(0, 300) : "Something went wrong. Try again." },
    });
  }
}

/** Step 4: write the chosen facts to the person's table row and create the follow-up task. */
export async function sendToTable(id: string, labels: string[], withTask: boolean): Promise<{ written: string[]; taskId: string | null }> {
  const conv = await prisma.conversation.findUnique({ where: { id } });
  if (!conv) throw new Error("Not found");
  const notes = parseNotes(conv.notes);
  const chosen = notes.facts.filter((f) => labels.includes(f.label));
  const written: string[] = [];
  if (conv.rowId && chosen.length) {
    const row = await prisma.tableRow.findUnique({ where: { id: conv.rowId } });
    if (row) {
      const data = JSON.parse(row.data || "{}") as Record<string, unknown>;
      for (const f of chosen) {
        data[f.label] = f.value;
        written.push(f.label);
      }
      await prisma.tableRow.update({ where: { id: row.id }, data: { data: JSON.stringify(data) } });
    }
  }
  let taskId: string | null = null;
  if (withTask && notes.followUp) {
    const due = notes.followUp.dueAt ? new Date(notes.followUp.dueAt) : new Date(Date.now() + 2 * 86_400_000);
    const t = await prisma.task.create({
      data: {
        workspaceId: conv.workspaceId,
        title: notes.followUp.title,
        type: /\b(call|ring|phone)\b/i.test(notes.followUp.title) ? "call" : "todo",
        personName: conv.personName,
        companyName: conv.companyName,
        tableId: conv.tableId,
        rowId: conv.rowId,
        dueAt: due,
        assignedTo: conv.createdBy,
      },
    });
    taskId = t.id;
  }
  await prisma.conversation.update({ where: { id }, data: { sentAt: new Date() } });
  return { written, taskId };
}

/** Delete audio older than the workspace's keep-for period. Notes stay. */
export async function sweepOldAudio(workspaceId: string, keepDays: number): Promise<number> {
  const cutoff = new Date(Date.now() - keepDays * 86_400_000);
  const old = await prisma.conversation.findMany({
    where: { workspaceId, occurredAt: { lt: cutoff }, audioDeletedAt: null, audioBytes: { gt: 0 } },
    select: { id: true },
    take: 200,
  });
  if (!old.length) return 0;
  const ids = old.map((o) => o.id);
  await prisma.conversationAudio.deleteMany({ where: { conversationId: { in: ids } } });
  await prisma.conversation.updateMany({ where: { id: { in: ids } }, data: { audioDeletedAt: new Date() } });
  return ids.length;
}

/** What to remember before the next call: the latest notes for this person. */
export async function beforeYouCall(
  workspaceId: string, personName: string, companyName = "", rowId = "",
): Promise<{ lines: string[]; count: number; lastId: string | null; recent: Array<{ id: string; source: string; occurredAt: string; takeaway: string }> }> {
  if (!personName.trim() && !rowId) return { lines: [], count: 0, lastId: null, recent: [] };
  const who = [
    ...(rowId ? [{ rowId }] : []),
    ...(personName.trim() ? [{ personName, ...(companyName ? { companyName } : {}) }] : []),
  ];
  const all = await prisma.conversation.findMany({
    where: { workspaceId, OR: who },
    orderBy: { occurredAt: "desc" },
    take: 10,
    select: { id: true, notes: true, status: true, source: true, occurredAt: true },
  });
  const ready = all.filter((c) => c.status === "notes_ready").slice(0, 3);
  const lines: string[] = [];
  for (const c of ready) {
    const n = parseNotes(c.notes);
    for (const x of [...n.needs.slice(0, 1), ...n.objections.slice(0, 1), ...n.whoDecides.slice(0, 1), ...n.promises.map((p) => `You promised: ${p}`), ...n.nextStep.slice(0, 1)]) {
      if (x && !lines.includes(x)) lines.push(x);
    }
  }
  const recent = all.slice(0, 5).map((c) => {
    const n = parseNotes(c.notes);
    return { id: c.id, source: c.source, occurredAt: c.occurredAt.toISOString(), takeaway: (n.summary || "").split(/(?<=[.!?])\s+/)[0].slice(0, 140) };
  });
  return { lines: lines.slice(0, 5), count: all.length, lastId: all[0]?.id ?? null, recent };
}

export const STATUS_LABEL: Record<string, string> = {
  saved: "Recording saved",
  cleaning: "Cleaning",
  notes_ready: "Notes ready",
  failed: "Couldn't finish",
};
export const SOURCE_LABEL: Record<string, string> = { call: "Call", meeting: "Meeting", upload: "Upload" };
