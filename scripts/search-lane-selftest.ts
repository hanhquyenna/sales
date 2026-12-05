import assert from "node:assert/strict";
// @ts-expect-error registerHooks is available in Node 24 but absent from the repo's Node 20 types.
import { registerHooks } from "node:module";
import type { ResolveHook } from "node:module";

const vendor = "Crustdata";
// The lane only routes vendors whose real connection is built; treat the mocked one as built.
process.env.SEARCH_LIVE_VENDORS = vendor;
const record = (email: string) => ({ kind: "person", identity: email, data: { email } });
const preview = {
  vendor,
  payload: JSON.stringify({ total: null, records: [record("blocked@test"), record("ok@test"), record("other@test")], sample: false }),
  createdAt: new Date(),
  expiresAt: new Date(Date.now() + 60_000),
};

let accounts: { enabled: boolean; apiKeyRef: string | null }[] = [];
let spent = 0;
let seen = Date.now();
let cacheEnabled = true;
let requestData: Record<string, unknown> | undefined;
let failedRequest: { where: unknown; data: { status: string; error: string } } | undefined;
let onReadRequest = () => {};

Object.assign(globalThis, {
  searchLaneSelftestPrisma: {
    appMeta: {
      findUnique: async ({ where }: { where: { key: string } }) => ({
        value: where.key === "search_limits"
          ? JSON.stringify({ perSearchMaxRecords: 2, workspaceDailyUsd: 25, previewSize: 2 })
          : String(seen),
      }),
    },
    waterfallConfig: { findUnique: async () => null },
    vendorProfile: {
      findMany: async () => [{ vendor, resale: "Allowed", resaleDealAt: null, reuseHours: 24 }],
    },
    vendorAccount: { findMany: async () => accounts },
    searchCache: {
      findUnique: async ({ where }: { where: { workspaceId_queryHash_phase_offset: { phase: string } } }) =>
        cacheEnabled && where.workspaceId_queryHash_phase_offset.phase === "preview" ? preview : null,
    },
    searchRequest: {
      aggregate: async () => ({ _sum: { costUsd: spent } }),
      create: async ({ data }: { data: Record<string, unknown> }) => {
        requestData = data;
        return { id: "request" };
      },
      findUnique: async () => {
        onReadRequest();
        return { status: "queued" };
      },
      updateMany: async (update: NonNullable<typeof failedRequest>) => {
        failedRequest = update;
        return { count: 1 };
      },
    },
    suppression: {
      findMany: async ({ where }: { where: { kind: string; value: { in: string[] } } }) =>
        where.kind === "email" && where.value.in.includes("blocked@test") ? [{ value: "blocked@test" }] : [],
    },
  },
});

const resolve: ResolveHook = (specifier, context, nextResolve) => {
  if (specifier === "../prisma") {
    return { url: "data:text/javascript,export const prisma = globalThis.searchLaneSelftestPrisma", shortCircuit: true };
  }
  if (specifier.startsWith(".") && !/\.[^/]+$/.test(specifier)) {
    return nextResolve(`${specifier}.ts`, context);
  }
  return nextResolve(specifier, context);
};
const hooks = registerHooks({ resolve });
const {
  canReuseCache, capSearchLimit, isSearchWorkerOnline, remainingSearchBudget,
  shouldUseSample, staleClaimedBefore, staleQueuedBefore,
} = await import("../lib/search/store");
const { enqueueAndWait, SearchLaneError, searchCacheKey } = await import("../lib/search/lane");
hooks.deregister();

const now = Date.UTC(2026, 11, 5, 12);
const enabled = { enabled: true, apiKeyRef: "TEST_KEY" };

assert.equal(shouldUseSample([], "1"), true);
assert.equal(shouldUseSample([], "0"), false);
assert.equal(shouldUseSample([{ ...enabled, enabled: false }], "1"), true);
assert.equal(shouldUseSample([{ ...enabled, apiKeyRef: null }], "1"), true);
assert.equal(shouldUseSample([{ ...enabled, apiKeyRef: " " }], "1"), true);
assert.equal(shouldUseSample([enabled], "1"), false);
assert.equal(isSearchWorkerOnline(NaN, now), false);
assert.equal(isSearchWorkerOnline(now - 60_000, now), false);
assert.equal(isSearchWorkerOnline(now - 59_999, now), true);

assert.equal(remainingSearchBudget(25, 0), 25);
assert.equal(remainingSearchBudget(25, 2.5), 22.5);
assert.equal(remainingSearchBudget(25, 25), 0);
assert.equal(remainingSearchBudget(25, 30), 0);

assert.equal(capSearchLimit(2_000, 1_000), 1_000);
assert.equal(capSearchLimit(24.9, 1_000), 24);
assert.equal(capSearchLimit(0, 1_000), 1);

const hour = 3_600_000;
const createdAt = new Date(now - hour);
const expiresAt = new Date(now + hour);
assert.equal(canReuseCache(0, createdAt, expiresAt, now), false);
assert.equal(canReuseCache(1, createdAt, expiresAt, now), false);
assert.equal(canReuseCache(24, createdAt, new Date(now), now), false);
assert.equal(canReuseCache(24, createdAt, expiresAt, now), true);

assert.equal(staleQueuedBefore(now).getTime(), now - 15_000);
assert.equal(staleClaimedBefore(now).getTime(), now - 60_000);

const q = { kind: "people", filters: { title: " Engineer " } } as const;
const previewKey = searchCacheKey("workspace", q, "preview", 0);
const saveKey = searchCacheKey("workspace", { ...q, filters: { title: "Engineer" } }, "save", 0);
assert.deepEqual({ ...previewKey, phase: "save" }, saveKey);
assert.notDeepEqual(searchCacheKey("workspace", q, "save", 0, 2), saveKey);
assert.notDeepEqual(searchCacheKey("workspace", q, "save", 25), saveKey);

const fallbackSetting = process.env.SEARCH_SAMPLE_FALLBACK;
try {
  process.env.SEARCH_SAMPLE_FALLBACK = "1";
  assert.equal((await enqueueAndWait("workspace", "Name", q, "preview", 0)).sample, true);

  process.env.SEARCH_SAMPLE_FALLBACK = "0";
  await assert.rejects(enqueueAndWait("workspace", "Name", q, "save", 0), { status: 503 });

  accounts = [enabled];
  process.env.SEARCH_SAMPLE_FALLBACK = "1";
  seen = Date.now() - 60_000;
  await assert.rejects(enqueueAndWait("workspace", "Name", q, "save", 0), { status: 503 });
  seen = Date.now();
  spent = 25;
  await assert.rejects(enqueueAndWait("workspace", "Name", q, "save", 0), {
    status: 429, message: "Daily search limit reached.",
  });
  spent = 0;

  const one = await enqueueAndWait("workspace", "Name", q, "save", 0, { limit: 1 });
  assert.equal(one.sample, false);
  assert.deepEqual(one.records.map(({ identity }) => identity), ["ok@test"]);
  assert.equal(requestData?.limit, 1);
  const hash = requestData?.queryHash;

  const two = await enqueueAndWait("workspace", "Name", q, "save", 0, { limit: 50 });
  assert.deepEqual(two.records.map(({ identity }) => identity), ["ok@test", "other@test"]);
  assert.equal(requestData?.limit, 2);
  assert.equal(requestData?.queryHash, hash);

  cacheEnabled = false;
  const controller = new AbortController();
  onReadRequest = () => controller.abort();
  await assert.rejects(enqueueAndWait("workspace", "Name", q, "preview", 0, { signal: controller.signal }), SearchLaneError);
  assert.deepEqual(failedRequest?.where, { id: "request", status: "queued" });
  assert.equal(failedRequest?.data.error, "aborted");

  const realNow = Date.now;
  const start = realNow();
  onReadRequest = () => { Date.now = () => start + 15_100; };
  try {
    await assert.rejects(enqueueAndWait("workspace", "Name", q, "preview", 0), { status: 504 });
    assert.equal(failedRequest?.data.error, "timeout");
  } finally {
    Date.now = realNow;
  }
} finally {
  if (fallbackSetting === undefined) delete process.env.SEARCH_SAMPLE_FALLBACK;
  else process.env.SEARCH_SAMPLE_FALLBACK = fallbackSetting;
}

console.log("Search lane self-test passed");
