import assert from "node:assert/strict";

const { DEFAULT_RULES } = await import("../lib/follow-ups.ts" as string) as typeof import("../lib/follow-ups");
const { callResult, OUTCOMES, planAfterCall } = await import("../lib/call-outcome.ts" as string) as typeof import("../lib/call-outcome");
const { CALL_OUTCOMES, FINAL_OUTCOMES, doneTodayRowIds, parseLogCall, planTableCall } = await import("../lib/calls.ts" as string) as typeof import("../lib/calls");

const monday = new Date("2026-12-07T10:00:00Z");
const callback = new Date("2026-12-10T14:00:00Z");
const retry = { title: "Call again", channel: "call", stepId: "called-call", dueAt: new Date("2026-12-09T10:00:00Z") };
const callBack = { title: "Call back", channel: "call", dueAt: callback };

assert.deepEqual(planAfterCall(DEFAULT_RULES, "new", "No answer", monday), { moveTo: "called", next: retry });
assert.deepEqual(planAfterCall(DEFAULT_RULES, undefined, "No answer", monday), { moveTo: "called", next: retry });
assert.deepEqual(planAfterCall(DEFAULT_RULES, "called", "No answer", monday), { next: retry });
assert.deepEqual(planAfterCall(DEFAULT_RULES, "new", "Call back", monday, { callBackAt: callback }), { moveTo: "called", next: callBack });
assert.deepEqual(planAfterCall(DEFAULT_RULES, "called", "Call back", monday, { callBackAt: callback }), { next: callBack });
assert.throws(() => planAfterCall(DEFAULT_RULES, "new", "Call back", monday), /call_back_time_required/);
assert.throws(() => planAfterCall(DEFAULT_RULES, "new", "Call back", monday, { callBackAt: new Date(NaN) }), /call_back_time_required/);
assert.deepEqual(planAfterCall(DEFAULT_RULES, "new", "Interested", monday), {
  moveTo: "interested",
  next: { title: "Send the details discussed on the call", channel: "email", stepId: "interested-email", dueAt: monday },
});
assert.deepEqual(planAfterCall(DEFAULT_RULES, "interested", "Meeting booked", monday), {
  moveTo: "meeting_booked", stopped: "Meeting booked",
});
assert.deepEqual(planAfterCall(DEFAULT_RULES, "called", "Not now", monday), {
  moveTo: "not_now",
  next: { title: "Resume outreach", channel: "move_stage", stepId: "not-now-move", dueAt: new Date("2027-04-12T09:00:00Z") },
});
assert.deepEqual(planAfterCall(DEFAULT_RULES, "called", "Wrong person", monday), { stopped: "Wrong person" });
assert.deepEqual(planAfterCall(DEFAULT_RULES, "custom", "No answer", monday), {});
assert.deepEqual(planAfterCall(DEFAULT_RULES, "custom", "Call back", monday, { callBackAt: callback }), { next: callBack });

const custom = {
  ...DEFAULT_RULES,
  stages: DEFAULT_RULES.stages.filter(({ key }) => key !== "interested" && key !== "called"),
  stopOn: { ...DEFAULT_RULES.stopOn, meetingBooked: false },
  steps: [...DEFAULT_RULES.steps, {
    id: "meeting-note", stage: "meeting_booked", after: "entered_stage", days: 0, channel: "linkedin", text: " ",
  } as const],
};
assert.deepEqual(planAfterCall(custom, "new", "No answer", monday), {});
assert.deepEqual(planAfterCall(custom, "new", "Interested", monday), {});
assert.deepEqual(planAfterCall(custom, "new", "Meeting booked", monday), {
  moveTo: "meeting_booked", next: { title: "LinkedIn note", channel: "linkedin", stepId: "meeting-note", dueAt: monday },
});

const second = planAfterCall(DEFAULT_RULES, "called", "No answer", monday, { lastStepId: retry.stepId });
assert.deepEqual(second.next, {
  title: "Send an introduction email", channel: "email", stepId: "called-email", dueAt: new Date("2026-12-08T10:00:00Z"),
});
const third = planAfterCall(DEFAULT_RULES, "called", "No answer", monday, { lastStepId: second.next?.stepId });
assert.equal(third.next?.stepId, "called-linkedin");
assert.deepEqual(planAfterCall(DEFAULT_RULES, "called", "No answer", monday, { lastStepId: third.next?.stepId }), {
  stopped: "No more steps",
});
assert.deepEqual(planAfterCall(DEFAULT_RULES, "new", "No answer", monday, { lastStepId: "called-call" }), {
  moveTo: "called", next: retry,
});
assert.deepEqual(planAfterCall(DEFAULT_RULES, "interested", "Interested", monday, { lastStepId: "interested-email" }).next, {
  title: "Call to follow up", channel: "call", stepId: "interested-call", dueAt: retry.dueAt,
});
assert.deepEqual(planAfterCall(DEFAULT_RULES, "interested", "Interested", monday), {});
assert.equal(planAfterCall(DEFAULT_RULES, "interested", "No answer", monday, { lastStepId: "interested-call" }).next?.stepId, "interested-retry");

assert.deepEqual(callResult(planAfterCall(DEFAULT_RULES, "custom", "No answer", monday)), { nothingScheduled: true });
assert.deepEqual(callResult({ moveTo: "interested" }), { moveTo: "interested", nothingScheduled: true });
assert.deepEqual(callResult({ stopped: "No more steps" }), { stopped: "No more steps" });
assert.deepEqual(callResult({ next: retry }), { next: { title: retry.title, dueAt: retry.dueAt } });

const tableCallback = parseLogCall({ personName: "Ruth Ahmed", outcome: "Call back", callBackAt: callback.toISOString() });
assert.ok(tableCallback.ok);
assert.deepEqual(planTableCall(tableCallback.input, 3, monday), {
  title: "Call back", type: "call", dueAt: callback, attempt: 1,
});

const finalOutcomes = ["Connected", "Meeting booked", "Wrong number", "Interested", "Call back", "Not now", "Wrong person"];
for (const outcome of finalOutcomes) assert.ok((FINAL_OUTCOMES as readonly string[]).includes(outcome));
assert.deepEqual(doneTodayRowIds(
  [...finalOutcomes, "No answer", "Left voicemail"].map((outcome) => ({ rowId: outcome, outcome, calledAt: monday })),
  monday,
), new Set(finalOutcomes));

for (const outcome of OUTCOMES) {
  assert.equal(parseLogCall({ recordId: "person-1", outcome, callBackAt: callback.toISOString() }).ok, true, outcome);
}
for (const outcome of CALL_OUTCOMES) {
  assert.equal(parseLogCall({ personName: "Ruth Ahmed", outcome, meeting: { startAt: callback.toISOString() } }).ok, true, outcome);
}
assert.deepEqual(parseLogCall({ personName: "Ruth Ahmed", outcome: "Meeting booked" }), { ok: false, error: "meeting_time_required" });
assert.deepEqual(parseLogCall({ recordId: "person-1", outcome: "Call back" }), { ok: false, error: "call_back_time_required" });
assert.deepEqual(parseLogCall({ recordId: "person-1", outcome: "Call back", callBackAt: "Thursday" }), { ok: false, error: "invalid_call_back_time" });
assert.deepEqual(parseLogCall({ recordId: "person-1", outcome: "Interested", findOut: { budget: "x".repeat(501) } }), { ok: false, error: "invalid_find_out" });
assert.deepEqual(parseLogCall({ recordId: "person-1", outcome: "Interested", findOut: Array.from({ length: 21 }) }), { ok: false, error: "invalid_find_out" });
assert.deepEqual(parseLogCall({
  recordId: "person-1", outcome: "Interested", findOut: Object.fromEntries(Array.from({ length: 21 }, (_, i) => [i, "x"])),
}), { ok: false, error: "invalid_find_out" });

console.log("Call outcome selftest passed");
