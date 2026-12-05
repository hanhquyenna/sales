export type SearchKind = "companies" | "people" | "jobs" | "local" | "lookalikes";
export type SearchActionKey = "search_companies" | "search_people" | "search_jobs" | "search_local" | "search_lookalikes";

export const ACTION_FOR: Record<SearchKind, SearchActionKey> = {
  companies: "search_companies",
  people: "search_people",
  jobs: "search_jobs",
  local: "search_local",
  lookalikes: "search_lookalikes",
};

export interface SearchQuery {
  kind: SearchKind;
  filters: Record<string, unknown>;
}

export interface StdRecord {
  kind: "person" | "company";
  data: Record<string, string>;
  identity: string;
}

export interface SearchResult {
  total: number | null;
  records: StdRecord[];
  sample: boolean;
}

export interface SearchStep {
  vendor: string;
  accountKey: string | null;
  outcome: "hit" | "miss" | "error" | "skipped";
  reason: string;
  records: number;
  costUsd: number;
  ms: number;
}

export type SearchPhase = "count" | "page" | "save" | "preview";

export interface SearchAdapter {
  vendor: string;
  kinds: SearchKind[];
  supports(filterKey: string, kind: SearchKind): boolean;
  estimateUsd?(phase: SearchPhase, limit: number): number;
  count(q: SearchQuery, key: string): Promise<{ total: number | null; costUsd: number }>;
  page(q: SearchQuery, key: string, offset: number, limit: number): Promise<{ records: StdRecord[]; costUsd: number }>;
}

export interface SearchLimits {
  perSearchMaxRecords: number;
  workspaceDailyUsd: number;
  previewSize: number;
}

export const DEFAULT_SEARCH_LIMITS: SearchLimits = {
  perSearchMaxRecords: 1000,
  workspaceDailyUsd: 25,
  previewSize: 25,
};
