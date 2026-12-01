// LookupCache key construction, shared by the run route and the run
// preview endpoint (AUD-255). The two MUST agree: the preview quotes the
// cached price for exactly the rows the run route will serve from cache,
// so this is the single source of truth for the key. Keep in sync with
// app/api/tables/[id]/run/route.ts — it imports this file.
//
// Key rules (from the run route):
// - verify_email is keyed on the email being verified, i.e. the address
//   found for THIS row (base field or another column's result). Keying on
//   the verify column's own (empty) cell made every row share one key.
// - enrich_company is keyed on domain/company.
// - everything else is keyed on person name + domain (AUD-221: split the
//   name with post-nominals stripped first).
import { splitPersonName } from "@/lib/names";

/** First email-valued cell in a row's data (another column's result). */
export function findFirstEmail(data: Record<string, any>): string | undefined {
  for (const k of Object.keys(data)) {
    const v = data[k];
    if (v && typeof v === "object" && typeof v.value === "string" && v.value.includes("@")) return v.value;
  }
  return undefined;
}

export function lookupCacheKey(
  actionKey: string,
  data: Record<string, any>,
  rowId: string,
): string {
  const split = splitPersonName(data.person || data.name || "");
  const emailToVerify =
    actionKey === "verify_email" ? (data.email || findFirstEmail(data)) : undefined;
  const identityKey =
    actionKey === "enrich_company"
      ? `company:${data.domain || data.company || rowId}`
      : actionKey === "verify_email"
        ? `email:${emailToVerify ?? `row:${rowId}`}`
        : `person:${(split.fullName || "").toLowerCase()}@${data.domain || ""}`;
  return `${actionKey}:${identityKey}`;
}
