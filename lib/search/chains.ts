import type { SearchActionKey } from "./types";

export const DEFAULT_SEARCH_CHAINS: Record<SearchActionKey, string[]> = {
  search_companies: ["Crustdata", "TheCompaniesAPI", "AI Ark", "Companies House", "Overheid.io"],
  search_people: ["Crustdata", "AI Ark", "Prospeo", "RocketReach"],
  search_jobs: ["Crustdata"],
  search_local: ["Companies House"],
  search_lookalikes: ["AI Ark", "Crustdata"],
};

export const RESALE_BLOCKED = ["Apollo.io", "Apollo", "Wiza", "Findymail"];

export function resaleAllowed(profile: { resale: string; resaleDealAt: Date | string | null } | null): boolean {
  return !!profile && (/^allowed/i.test(profile.resale.trim()) || profile.resaleDealAt != null);
}
