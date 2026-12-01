// ---- Import dedupe (Ivy's rule, 29 Nov 2026) ----
// A row is never imported twice: before insert, every record is checked
// against the rows already stored. A record counts as a duplicate when it
// matches on email, on LinkedIn URL, or on company domain + name (the
// no-email/no-LinkedIn case). Matching is normalised: case, "www.",
// scheme and trailing slashes are ignored.
//
// Shared by the CSV / table-copy import (app/api/tables/import) and by
// Find "Save to existing table" (app/api/find/append, AUD-218): the same
// rule decides what is a duplicate in both places.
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
export function identityKeys(rec: Record<string, any>): string[] {
  const keys: string[] = [];
  const email = normEmail(rec.email);
  if (email) keys.push(`email:${email}`);
  const linkedin = normLinkedin(rec.linkedin);
  if (linkedin) keys.push(`linkedin:${linkedin}`);
  const domain = normDomain(rec.domain);
  const name = String(rec.person ?? rec.company ?? "").trim().toLowerCase();
  if (domain && name) keys.push(`domain+name:${domain}|${name}`);
  return keys;
}

// Identity keys of a set of already-stored records (parsed row data).
export function recordsIdentityKeys(records: Array<Record<string, any>>): Set<string> {
  const keys = new Set<string>();
  for (const rec of records) {
    for (const k of identityKeys(rec)) keys.add(k);
  }
  return keys;
}

// Split records into the ones to insert and the duplicate count, checking
// each record against `existing` plus the records accepted before it.
export function dedupeRecords<T extends Record<string, any>>(records: T[], existing: Set<string>): { kept: T[]; skipped: number } {
  const seen = new Set(existing);
  const kept: T[] = [];
  let skipped = 0;
  for (const rec of records) {
    const keys = identityKeys(rec);
    if (keys.length > 0 && keys.some((k) => seen.has(k))) { skipped++; continue; }
    for (const k of keys) seen.add(k);
    kept.push(rec);
  }
  return { kept, skipped };
}
