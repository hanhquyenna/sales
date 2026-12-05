import { setTimeout as delay } from "node:timers/promises";
import { filterPreviewRows, PREVIEW_CAP, selectFindRows, type DemoRow, type PreviewFilters } from "../demo";
import { prisma } from "../prisma";
import { normaliseQuery, queryHash } from "./query";
import {
  capSearchLimit, hasLiveSearch, isSearchWorkerOnline, parseJson, readSearchCache, remainingSearchBudget,
  searchAccounts, searchChain, searchLimits, shouldUseSample, workerSeenAt, workspaceSpentToday, writeSearchCache,
  type CacheKey,
} from "./store";
import { ACTION_FOR, type SearchKind, type SearchQuery, type SearchPhase, type SearchResult, type SearchStep, type StdRecord } from "./types";

const BUSY = "Search is busy. Try again in a minute.";

export class SearchLaneError extends Error {
  readonly status: 429 | 503 | 504;

  constructor(status: SearchLaneError["status"], message = BUSY) {
    super(message);
    this.status = status;
  }
}

function budgetReached(): SearchLaneError {
  return new SearchLaneError(429, "Daily search limit reached.");
}

export function isSearchKind(kind: unknown): kind is SearchKind {
  return typeof kind === "string" && Object.hasOwn(ACTION_FOR, kind);
}

function demoSearchRecord(row: DemoRow, kind: "companies" | "people"): StdRecord {
  if (kind === "companies") {
    return { kind: "company", data: { ...row, name: row.company }, identity: row.domain.trim().toLowerCase() };
  }
  const { person: name, ...data } = row;
  return {
    kind: "person",
    data: { ...data, name },
    identity: (row.linkedin || row.email || `${name}@${row.domain}`).trim().toLowerCase(),
  };
}

type LaneResponse = SearchResult & {
  searchId: string;
  limit: number;
  costUsd?: number;
};

type SearchOptions = { limit?: number; perCompany?: number; signal?: AbortSignal };

export function searchCacheKey(
  workspaceId: string, q: SearchQuery, phase: SearchPhase, offset: number, perCompany?: number,
): CacheKey {
  const hash = queryHash(q);
  return { workspaceId, queryHash: perCompany === undefined ? hash : `${hash}:${perCompany}`, phase, offset };
}

function suppressionCandidates({ data, identity }: StdRecord): [string, string][] {
  const { name, company, domain, email, linkedin } = data;
  const fields: Record<string, (string | undefined)[]> = {
    email: [email],
    linkedin: [linkedin],
    domain: [domain],
    name_company: [identity, name && company ? `${name.trim()}@${company.trim()}` : undefined],
  };
  return Object.entries(fields).flatMap(([kind, values]) => values.flatMap((value): [string, string][] => {
    const clean = value?.trim().toLowerCase();
    if (!clean) return [];
    if (kind !== "domain" && kind !== "linkedin") return [[kind, clean]];
    const path = clean.split(/[?#]/, 1)[0].replace(/\/+$/, "");
    const url = path.replace(/^https?:\/\//, "").replace(/^www\./, "");
    const bare = kind === "domain" ? url.split("/", 1)[0] : url;
    const variants = [clean, path, bare, `www.${bare}`, `https://${bare}`, `https://www.${bare}`,
      `http://${bare}`, `http://www.${bare}`];
    const candidates = kind === "domain" ? [...variants, ...variants.map((variant) => `${variant}/`)] : variants;
    return candidates.map((variant) => [kind, variant]);
  }));
}

async function suppressSearchRecords(records: StdRecord[]): Promise<StdRecord[]> {
  const candidates = records.map(suppressionCandidates);
  const valuesByKind = new Map<string, Set<string>>();
  for (const fields of candidates) {
    for (const [kind, value] of fields) {
      if (!valuesByKind.has(kind)) valuesByKind.set(kind, new Set());
      valuesByKind.get(kind)!.add(value);
    }
  }
  const blocked = new Set<string>();
  for (const [kind, values] of valuesByKind) {
    const unique = [...values];
    for (let offset = 0; offset < unique.length; offset += 500) {
      const matches = await prisma.suppression.findMany({
        where: { kind, value: { in: unique.slice(offset, offset + 500) } },
        select: { value: true },
      });
      for (const { value } of matches) blocked.add(`${kind}:${value}`);
    }
  }
  return records.filter((_, index) =>
    !candidates[index].some(([kind, value]) => blocked.has(`${kind}:${value}`)));
}

async function visibleResult(result: SearchResult): Promise<SearchResult> {
  const records = await suppressSearchRecords(result.records);
  return { ...result, records, total: records.length < result.records.length ? null : result.total };
}

export async function enqueueAndWait(
  workspaceId: string,
  userName: string,
  q: SearchQuery,
  phase: SearchPhase,
  offset: number,
  { limit, perCompany, signal }: SearchOptions = {},
): Promise<LaneResponse> {
  const deadline = Date.now() + 15_000;
  const checkActive = () => {
    if (signal?.aborted) throw new SearchLaneError(503);
    if (Date.now() >= deadline) throw new SearchLaneError(phase === "save" ? 503 : 504);
  };
  checkActive();
  const [limits, chain] = await Promise.all([searchLimits(), searchChain(q.kind)]);
  const accounts = await searchAccounts(chain);
  const capped = capSearchLimit(limit ?? (phase === "save" ? limits.perSearchMaxRecords : limits.previewSize), limits.perSearchMaxRecords);
  const query = JSON.stringify({ ...normaliseQuery(q.kind, q.filters), perCompany });
  const key = searchCacheKey(workspaceId, q, phase, offset, perCompany);
  const request = { ...key, kind: q.kind, query, userName, limit: capped };

  const complete = async (result: SearchResult, vendor?: string): Promise<LaneResponse> => {
    checkActive();
    const row = await prisma.searchRequest.create({
      data: {
        ...request, status: "done", finishedAt: new Date(), vendor, sample: result.sample,
        result: JSON.stringify(result), records: result.records.length,
      },
      select: { id: true },
    });
    return { ...result, searchId: row.id, limit: capped, costUsd: 0 };
  };

  if (shouldUseSample(accounts)) {
    const kind = q.kind === "people" ? "people" : "companies";
    const filters = q.filters as PreviewFilters;
    const matched = await suppressSearchRecords(
      filterPreviewRows(kind, filters, Number.MAX_SAFE_INTEGER).map((row) => demoSearchRecord(row, kind)),
    );
    const records = phase === "save"
      ? await suppressSearchRecords(selectFindRows(kind, filters, {
        limit: Math.min(limit ?? PREVIEW_CAP, capped), perCompany,
      }).map((row) => demoSearchRecord(row, kind)))
      : phase === "count" ? [] : matched.slice(offset, offset + capped);
    return complete({ total: matched.length, records, sample: true });
  }
  if (!hasLiveSearch(accounts)) throw new SearchLaneError(503);

  const [spent, seen] = await Promise.all([workspaceSpentToday(workspaceId), workerSeenAt()]);
  if (remainingSearchBudget(limits.workspaceDailyUsd, spent) === 0) throw budgetReached();
  if (!isSearchWorkerOnline(seen)) throw new SearchLaneError(503);
  checkActive();

  const cachePhases = phase === "save" && perCompany === undefined ? ["save", "preview", "page"] : [phase];
  for (const cachePhase of cachePhases) {
    const cached = await readSearchCache({ ...key, phase: cachePhase });
    if (!cached || cached.result.sample || !cached.vendors.every((vendor) => chain.includes(vendor))) continue;
    const result = await visibleResult(cached.result);
    if (phase !== "count" && result.records.length < capped
      && (result.total === null || result.total > offset + result.records.length)) continue;
    return complete({ ...result, records: result.records.slice(0, capped) }, cached.vendors[0]);
  }

  const { id } = await prisma.searchRequest.create({ data: request, select: { id: true } });
  let cancellation: Promise<unknown> | undefined;
  const failQueued = (error: string) => cancellation ??= prisma.searchRequest.updateMany({
    where: { id, status: "queued" },
    data: { status: "failed", error, finishedAt: new Date() },
  });
  const onAbort = () => { void failQueued("aborted").catch(() => undefined); };
  signal?.addEventListener("abort", onAbort, { once: true });
  try {
    while (true) {
      checkActive();
      const row = await prisma.searchRequest.findUnique({
        where: { id },
        select: { status: true, result: true, vendor: true, steps: true, costUsd: true },
      });
      checkActive();
      if (!row || row.status === "failed" || row.status === "done") {
        const steps = parseJson<SearchStep[]>(row?.steps, []);
        const result = parseJson<SearchResult | null>(row?.result, null);
        if (steps.some((step) => step.reason === "Budget reached")) throw budgetReached();
        if (row?.status === "done" && result && !result.sample && row.vendor) {
          const visible = await visibleResult(result);
          checkActive();
          await writeSearchCache(key, visible, row.vendor, steps);
          return { ...visible, searchId: id, limit: capped, costUsd: row.costUsd };
        }
        throw new SearchLaneError(503);
      }
      const remaining = deadline - Date.now();
      if (remaining > 0) await delay(Math.min(250, remaining), undefined, { signal });
    }
  } catch (error) {
    if (signal?.aborted) {
      await failQueued("aborted");
      throw new SearchLaneError(503);
    }
    if (Date.now() >= deadline) await failQueued("timeout");
    throw error;
  } finally {
    signal?.removeEventListener("abort", onAbort);
  }
}
