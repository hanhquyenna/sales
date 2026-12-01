import type { RouterActionKey, RowInput } from "./types";

// LookupCache key construction — mirrors app/api/tables/[id]/run so the
// router and the in-process runner share one cache namespace.
export function cacheKeyFor(action: RouterActionKey, input: RowInput): string {
  const identityKey =
    action === "enrich_company"
      ? `company:${input.domain || input.company || ""}`
      : action === "verify_email"
        ? `email:${input.email ?? ""}`
        : action === "find_company" || action === "find_people"
          ? `search:${JSON.stringify(input)}`
          : `person:${(input.fullName || "").toLowerCase()}@${input.domain || ""}`;
  return `${action}:${identityKey}`;
}
