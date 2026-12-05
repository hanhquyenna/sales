import assert from "node:assert/strict";
// @ts-expect-error Node's strip-types runner requires the explicit .ts extension.
import { isNonnegativeUsd, isResaleBlocked, isNonnegativeInt32, normalizeSuppression, parseJson, parseSearchSteps, parseWorkerSeen, liveSearchSetUp, resaleState, stringList, suppressionSearch, SUPPRESSION_PAGE_SIZE, validateChain, validateLimits } from "../lib/search/admin.ts";

// @ts-expect-error Node's strip-types runner requires the explicit .ts extension.
import { resaleAllowed, RESALE_BLOCKED } from "../lib/search/chains.ts";

const blocked = (vendor: string) => isResaleBlocked(vendor, RESALE_BLOCKED);
const eligible = new Set(["Crustdata", "Companies House", "Prospeo", "Apollo"]);
assert.deepEqual(validateChain(["Companies House", "Crustdata"], eligible, blocked), { vendors: ["Companies House", "Crustdata"] });
assert.deepEqual(validateChain([], eligible, blocked), { vendors: [] });
for (const value of ["Crustdata", ["Crustdata", "Crustdata"], ["Unknown"], ["Apollo"], ["wiza"], [" Crustdata "]]) {
  assert.ok("error" in validateChain(value, eligible, blocked));
}
assert.deepEqual(validateChain(["Prospeo"], eligible, blocked), { vendors: ["Prospeo"] });
const dealAt = "2026-12-05T12:00:00.000Z";
assert.equal(resaleState(resaleAllowed({ resale: "Banned", resaleDealAt: null }), null), "Not allowed");
assert.equal(resaleState(resaleAllowed({ resale: "  Allowed with conditions", resaleDealAt: null }), null), "Allowed");
assert.equal(resaleState(resaleAllowed({ resale: "Banned", resaleDealAt: dealAt }), dealAt), "Deal signed");
assert.equal(resaleState(!blocked("Apollo") && resaleAllowed({ resale: "Allowed", resaleDealAt: dealAt }), dealAt), "Not allowed");
assert.equal(resaleState(resaleAllowed(null), null), "Not allowed");
const readiness = [{ vendor: "Prospeo", liveReady: false }, { vendor: "Companies House", liveReady: true }];
assert.equal(liveSearchSetUp(["Prospeo", "Companies House"], readiness), true);
assert.equal(liveSearchSetUp(["Prospeo"], readiness), false);
assert.equal(liveSearchSetUp([], readiness), false);

assert.equal(SUPPRESSION_PAGE_SIZE, 50);
assert.deepEqual(suppressionSearch(new URLSearchParams({ q: " LinkedIn URL ", page: "2" })), {
  query: "linkedin url", matchingKinds: ["linkedin"], page: 2,
});
for (const page of ["0", "-1", "3.5", "Infinity", "9999999999"]) {
  assert.equal(suppressionSearch(new URLSearchParams({ page })).page, 1);
}
assert.deepEqual(suppressionSearch(new URLSearchParams({ q: "Unknown" })).matchingKinds, []);
assert.equal(stringList(parseJson("{")), null);
assert.deepEqual(stringList(parseJson("[]")), []);

const limits = { perSearchMaxRecords: 1000, workspaceDailyUsd: 25, previewSize: 25 };
assert.deepEqual(validateLimits(limits), limits);
assert.deepEqual(validateLimits({ ...limits, workspaceDailyUsd: 0 }), { ...limits, workspaceDailyUsd: 0 });
for (const patch of [{ previewSize: 0 }, { previewSize: 1001 }, { perSearchMaxRecords: 1.5 }, { perSearchMaxRecords: "1000" }, { workspaceDailyUsd: Infinity }, { workspaceDailyUsd: -1 }]) {
  assert.equal(validateLimits({ ...limits, ...patch }), null);
}
assert.equal(validateLimits(null), null);
assert.equal(isNonnegativeUsd(2.5), true);
assert.equal(isNonnegativeUsd("2.5"), false);
assert.equal(isNonnegativeInt32(0), true);
assert.equal(isNonnegativeInt32(1.5), false);
assert.equal(isNonnegativeInt32(2_147_483_648), false);

for (const [kind, value, normalized] of [
  ["email", " SOMEONE@EXAMPLE.COM ", "someone@example.com"],
  ["linkedin", " HTTPS://WWW.LINKEDIN.COM/IN/Example///?tracking=1#about ", "https://www.linkedin.com/in/example"],
  ["domain", " EXAMPLE.COM ", "example.com"],
  ["name_company", " Example Name @ Example Company ", "example name@example company"],
]) {
  assert.deepEqual(normalizeSuppression({ kind, value, reason: " Requested removal " }), {
    kind, value: normalized, reason: "Requested removal",
  });
}
assert.equal(normalizeSuppression({ kind: "__proto__", value: "Joe", reason: "" }), null);
assert.equal(normalizeSuppression({ kind: "linkedin", value: "/?x=3", reason: "" }), null);

assert.equal(normalizeSuppression({ kind: "name_company", value: "Joe@", reason: "" }), null);
assert.equal(parseWorkerSeen("1796472000000"), new Date(1796472000000).toISOString());
assert.equal(parseWorkerSeen("2026-12-05T12:00:00Z"), "2026-12-05T12:00:00.000Z");
assert.equal(parseWorkerSeen("invalid"), null);

const step = { vendor: "Crustdata", accountKey: "crustdata-main", outcome: "miss", reason: "No matches", records: 0, costUsd: 0.01, ms: 14 };
assert.deepEqual(parseSearchSteps(JSON.stringify([step, null, { ...step, costUsd: -1 }])), [step]);
assert.deepEqual(parseSearchSteps("invalid JSON"), []);
console.log("Search admin self-test passed");
