import assert from "node:assert/strict";
// @ts-expect-error Node's strip-types runner requires the explicit .ts extension.
import { findErrorMessage, formatFindCount, isCurrentSearch, toFindRow } from "../components/app/find/live-search.ts";

assert.equal(findErrorMessage({ error: "Daily search limit reached." }, "Search failed."), "Daily search limit reached.");
assert.equal(findErrorMessage({ message: "Search is busy. Try again in a minute." }, "Search failed."), "Search is busy. Try again in a minute.");
assert.equal(findErrorMessage({ error: "limit_reached", message: "Daily search limit reached." }, "Try again."), "Daily search limit reached.");
assert.equal(findErrorMessage({ message: " ", error: "Search failed." }, "Try again."), "Search failed.");
assert.equal(findErrorMessage({ error: 429 }, "Try again."), "Try again.");
assert.equal(findErrorMessage(null, "Try again."), "Try again.");

const company = { name: "Example Engineering", domain: "example.com", industry: "Engineering", size: "51-200 employees" };
assert.deepEqual(toFindRow({ kind: "company", data: company, identity: company.domain }), {
  ...company,
  company: company.name,
});
const person = { name: "Ada Smith", company: company.name, title: "Director", email: "ada@example.com" };
assert.deepEqual(toFindRow({ kind: "person", data: person, identity: person.email }), {
  ...person,
  person: person.name,
});
assert.equal(toFindRow({ kind: "company", data: {}, identity: "unknown" }).company, "");
assert.equal(toFindRow({ kind: "person", data: { person: "Ada Smith" }, identity: person.email }).person, person.name);

assert.equal(formatFindCount("companies", 1240, 25), "1,240 companies match. Showing the first 25.");
assert.equal(formatFindCount("people", 42, 25), "42 people match. Showing the first 25.");
assert.equal(formatFindCount("companies", null, 25), "Showing 25 companies.");
assert.equal(formatFindCount("people", null, 1), "Showing 1 person.");
assert.equal(formatFindCount("jobs", 1, 1), "1 job matches. Showing the first 1.");
assert.equal(formatFindCount("local", 0, 0), "0 companies match.");
assert.equal(formatFindCount("lookalikes", null, 0), "Showing 0 companies.");

const earlier = new AbortController();
const later = new AbortController();
let displayed = "";
function receive(requestId: number, signal: AbortSignal, result: string) {
  if (isCurrentSearch(requestId, 2, signal)) displayed = result;
}
receive(2, later.signal, "current result");
receive(1, earlier.signal, "late result");
assert.equal(displayed, "current result");
later.abort();
receive(2, later.signal, "result after cleanup");
assert.equal(displayed, "current result");

console.log("Find live search selftest passed");
