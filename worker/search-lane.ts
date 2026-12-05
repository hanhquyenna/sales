import { setTimeout as delay } from "node:timers/promises";
import { buildSearchDoubles } from "../lib/search/doubles";
import { runSearch, type AccountLite, type SearchPhase } from "../lib/search/engine";
import type { SearchAdapter, SearchQuery } from "../lib/search/types";

interface SearchClaim {
  request: { id: string; phase: SearchPhase; query: SearchQuery; offset: number; limit: number; perCompany?: number };
  chain: string[];
  accounts: AccountLite[];
  allowedVendors: string[];
  budgetUsd: number | null;
  spentToday: Record<string, number>;
}

interface SearchLaneOptions {
  workerId: string;
  loadedKeyNames: ReadonlySet<string>;
  api(path: string, body: unknown, signal: AbortSignal): Promise<{ status: number; json: unknown }>;
  log(message: string): void;
}

export async function answerClaim(
  claim: SearchClaim,
  adapters: Record<string, SearchAdapter>,
  loadedKeyNames: ReadonlySet<string>,
) {
  const { request } = claim;
  try {
    const search = await runSearch(request.query, request.phase, {
      offset: request.offset,
      limit: request.limit,
      chain: claim.chain,
      allowedVendors: claim.allowedVendors,
      budgetUsd: claim.budgetUsd,
      perCompany: request.perCompany,
      accounts: claim.accounts,
      adapters,
      keyFor: ({ apiKeyRef }) => apiKeyRef && apiKeyRef !== "WORKER_TOKEN" && loadedKeyNames.has(apiKeyRef)
        ? process.env[apiKeyRef] : undefined,
      suppressed: () => false,
      spentTodayUsd: (id) => claim.spentToday[id] ?? 0,
    });
    const { result, vendor, steps, costUsd } = search;
    if (steps.some((step) => step.reason === "Budget reached")) {
      return { ok: false, vendor, steps, costUsd, error: "Daily search limit reached." };
    }
    if (vendor) return { ok: true, result, vendor, steps, costUsd };

    const missing = steps.find((step) => step.reason.startsWith("No live connection for "));
    return { ok: false, vendor, steps, costUsd, error: missing?.reason ?? "No search connection answered" };
  } catch {
    return { ok: false, vendor: "", steps: [], costUsd: 0, error: "Search could not be completed" };
  }
}

export async function runSearchLane({ workerId, api, log, loadedKeyNames }: SearchLaneOptions): Promise<void> {
  const liveAdapters: Record<string, SearchAdapter> = {};
  const adapters = process.env.SEARCH_TEST_VENDORS === "1" ? buildSearchDoubles() : liveAdapters;

  while (true) {
    try {
      const claimResponse = await api("/api/worker/search/claim", { workerId }, AbortSignal.timeout(30_000));
      if (claimResponse.status === 204) continue;
      if (claimResponse.status !== 200 || !claimResponse.json) {
        log(`Search claim failed (HTTP ${claimResponse.status}).`);
        await delay(3_000);
        continue;
      }

      const claim = claimResponse.json as SearchClaim;
      const answer = await answerClaim(claim, adapters, loadedKeyNames);
      const path = `/api/worker/search/${encodeURIComponent(claim.request.id)}/result`;
      const body = { workerId, ...answer };
      // The result endpoint accepts retries for the same claim. Retry the
      // report on transport/server errors without repeating the search.
      for (let attempt = 0; attempt < 2; attempt++) {
        const response = await api(path, body, AbortSignal.timeout(5_000)).catch(() => null);
        if (response?.status === 200) break;
        if (attempt === 1 || (response && response.status < 500)) {
          log(response ? `Search result post failed (HTTP ${response.status}).` : "Search result post failed.");
          break;
        }
        await delay(300);
      }
    } catch {
      log("Search polling failed.");
      await delay(3_000);
    }
  }
}
