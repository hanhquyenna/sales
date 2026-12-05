import assert from "node:assert/strict";

const modulePath = "../lib/call-guide.ts";
const rulesPath = "../lib/follow-ups.ts";
const { DEFAULT_GUIDE, parseGuide, validateGuide, guideTypeFor, fillText, fillValuesFor, guideSaveRequiresAdmin }: typeof import("../lib/call-guide") = await import(modulePath);
const { DEFAULT_RULES }: typeof import("../lib/follow-ups") = await import(rulesPath);

assert.equal(guideSaveRequiresAdmin("everyone", "everyone"), false);
assert.equal(guideSaveRequiresAdmin("everyone", "admins"), true);
assert.equal(guideSaveRequiresAdmin("admins", "everyone"), true);
assert.equal(guideSaveRequiresAdmin("admins", "admins"), true);

for (const raw of [null, undefined, "", "{broken", "[]", "{}", '{"version":2}']) {
  assert.deepEqual(parseGuide(raw), DEFAULT_GUIDE);
}
assert.deepEqual(parseGuide(JSON.stringify(DEFAULT_GUIDE)), DEFAULT_GUIDE);

const legacy = parseGuide(JSON.stringify([{ id: "q1", question: "Who signs off?", answers: ["Ops"] }, null]));
assert.deepEqual(legacy.types, DEFAULT_GUIDE.types);
assert.equal(legacy.findOut.length, DEFAULT_GUIDE.findOut.length + 1);
assert.deepEqual(legacy.findOut.at(-1), {
  key: "legacy_1", label: "Who signs off?", question: "Who signs off?", kind: "text", options: [],
});
assert.equal(DEFAULT_GUIDE.findOut.length, 3);

assert.equal(validateGuide(DEFAULT_GUIDE).ok, true);
const [first] = DEFAULT_GUIDE.types;
const [part] = first.parts;
const invalid = [
  null,
  { ...DEFAULT_GUIDE, types: [] },
  { ...DEFAULT_GUIDE, types: [...DEFAULT_GUIDE.types, first] },
  { ...DEFAULT_GUIDE, types: [first, first] },
  { ...DEFAULT_GUIDE, types: [{ ...first, usedWhen: [67] }] },
  { ...DEFAULT_GUIDE, types: [{ ...first, parts: [part] }] },
  { ...DEFAULT_GUIDE, types: [{ ...first, parts: [{ ...part, text: "x".repeat(2001) }, ...first.parts.slice(1)] }] },
  { ...DEFAULT_GUIDE, editors: "unknown" },
  { ...DEFAULT_GUIDE, findOut: Array(21).fill(DEFAULT_GUIDE.findOut[0]) },
  { ...DEFAULT_GUIDE, findOut: [{ ...DEFAULT_GUIDE.findOut[0], options: [] }] },
  { ...DEFAULT_GUIDE, objections: Array(31).fill(DEFAULT_GUIDE.objections[0]) },
  { ...DEFAULT_GUIDE, objections: [{ ...DEFAULT_GUIDE.objections[0], answer: "" }] },
];
for (const entry of invalid) {
  const result = validateGuide(entry);
  assert.equal(result.ok, false);
  if (!result.ok) assert.ok(result.error);
}

assert.deepEqual(DEFAULT_GUIDE.types.map(({ usedWhen }) => usedWhen), [
  ["new"], ["called", "interested", "not_now"], ["meeting_held", "meeting_booked"],
]);
assert.equal(guideTypeFor(DEFAULT_GUIDE, "new").key, "first");
assert.equal(guideTypeFor(DEFAULT_GUIDE, "called").key, "callback");
assert.equal(guideTypeFor(DEFAULT_GUIDE, "interested").key, "callback");
assert.equal(guideTypeFor(DEFAULT_GUIDE, "not_now").key, "callback");
assert.equal(guideTypeFor(DEFAULT_GUIDE, "meeting_held").key, "after_meeting");
assert.equal(guideTypeFor(DEFAULT_GUIDE, "meeting_booked").key, "after_meeting");
assert.equal(guideTypeFor(DEFAULT_GUIDE, "unknown").key, "first");
assert.equal(guideTypeFor(DEFAULT_GUIDE, undefined).key, "first");
assert.equal(guideTypeFor({ ...DEFAULT_GUIDE, types: [{ ...first, usedWhen: ["called"] }, ...DEFAULT_GUIDE.types.slice(1)] }, "called").key, "first");

assert.deepEqual(fillText("Hi {first name}, {company}{why them}!", {
  "{first name}": "  Owen  ", company: "  ",
}), [
  { text: "Hi " }, { fill: "{first name}", value: "Owen" }, { text: ", " },
  { fill: "{company}", value: null }, { fill: "{why them}", value: null }, { text: "!" },
]);
assert.deepEqual(fillText("Plain text", {}), [{ text: "Plain text" }]);
assert.deepEqual(fillText("", {}), []);

const values = fillValuesFor(
  { person: { value: "  Owen  Barker " }, company: "Previous Company", title: "Operations lead" },
  { company: { value: "Kestrel Fabrication" }, industry: "Manufacturing" },
  "Sam Rivera",
  { lastCall: "after the budget review" },
);
assert.equal(values["{first name}"], "Owen");
assert.equal(values["{company}"], "Kestrel Fabrication");
assert.equal(values["{your name}"], "Sam Rivera");
assert.equal(values["{last call}"], "after the budget review");
assert.equal(values["{industry}"], "Manufacturing");
assert.equal(values["{job title}"], "Operations lead");
assert.equal(fillValuesFor({ name: "Hannah Cole", company: "Example" }, null, "")["{company}"], "Example");
assert.deepEqual(fillText("{company}", fillValuesFor({}, null, "")), [{ fill: "{company}", value: null }]);

const description = "Manufacturing company based in Rotherham.";
for (const key of ["signal", "news", "hiring"]) {
  const company = { description, [key]: { value: "  Hiring operations staff  " } };
  assert.equal(fillValuesFor({}, company, "")["{why them}"], "Hiring operations staff");
}
assert.equal(fillValuesFor({}, { signal: " ", description }, "")["{why them}"], description);
assert.equal(fillValuesFor({ companyDescription: description }, null, "")["{why them}"], description);
const personOnly = fillValuesFor({ title: { value: " Buyer " }, industry: { value: " Retail " } }, null, "");
assert.equal(personOnly["{job title}"], "Buyer");
assert.equal(personOnly["{industry}"], "Retail");

assert.equal(fillValuesFor({}, null, "", { rules: DEFAULT_RULES })["{next try}"], "3 months");
for (const [days, expected] of [[42, "6 weeks"], [30, "1 month"], [7, "1 week"], [1, "1 day"], [8, "8 days"], [0, "0 days"]] as const) {
  const rules = {
    ...DEFAULT_RULES,
    steps: DEFAULT_RULES.steps.map((step) => step.stage === "not_now" ? { ...step, days } : step),
  };
  assert.equal(fillValuesFor({}, null, "", { rules })["{next try}"], expected);
}
const rulesWithoutMove = { ...DEFAULT_RULES, steps: DEFAULT_RULES.steps.filter(({ channel }) => channel !== "move_stage") };
assert.equal(fillValuesFor({}, null, "", { rules: rulesWithoutMove })["{next try}"], "");
const missing = fillValuesFor({ nextTry: "3 months" }, null, "");
for (const fill of ["{why them}", "{next try}", "{job title}", "{industry}"]) {
  assert.deepEqual(fillText(fill, missing), [{ fill, value: null }]);
}

console.log("Call guide self-test passed");
