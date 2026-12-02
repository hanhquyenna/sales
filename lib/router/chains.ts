import type { RouterActionKey } from "./types";

// Fallback chains per action (spec §E), ACCOUNT-level (owner
// clarification, 30 Nov 2026): a step names a vendor + pool and expands
// to that vendor's accounts — the router tries accounts in order,
// falls back account-to-account within the vendor, and only then moves
// to the next vendor. A step may pin one account (accountKey) or ask
// for round-robin spreading across the vendor's accounts (roundRobin).
//
// Tier order follows §D with our economics (free first):
//   tier 1 — free pools / free APIs, tier 2 — cheapest paid,
//   tier 3 — premium (People Data Labs, Coresignal).
// The cache is step 0 and is handled by the engine before the chain.
//
// Findymail appears in NO chain: its standard terms ban resale
// (AUD-168). Find mobile has NO chain — no licensed route exists, so
// the action stays unsellable (the engine refuses it).

export interface ChainStep {
  vendor: string;
  pool: "free" | "paid" | "any";
  accountKey?: string; // pin this step to one account
  roundRobin?: boolean; // spread across the vendor's accounts
  asyncOnly?: boolean; // never on a synchronous path (keyless sources)
  // §H confirmation ladder: absent/true = confirmed (smoke-tested on
  // our segment — every step seeded from CHAINS below is production
  // routing). false = trial: the step serves sample + internal jobs
  // only; an admin marks it confirmed after a live smoke test.
  confirmed?: boolean;
}

export const KEYLESS_VENDOR = "Keyless (Mac 2)";

export const CHAINS: Record<RouterActionKey, ChainStep[]> = {
  find_email: [
    { vendor: "Icypeas", pool: "free" },
    { vendor: "Icypeas", pool: "paid" },
    // Round-robin across LeadMagic accounts when several exist: a
    // chain step configured for spreading (owner clarification,
    // 30 Nov 2026). With one account it is a no-op.
    { vendor: "LeadMagic", pool: "any", roundRobin: true },
    { vendor: "People Data Labs", pool: "any" },
    { vendor: KEYLESS_VENDOR, pool: "any", asyncOnly: true },
  ],
  verify_email: [
    { vendor: "Reoon", pool: "free" },
    { vendor: "MillionVerifier", pool: "paid" },
    { vendor: "Reoon", pool: "paid" },
  ],
  find_company: [
    { vendor: "Companies House", pool: "free" },
    { vendor: "People Data Labs", pool: "any" },
    { vendor: "Coresignal", pool: "any" },
  ],
  find_people: [
    { vendor: "People Data Labs", pool: "any" },
    { vendor: "Coresignal", pool: "any" },
  ],
  enrich_person: [
    { vendor: "People Data Labs", pool: "any" },
    { vendor: "Coresignal", pool: "any" },
  ],
  enrich_company: [
    // LAND-52 (AUD-387): the official UK register is free and now has
    // a real adapter — it leads the chain; the premium enrichers stay
    // as fallback for what the register cannot answer.
    { vendor: "Companies House", pool: "free" },
    { vendor: "People Data Labs", pool: "any" },
    { vendor: "Coresignal", pool: "any" },
  ],
  find_mobile: [],
  // AUD-271: ai_write has NO vendor chain. It runs platform-side
  // (Vertex AI via the Cloud Run runtime identity) through the internal
  // runner in lib/router/ai-write-runner.ts. The empty chain keeps the
  // engine refusing it if it is ever routed by mistake, and the worker
  // claim path never hands ai_write jobs out (lib/router/jobs.ts).
  ai_write: [],
};

export const PREMIUM_VENDORS = new Set(["People Data Labs", "Coresignal"]);

export function tierFor(vendor: string, pool: "free" | "paid"): number {
  if (pool === "free") return 1;
  if (PREMIUM_VENDORS.has(vendor)) return 3;
  return 2;
}
