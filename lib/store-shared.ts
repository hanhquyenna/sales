// AUD-287 (saved store) — the canonical record shape, shared by the
// server save path (lib/store.ts) and the Find screen (which computes
// the same identity keys client-side for the already-owned check).
// PURE module: no prisma, no server imports — safe in the browser bundle.
//
// The store never keys a RAW row, only a canonical record (brief §2.5):
// a person saved from a Find preview and the same person saved from a
// table produce the same canonical shape, therefore the same
// lib/dedupe.ts identityKeys — the AUD-258 shape defect is killed by
// construction. Canonical fields use the SAME base-field names as table
// rows, so existing helpers (cache keys, findFirstEmail, the run route's
// identity builder) keep working on store-shaped data unchanged.
import { findFirstEmail } from "./lookup-cache-key";

export type StoreKind = "person" | "company";

// The Find screens speak "people" | "companies"; the store speaks
// "person" | "company".
export function storeKindForFind(kind: "people" | "companies"): StoreKind {
  return kind === "people" ? "person" : "company";
}

// The shelf's display name — Clay's own words ("Save to People",
// "Excludes results already in People").
export function storeNoun(kind: StoreKind): "People" | "Companies" {
  return kind === "person" ? "People" : "Companies";
}

// A cell value: base fields are plain strings; a column result is an
// object carrying its value. Read through both shapes.
function cellText(v: unknown): string {
  if (typeof v === "string") return v;
  if (v && typeof v === "object" && typeof (v as { value?: unknown }).value === "string") {
    return (v as { value: string }).value;
  }
  return "";
}

function pick(row: Record<string, any>, ...names: string[]): string {
  for (const n of names) {
    const t = cellText(row[n]);
    if (t.trim() !== "") return t;
  }
  return "";
}

// Normalise any incoming row (Find preview row, table row with col_<id>
// results, or an already-canonical record) into the canonical shape.
// Only decided fields survive — filter-only extras (country, language,
// seed fields) are NOT part of a record.
export function canonicalRecord(kind: StoreKind, row: Record<string, any>): Record<string, any> {
  if (kind === "company") {
    const out: Record<string, any> = {
      company: pick(row, "company"),
      domain: pick(row, "domain"),
      industry: pick(row, "industry"),
      size: pick(row, "size"),
      location: pick(row, "location"),
      type: pick(row, "type"),
      description: pick(row, "description"),
      linkedin: pick(row, "linkedin"),
    };
    if (row.results && typeof row.results === "object") out.results = row.results;
    return out;
  }
  // The held email is promoted to a base field (brief §2.2): the row's
  // own email when present, else the first email any column result
  // holds — the same first-email logic the run route uses.
  const email = pick(row, "email") || findFirstEmail(row) || "";
  const out: Record<string, any> = {
    person: pick(row, "person", "name"),
    title: pick(row, "title"),
    seniority: pick(row, "seniority"),
    company: pick(row, "company"),
    domain: pick(row, "domain"),
    location: pick(row, "location"),
    linkedin: pick(row, "linkedin"),
    email,
    emailStatus: pick(row, "emailStatus"),
  };
  if (row.results && typeof row.results === "object") out.results = row.results;
  return out;
}
