import assert from "node:assert/strict";

const rulesPath = "../lib/follow-ups.ts";
const { DEFAULT_RULES, parseRules, validateRules, followUpLimitError, timingLabel, addWorkingDays, nextStep } =
  await import(rulesPath) as typeof import("../lib/follow-ups");

assert.deepEqual(parseRules(undefined), DEFAULT_RULES);
assert.deepEqual(parseRules(null), DEFAULT_RULES);
assert.deepEqual(parseRules(""), DEFAULT_RULES);
assert.deepEqual(parseRules("{"), DEFAULT_RULES);
assert.deepEqual(parseRules("[]"), DEFAULT_RULES);
assert.deepEqual(parseRules('{"stopOn":{"reply":false},"workingDays":{"end":"18:00"}}'), {
  ...DEFAULT_RULES,
  stopOn: { ...DEFAULT_RULES.stopOn, reply: false },
  workingDays: { ...DEFAULT_RULES.workingDays, end: "18:00" },
});
assert.deepEqual(parseRules(JSON.stringify({ stages: [DEFAULT_RULES.stages[1]] })).steps,
  DEFAULT_RULES.steps.filter(({ stage }) => stage === "called"));
assert.notEqual(parseRules(null).stages, DEFAULT_RULES.stages);
assert.equal(validateRules(DEFAULT_RULES).ok, true);

const invalidCases = [
  [{ stages: [...DEFAULT_RULES.stages, DEFAULT_RULES.stages[0]] }, /same stage appears twice/],
  [{ steps: [{ ...DEFAULT_RULES.steps[0], stage: "missing" }] }, /each step needs a stage/i],
  [{ steps: [{ ...DEFAULT_RULES.steps[0], days: -1 }] }, /0 to 90/],
  [{ steps: [{ ...DEFAULT_RULES.steps[0], days: 91 }] }, /0 to 90/],
  [{ steps: [{ ...DEFAULT_RULES.steps[0], days: 1.5 }] }, /0 to 90/],
  [{ steps: [{ ...DEFAULT_RULES.steps[0], channel: "sms" }] }, /what to do/],
  [{ steps: [{ ...DEFAULT_RULES.steps[0], channel: "move_stage", moveTo: "missing" }] }, /move to/],
  [{ workingDays: { ...DEFAULT_RULES.workingDays, days: [] } }, /working days/],
  [{ timeZone: "Unknown/Place" }, /valid time zone/],
] as const;
for (const [patch, error] of invalidCases) {
  const result = validateRules({ ...DEFAULT_RULES, ...patch });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, error);
}

assert.equal(followUpLimitError({
  stages: Array(20).fill({ name: "a".repeat(300) }),
  steps: Array(60).fill({ text: "b".repeat(300) }),
}), undefined);
assert.match(followUpLimitError({ stages: Array(21).fill(null) }) ?? "", /20 stages/);
assert.match(followUpLimitError({ steps: Array(61).fill(null) }) ?? "", /60 steps/);
assert.match(followUpLimitError({ stages: [{ meaning: "a".repeat(301) }] }) ?? "", /300 characters/);
assert.match(followUpLimitError({ steps: [{ text: "a".repeat(301) }] }) ?? "", /300 characters/);

const called = DEFAULT_RULES.steps.filter(({ stage }) => stage === "called");
const interested = DEFAULT_RULES.steps.filter(({ stage }) => stage === "interested");
const notNow = DEFAULT_RULES.steps.filter(({ stage }) => stage === "not_now");
assert.equal(timingLabel(interested[0], interested), "Right away");
assert.equal(timingLabel(called[0], called), "2 days after no answer");
assert.equal(timingLabel(called[1], called), "1 day after the call");
assert.equal(timingLabel({ ...called[2], days: 1 }, called), "1 day after the email");
assert.equal(timingLabel(called[2], called), "3 days after the email");
const afterLinkedIn = { ...called[2], id: "after-linkedin" };
assert.equal(timingLabel(afterLinkedIn, [...called, afterLinkedIn]), "3 days after the LinkedIn note");
assert.equal(timingLabel(notNow[0], notNow), "90 days after entering Not now");

const wed = new Date("2026-12-02T10:00:00Z");
const fri = new Date("2026-12-04T10:00:00Z");
const sat = new Date("2026-12-05T10:00:00Z");
const mon = new Date("2026-12-07T10:00:00Z");
const tue = new Date("2026-12-08T10:00:00Z");
const monStart = new Date("2026-12-07T09:00:00Z");
const tueStart = new Date("2026-12-08T09:00:00Z");
const monBeforeHours = new Date("2026-12-07T07:00:00Z");
const monAfterHours = new Date("2026-12-07T18:00:00Z");
assert.deepEqual(addWorkingDays(monBeforeHours, 0, DEFAULT_RULES.workingDays), monStart);
assert.deepEqual(addWorkingDays(monBeforeHours, 1, DEFAULT_RULES.workingDays), tueStart);
assert.deepEqual(addWorkingDays(monAfterHours, 0, DEFAULT_RULES.workingDays), tueStart);
assert.deepEqual(addWorkingDays(sat, 0, DEFAULT_RULES.workingDays), monStart);
assert.deepEqual(addWorkingDays(new Date("2026-12-04T18:00:00Z"), 1, DEFAULT_RULES.workingDays), tueStart);
assert.deepEqual(addWorkingDays(wed, 2, DEFAULT_RULES.workingDays), fri);
assert.deepEqual(
  addWorkingDays(new Date("2026-03-27T10:00:00Z"), 1, DEFAULT_RULES.workingDays),
  new Date("2026-03-30T09:00:00Z"),
);
assert.deepEqual(addWorkingDays(fri, 0, DEFAULT_RULES.workingDays), fri);
assert.deepEqual(addWorkingDays(fri, 1, DEFAULT_RULES.workingDays), mon);
assert.deepEqual(addWorkingDays(fri, 1, { ...DEFAULT_RULES.workingDays, days: [1, 2, 3, 4, 5, 6, 7] }), sat);
assert.deepEqual(nextStep(DEFAULT_RULES, "called", { kind: "no_answer", at: fri }), {
  step: called[0], dueAt: tue,
});
assert.deepEqual(nextStep(DEFAULT_RULES, "called", { kind: "no_answer", stepId: called[0].id, at: fri }), {
  step: called[1], dueAt: mon,
});
assert.deepEqual(nextStep(DEFAULT_RULES, "called", { kind: "reply", at: fri }), { stop: "reply" });
assert.deepEqual(nextStep(DEFAULT_RULES, "called", { kind: "meeting_booked", at: fri }), { stop: "meeting_booked" });
assert.deepEqual(nextStep(DEFAULT_RULES, "interested", { kind: "entered_stage", at: fri }), {
  step: interested[0], dueAt: fri,
});
assert.deepEqual(nextStep(DEFAULT_RULES, "interested", { kind: "entered_stage", at: sat }), {
  step: interested[0], dueAt: monStart,
});
const newYorkRules = parseRules(JSON.stringify({ timeZone: "America/New_York" }));
assert.deepEqual(nextStep(newYorkRules, "interested", { kind: "entered_stage", at: sat }), {
  step: interested[0], dueAt: new Date("2026-12-07T14:00:00Z"),
});
assert.deepEqual(nextStep(DEFAULT_RULES, "interested", { kind: "step_done", stepId: interested[0].id, at: fri }), {
  step: interested[1], dueAt: tue,
});
assert.deepEqual(nextStep(DEFAULT_RULES, "interested", { kind: "no_answer", stepId: interested[1].id, at: fri }), {
  step: interested[2], dueAt: tue,
});
assert.deepEqual(nextStep(DEFAULT_RULES, "interested", { kind: "no_answer", stepId: interested[0].id, at: fri }), {
  step: interested[2], dueAt: tue,
});
assert.equal(nextStep(DEFAULT_RULES, "interested", { kind: "no_answer", stepId: interested[2].id, at: fri }), null);
assert.deepEqual(nextStep(DEFAULT_RULES, "not_now", { kind: "step_done", at: fri }), { stop: "not_now" });
assert.deepEqual(nextStep(DEFAULT_RULES, "not_now", { kind: "entered_stage", at: fri }), {
  step: notNow[0], dueAt: addWorkingDays(fri, 90, DEFAULT_RULES.workingDays),
});

console.log("Follow-up rules self-test passed.");
