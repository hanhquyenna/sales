import type { Rules } from "./follow-ups";

export type CallTypeKey = "first" | "callback" | "after_meeting";
export type PartKey = "opener" | "why_them" | "question" | "ask" | "if_no";

export interface GuidePart { key: PartKey; name: string; text: string }
export interface FindOutField { key: string; label: string; question: string; kind: "text" | "choice" | "date"; options: string[] }
export interface Objection { id: string; objection: string; answer: string; proof: string }
export interface CallType { key: CallTypeKey; name: string; usedWhen: string[]; parts: GuidePart[] }
export interface CallGuide {
  version: 2;
  types: CallType[];
  findOut: FindOutField[];
  objections: Objection[];
  editors: "admins" | "everyone";
  setBy: string;
  setAt: string;
}

export const FILL_INS: { key: string; label: string }[] = [
  "first name", "your name", "company", "why them", "last call", "who else",
  "next try", "meeting next step", "job title", "industry",
].map((label) => ({ key: `{${label}}`, label }));

const PARTS = [
  ["opener", "Opener"], ["why_them", "Why them"], ["question", "Question"], ["ask", "Ask"], ["if_no", "If no"],
] as const;

function callType(key: CallTypeKey, name: string, usedWhen: string[], texts: string[]): CallType {
  return { key, name, usedWhen, parts: PARTS.map(([key, name], i) => ({ key, name, text: texts[i] })) };
}

export const DEFAULT_GUIDE: CallGuide = {
  version: 2,
  types: [
    callType("first", "First call", ["new"], [
      "Hi {first name}, it’s {your name}. You weren’t expecting my call. Have you got 30 seconds for me to say why I rang?",
      "I’m calling because {why them}.",
      "How are you handling that today?",
      "Would it be worth 30 minutes next week to see if we can help?",
      "No problem. Is it all right if I check back in {next try}?",
    ]),
    callType("callback", "Callback", ["called", "interested", "not_now"], [
      "Hi {first name}, it’s {your name}. You asked me to call back {last call}. Is now still good?",
      "Last time you said {last call note}.",
      "Has anything changed since we spoke?",
      "Shall we put 30 minutes in with {who else}?",
      "Understood. When would be a better time to call?",
    ]),
    callType("after_meeting", "After a meeting", ["meeting_held", "meeting_booked"], [
      "Hi {first name}, it’s {your name}. Thanks again for the meeting on {meeting date}.",
      "You wanted to {meeting next step}.",
      "What did {who else} think?",
      "Can we agree the next step today?",
      "What would need to change for this to work?",
    ]),
  ],
  findOut: [
    { key: "budget", label: "Budget", question: "Is there budget for this?", kind: "choice", options: ["Yes", "No", "Not sure"] },
    { key: "who_decides", label: "Who decides", question: "Who else is involved?", kind: "text", options: [] },
    { key: "timing", label: "Timing", question: "When would you want this in place?", kind: "date", options: [] },
  ],
  objections: [
    { id: "already_have_someone", objection: "We already have someone", answer: "Makes sense. Most teams keep theirs and use us alongside. Would a quick side by side help?", proof: "" },
    { id: "expensive", objection: "It sounds expensive", answer: "Fair question. Can I show you the numbers on a 30 minute call so you can judge it properly?", proof: "" },
    { id: "email", objection: "Send me an email", answer: "Happy to. Can I put 15 minutes in so I can walk you through it?", proof: "" },
  ],
  editors: "admins",
  setBy: "",
  setAt: "",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isTextList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isText);
}

export function validateGuide(input: unknown): { ok: true; guide: CallGuide } | { ok: false; error: string } {
  if (!isRecord(input) || input.version !== 2) return { ok: false, error: "Invalid call guide." };
  const { types, findOut, objections, editors, setBy, setAt } = input;
  if (!Array.isArray(types) || types.length < 1 || types.length > 3) {
    return { ok: false, error: "Choose between 1 and 3 call types." };
  }
  if (!Array.isArray(findOut) || findOut.length > 20) return { ok: false, error: "Add up to 20 find-out fields." };
  if (!Array.isArray(objections) || objections.length > 30) return { ok: false, error: "Add up to 30 objections." };
  if (editors !== "admins" && editors !== "everyone") return { ok: false, error: "Choose who can edit the call guide." };

  const cleanTypes: CallType[] = [];
  for (const type of types) {
    if (!isRecord(type)) return { ok: false, error: "Invalid call type." };
    const template = DEFAULT_GUIDE.types.find(({ key }) => type.key === key);
    if (!template || cleanTypes.some(({ key }) => key === template.key) || !isTextList(type.usedWhen)) {
      return { ok: false, error: "Invalid call type or stages." };
    }
    const parts = type.parts;
    if (!Array.isArray(parts) || parts.length !== PARTS.length) return { ok: false, error: "Each call type needs five parts." };
    const cleanParts: GuidePart[] = [];
    for (const [key, name] of PARTS) {
      const part = parts.find((value: unknown) => isRecord(value) && value.key === key);
      if (!isRecord(part) || typeof part.text !== "string") return { ok: false, error: `Invalid text for ${name}.` };
      if (part.text.length > 2000) return { ok: false, error: "Each part can have up to 2,000 characters." };
      cleanParts.push({ key, name, text: part.text });
    }
    cleanTypes.push({ key: template.key, name: template.name, usedWhen: [...new Set(type.usedWhen)], parts: cleanParts });
  }

  const cleanFields: FindOutField[] = [];
  for (const field of findOut) {
    if (!isRecord(field) || !isText(field.key) || !isText(field.label) || !isText(field.question)) {
      return { ok: false, error: "Enter a field name and question for each find-out field." };
    }
    const { key, label, question, kind, options } = field;
    if (cleanFields.some((item) => item.key === key)) return { ok: false, error: "Each find-out field needs a unique key." };
    if (kind !== "text" && kind !== "choice" && kind !== "date") return { ok: false, error: "Choose a type for each find-out field." };
    if (!isTextList(options) || (kind === "choice" && options.length === 0)) {
      return { ok: false, error: "Enter options for every choice field." };
    }
    cleanFields.push({ key, label: label.trim(), question: question.trim(), kind, options: kind === "choice" ? [...new Set(options.map((option) => option.trim()))] : [] });
  }

  const cleanObjections: Objection[] = [];
  for (const item of objections) {
    if (!isRecord(item) || !isText(item.id) || !isText(item.objection) || !isText(item.answer) || typeof item.proof !== "string") {
      return { ok: false, error: "Enter an objection and an answer for each row." };
    }
    if (cleanObjections.some(({ id }) => id === item.id)) return { ok: false, error: "Each objection needs a unique ID." };
    cleanObjections.push({ id: item.id, objection: item.objection.trim(), answer: item.answer.trim(), proof: item.proof.trim() });
  }

  return {
    ok: true,
    guide: {
      version: 2, types: cleanTypes, findOut: cleanFields, objections: cleanObjections, editors,
      setBy: typeof setBy === "string" ? setBy : "",
      setAt: typeof setAt === "string" && Number.isFinite(Date.parse(setAt)) ? setAt : "",
    },
  };
}

export function parseGuide(raw: string | null | undefined): CallGuide {
  const fallback = structuredClone(DEFAULT_GUIDE);
  try {
    const input: unknown = JSON.parse(raw || "null");
    if (Array.isArray(input)) {
      input.forEach((step: unknown, i) => {
        if (!isRecord(step) || !isText(step.question)) return;
        const question = step.question.trim();
        fallback.findOut.push({ key: `legacy_${i + 1}`, label: question, question, kind: "text", options: [] });
      });
      return fallback;
    }
    const result = validateGuide(input);
    if (result.ok) return result.guide;
  } catch {
    // Unreadable stored guides use the defaults.
  }
  return fallback;
}

export function guideTypeFor(guide: CallGuide, stageKey: string | undefined): CallType {
  return (stageKey === undefined ? undefined : guide.types.find(({ usedWhen }) => usedWhen.includes(stageKey))) ?? guide.types[0];
}

export type Segment = { text: string } | { fill: string; value: string | null };

export function fillText(text: string, values: Record<string, string | undefined>): Segment[] {
  const segments: Segment[] = [];
  let end = 0;
  for (const match of text.matchAll(/\{([^{}]+)\}/g)) {
    const [fill, name] = match;
    const start = match.index;
    if (start > end) segments.push({ text: text.slice(end, start) });
    const value = Object.hasOwn(values, fill) ? values[fill] : Object.hasOwn(values, name) ? values[name] : undefined;
    segments.push({ fill, value: value?.trim() || null });
    end = start + fill.length;
  }
  if (end < text.length) segments.push({ text: text.slice(end) });
  return segments;
}

function readValue(data: Record<string, unknown> | null, ...keys: string[]): string {
  for (const key of keys) {
    const cell = data?.[key];
    const value = isRecord(cell) ? cell.value : cell;
    if (isText(value)) return value.trim();
  }
  return "";
}

function nextTry(rules: Rules | undefined): string {
  const days = rules?.steps.find(({ stage, channel }) => stage === "not_now" && channel === "move_stage")?.days;
  if (days === undefined) return "";
  if (days > 0 && days % 30 === 0) return days === 30 ? "1 month" : `${days / 30} months`;
  if (days > 0 && days % 7 === 0) return days === 7 ? "1 week" : `${days / 7} weeks`;
  return days === 1 ? "1 day" : `${days} days`;
}

export function fillValuesFor(
  person: Record<string, unknown>, company: Record<string, unknown> | null, me: string,
  extra?: { lastCall?: string; rules?: Rules },
): Record<string, string> {
  const fullName = readValue(person, "person", "name", "fullName");
  return {
    "{first name}": readValue(person, "firstName", "first name") || fullName.split(/\s+/)[0],
    "{your name}": me,
    "{company}": readValue(company, "company", "name", "companyName") || readValue(person, "company", "companyName"),
    "{why them}": readValue(company, "signal", "news", "hiring")
      || readValue(company, "description", "companyDescription")
      || readValue(person, "companyDescription"),
    "{last call}": extra?.lastCall?.trim() || readValue(person, "lastCall", "last call"),
    "{last call note}": readValue(person, "lastCallNote", "last call note"),
    "{who else}": readValue(person, "whoElse", "who else"),
    "{next try}": nextTry(extra?.rules),
    "{meeting date}": readValue(person, "meetingDate", "meeting date"),
    "{meeting next step}": readValue(person, "meetingNextStep", "meeting next step"),
    "{job title}": readValue(person, "title", "jobTitle", "job title"),
    "{industry}": readValue(company, "industry") || readValue(person, "industry"),
  };
}

export function guideSaveRequiresAdmin(current: CallGuide["editors"], requested: CallGuide["editors"]): boolean {
  return current === "admins" || requested !== current;
}

export async function getGuide(workspaceId: string): Promise<CallGuide> {
  const { prisma } = await import("./prisma");
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { callScript: true },
  });
  return parseGuide(workspace?.callScript);
}

export async function saveGuide(workspaceId: string, guide: CallGuide, userName: string, previous: string | null): Promise<CallGuide | null> {
  const { prisma } = await import("./prisma");
  const saved = { ...guide, setBy: userName, setAt: new Date().toISOString() };
  const { count } = await prisma.workspace.updateMany({
    where: { id: workspaceId, callScript: previous },
    data: { callScript: JSON.stringify(saved) },
  });
  return count ? saved : null;
}

