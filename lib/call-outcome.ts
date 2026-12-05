// @ts-expect-error Node's strip-types selftest requires the source extension.
import { CHANNEL_NAMES, nextStep, type Rules } from "./follow-ups.ts";

export const OUTCOMES = ["Meeting booked", "Interested", "Call back", "Not now", "No answer", "Wrong person"] as const;

export function planAfterCall(
  rules: Rules,
  currentStage: string | undefined,
  outcome: string,
  now: Date,
  opts?: { callBackAt?: Date; lastStepId?: string },
): { moveTo?: string; next?: { title: string; channel: string; dueAt: Date; stepId?: string }; stopped?: string } {
  const stage = currentStage ?? "new";
  let target: string;
  switch (outcome) {
    case "No answer":
    case "Call back":
      target = stage === "new" ? "called" : stage;
      break;
    case "Interested":
      target = "interested";
      break;
    case "Meeting booked":
      target = "meeting_booked";
      break;
    case "Not now":
      target = "not_now";
      break;
    case "Wrong person":
      return { stopped: "Wrong person" };
    default:
      return {};
  }

  const knownStage = rules.stages.some(({ key }) => key === target);
  const move = knownStage && target !== stage ? { moveTo: target } : {};
  if (outcome === "Call back") {
    const dueAt = opts?.callBackAt;
    if (!dueAt || !Number.isFinite(dueAt.getTime())) throw new Error("call_back_time_required");
    return { ...move, next: { title: "Call back", channel: "call", dueAt } };
  }
  if (outcome === "Meeting booked" && rules.stopOn.meetingBooked) return { ...move, stopped: "Meeting booked" };
  const eventStage = knownStage ? target : outcome === "No answer" ? stage : undefined;
  if (!rules.stages.some(({ key }) => key === eventStage) || eventStage === undefined) return move;

  const stepId = eventStage === stage ? opts?.lastStepId : undefined;
  const kind = outcome === "No answer" ? "no_answer" : eventStage === stage && outcome === "Interested" ? "step_done" : "entered_stage";
  const result = nextStep(rules, eventStage, { kind, at: now, stepId });
  if (!result) return stepId && kind !== "entered_stage" ? { ...move, stopped: "No more steps" } : move;
  if ("stop" in result) return { ...move, stopped: "Not now" };
  const { step, dueAt } = result;
  return { ...move, next: { title: step.text.trim() ? step.text : CHANNEL_NAMES[step.channel], channel: step.channel, dueAt, stepId: step.id } };
}

export function callResult({ moveTo, next, stopped }: {
  moveTo?: string;
  next?: { title: string; dueAt: Date };
  stopped?: string;
}) {
  return {
    ...(moveTo ? { moveTo } : {}),
    ...(next ? { next: { title: next.title, dueAt: next.dueAt } } : {}),
    ...(stopped ? { stopped } : {}),
    ...(!next && !stopped ? { nothingScheduled: true as const } : {}),
  };
}
