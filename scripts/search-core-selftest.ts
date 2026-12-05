import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as nodeModule from "node:module";
import type { AccountLite } from "../lib/search/engine";
import type { SearchAdapter, StdRecord } from "../lib/search/types";

async function main() {
  // Resolve the same extensionless imports used by the CommonJS worker build.
  const { registerHooks } = nodeModule as typeof nodeModule & {
    registerHooks(options: {
      resolve(specifier: string, context: unknown, next: (specifier: string, context: unknown) => unknown): unknown;
    }): void;
  };
  registerHooks({
    resolve(specifier, context, next) {
      if (/^\.{1,2}\//.test(specifier) && !/\.\w+$/.test(specifier)) return next(`${specifier}.ts`, context);
      return next(specifier, context);
    },
  });
  const { normaliseQuery, queryHash } = await import("../lib/search/query");
  const { applyPostFilters } = await import("../lib/search/post-filter");
  const { buildSearchDoubles } = await import("../lib/search/doubles");
  const { runSearch } = await import("../lib/search/engine");
  const { DEFAULT_SEARCH_CHAINS, resaleAllowed } = await import("../lib/search/chains");
  const { answerClaim } = await import("../worker/search-lane");

  const query = normaliseQuery("people", {
    languages: [" English ", "", "Dutch"],
    blank: null,
    matchGroups: [{ titleChips: [{ value: " engineer ", operator: "contains" }], count: 1, op: "≥", tenure: "current" }],
  });
  const reordered = normaliseQuery("people", {
    matchGroups: [{ tenure: "current", op: "≥", count: 1, titleChips: [{ operator: "contains", value: "engineer" }] }],
    languages: ["Dutch", "English"],
  });
  assert.deepEqual(query, reordered);
  assert.deepEqual(query.filters.languages, ["Dutch", "English"]);
  assert.equal(queryHash(query), queryHash(reordered));
  assert.equal(queryHash(query), createHash("sha256").update(JSON.stringify(query)).digest("hex"));
  assert.deepEqual(normaliseQuery("people", { titleChips: [{ operator: "is empty", value: "" }] }).filters.titleChips,
    [{ operator: "is empty", value: "" }]);

  const person = (identity: string, data: Record<string, string> = {}): StdRecord => ({
    kind: "person", identity, data: { name: identity, company: "Example", title: "Sales Engineer", language: "English", ...data },
  });
  const matching = person("a");
  const wrongLanguage = person("b", { language: "German" });
  const wrongTitle = person("c", { title: "Designer" });
  assert.deepEqual(applyPostFilters([matching, wrongLanguage, wrongTitle], query, () => false), [matching]);
  assert.deepEqual(applyPostFilters([matching, wrongLanguage, wrongTitle], query, (key) => key === "languages"),
    [matching, wrongLanguage]);
  assert.deepEqual(applyPostFilters([matching], normaliseQuery("people", {
    targetCompanies: "Old employer", targetCompaniesMode: "past",
  }), () => false), []);
  assert.equal(resaleAllowed(null), false);
  assert.equal(resaleAllowed({ resale: "Deal required", resaleDealAt: null }), false);
  assert.equal(resaleAllowed({ resale: "  aLLoWeD with conditions", resaleDealAt: null }), true);
  assert.equal(resaleAllowed({ resale: "Deal required", resaleDealAt: new Date() }), true);

  const doubles = buildSearchDoubles({
    Crustdata: { fail: true, delayMs: 12 },
    Prospeo: { empty: true },
  });
  assert.deepEqual(new Set(Object.keys(doubles)), new Set(Object.values(DEFAULT_SEARCH_CHAINS).flat()));
  assert.equal(doubles["AI Ark"].estimateUsd?.("preview", 2), 0.024);
  assert.equal(doubles["AI Ark"].estimateUsd?.("count", 1), 0);
  assert.equal((await doubles.Prospeo.count(query, "fixture")).total, 0);
  const demo = await doubles["AI Ark"].page(query, "fixture", 0, 3);
  assert.equal(demo.records.length, 3);
  assert.deepEqual(demo, await doubles["AI Ark"].page(reordered, "fixture", 0, 3));

  const missing = person("suppressed", { email: "private@example.test" });
  const second = person("d");
  const third = person("e");
  const adapter = (vendor: string, total: number | null, records: StdRecord[]): SearchAdapter => ({
    vendor, kinds: ["people"], supports: () => false,
    async count() { return { total, costUsd: 0.001 }; },
    estimateUsd: (phase, limit) => phase === "count" ? 0.001 : 0.02 * limit,
    async page(_q, _key, offset, limit) { return { records: records.slice(offset, offset + limit), costUsd: 0.02 }; },
  });
  const chain = ["Crustdata", "Wiza", "At cap", "AI Ark", "RocketReach", "Prospeo"];
  const accounts: AccountLite[] = chain.map((vendor) => ({
    id: vendor, accountKey: vendor, vendor, enabled: true, status: "connected",
    healthState: "healthy", dailyCapUsd: vendor === "At cap" ? 1 : null, apiKeyRef: "FIXTURE",
  }));
  const opts = {
    offset: 0, limit: 3, chain, accounts,
    allowedVendors: chain.filter((name) => name !== "At cap"),
    adapters: {
      Crustdata: doubles.Crustdata,
      Wiza: adapter("Wiza", 50, [wrongTitle]),
      "At cap": adapter("At cap", 50, [wrongLanguage]),
      "AI Ark": adapter("AI Ark", null, [matching, missing]),
      RocketReach: adapter("RocketReach", 0, [person("A"), second]),
      Prospeo: adapter("Prospeo", 1, [third]),
    },
    keyFor: () => "fixture",
    suppressed: (record: StdRecord) => record.identity === missing.identity,
    spentTodayUsd: (id: string) => id === "At cap" ? 1 : 0,
  };
  const page = await runSearch(query, "page", opts);
  assert.deepEqual(page.result.records, [matching, second, third]);
  assert.equal(page.vendor, "AI Ark");
  assert.equal(page.costUsd, 0.08);
  assert.deepEqual(page.steps.map(({ outcome }) => outcome), ["error", "skipped", "skipped", "hit", "hit", "miss", "hit"]);
  assert.equal(page.steps[1].reason, "Resale is blocked");
  assert.equal(page.steps[2].reason, "Resale not allowed");
  assert.ok(page.steps[0].ms >= 8);
  assert.deepEqual((await runSearch(query, "save", opts)).result, page.result);
  const count = await runSearch(query, "count", opts);
  assert.equal(count.result.total, null);
  assert.equal(count.vendor, "RocketReach");
  assert.deepEqual(count.steps.slice(-2).map(({ outcome }) => outcome), ["miss", "hit"]);
  const offline = await runSearch(query, "page", { ...opts, chain: ["AI Ark"], adapters: {} });
  assert.equal(offline.vendor, "");
  assert.equal(offline.steps[0].reason, "No live connection for AI Ark");
  const unfiltered = normaliseQuery("people", {});
  const previewOpts = { ...opts, chain: ["RocketReach", "Prospeo"], limit: 2 };
  const preview = await runSearch(unfiltered, "preview", previewOpts);
  assert.equal(preview.result.total, 0);
  assert.equal(preview.result.records.length, 2);
  assert.deepEqual(preview.steps.map((step) => step.reason), ["Count received", "Records received"]);
  assert.equal((await runSearch(query, "preview", previewOpts)).result.total, null);
  const supported = { ...opts.adapters.RocketReach, supports: () => true };
  assert.equal((await runSearch(query, "count", {
    ...previewOpts, adapters: { RocketReach: supported },
  })).result.total, 0);

  const pageCalls: { vendor: string; offset: number; limit: number }[] = [];
  const tracked = (vendor: string, records: StdRecord[]): SearchAdapter => {
    const base = adapter(vendor, records.length, records);
    return {
      ...base,
      page(q, key, offset, limit) {
        pageCalls.push({ vendor, offset, limit });
        return base.page(q, key, offset, limit);
      },
    };
  };
  const combined = await runSearch(unfiltered, "page", {
    ...opts, offset: 2, limit: 2, chain: ["AI Ark", "RocketReach"],
    adapters: {
      "AI Ark": tracked("AI Ark", [matching, second, third]),
      RocketReach: tracked("RocketReach", [person("a"), person("f")]),
    },
  });
  assert.deepEqual(combined.result.records.map((r) => r.identity), ["e", "f"]);
  assert.deepEqual(pageCalls, [
    { vendor: "AI Ark", offset: 0, limit: 4 },
    { vendor: "RocketReach", offset: 0, limit: 1 },
    { vendor: "RocketReach", offset: 1, limit: 1 },
  ]);

  const save = await runSearch(unfiltered, "save", {
    ...opts, limit: 2, perCompany: 1, chain: ["AI Ark"],
    adapters: { "AI Ark": tracked("AI Ark", [matching, second, third, person("f", { company: "Other" })]) },
  });
  assert.deepEqual(save.result.records.map((r) => r.identity), ["a", "f"]);
  assert.deepEqual(pageCalls.slice(-3).map((call) => call.offset), [0, 2, 3]);

  const blank = person("", { name: "Blank ID", domain: "example.test", email: "known@example.test" });
  const blankPage = await runSearch(unfiltered, "page", {
    ...opts, chain: ["AI Ark"],
    adapters: { "AI Ark": adapter("AI Ark", 3, [blank, { ...blank, identity: " " }, person("")]) },
  });
  assert.equal(blankPage.result.records.length, 2);
  assert.match(blankPage.result.records[0].identity, /^person:[a-f0-9]{64}$/);
  assert.equal(blankPage.result.records[0].identity, `person:${createHash("sha256")
    .update(JSON.stringify(["blank id", "example.test", "known@example.test"])).digest("hex")}`);

  const budgetStop = await runSearch(unfiltered, "preview", { ...previewOpts, budgetUsd: 0.04 });
  assert.equal(budgetStop.costUsd, 0.001);
  assert.deepEqual(budgetStop.steps.map((step) => step.reason), ["Count received", "Budget reached"]);
  const capped = await runSearch(unfiltered, "page", {
    ...opts, chain: ["At cap", "AI Ark"], allowedVendors: chain, spentTodayUsd: () => 0.95,
  });
  assert.deepEqual(capped.steps.map((step) => step.reason), ["Budget reached"]);
  const defaultEstimate = { ...supported, estimateUsd: undefined };
  assert.equal((await runSearch(unfiltered, "page", {
    ...previewOpts, budgetUsd: 0.09, adapters: { RocketReach: defaultEstimate },
  })).steps[0].reason, "Budget reached");

  const keyName = "SEARCH_CORE_SELFTEST_KEY";
  process.env[keyName] = "fixture";
  try {
    const claim = {
      request: { id: "fixture", phase: "page" as const, query: unfiltered, offset: 0, limit: 2 },
      chain: ["AI Ark"], allowedVendors: ["AI Ark"], budgetUsd: null, spentToday: {},
      accounts: [{ ...accounts[3], apiKeyRef: keyName }],
      suppression: [{ kind: "email", value: missing.data.email }],
    };
    const fixtures = { "AI Ark": adapter("AI Ark", 1, [missing]) };
    const answer = await answerClaim(claim, fixtures, new Set([keyName]));
    assert.deepEqual(answer.result, { total: null, records: [missing], sample: false });
    const overBudget = await answerClaim({ ...claim, budgetUsd: 0.01 }, fixtures, new Set([keyName]));
    assert.equal(overBudget.ok, false);
    assert.equal(overBudget.steps[0].reason, "Budget reached");
    assert.equal((await answerClaim(claim, fixtures, new Set())).steps[0].reason, "No API key configured");
    const workerTokenClaim = { ...claim, accounts: [{ ...claim.accounts[0], apiKeyRef: "WORKER_TOKEN" }] };
    assert.equal((await answerClaim(workerTokenClaim, fixtures, new Set(["WORKER_TOKEN"]))).steps[0].reason,
      "No API key configured");
  } finally {
    delete process.env[keyName];
  }
  console.log("Search core selftest passed.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
