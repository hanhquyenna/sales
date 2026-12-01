import type { RouterActionKey, RowInput } from "./types";

// LookupCache key construction — mirrors app/api/tables/[id]/run so the
// router and the in-process runner share one cache namespace.
export function cacheKeyFor(action: RouterActionKey, input: RowInput): string {
  // AUD-271: a writing result is only reusable for the exact same brief,
  // Knowledge Hub context and lead data — the digest over all three is
  // computed at job creation (lib/ai-write.ts) and carried on the input.
  // v2: the v1 namespace could hold MAX_TOKENS fragments that rev
  // 00017 stored as finished writes and then replayed as cache hits.
  // Only complete, fabrication-checked texts enter the cache now, and
  // the version bump makes every v1 entry unreachable.
  if (action === "ai_write") {
    return `ai_write:v2:digest:${input.aiCacheKey ?? "none"}`;
  }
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
