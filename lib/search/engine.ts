import { RESALE_BLOCKED } from "./chains";
import { applyPostFilters, hasPostFilters } from "./post-filter";
import { ensureRecordIdentity } from "./query";
import type { SearchAdapter, SearchPhase, SearchQuery, SearchResult, SearchStep, StdRecord } from "./types";

export interface AccountLite {
  id: string;
  accountKey: string | null;
  vendor: string;
  enabled: boolean;
  status: string;
  healthState: string;
  dailyCapUsd: number | null;
  apiKeyRef: string | null;
}

export type { SearchPhase } from "./types";

interface SearchOptions {
  offset: number;
  limit: number;
  chain: string[];
  allowedVendors: string[];
  budgetUsd?: number | null;
  perCompany?: number;
  accounts: AccountLite[];
  adapters: Record<string, SearchAdapter>;
  keyFor(account: AccountLite): string | undefined;
  suppressed(record: StdRecord): boolean;
  spentTodayUsd(accountId: string): number;
}

export async function runSearch(
  q: SearchQuery,
  phase: SearchPhase,
  opts: SearchOptions,
): Promise<{ result: SearchResult; vendor: string; steps: SearchStep[]; costUsd: number }> {
  const result: SearchResult = { total: null, records: [], sample: false };
  const steps: SearchStep[] = [];
  const seen = new Set<string>();
  const spent = new Map<string, number>();
  const companyCounts = new Map<string, number>();
  const perCompany = phase === "save" && q.kind === "people" && opts.perCompany && opts.perCompany > 0
    ? Math.max(1, Math.floor(opts.perCompany)) : Infinity;
  const target = opts.offset + opts.limit;
  const allowed = new Set(opts.allowedVendors);
  let countReceived = false;
  let vendor = "";
  let costUsd = 0;

  cascade: for (const name of opts.chain) {
    if (phase !== "count" && result.records.length >= target) break;
    const started = performance.now();
    const accounts = opts.accounts.filter((account) => account.vendor === name);
    const recordStep = (
      start: number, account: AccountLite | null, outcome: SearchStep["outcome"], reason: string,
      records = 0, cost = 0,
    ) => {
      steps.push({
        vendor: name, accountKey: account ? account.accountKey ?? account.id : null, outcome, reason, records, costUsd: cost,
        ms: Math.round(performance.now() - start),
      });
      costUsd += cost;
      if (account) spent.set(account.id, (spent.get(account.id) ?? 0) + cost);
    };

    if (RESALE_BLOCKED.some((blocked) => blocked.toLowerCase() === name.trim().toLowerCase())) {
      recordStep(started, null, "skipped", "Resale is blocked");
      continue;
    }
    if (!allowed.has(name)) {
      recordStep(started, null, "skipped", "Resale not allowed");
      continue;
    }
    const adapter = Object.hasOwn(opts.adapters, name) ? opts.adapters[name] : undefined;
    if (!adapter) {
      recordStep(started, null, "error", `No live connection for ${name}`);
      continue;
    }
    if (!adapter.kinds.includes(q.kind)) {
      recordStep(started, null, "skipped", "Search type is unsupported");
      continue;
    }
    if (!accounts.length) {
      recordStep(started, null, "skipped", "No account configured");
      continue;
    }

    const supports = (filter: string) => adapter.supports(filter, q.kind);
    for (const account of accounts) {
      const start = performance.now();
      if (!account.enabled || account.status === "disabled") {
        recordStep(start, account, "skipped", "Account is disabled");
        continue;
      }
      if (account.healthState === "unhealthy") {
        recordStep(start, account, "skipped", "Account is unhealthy");
        continue;
      }
      const key = opts.keyFor(account);
      if (!key) {
        recordStep(start, account, "skipped", "No API key configured");
        continue;
      }

      const canAfford = (callPhase: SearchPhase, limit: number) => {
        const estimate = adapter.estimateUsd?.(callPhase, limit);
        const estimateUsd = estimate !== undefined && Number.isFinite(estimate) && estimate >= 0
          ? estimate : 0.05 * limit;
        const accountSpent = opts.spentTodayUsd(account.id) + (spent.get(account.id) ?? 0);
        return costUsd + estimateUsd <= (opts.budgetUsd ?? Infinity)
          && accountSpent + estimateUsd <= (account.dailyCapUsd ?? Infinity);
      };

      if ((phase === "count" || phase === "preview") && !countReceived) {
        if (!canAfford("count", 1)) {
          recordStep(start, account, "skipped", "Budget reached");
          break cascade;
        }
        try {
          const answer = await adapter.count(q, key);
          countReceived = answer.total !== null;
          result.total = hasPostFilters(q, supports) ? null : answer.total;
          recordStep(start, account, countReceived ? "hit" : "miss",
            countReceived ? "Count received" : "Count unavailable", 0, answer.costUsd);
          if (phase === "count" && countReceived) return { result, vendor: name, steps, costUsd };
        } catch {
          recordStep(start, account, "error", "Search request failed");
        }
      }
      if (phase === "count") continue;

      let vendorOffset = 0;
      while (result.records.length < target) {
        const pageStarted = performance.now();
        const pageLimit = target - result.records.length;
        if (!canAfford(phase === "save" ? "save" : "page", pageLimit)) {
          recordStep(pageStarted, account, "skipped", "Budget reached");
          break cascade;
        }
        let cost = 0;
        try {
          const page = await adapter.page(q, key, vendorOffset, pageLimit);
          cost = page.costUsd;
          const eligible = applyPostFilters(page.records, q, supports);
          let added = 0;
          for (const candidate of eligible) {
            const record = ensureRecordIdentity(candidate);
            const identity = record.identity.trim().toLowerCase();
            if (seen.has(identity) || opts.suppressed(record)) continue;
            const company = (record.data.company?.trim() || record.data.domain?.trim() || "").toLowerCase();
            if (company && Number.isFinite(perCompany)) {
              const companyCount = companyCounts.get(company) ?? 0;
              if (companyCount >= perCompany) continue;
              companyCounts.set(company, companyCount + 1);
            }
            seen.add(identity);
            result.records.push(record);
            added++;
            if (result.records.length >= target) break;
          }
          // Keep the first contributing vendor, or the first valid empty response.
          if (!vendor || (added > 0 && result.records.length === added)) vendor = name;
          recordStep(pageStarted, account, added ? "hit" : "miss", added ? "Records received" : "No usable records", added, cost);
          if (page.records.length < pageLimit) break;
          vendorOffset += page.records.length;
        } catch {
          // Adapter errors can include credentials or request contents.
          recordStep(pageStarted, account, "error", "Search request failed", 0, cost);
          break;
        }
      }
      if (result.records.length >= target) break cascade;
    }
  }

  result.records = result.records.slice(opts.offset, target);
  return { result, vendor, steps, costUsd };
}
