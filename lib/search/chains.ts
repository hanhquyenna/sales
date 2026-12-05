import type { SearchActionKey } from "./types";

export const DEFAULT_SEARCH_CHAINS: Record<SearchActionKey, string[]> = {
  search_companies: ["Crustdata", "TheCompaniesAPI", "AI Ark", "Companies House", "Overheid.io"],
  search_people: ["Crustdata", "AI Ark", "Prospeo", "RocketReach"],
  search_jobs: ["Crustdata"],
  search_local: ["Companies House"],
  search_lookalikes: ["AI Ark", "Crustdata"],
};

export const RESALE_BLOCKED = ["Apollo.io", "Apollo", "Wiza", "Findymail"];

// Vendors whose real search connection is built. A vendor never serves a
// customer search until it is listed here, whatever its accounts and
// terms say, so a chain with no built connection keeps the sample rows.
// SEARCH_LIVE_VENDORS (comma separated) adds names for local testing
// against the worker's test vendors.
export const LIVE_SEARCH_VENDORS: string[] = [];

export function hasLiveConnection(vendor: string, env = typeof process !== "undefined" ? process.env.SEARCH_LIVE_VENDORS : undefined): boolean {
  const extra = (env ?? "").split(",").map((name) => name.trim().toLowerCase()).filter(Boolean);
  const name = vendor.trim().toLowerCase();
  return LIVE_SEARCH_VENDORS.some((v) => v.toLowerCase() === name) || extra.includes(name);
}

export function resaleAllowed(profile: { resale: string; resaleDealAt: Date | string | null } | null): boolean {
  return !!profile && (/^allowed/i.test(profile.resale.trim()) || profile.resaleDealAt != null);
}
