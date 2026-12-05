import { prisma } from "../prisma";
import { DEFAULT_SEARCH_CHAINS, RESALE_BLOCKED, hasLiveConnection, resaleAllowed } from "./chains";
import type { AccountLite } from "./engine";
import { ACTION_FOR, DEFAULT_SEARCH_LIMITS, type SearchKind, type SearchLimits, type SearchResult, type SearchStep } from "./types";

const WORKER_SEEN = "search_worker_seen";
const WORKER_WINDOW_MS = 60_000;
const QUEUE_AGE_MS = 15_000;
const CLAIM_AGE_MS = 60_000;
const CLEANUP_INTERVAL_MS = 10 * 60_000;
const REQUEST_RETENTION_MS = 30 * 24 * 60 * 60_000;

export function parseJson<T>(value: string | null | undefined, fallback: T): T {
  try {
    return value ? JSON.parse(value) as T : fallback;
  } catch {
    return fallback;
  }
}

export function hasLiveSearch(accounts: readonly { enabled: boolean; apiKeyRef: string | null }[]): boolean {
  return accounts.some((account) => account.enabled && account.apiKeyRef?.trim());
}

export function shouldUseSample(
  accounts: Parameters<typeof hasLiveSearch>[0],
  setting = process.env.SEARCH_SAMPLE_FALLBACK,
): boolean {
  return setting !== "0" && !hasLiveSearch(accounts);
}

export function isSearchWorkerOnline(seen: number, now = Date.now()): boolean {
  return Number.isFinite(seen) && seen > now - WORKER_WINDOW_MS;
}

export function remainingSearchBudget(dailyUsd: number, spentUsd: number): number {
  return Math.max(0, dailyUsd - spentUsd);
}

export function capSearchLimit(limit: number, max: number): number {
  return Math.min(max, Number.isFinite(limit) ? Math.max(1, Math.floor(limit)) : max);
}

export function staleQueuedBefore(now = Date.now()): Date {
  return new Date(now - QUEUE_AGE_MS);
}

export function staleClaimedBefore(now = Date.now()): Date {
  return new Date(now - CLAIM_AGE_MS);
}

export function canReuseCache(reuseHours: number, createdAt: Date, expiresAt: Date, now = Date.now()): boolean {
  return reuseHours > 0 && expiresAt.getTime() > now
    && createdAt.getTime() + reuseHours * 3_600_000 > now;
}

export async function searchLimits(): Promise<SearchLimits> {
  const row = await prisma.appMeta.findUnique({ where: { key: "search_limits" } });
  const stored = parseJson<Partial<SearchLimits> | null>(row?.value, null);
  const records = stored?.perSearchMaxRecords;
  const daily = stored?.workspaceDailyUsd;
  const preview = stored?.previewSize;
  return {
    perSearchMaxRecords: typeof records === "number" && Number.isSafeInteger(records) && records > 0
      ? records : DEFAULT_SEARCH_LIMITS.perSearchMaxRecords,
    workspaceDailyUsd: typeof daily === "number" && Number.isFinite(daily) && daily >= 0
      ? daily : DEFAULT_SEARCH_LIMITS.workspaceDailyUsd,
    previewSize: typeof preview === "number" && Number.isSafeInteger(preview) && preview > 0
      ? preview : DEFAULT_SEARCH_LIMITS.previewSize,
  };
}

function blocked(vendor: string): boolean {
  return RESALE_BLOCKED.some((name) => name.toLowerCase() === vendor.trim().toLowerCase());
}

export async function searchChain(kind: SearchKind): Promise<string[]> {
  const actionKey = ACTION_FOR[kind];
  const override = await prisma.waterfallConfig.findUnique({ where: { actionKey } });
  const vendors = parseJson<unknown>(override?.vendors, null);
  const chain = Array.isArray(vendors) && vendors.every((vendor) => typeof vendor === "string")
    ? vendors as string[] : DEFAULT_SEARCH_CHAINS[actionKey];
  const candidates = [...new Set(chain.filter((vendor) => !blocked(vendor) && hasLiveConnection(vendor)))];
  if (candidates.length === 0) return [];
  const profiles = await prisma.vendorProfile.findMany({
    where: { vendor: { in: candidates } },
    select: { vendor: true, resale: true, resaleDealAt: true },
  });
  const allowed = new Set(profiles.filter(resaleAllowed).map(({ vendor }) => vendor));
  return candidates.filter((vendor) => allowed.has(vendor));
}

export async function searchAccounts(chain: string[]): Promise<AccountLite[]> {
  return prisma.vendorAccount.findMany({
    where: { vendor: { in: chain } },
    orderBy: [{ priority: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true, accountKey: true, vendor: true, enabled: true, status: true,
      healthState: true, dailyCapUsd: true, apiKeyRef: true,
    },
  });
}

function startOfToday(): Date {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return today;
}

export async function workspaceSpentToday(workspaceId: string): Promise<number> {
  const spend = await prisma.searchRequest.aggregate({
    where: { workspaceId, finishedAt: { gte: startOfToday() }, costUsd: { gt: 0 } },
    _sum: { costUsd: true },
  });
  return spend._sum.costUsd ?? 0;
}

export async function spentToday(accounts: Awaited<ReturnType<typeof searchAccounts>>): Promise<Record<string, number>> {
  const spend = Object.fromEntries(accounts.map(({ id }) => [id, 0]));
  const idsByKey = new Map(accounts.map(({ id, accountKey, vendor }) => [JSON.stringify([vendor, accountKey ?? id]), id]));
  if (!accounts.length) return spend;
  const requests = await prisma.searchRequest.findMany({
    where: { finishedAt: { gte: startOfToday() }, costUsd: { gt: 0 } },
    orderBy: [{ finishedAt: "desc" }, { id: "desc" }],
    take: 5000,
    select: { steps: true },
  });
  for (const request of requests) {
    for (const step of parseJson<SearchStep[]>(request.steps, [])) {
      const accountId = step.accountKey && idsByKey.get(JSON.stringify([step.vendor, step.accountKey]));
      if (accountId && Number.isFinite(step.costUsd)) spend[accountId] += step.costUsd;
    }
  }
  return spend;
}

export async function workerSeenAt(): Promise<number> {
  const row = await prisma.appMeta.findUnique({ where: { key: WORKER_SEEN } });
  return Number(row?.value ?? NaN);
}

export async function stampSearchWorker(): Promise<void> {
  const value = String(Date.now());
  await prisma.appMeta.upsert({
    where: { key: WORKER_SEEN },
    create: { key: WORKER_SEEN, value },
    update: { value },
  });
}

export async function failStaleSearches(now = Date.now()): Promise<void> {
  await prisma.searchRequest.updateMany({
    where: {
      OR: [
        { status: "queued", createdAt: { lt: staleQueuedBefore(now) } },
        { status: "claimed", claimedAt: { lt: staleClaimedBefore(now) } },
      ],
    },
    data: { status: "failed", error: "stale", finishedAt: new Date(now) },
  });
}

export async function cleanSearchHistory(now = Date.now()): Promise<void> {
  const key = "search_cleanup_at";
  const previous = await prisma.appMeta.findUnique({ where: { key }, select: { value: true } });
  if (previous?.value && Number(previous.value) > now - CLEANUP_INTERVAL_MS) return;

  await prisma.$transaction(async (tx) => {
    const row = await tx.appMeta.upsert({
      where: { key },
      create: { key, value: "" },
      update: {},
      select: { value: true },
    });
    if (row.value && Number(row.value) > now - CLEANUP_INTERVAL_MS) return;
    const claim = await tx.appMeta.updateMany({
      where: { key, value: row.value },
      data: { value: String(now) },
    });
    if (!claim.count) return;
    await tx.searchCache.deleteMany({ where: { expiresAt: { lte: new Date(now) } } });
    await tx.searchRequest.deleteMany({ where: { createdAt: { lt: new Date(now - REQUEST_RETENTION_MS) } } });
  });
}

export type CacheKey = { workspaceId: string; queryHash: string; phase: string; offset: number };
type CachePayload = { result: SearchResult; vendors: string[] };

async function reuseHours(vendors: string[]): Promise<number> {
  if (vendors.length === 0 || vendors.some(blocked)) return 0;
  const profiles = await prisma.vendorProfile.findMany({
    where: { vendor: { in: vendors } },
    select: { vendor: true, reuseHours: true, resale: true, resaleDealAt: true },
  });
  const hours = new Map(profiles.filter(resaleAllowed).map((profile) => [profile.vendor, profile.reuseHours]));
  return Math.min(...vendors.map((vendor) => hours.get(vendor) ?? 0));
}

export async function readSearchCache(key: CacheKey): Promise<CachePayload | null> {
  const row = await prisma.searchCache.findUnique({ where: { workspaceId_queryHash_phase_offset: key } });
  if (!row || row.expiresAt.getTime() <= Date.now()) return null;
  const payload = parseJson<CachePayload | SearchResult | null>(row.payload, null);
  if (!payload) return null;
  const cached = "result" in payload ? payload : { result: payload, vendors: [row.vendor] };
  const hours = await reuseHours([...new Set([row.vendor, ...cached.vendors])]);
  return canReuseCache(hours, row.createdAt, row.expiresAt) ? cached : null;
}

export async function writeSearchCache(key: CacheKey, result: SearchResult, vendor: string, steps: SearchStep[]): Promise<void> {
  if (result.sample || !vendor) return;
  // A page can contain hits from several sources. Every contributor must
  // allow reuse, and the shortest window governs the combined page.
  const vendors = [...new Set([vendor, ...steps.filter((step) => step.outcome === "hit").map((step) => step.vendor)])];
  const hours = await reuseHours(vendors);
  if (hours <= 0) return;
  const createdAt = new Date();
  const data = {
    vendor, createdAt,
    payload: JSON.stringify({ result, vendors } satisfies CachePayload),
    expiresAt: new Date(createdAt.getTime() + hours * 3_600_000),
  };
  await prisma.searchCache.upsert({
    where: { workspaceId_queryHash_phase_offset: key },
    create: { ...key, ...data },
    update: data,
  });
}
