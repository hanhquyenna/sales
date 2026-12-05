// Server/worker only. Browser consumers share the types in types.ts.
import { createHash } from "node:crypto";
import type { SearchKind, SearchQuery, StdRecord } from "./types";

function normalise(value: unknown): unknown {
  if (typeof value === "string") return value.trim() || undefined;
  if (typeof value === "boolean" || (typeof value === "number" && Number.isFinite(value))) return value;
  if (Array.isArray(value)) {
    const entries = value.flatMap((item) => {
      const cleaned = normalise(item);
      return cleaned === undefined ? [] : [{ cleaned, key: JSON.stringify(cleaned) }];
    });
    entries.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
    return entries.length ? entries.map(({ cleaned }) => cleaned) : undefined;
  }
  if (value && typeof value === "object") {
    const fields = value as Record<string, unknown>;
    const unary = fields.operator === "is empty" || fields.operator === "isn't empty";
    if (typeof fields.operator === "string" && Object.hasOwn(fields, "value") && !unary
      && normalise(fields.value) === undefined) return undefined;
    const entries = Object.keys(fields).sort().flatMap((key) => {
      // These operators have meaning without a text operand.
      const cleaned = key === "value" && unary
        ? "" : normalise(fields[key]);
      return cleaned === undefined ? [] : [[key, cleaned]];
    });
    return entries.length ? Object.fromEntries(entries) : undefined;
  }
  return undefined;
}

export function normaliseQuery(kind: SearchKind, rawFilters: Record<string, unknown>): SearchQuery {
  return { kind, filters: (normalise(rawFilters) ?? {}) as SearchQuery["filters"] };
}

export function queryHash(q: SearchQuery): string {
  return createHash("sha256").update(JSON.stringify(normaliseQuery(q.kind, q.filters))).digest("hex");
}

export function ensureRecordIdentity(record: StdRecord): StdRecord {
  if (record.identity.trim()) return record;
  const { name, domain, email } = record.data;
  const fields = [name, domain, email].map((value) => value?.trim().toLowerCase() ?? "");
  const hash = createHash("sha256").update(JSON.stringify(fields)).digest("hex");
  return { ...record, identity: `${record.kind}:${hash}` };
}
