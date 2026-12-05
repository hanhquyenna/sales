import assert from "node:assert/strict";
// @ts-expect-error Node's strip-types runner requires the explicit .ts extension.
import { enableOrAddRule, matchesRuleValue, rowsToShow, ruleSummary, ruleValues, summaryFor, visibleOptions } from "../components/app/find/filter-rows.ts";

assert.equal(summaryFor([]), "Any");
assert.equal(summaryFor("  "), "Any");
assert.equal(summaryFor("  Manchester "), "Manchester");
assert.equal(summaryFor(["Construction"]), "Construction");
assert.equal(summaryFor(["Construction", "", "Retail", "Finance", "Retail"]), "Construction +2");

const mixedRules = ruleValues([
  { value: "Engineer", operator: "is similar to" },
  { value: "Intern", operator: "is not" },
  { value: "Trainee", operator: "doesn't contain" },
  { value: "Manager", operator: "is", disabled: true },
  { value: "Director", operator: "is not", disabled: true },
]);
assert.deepEqual(mixedRules.included, ["Engineer"]);
assert.deepEqual(mixedRules.excluded, ["Intern", "Trainee"]);
assert.equal(ruleSummary(mixedRules), "Engineer, Not: Intern +1");
assert.equal(ruleSummary(ruleValues([{ value: "Intern", operator: "is not" }])), "Not: Intern");
assert.equal(summaryFor(ruleSummary(ruleValues([{ value: "Intern", operator: "is", disabled: true }]))), "Any");
const excludedGroup = ruleValues([{ value: "Retail", operator: "is" }], true);
assert.deepEqual(excludedGroup.included, []);
assert.equal(ruleSummary(excludedGroup), "Not: Retail");
const emptyRules = ruleValues([{ value: " France ", operator: "is empty" }]);
assert.deepEqual(emptyRules.included, []);
assert.equal(ruleSummary(emptyRules), "Empty");

const france = { id: "fr", value: "France", operator: "is", disabled: true };
const germany = { id: "de", value: "Germany", operator: "is", disabled: true };
const countries = [france, germany];
const matchesFrance = (rule: typeof france) => matchesRuleValue(rule, "France", true);
const enableFrance = () => enableOrAddRule(countries, matchesFrance, () => assert.fail("France already has a rule"));
const enabledCountries = enableFrance();
assert.deepEqual(enabledCountries, [{ ...france, disabled: false }, germany]);
assert.equal(enableOrAddRule(enabledCountries, matchesFrance, () => assert.fail("France is already enabled")), enabledCountries);
assert.equal(france.disabled, true);
assert.ok(matchesRuleValue({ value: "France, Belgium", operator: "is not" }, "Belgium", true));
assert.ok(!matchesRuleValue({ value: "France", operator: "is empty" }, "France", true));

const title = { id: "title", value: "Engineer", operator: "is similar to", disabled: true };
assert.deepEqual(enableOrAddRule([title], (rule) => matchesRuleValue(rule, "engineer"), () => assert.fail("Engineer already has a rule")), [
  { ...title, disabled: false },
]);
assert.deepEqual(enableOrAddRule(countries, (rule) => matchesRuleValue(rule, "Italy", true), () => [
  ...countries, { id: "it", value: "Italy", operator: "is", disabled: false },
]).map((rule) => rule.id), ["fr", "de", "it"]);

assert.deepEqual(visibleOptions(["A", "B", "C"], ["C", "Custom"], ""), {
  shown: ["C", "Custom", "A", "B"],
  total: 4,
});
assert.deepEqual(visibleOptions(["Alpha", "Alpine", "Beta"], ["Alpine", "Beta"], " AL ", 1), {
  shown: ["Alpine"],
  total: 2,
});
const options = Array.from({ length: 65 }, (_, i) => `Option ${i}`);
const limited = visibleOptions(options, ["Option 64"], "");
assert.equal(limited.shown.length, 60);
assert.equal(limited.shown[0], "Option 64");
assert.equal(limited.total, 65);
assert.deepEqual(visibleOptions(options, [], "missing"), { shown: [], total: 0 });

const entries = [
  { id: "default", group: "Popular", applied: false },
  { id: "loaded", group: "Company", applied: true },
  { id: "added", group: "Company", applied: false },
  { id: "hidden", group: "Company", applied: false },
];
assert.deepEqual(rowsToShow(entries, new Set(["added"])), entries.slice(0, 3));
assert.deepEqual(rowsToShow(entries, new Set()), entries.slice(0, 2));
console.log("Find filters selftest passed");
