export type Stage = { key: string; name: string; meaning: string; color: string };

export type Step = {
  id: string;
  stage: string;
  after: "entered_stage" | "no_answer" | "previous_step" | "no_reply";
  days: number;
  channel: "call" | "email" | "linkedin" | "move_stage";
  text: string;
  moveTo?: string;
};

export type Rules = {
  stages: Stage[];
  steps: Step[];
  stopOn: { reply: boolean; meetingBooked: boolean; notNow: boolean };
  workingDays: { days: number[]; start: string; end: string };
  timeZone?: string;
  setBy: string;
  setAt: string;
};

export const CHANNEL_NAMES: Record<Step["channel"], string> = {
  call: "Call",
  email: "Email",
  linkedin: "LinkedIn note",
  move_stage: "Move stage",
};

export const DEFAULT_RULES: Rules = {
  stages: [
    { key: "new", name: "New", meaning: "No one has reached out yet.", color: "#9b9890" },
    { key: "called", name: "Called", meaning: "A call has been made.", color: "#4a72a3" },
    { key: "interested", name: "Interested", meaning: "The person wants to hear more.", color: "#a87935" },
    { key: "meeting_booked", name: "Meeting booked", meaning: "A meeting is on the calendar.", color: "#558467" },
    { key: "meeting_held", name: "Meeting held", meaning: "The meeting took place.", color: "#587d7b" },
    { key: "won", name: "Won", meaning: "The person became a customer.", color: "#477751" },
    { key: "not_now", name: "Not now", meaning: "The person wants to pause outreach.", color: "#a86259" },
  ],
  steps: [
    { id: "called-call", stage: "called", after: "no_answer", days: 2, channel: "call", text: "Call again" },
    { id: "called-email", stage: "called", after: "previous_step", days: 1, channel: "email", text: "Send an introduction email" },
    { id: "called-linkedin", stage: "called", after: "previous_step", days: 3, channel: "linkedin", text: "Send a LinkedIn note" },
    { id: "interested-email", stage: "interested", after: "entered_stage", days: 0, channel: "email", text: "Send the details discussed on the call" },
    { id: "interested-call", stage: "interested", after: "no_reply", days: 2, channel: "call", text: "Call to follow up" },
    { id: "interested-retry", stage: "interested", after: "no_answer", days: 2, channel: "call", text: "Call again" },
    { id: "meeting-held-email", stage: "meeting_held", after: "entered_stage", days: 1, channel: "email", text: "Send a recap and next steps" },
    { id: "not-now-move", stage: "not_now", after: "entered_stage", days: 90, channel: "move_stage", text: "Resume outreach", moveTo: "new" },
  ],
  stopOn: { reply: true, meetingBooked: true, notNow: true },
  workingDays: { days: [1, 2, 3, 4, 5], start: "09:00", end: "17:00" },
  timeZone: "Europe/London",
  setBy: "",
  setAt: "",
};

const TRIGGERS: Step["after"][] = ["entered_stage", "no_answer", "previous_step", "no_reply"];
const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

type Validation = { ok: true; rules: Rules } | { ok: false; error: string };

function invalid(error: string): Validation {
  return { ok: false, error };
}

export function followUpLimitError(input: unknown): string | undefined {
  if (!isRecord(input)) return;
  const stages = Array.isArray(input.stages) ? input.stages : [];
  const steps = Array.isArray(input.steps) ? input.steps : [];
  if (stages.length > 20) return "Use 20 stages or fewer.";
  if (steps.length > 60) return "Use 60 steps or fewer.";

  const records = [input, input.workingDays, ...stages, ...steps].filter(isRecord);
  if (records.some((record) => Object.values(record).some(
    (value) => typeof value === "string" && value.length > 300,
  ))) return "Keep each text field to 300 characters or fewer.";
}

export function validateRules(input: unknown): Validation {
  if (!isRecord(input)) return invalid("Enter follow-up rules.");
  if (!Array.isArray(input.stages) || input.stages.length === 0) return invalid("Add at least one stage.");

  const stageKeys = new Set<string>();
  const stages: Stage[] = [];
  for (const stage of input.stages) {
    if (!isRecord(stage) || !isText(stage.name)) return invalid("Give each stage a name.");
    if (!isText(stage.color)) return invalid("Choose a colour for each stage.");
    if (typeof stage.meaning !== "string") return invalid("Check the meaning for each stage.");
    if (!isText(stage.key)) return invalid("Remove the stage and add it again.");
    const key = stage.key.trim();
    if (stageKeys.has(key)) return invalid("The same stage appears twice. Remove one copy.");
    stageKeys.add(key);
    stages.push({ key, name: stage.name.trim(), meaning: stage.meaning, color: stage.color });
  }

  if (!Array.isArray(input.steps)) return invalid("Enter the follow-up steps.");
  const stepIds = new Set<string>();
  const steps: Step[] = [];
  for (const step of input.steps) {
    if (!isRecord(step) || typeof step.stage !== "string" || !stageKeys.has(step.stage)) {
      return invalid("Each step needs a stage.");
    }
    if (!isText(step.id)) return invalid("Remove the step and add it again.");
    if (stepIds.has(step.id)) return invalid("The same step appears twice. Remove one copy.");
    if (typeof step.text !== "string") return invalid("Check the description for each step.");
    if (typeof step.days !== "number" || !Number.isInteger(step.days) || step.days < 0 || step.days > 90) {
      return invalid("Choose a whole number of days from 0 to 90.");
    }
    if (!TRIGGERS.includes(step.after as Step["after"])) return invalid("Choose when each step happens.");
    if (typeof step.channel !== "string" || !Object.hasOwn(CHANNEL_NAMES, step.channel)) {
      return invalid("Choose what to do for each step.");
    }
    if ((step.channel === "move_stage" || step.moveTo !== undefined)
      && (typeof step.moveTo !== "string" || !stageKeys.has(step.moveTo))) {
      return invalid("Choose an existing stage to move to.");
    }
    stepIds.add(step.id);
    steps.push({
      id: step.id, stage: step.stage, after: step.after as Step["after"],
      days: step.days, channel: step.channel as Step["channel"], text: step.text,
      ...(typeof step.moveTo === "string" ? { moveTo: step.moveTo } : {}),
    });
  }

  const { stopOn, workingDays } = input;
  if (!isRecord(stopOn) || typeof stopOn.reply !== "boolean"
    || typeof stopOn.meetingBooked !== "boolean" || typeof stopOn.notNow !== "boolean") {
    return invalid("Choose when follow-ups stop.");
  }
  if (!isRecord(workingDays) || !Array.isArray(workingDays.days) || workingDays.days.length === 0
    || workingDays.days.some((day) => !Number.isInteger(day) || day < 1 || day > 7)
    || typeof workingDays.start !== "string" || !TIME.test(workingDays.start)
    || typeof workingDays.end !== "string" || !TIME.test(workingDays.end) || workingDays.start >= workingDays.end) {
    return invalid("Choose valid working days and hours.");
  }

  const timeZone = input.timeZone === undefined ? DEFAULT_RULES.timeZone : input.timeZone;
  if (!isText(timeZone)) return invalid("Choose a valid time zone.");
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone });
  } catch {
    return invalid("Choose a valid time zone.");
  }

  return {
    ok: true,
    rules: {
      stages, steps,
      stopOn: { reply: stopOn.reply, meetingBooked: stopOn.meetingBooked, notNow: stopOn.notNow },
      workingDays: { days: [...new Set(workingDays.days)].sort((a, b) => a - b), start: workingDays.start, end: workingDays.end },
      timeZone,
      setBy: typeof input.setBy === "string" ? input.setBy : "",
      setAt: typeof input.setAt === "string" && Number.isFinite(Date.parse(input.setAt)) ? input.setAt : "",
    },
  };
}

export function parseRules(raw: string | null | undefined): Rules {
  if (!raw) return structuredClone(DEFAULT_RULES);
  try {
    const input: unknown = JSON.parse(raw);
    if (!isRecord(input)) return structuredClone(DEFAULT_RULES);

    const stageKeys = new Set(Array.isArray(input.stages)
      ? input.stages.filter(isRecord).map((stage) => stage.key)
      : DEFAULT_RULES.stages.map((stage) => stage.key));
    const result = validateRules({
      ...DEFAULT_RULES,
      ...input,
      steps: input.steps === undefined
        ? DEFAULT_RULES.steps.filter((step) => stageKeys.has(step.stage) && (!step.moveTo || stageKeys.has(step.moveTo)))
        : input.steps,
      stopOn: isRecord(input.stopOn) ? { ...DEFAULT_RULES.stopOn, ...input.stopOn } : input.stopOn ?? DEFAULT_RULES.stopOn,
      workingDays: isRecord(input.workingDays)
        ? { ...DEFAULT_RULES.workingDays, ...input.workingDays }
        : input.workingDays ?? DEFAULT_RULES.workingDays,
    });
    if (result.ok) return result.rules;
  } catch {
    // Unreadable saved rules fall back to the workspace defaults.
  }
  return structuredClone(DEFAULT_RULES);
}

const PREVIOUS_ACTION: Record<Step["channel"], string> = {
  call: "the call",
  email: "the email",
  linkedin: "the LinkedIn note",
  move_stage: "the stage move",
};

export function timingLabel(step: Step, stepsInStage: Step[], stageName?: string): string {
  if (step.days === 0) return "Right away";
  const previous = stepsInStage[stepsInStage.findIndex(({ id }) => id === step.id) - 1];
  const name = stageName ?? DEFAULT_RULES.stages.find(({ key }) => key === step.stage)?.name ?? step.stage;
  const after = {
    entered_stage: "entering " + name,
    no_answer: "no answer",
    previous_step: previous ? PREVIOUS_ACTION[previous.channel] : "the previous step",
    no_reply: "no reply",
  };
  return `${step.days} ${step.days === 1 ? "day" : "days"} after ${after[step.after]}`;
}

export function addWorkingDays(
  from: Date, days: number, workingDays: Rules["workingDays"], timeZone = DEFAULT_RULES.timeZone,
): Date {
  if (!Number.isFinite(from.getTime()) || !Number.isInteger(days)
    || !workingDays.days.some((day) => Number.isInteger(day) && day >= 1 && day <= 7)) return new Date(from);

  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone, year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23",
  });
  // Store local calendar values in UTC so calendar arithmetic never uses the server's time zone.
  function localClock(instant: Date): Date {
    const parts = Object.fromEntries(formatter.formatToParts(instant).map(({ type, value }) => [type, Number(value)]));
    const local = new Date(0);
    local.setUTCFullYear(parts.year, parts.month - 1, parts.day);
    local.setUTCHours(parts.hour, parts.minute, parts.second, instant.getUTCMilliseconds());
    return local;
  }

  const due = localClock(from);
  const [startHour, startMinute] = workingDays.start.split(":").map(Number);
  const [endHour, endMinute] = workingDays.end.split(":").map(Number);
  const start = new Date(due).setUTCHours(startHour, startMinute, 0, 0);
  const end = new Date(due).setUTCHours(endHour, endMinute, 0, 0);
  const isWorkingDay = () => workingDays.days.includes(due.getUTCDay() || 7);
  if (!isWorkingDay() || due.getTime() > end) {
    due.setUTCHours(startHour, startMinute, 0, 0);
    do {
      due.setUTCDate(due.getUTCDate() + 1);
    } while (Number.isFinite(due.getTime()) && !isWorkingDay());
  } else if (due.getTime() < start) {
    due.setTime(start);
  } else if (days <= 0) {
    return new Date(from);
  }

  while (days > 0) {
    due.setUTCDate(due.getUTCDate() + 1);
    if (!Number.isFinite(due.getTime())) return due;
    if (isWorkingDay()) days--;
  }
  if (!Number.isFinite(due.getTime())) return due;

  // Try the offsets on both sides of a clock change. Use the earlier instant for
  // repeated times and move forward by the clock change for skipped times.
  const localTime = due.getTime();
  const day = 86_400_000;
  const candidates = [-day, day].map((delta) => {
    const sample = new Date(localTime + delta);
    return new Date(localTime - (localClock(sample).getTime() - sample.getTime()));
  }).sort((a, b) => a.getTime() - b.getTime());
  return candidates.find((candidate) => localClock(candidate).getTime() === localTime) ?? candidates[1];
}

type LastEvent = {
  kind: "entered_stage" | "no_answer" | "step_done" | "reply" | "meeting_booked";
  at: Date;
  stepId?: string;
};

type NextStep = { step: Step; dueAt: Date } | { stop: "reply" | "meeting_booked" | "not_now" } | null;

export function nextStep(rules: Rules, stageKey: string, lastEvent: LastEvent): NextStep {
  if (lastEvent.kind === "reply" && rules.stopOn.reply) return { stop: "reply" };
  if (lastEvent.kind === "meeting_booked" && rules.stopOn.meetingBooked) return { stop: "meeting_booked" };

  const steps = rules.steps.filter((step) => step.stage === stageKey);
  const completed = lastEvent.stepId === undefined ? -1 : steps.findIndex(({ id }) => id === lastEvent.stepId);
  let step: Step | undefined;

  switch (lastEvent.kind) {
    case "entered_stage":
      step = steps.find(({ after }) => after === "entered_stage");
      break;
    case "no_answer":
      if (completed >= 0) {
        step = steps.slice(completed + 1).find(({ after }) => after === "no_answer" || after === "previous_step");
      } else if (lastEvent.stepId === undefined) {
        step = steps.find(({ after }) => after === "no_answer");
      }
      break;
    case "step_done":
      step = completed < 0 ? undefined : steps[completed + 1];
      if (step?.after !== "previous_step" && step?.after !== "no_reply") step = undefined;
      break;
  }

  if (stageKey === "not_now" && rules.stopOn.notNow) {
    // A scheduled move can reopen the stage without sending outreach while paused.
    if (lastEvent.kind !== "entered_stage" || step?.channel !== "move_stage") return { stop: "not_now" };
  }

  return step ? { step, dueAt: addWorkingDays(lastEvent.at, step.days, rules.workingDays, rules.timeZone) } : null;
}

export async function getRules(workspaceId: string): Promise<Rules> {
  const { prisma } = await import("./prisma");
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { followUpRules: true },
  });
  return parseRules(workspace?.followUpRules);
}

export async function saveRules(workspaceId: string, rules: Rules, userName: string): Promise<Rules> {
  const { prisma } = await import("./prisma");
  const saved = { ...rules, setBy: userName, setAt: new Date().toISOString() };
  await prisma.workspace.update({
    where: { id: workspaceId },
    data: { followUpRules: JSON.stringify(saved) },
  });
  return saved;
}
