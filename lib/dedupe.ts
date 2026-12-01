// ---- Import dedupe (Ivy's rule, 29 Nov 2026; AUD-258, 1 Dec 2026) ----
// A row is never imported twice: before insert, every record is checked
// against the rows already stored. A record counts as a duplicate when it
// matches on email, on LinkedIn URL, or on company domain + name (the
// no-email/no-LinkedIn case). Matching is normalised: case, "www.",
// scheme and trailing slashes are ignored.
//
// AUD-258 (owner decision 1 Dec ~15:12, MIRROR CLAY): identity is the
// ENTITY, computed identically regardless of the row's source shape.
// The defect this kills: identityKeys used to key the domain+name fallback
// on `person ?? company`, so a people-enriched row (person name present)
// keyed `domain|sarah whitfield` while the same company's plain company
// row keyed `domain|northgate engineering ltd` — the shapes never matched
// and appending 12 company rows to a table holding those same 10 companies
// added all 12 (probe loop-20261201-aud266-aud258-probe). The name in
// "company domain + name" is the name of the ENTITY the row is, so the
// key is kind-aware: a company row keys on the company name, a person row
// on the person name. A person name on a company row (the hiring-manager
// contact an enrich wrote onto it) is an attribute, never the identity —
// and two different people at one company stay distinct people.
//
// Callers MUST pass the row's entity kind wherever they know it (the Find
// append path knows the find kind, the store knows its shelf, an import
// knows its mode). The no-kind fallback keeps the decided rule's literal
// reading (company name first) so a legacy caller still dedupes the
// company case instead of silently keeping the old shape defect.
//
// Shared by the CSV / table-copy import (app/api/tables/import), Find
// "Save to existing table" (app/api/find/append, AUD-218), the saved
// store (lib/store.ts) and the HubSpot push dedupe — one rule decides
// what is a duplicate in every place.
export type EntityKind = "person" | "company";

function normEmail(v: unknown): string {
  const s = String(v ?? "").trim().toLowerCase();
  return s.includes("@") ? s : "";
}
function normDomain(v: unknown): string {
  return String(v ?? "").trim().toLowerCase()
    .replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0] ?? "";
}
function normLinkedin(v: unknown): string {
  return String(v ?? "").trim().toLowerCase()
    .replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");
}
export function identityKeys(rec: Record<string, any>, kind?: EntityKind): string[] {
  const keys: string[] = [];
  const email = normEmail(rec.email);
  if (email) keys.push(`email:${email}`);
  const linkedin = normLinkedin(rec.linkedin);
  if (linkedin) keys.push(`linkedin:${linkedin}`);
  const domain = normDomain(rec.domain);
  // AUD-258: the domain+name fallback names the ENTITY, not whichever
  // name field happens to be filled. Person rows key on the person,
  // company rows on the company — so the same company produces the same
  // key whether the row came from Find People, Find Companies, a CSV,
  // or the sample table.
  const name = kind === "person"
    ? String(rec.person ?? "").trim().toLowerCase()
    : kind === "company"
      ? String(rec.company ?? "").trim().toLowerCase()
      : String(rec.company ?? rec.person ?? "").trim().toLowerCase();
  if (domain && name) keys.push(`domain+name:${domain}|${name}`);
  return keys;
}

// Identity keys of a set of already-stored records (parsed row data).
export function recordsIdentityKeys(records: Array<Record<string, any>>, kind?: EntityKind): Set<string> {
  const keys = new Set<string>();
  for (const rec of records) {
    for (const k of identityKeys(rec, kind)) keys.add(k);
  }
  return keys;
}

// Split records into the ones to insert and the duplicate count, checking
// each record against `existing` plus the records accepted before it.
// `kind` is the entity kind of the incoming records (and, for the append
// path, of the destination table too — the same-kind rule guarantees the
// two agree, so one kind covers both sides).
export function dedupeRecords<T extends Record<string, any>>(records: T[], existing: Set<string>, kind?: EntityKind): { kept: T[]; skipped: number } {
  const seen = new Set(existing);
  const kept: T[] = [];
  let skipped = 0;
  for (const rec of records) {
    const keys = identityKeys(rec, kind);
    if (keys.length > 0 && keys.some((k) => seen.has(k))) { skipped++; continue; }
    for (const k of keys) seen.add(k);
    kept.push(rec);
  }
  return { kept, skipped };
}
