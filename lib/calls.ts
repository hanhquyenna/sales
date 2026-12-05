// Calls (/app/calls): the call queue and the call log.
//
// Pure module: no prisma, no server imports — safe in client components
// and testable on its own. The route (app/api/calls) does the writes.
//
// Legacy table calls use the original HubSpot outcomes.
// - The queue is the chosen people table's rows that carry a phone,
//   sorted by ICP score; people already called today with a final
//   outcome drop out.
// - No answer / Left voicemail books the next call 2 days later, up to
//   3 attempts in all for that person.

// @ts-expect-error Node's strip-types selftest requires the source extension.
import { OUTCOMES } from "./call-outcome.ts";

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
export const FINAL_OUTCOMES: readonly (CallOutcome | (typeof OUTCOMES)[number])[] = [
  "Connected", "Meeting booked", "Wrong number", "Interested", "Call back", "Not now", "Wrong person",
];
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

export interface LogCallInput {
  recordId: string | null;
  findOut: Record<string, string>;
  callBackAt?: Date;
  tableId: string | null;
  rowId: string | null;
  personName: string;
  companyName: string;
  personEmail: string;
  phone: string;
  outcome: CallOutcome | (typeof OUTCOMES)[number];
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
  if (b.recordId != null && (typeof b.recordId !== "string" || !b.recordId.trim() || b.recordId.length > 60)) {
    return { ok: false, error: "invalid_record_id" };
  }
  const recordId = typeof b.recordId === "string" ? b.recordId.trim() : null;
  const personName = str(b.personName, 200);
  if (!personName && !recordId) return { ok: false, error: "person_required" };
  const outcome = b.outcome;
  const isOutcome = (value: unknown): value is (typeof OUTCOMES)[number] =>
    typeof value === "string" && (OUTCOMES as readonly string[]).includes(value);
  if (!isCallOutcome(outcome) && !isOutcome(outcome)) return { ok: false, error: "invalid_outcome" };

  let callBackAt: Date | undefined;
  if (b.callBackAt !== undefined) {
    if (typeof b.callBackAt !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/.test(b.callBackAt)) {
      return { ok: false, error: "invalid_call_back_time" };
    }
    callBackAt = new Date(b.callBackAt);
    const datePart = b.callBackAt.slice(0, 10);
    const calendarDate = new Date(`${datePart}T00:00:00Z`);
    if (!Number.isFinite(callBackAt.getTime()) || calendarDate.toISOString().slice(0, 10) !== datePart) {
      return { ok: false, error: "invalid_call_back_time" };
    }
  }
  if (outcome === "Call back" && !callBackAt) return { ok: false, error: "call_back_time_required" };

  let findOut: Record<string, string> = {};
  if (b.findOut !== undefined) {
    if (!b.findOut || typeof b.findOut !== "object" || Array.isArray(b.findOut)) {
      return { ok: false, error: "invalid_find_out" };
    }
    const entries = Object.entries(b.findOut);
    if (entries.length > 20 || entries.some(([, value]) => typeof value !== "string" || value.length > 500)) {
      return { ok: false, error: "invalid_find_out" };
    }
    findOut = Object.fromEntries(entries);
  }
  const calledAt = b.calledAt ? new Date(String(b.calledAt)) : new Date();
  if (Number.isNaN(calledAt.getTime())) return { ok: false, error: "invalid_date" };
  let meeting: LogCallInput["meeting"] = null;
  if (outcome === "Meeting booked" && !recordId) {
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
      recordId,
      findOut,
      callBackAt,
      tableId: str(b.tableId, 60) || null,
      rowId: str(b.rowId, 60) || null,
      personName,
      companyName: str(b.companyName, 200),
      personEmail: str(b.personEmail, 200),
      phone: str(b.phone, 60),
      outcome,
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

export function planTableCall(input: Pick<LogCallInput, "outcome" | "personName" | "callBackAt" | "followUp">, previousCalls: number, now: Date): AutoTask | null {
  if (input.outcome === "Call back" && input.callBackAt) {
    return { title: "Call back", type: "call", dueAt: input.callBackAt, attempt: 1 };
  }
  return autoCallTask(input.outcome, input.personName, previousCalls + 1, now)
    ?? (input.followUp ? followUpTask(input.personName, now) : null);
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
