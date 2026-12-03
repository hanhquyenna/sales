// ICP scoring self-test. Run: node --experimental-strip-types scripts/icp-selftest.ts
// (or `npx tsx scripts/icp-selftest.ts` where tsx is installed).
import assert from "node:assert/strict";

type IcpModule = typeof import("../lib/icp");
// Dynamic path with the .ts extension so plain Node (type stripping)
// resolves it, while tsc still types the module via IcpModule.
const icpPath = "../lib/icp.ts";
const icp = (await import(icpPath)) as IcpModule;
const { scoreSubject, rulesFromDescription, parseIcpConfig } = icp;
type IcpConfig = import("../lib/icp").IcpConfig;

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok  ${name}`);
}

// The S20 rules exactly as on the screen.
const s20: IcpConfig = {
  target: "people",
  describe: "UK and Dutch construction and mechanical firms, 50 to 500 employees. Heads of operations and procurement.",
  limit: 100,
  bands: { high: 70, medium: 40 },
  rules: [
    { id: "a", field: "job_title", op: "contains_any", values: ["Operations", "Procurement"], action: "add", points: 40 },
    { id: "b", field: "employees", op: "is_between", values: ["50", "500"], action: "add", points: 30 },
    { id: "c", field: "country", op: "is_any", values: ["UK", "Netherlands"], action: "add", points: 22 },
    { id: "d", field: "industry", op: "is_any", values: ["Construction", "Mechanical"], action: "add", points: 8 },
    { id: "e", field: "job_title", op: "contains_any", values: ["Intern", "Assistant"], action: "subtract", points: 20 },
  ],
};
const mark = { jobTitle: "Head of Operations", employees: 120, country: "United Kingdom", industry: "Mechanical services", company: "Ridgeway Mechanical" };

check("Mark Ellis without industry data scores 92 High (40 + 30 + 22)", () => {
  const r = scoreSubject(s20, { ...mark, industry: "" });
  assert.equal(r.score, 92);
  assert.equal(r.band, "High");
});

check("Mark Ellis with Mechanical services also gets the industry 8 (100 High)", () => {
  const r = scoreSubject(s20, mark);
  assert.deepEqual(r.matches.filter((m) => m.matched).map((m) => m.points), [40, 30, 22, 8]);
  assert.equal(r.score, 100);
  assert.equal(r.band, "High");
});

check("country alias: UK rule matches United Kingdom and the reverse", () => {
  const uk = s20.rules[2];
  assert.equal(icp.ruleMatches(uk, { country: "United Kingdom" }), true);
  assert.equal(icp.ruleMatches({ ...uk, values: ["United Kingdom"] }, { country: "UK" }), true);
  assert.equal(icp.ruleMatches(uk, { country: "Holland" }), true);
  assert.equal(icp.ruleMatches(uk, { country: "France" }), false);
});

check("subtract rule takes points off", () => {
  const r = scoreSubject(s20, { ...mark, jobTitle: "Operations Assistant", industry: "", country: "" });
  assert.equal(r.score, 40 + 30 - 20);
  assert.equal(r.band, "Medium");
});

check("total is clamped to the score limit and to 0", () => {
  const hi = scoreSubject({ ...s20, limit: 80 }, mark);
  assert.equal(hi.score, 80);
  const lo = scoreSubject(s20, { jobTitle: "Intern" });
  assert.equal(lo.score, 0);
  assert.equal(lo.band, "Low");
});

check("rulesFromDescription on the S20 sentence", () => {
  const rules = rulesFromDescription(s20.describe);
  const by = (f: string, a = "add") => rules.find((r) => r.field === f && r.action === a);
  assert.deepEqual(by("job_title")?.values, ["Operations", "Procurement"]);
  assert.equal(by("employees")?.op, "is_between");
  assert.deepEqual(by("employees")?.values, ["50", "500"]);
  assert.deepEqual(by("country")?.values, ["UK", "Netherlands"]);
  assert.deepEqual(by("industry")?.values, ["Construction", "Mechanical"]);
  assert.deepEqual(by("job_title", "subtract")?.values, ["Intern", "Assistant"]);
  // The rules it makes score Mark like the hand-made S20 rules.
  assert.equal(scoreSubject({ ...s20, rules }, { ...mark, industry: "" }).score, 92);
});

check("rulesFromDescription: other phrasings", () => {
  const r = rulesFromDescription("Logistics and SaaS companies in Germany with 50-500 employees, operations managers and CFOs");
  assert.deepEqual(r.find((x) => x.field === "employees")?.values, ["50", "500"]);
  assert.deepEqual(r.find((x) => x.field === "country")?.values, ["Germany"]);
  assert.deepEqual(r.find((x) => x.field === "industry")?.values, ["Logistics", "SaaS"]);
  assert.deepEqual(r.find((x) => x.field === "job_title" && x.action === "add")?.values, ["Operations", "CFO"]);
  assert.deepEqual(rulesFromDescription(""), []);
  assert.deepEqual(rulesFromDescription("over 200 employees").find((x) => x.field === "employees")?.values, ["200", ""]);
});

check("parseIcpConfig: empty falls back to targeting defaults; saved config round-trips", () => {
  const d = parseIcpConfig(null, { jobTitles: ["Operations"], companySize: "50-500", locations: ["UK"], industries: ["Construction"] });
  assert.equal(d.rules.length, 5);
  assert.equal(scoreSubject(d, { jobTitle: "Head of Operations", employees: 120, country: "United Kingdom", industry: "Construction" }).score, 100);
  const back = parseIcpConfig(JSON.stringify(s20));
  assert.deepEqual(back, s20);
});

console.log(`\n${passed} checks passed`);
