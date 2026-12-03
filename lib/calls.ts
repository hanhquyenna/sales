// Calls (/app/calls): the call queue, the call script and the call log.
//
// Pure module: no prisma, no server imports — safe in client components
// and testable on its own. The route (app/api/calls) does the writes.
//
// - Outcomes copy HubSpot's call outcomes exactly.
// - The queue is the chosen people table's rows that carry a phone,
//   sorted by ICP score; people already called today with a final
//   outcome drop out.
// - No answer / Left voicemail books the next call 2 days later, up to
//   3 attempts in all for that person.

export const CALL_OUTCOMES = [
  "Busy",
  "Connected",
  "Left live message",
  "Left voicemail",
  "Meeting booked",
  "No answer",
  "Wrong number",
] as const;
export type CallOutcome = (typeof CALL_OUTCOMES)[number];

/** Outcomes that end the person's calling for the day. */
export const FINAL_OUTCOMES: readonly CallOutcome[] = ["Connected", "Meeting booked", "Wrong number"];
/** Outcomes that book the next call attempt automatically. */
export const RETRY_OUTCOMES: readonly CallOutcome[] = ["No answer", "Left voicemail"];
export const MAX_CALL_ATTEMPTS = 3;
export const RETRY_AFTER_DAYS = 2;
export const FOLLOW_UP_AFTER_DAYS = 2;

export function isCallOutcome(v: unknown): v is CallOutcome {
  return typeof v === "string" && (CALL_OUTCOMES as readonly string[]).includes(v);
}

export function isFinalOutcome(v: string): boolean {
  return (FINAL_OUTCOMES as readonly string[]).includes(v);
}

// ---- Script ----

export interface ScriptStep {
  id: string;
  question: string;
  answers: string[];
}

/** Placeholders filled at render time only — the stored script keeps them. */
export const SCRIPT_TOKENS = { first: "{first}", me: "{me}", us: "{us}" } as const;

export const DEFAULT_SCRIPT: ScriptStep[] = [
  { id: "q1", question: "Hi {first}, it's {me} from {us}. Have I caught you at a good time?", answers: [] },
  { id: "q2", question: "How do you find subcontractors for a new site today?", answers: ["In-house", "Agency", "Mix"] },
  { id: "q3", question: "Who signs off a new supplier?", answers: ["Ops lead", "Procurement", "MD"] },
  { id: "q4", question: "Would Thursday 10:00 or Friday 11:30 work for 30 minutes?", answers: ["Thu 10:00", "Fri 11:30", "Other time"] },
];

let seq = 0;
export function newStepId(): string {
  return `q${Date.now().toString(36)}${(seq++).toString(36)}`;
}

/** Parse Workspace.callScript; anything unreadable or empty -> the default. */
export function parseScript(raw: string | null | undefined): ScriptStep[] {
  try {
    const v = JSON.parse(raw || "null");
    if (Array.isArray(v)) {
      const steps = v
        .filter((s) => s && typeof s === "object")
        .map((s: Record<string, unknown>) => ({
          id: String(s.id || newStepId()),
          question: String(s.question ?? ""),
          answers: Array.isArray(s.answers) ? s.answers.map((a) => String(a)).filter((a) => a.trim() !== "") : [],
        }));
      if (steps.length > 0) return steps;
    }
  } catch {
    /* fall through to the default */
  }
  return DEFAULT_SCRIPT.map((s) => ({ ...s, answers: [...s.answers] }));
}

/** Clean a script for storage: trims, drops blank questions, caps sizes. */
export function sanitizeScript(input: unknown): ScriptStep[] {
  if (!Array.isArray(input)) return [];
  const out: ScriptStep[] = [];
  const ids = new Set<string>();
  for (const s of input.slice(0, 30)) {
    if (!s || typeof s !== "object") continue;
    const r = s as Record<string, unknown>;
    const question = String(r.question ?? "").trim().slice(0, 500);
    if (!question) continue;
    let id = String(r.id ?? "").trim().slice(0, 40) || newStepId();
    if (ids.has(id)) id = newStepId();
    ids.add(id);
    const answers = (Array.isArray(r.answers) ? r.answers : [])
      .map((a) => String(a ?? "").trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 8);
    out.push({ id, question, answers });
  }
  return out;
}

export function firstNameOf(full: string): string {
  return String(full ?? "").trim().split(/\s+/)[0] ?? "";
}

/** Fill {first}/{me}/{us}. A missing value removes the token and its stray punctuation. */
export function renderQuestion(q: string, ctx: { first?: string; me?: string; us?: string }): string {
  let s = q
    .replaceAll(SCRIPT_TOKENS.first, ctx.first ?? "")
    .replaceAll(SCRIPT_TOKENS.me, ctx.me ?? "")
    .replaceAll(SCRIPT_TOKENS.us, ctx.us ?? "");
  s = s.replace(/\s+,/g, ",").replace(/\bfrom\s*\./g, ".").replace(/,?\s*it's\s*\./gi, ".").replace(/\s{2,}/g, " ").replace(/^\s*,\s*/, "");
  return s.trim();
}

/** A deterministic script from the person's title and company and the ICP rules' values. */
export function draftScript(p: { title?: string; company?: string; topics?: string[] }): ScriptStep[] {
  const company = (p.company ?? "").trim();
  const title = (p.title ?? "").trim();
  const topic = (p.topics ?? []).map((t) => t.trim()).find(Boolean);
  const steps: ScriptStep[] = [
    { id: newStepId(), question: `Hi {first}, it's {me} from {us}. Have I caught you at a good time?`, answers: [] },
    {
      id: newStepId(),
      question: title
        ? `As ${/^[aeiou]/i.test(title) ? "an" : "a"} ${title}${company ? ` at ${company}` : ""}, what takes most of your week right now?`
        : `What takes most of your week right now${company ? ` at ${company}` : ""}?`,
      answers: ["Hiring", "Suppliers", "Projects"],
    },
    {
      id: newStepId(),
      question: topic ? `How do you handle ${topic.toLowerCase()} today?` : "How do you handle this today?",
      answers: ["In-house", "Agency", "Mix"],
    },
    { id: newStepId(), question: "Who else would be part of a decision on this?", answers: ["Just me", "My manager", "A team"] },
    { id: newStepId(), question: "Would Thursday 10:00 or Friday 11:30 work for 30 minutes?", answers: ["Thu 10:00", "Fri 11:30", "Other time"] },
  ];
  return steps;
}

/** Parse an AI reply into steps (JSON array, possibly fenced). */
export function scriptFromAiText(text: string): ScriptStep[] {
  const m = String(text ?? "").match(/\[[\s\S]*\]/);
  if (!m) return [];
  try {
    return sanitizeScript(JSON.parse(m[0]));
  } catch {
    return [];
  }
}

// ---- The call's answers and notes ----

export interface StepAnswer {
  answer: string;
  note: string;
}

/** Deterministic "Summarise call": question -> answer, then the notes. */
export function summariseCall(
  steps: ScriptStep[],
  answers: Record<string, StepAnswer | undefined>,
  render: (q: string) => string = (q) => q,
): string {
  const lines: string[] = [];
  for (const s of steps) {
    const a = answers[s.id];
    const answer = a?.answer?.trim() ?? "";
    const note = a?.note?.trim() ?? "";
    if (!answer && !note) continue;
    const q = render(s.question).replace(/[?.!]+$/, "");
    const body = [answer, note].filter(Boolean).join(". ");
    lines.push(`${q}: ${body}${/[.!?]$/.test(body) ? "" : "."}`);
  }
  return lines.join("\n");
}

/** The answers kept on the CallLog row (JSON). */
export function answersForLog(
  steps: ScriptStep[],
  answers: Record<string, StepAnswer | undefined>,
  render: (q: string) => string = (q) => q,
): Array<{ question: string; answer: string; note: string }> {
  return steps
    .map((s) => ({ question: render(s.question), answer: answers[s.id]?.answer ?? "", note: answers[s.id]?.note ?? "" }))
    .filter((a) => a.answer || a.note);
}

// ---- Auto tasks ----

export function addDays(d: Date, days: number): Date {
  const x = new Date(d.getTime());
  x.setDate(x.getDate() + days);
  return x;
}

export interface AutoTask {
  title: string;
  type: "call";
  dueAt: Date;
  attempt: number;
}

/**
 * The call task a logged call creates by itself.
 * `callsSoFar` counts this person's call logs INCLUDING the one being logged.
 * No answer / Left voicemail -> next attempt in 2 days while attempts <= 3.
 */
export function autoCallTask(outcome: string, personName: string, callsSoFar: number, now: Date): AutoTask | null {
  if (!(RETRY_OUTCOMES as readonly string[]).includes(outcome)) return null;
  const attempt = Math.max(1, callsSoFar) + 1;
  if (attempt > MAX_CALL_ATTEMPTS) return null;
  return { title: `Call ${personName}`.trim(), type: "call", dueAt: addDays(now, RETRY_AFTER_DAYS), attempt };
}

/** The "Follow-up task" switch in the log. */
export function followUpTask(personName: string, now: Date): AutoTask {
  return { title: `Call ${personName}`.trim(), type: "call", dueAt: addDays(now, FOLLOW_UP_AFTER_DAYS), attempt: 1 };
}

// ---- Rows -> people ----

const PHONE_KEYS = ["phone", "mobile", "mobilePhone", "mobile_phone", "phoneNumber", "phone_number", "directPhone", "Phone", "Mobile", "Phone Number"];
const PHONE_RE = /^\+?[\d\s().-]{7,}$/;

function looksLikePhone(v: unknown): string {
  if (typeof v !== "string" && typeof v !== "number") return "";
  const s = String(v).trim();
  return PHONE_RE.test(s) && (s.match(/\d/g)?.length ?? 0) >= 7 ? s : "";
}

/** The person's phone: a base field first, then an enrichment column result. */
export function phoneOf(data: Record<string, unknown>): string {
  for (const k of PHONE_KEYS) {
    const p = looksLikePhone(data[k]);
    if (p) return p;
  }
  for (const [k, v] of Object.entries(data)) {
    if (!/phone|mobile/i.test(k)) continue;
    const p = looksLikePhone(v);
    if (p) return p;
  }
  for (const [k, v] of Object.entries(data)) {
    if (!k.startsWith("col_") || !v || typeof v !== "object") continue;
    const r = v as Record<string, unknown>;
    for (const key of ["phone", "mobile", "value", "result"]) {
      const p = looksLikePhone(r[key]);
      if (p) return p;
    }
  }
  return "";
}

function pick(data: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    const v = data[k];
    if (v != null && typeof v !== "object" && String(v).trim() !== "") return String(v).trim();
  }
  return "";
}

export function personNameOf(data: Record<string, unknown>): string {
  const full = pick(data, ["person", "name", "fullName", "full_name", "Name", "Person name"]);
  if (full) return full;
  return [pick(data, ["firstName", "first_name"]), pick(data, ["lastName", "last_name"])].filter(Boolean).join(" ");
}

export function companyNameOf(data: Record<string, unknown>): string {
  return pick(data, ["company", "companyName", "company_name", "Company", "Company Name"]);
}

export function jobTitleOf(data: Record<string, unknown>): string {
  return pick(data, ["title", "jobTitle", "job_title", "Job Title", "Title"]);
}

export function emailOf(data: Record<string, unknown>): string {
  return pick(data, ["email", "workEmail", "Email", "Work Email"]);
}

/** `tel:` link — keeps the leading + and digits only. */
export function telHref(phone: string): string {
  const s = String(phone ?? "").trim();
  return `tel:${s.startsWith("+") ? "+" : ""}${s.replace(/\D/g, "")}`;
}

export interface QueueCandidate {
  rowId: string;
  score: number;
}

/** Row ids to leave out: called today with a final outcome. */
export function doneTodayRowIds(
  logs: Array<{ rowId: string | null; outcome: string; calledAt: Date | string }>,
  now: Date,
): Set<string> {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const out = new Set<string>();
  for (const l of logs) {
    if (!l.rowId) continue;
    if (new Date(l.calledAt).getTime() < start.getTime()) continue;
    if (isFinalOutcome(l.outcome)) out.add(l.rowId);
  }
  return out;
}

/** Highest score first; ties keep table order. */
export function sortQueue<T extends QueueCandidate>(items: T[]): T[] {
  return items
    .map((x, i) => ({ x, i }))
    .sort((a, b) => b.x.score - a.x.score || a.i - b.i)
    .map((p) => p.x);
}

// ---- Log call input ----

export const MEETING_LOCATIONS = [
  { key: "google_meet", label: "Google Meet" },
  { key: "teams", label: "Microsoft Teams" },
  { key: "phone", label: "Phone" },
] as const;
export type MeetingLocation = (typeof MEETING_LOCATIONS)[number]["key"];

export const MEETING_DURATIONS = [15, 30, 45, 60] as const;

export interface LogCallInput {
  tableId: string | null;
  rowId: string | null;
  personName: string;
  companyName: string;
  personEmail: string;
  phone: string;
  outcome: CallOutcome;
  calledAt: Date;
  durationSec: number;
  notes: string;
  answers: Array<{ question: string; answer: string; note: string }>;
  followUp: boolean;
  meeting: null | {
    title: string;
    startAt: Date;
    durationMin: number;
    location: MeetingLocation;
    attendees: string[];
  };
}

const str = (v: unknown, max = 2000) => String(v ?? "").trim().slice(0, max);

/** Validate the POST body. Returns the input or an error code. */
export function parseLogCall(body: unknown): { ok: true; input: LogCallInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "invalid_body" };
  const b = body as Record<string, unknown>;
  const personName = str(b.personName, 200);
  if (!personName) return { ok: false, error: "person_required" };
  if (!isCallOutcome(b.outcome)) return { ok: false, error: "invalid_outcome" };
  const calledAt = b.calledAt ? new Date(String(b.calledAt)) : new Date();
  if (Number.isNaN(calledAt.getTime())) return { ok: false, error: "invalid_date" };
  let meeting: LogCallInput["meeting"] = null;
  if (b.outcome === "Meeting booked") {
    const m = (b.meeting ?? {}) as Record<string, unknown>;
    const startAt = new Date(String(m.startAt ?? ""));
    if (Number.isNaN(startAt.getTime())) return { ok: false, error: "meeting_time_required" };
    const loc = MEETING_LOCATIONS.some((l) => l.key === m.location) ? (m.location as MeetingLocation) : "google_meet";
    const dur = Math.round(Number(m.durationMin));
    meeting = {
      title: str(m.title, 200),
      startAt,
      durationMin: dur > 0 && dur <= 480 ? dur : 30,
      location: loc,
      attendees: (Array.isArray(m.attendees) ? m.attendees : []).map((a) => str(a, 120)).filter(Boolean).slice(0, 20),
    };
  }
  const answers = (Array.isArray(b.answers) ? b.answers : [])
    .filter((a) => a && typeof a === "object")
    .slice(0, 30)
    .map((a: Record<string, unknown>) => ({ question: str(a.question, 500), answer: str(a.answer, 200), note: str(a.note, 1000) }));
  return {
    ok: true,
    input: {
      tableId: str(b.tableId, 60) || null,
      rowId: str(b.rowId, 60) || null,
      personName,
      companyName: str(b.companyName, 200),
      personEmail: str(b.personEmail, 200),
      phone: str(b.phone, 60),
      outcome: b.outcome,
      calledAt,
      durationSec: Math.max(0, Math.min(24 * 3600, Math.round(Number(b.durationSec) || 0))),
      notes: str(b.notes, 10000),
      answers,
      followUp: b.followUp === true,
      meeting,
    },
  };
}

/** Meeting attendees as stored on UpgradeOrder.attendees: prospect awaiting, host accepted, others guests. */
export function meetingAttendees(
  names: string[],
  person: { name: string; email: string },
  hostName: string,
  hostEmail: string,
): Array<{ name: string; email: string; role: "prospect" | "host" | "guest"; status: "awaiting" | "accepted" }> {
  const out: Array<{ name: string; email: string; role: "prospect" | "host" | "guest"; status: "awaiting" | "accepted" }> = [];
  const seen = new Set<string>();
  const add = (name: string, email: string, role: "prospect" | "host" | "guest", status: "awaiting" | "accepted") => {
    const k = name.trim().toLowerCase();
    if (!k || seen.has(k)) return;
    seen.add(k);
    out.push({ name: name.trim(), email, role, status });
  };
  for (const n of names) {
    if (n.trim().toLowerCase() === person.name.trim().toLowerCase()) add(person.name, person.email, "prospect", "awaiting");
    else if (n.trim().toLowerCase() === hostName.trim().toLowerCase()) add(hostName, hostEmail, "host", "accepted");
    else add(n, "", "guest", "awaiting");
  }
  return out;
}

const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

/**
 * A meeting slot read from a tapped answer like "Thu 10:00" or "Friday 11:30":
 * the next such weekday after today at that time. Null when the answer has no time.
 */
export function slotFromAnswer(answer: string, now: Date): Date | null {
  const s = String(answer ?? "").toLowerCase();
  const t = s.match(/(\d{1,2})[:.](\d{2})/);
  if (!t) return null;
  const h = Number(t[1]);
  const m = Number(t[2]);
  if (h > 23 || m > 59) return null;
  const dayIdx = WEEKDAYS.findIndex((d) => new RegExp(`\\b${d}`).test(s));
  const d = new Date(now.getTime());
  d.setHours(h, m, 0, 0);
  if (dayIdx >= 0) {
    let diff = (dayIdx - now.getDay() + 7) % 7;
    if (diff === 0) diff = 7;
    d.setDate(d.getDate() + diff);
  } else if (d.getTime() <= now.getTime()) {
    d.setDate(d.getDate() + 1);
  }
  return d;
}

/** The next weekday after `now` at hh:mm — the meeting form's default. */
export function nextWorkdayAt(now: Date, h = 10, m = 0): Date {
  const d = new Date(now.getTime());
  d.setHours(h, m, 0, 0);
  do d.setDate(d.getDate() + 1); while (d.getDay() === 0 || d.getDay() === 6);
  return d;
}

export function fmtDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(r).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
