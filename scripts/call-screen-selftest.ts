import assert from "node:assert/strict";
// @ts-expect-error Node's strip-types runner requires the explicit .ts extension.
import { matchCompany, parseCallRecord, savedCallMessage, savedFit, showCallDate, sortSavedQueue } from "../lib/call-screen.ts";

const summerCall = "2026-07-02T09:00:00Z";
assert.equal(showCallDate(summerCall), "2 Jul 2026, 10:00");
assert.equal(showCallDate("2026-12-02T09:00:00Z"), "2 Dec 2026, 09:00");
assert.equal(savedCallMessage({ next: { title: "Call back", dueAt: summerCall } }), "Next: Call back, 2 Jul 2026, 10:00");
assert.equal(savedCallMessage({ stopped: "Wrong person" }), "Follow-ups stopped: Wrong person");
assert.equal(savedCallMessage({ nothingScheduled: true }), "Saved. Nothing scheduled");
assert.equal(savedCallMessage({}), "Saved");

const companyKey = (data: Record<string, unknown>) => String(data.domain ?? "").toLowerCase();
const earlier = { domain: "example.com", name: "Earlier" };
const later = { domain: "EXAMPLE.COM", name: "Later" };
const companies = [{ domain: "other.example.com" }, earlier, later, {}];

assert.equal(matchCompany({ domain: "Example.com" }, companies, companyKey), earlier);
assert.equal(matchCompany({ domain: "missing.example.com" }, companies, companyKey), null);
assert.equal(matchCompany({}, companies, companyKey), null);
assert.deepEqual(parseCallRecord("null"), {});
assert.deepEqual(parseCallRecord("[]"), {});
assert.deepEqual(parseCallRecord("invalid"), {});
assert.deepEqual(parseCallRecord('{"person":"Sam Patel"}'), { person: "Sam Patel" });

assert.equal(savedFit({ fitScore: { value: "85" } }), 85);
assert.equal(savedFit({ fit: 0 }), 0);
assert.equal(savedFit({ fit: "" }), undefined);
assert.equal(savedFit({ fit: Infinity }), undefined);

const queue = [
  { id: "unscored" },
  { id: "first tie", score: 85 },
  { id: "zero", score: 0 },
  { id: "high", score: 95 },
  { id: "second tie", score: 85 },
];
assert.deepEqual(sortSavedQueue(queue).map(({ id }) => id), ["high", "first tie", "second tie", "zero", "unscored"]);
assert.equal(queue[0].id, "unscored");

console.log("Call screen selftest passed");
