import type { DemoRow } from "../../../lib/demo";
import type { SearchKind, StdRecord } from "../../../lib/search/types";

export function findErrorMessage(body: unknown, fallback: string): string {
  const fields = body as { message?: unknown; error?: unknown } | null | undefined;
  for (const value of [fields?.message, fields?.error]) {
    if (typeof value === "string" && value.trim()) return value;
  }
  return fallback;
}

export function toFindRow({ kind, data }: StdRecord): DemoRow {
  if (kind === "person") {
    return { ...data, person: data.name || data.person || "" };
  }
  return { ...data, company: data.name || data.company || "" };
}

const numberFormat = new Intl.NumberFormat("en-US");

export function formatFindCount(kind: SearchKind, total: number | null, shown: number): string {
  const formatUnit = (count: number) => {
    const unit = kind === "people" ? (count === 1 ? "person" : "people")
      : kind === "jobs" ? (count === 1 ? "job" : "jobs")
      : count === 1 ? "company" : "companies";
    return `${numberFormat.format(count)} ${unit}`;
  };

  if (total === null) return `Showing ${formatUnit(shown)}.`;
  const matches = `${formatUnit(total)} ${total === 1 ? "matches" : "match"}.`;
  return shown === 0 ? matches : `${matches} Showing the first ${numberFormat.format(shown)}.`;
}

export function isCurrentSearch(requestId: number, latestId: number, signal: AbortSignal): boolean {
  return requestId === latestId && !signal.aborted;
}
