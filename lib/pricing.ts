// Pricing - single source of truth.
// Mirrors credit-price-book.csv (platform-plan, 29 Nov 2026). 1 credit = $0.01.
// "creditsCharged" values are platform decisions recorded in that file;
// do not change a number here without changing the CSV first.

export const CREDIT_USD = 0.01;

export type ActionKey =
  | "find_company"
  | "find_people"
  | "find_email"
  | "verify_email"
  | "enrich_person"
  | "enrich_company"
  | "find_mobile"
  | "cached_lookup";

export interface ActionDef {
  key: ActionKey;
  label: string; // Clay-style action name
  typeLine: string; // e.g. "Enrichment · By Quarry" (Clay shows "· By Clay")
  credits: number; // charged per row
  cachedCredits?: number; // charged when the row resolves from LookupCache
  providers: string; // provider-count chip text, e.g. "+3"
  sellable: boolean;
  lockedNote?: string;
  description: string;
}

export const ACTIONS: Record<ActionKey, ActionDef> = {
  find_company: {
    key: "find_company",
    label: "Find company",
    typeLine: "Source · By Quarry",
    credits: 1,
    providers: "+3",
    sellable: true,
    description: "Search companies by filters (Icypeas · Prospeo · Companies House).",
  },
  find_people: {
    key: "find_people",
    label: "Find people",
    typeLine: "Source · By Quarry",
    credits: 1,
    providers: "+2",
    sellable: true,
    description: "Search people by filters (Icypeas · Prospeo).",
  },
  find_email: {
    key: "find_email",
    label: "Find work email",
    typeLine: "Waterfall · By Quarry",
    credits: 10,
    cachedCredits: 5,
    providers: "+3",
    sellable: true,
    description: "We check saved results first, then Icypeas, then Findymail. Charged only when an email is found; saved results cost 5 credits.",
  },
  verify_email: {
    key: "verify_email",
    label: "Verify email",
    typeLine: "Enrichment · By Quarry",
    credits: 1,
    providers: "+1",
    sellable: true,
    description: "Verify an email address with MillionVerifier.",
  },
  enrich_person: {
    key: "enrich_person",
    label: "Enrich person",
    typeLine: "Enrichment · By Quarry",
    credits: 50,
    cachedCredits: 5,
    providers: "+1",
    sellable: true,
    description: "Full person record via People Data Labs (resale-display route).",
  },
  enrich_company: {
    key: "enrich_company",
    label: "Enrich company",
    typeLine: "Enrichment · By Quarry",
    credits: 25,
    cachedCredits: 5,
    providers: "+2",
    sellable: true,
    description: "Full company record via People Data Labs + Companies House.",
  },
  find_mobile: {
    key: "find_mobile",
    label: "Find mobile number",
    typeLine: "Waterfall · By Quarry",
    credits: 150,
    providers: "+2",
    sellable: false,
    lockedNote: "NOT ON SALE YET",
    description: "Not sellable yet: no resale-clean route with a confirmed price (see credit-price-book.csv).",
  },
  cached_lookup: {
    key: "cached_lookup",
    label: "Cached lookup",
    typeLine: "Enrichment · By Quarry",
    credits: 5,
    providers: "",
    sellable: true,
    description: "Repeat lookup served from cache + re-verification.",
  },
};

// Actions offered in the table "Add column" Tools panel (Clay order: the
// enrichments a user adds to an existing table).
export const COLUMN_ACTIONS: ActionKey[] = [
  "find_email",
  "verify_email",
  "enrich_person",
  "enrich_company",
  "find_mobile",
];

export const UPGRADES = {
  call: {
    key: "call",
    label: "Book discovery call",
    credits: 22500,
    priceUsd: 225,
    note: "Booked + confirmed by a supplier behind the scenes.",
  },
  meeting: {
    key: "meeting",
    label: "Book held meeting",
    credits: 39900,
    priceUsd: 399,
    note: "A qualified meeting that actually takes place, arranged by a supplier.",
  },
} as const;

export type UpgradeKey = keyof typeof UPGRADES;

// Sign-up grant (Free plan): 1,500 credits, valid for 30 days. Approved by
// Ivy 29 Nov 2026 (replaces the old, much larger grant). Expiry is lazy:
// the unused part is removed by a "Sign-up grant expired" ledger entry the
// first time the balance is read after day 30 (lib/credits.ts).
export const SIGNUP_GRANT = 1500;
export const SIGNUP_GRANT_REASON = "Sign-up grant";
export const SIGNUP_GRANT_EXPIRED_REASON = "Sign-up grant expired";
export const SIGNUP_GRANT_TTL_DAYS = 30;
// Ledger reason written for the same grant before 29 Nov 2026; the expiry
// check matches it too so older workspaces expire on the same rule.
export const LEGACY_SIGNUP_GRANT_REASON = "Demo grant on sign-up";

// Subscription: no price is shown anywhere in the product until Ivy sets
// one (decision pending - see credit-price-book.csv). The shape mirrors
// Clay's pricing mechanics (actions + data credits) without inventing a price.
export const SUBSCRIPTION = {
  priceSet: false as boolean,
  signupGrant: SIGNUP_GRANT,
  competitorAnchor: "Clay Launch $185/mo = 2,500 data credits + 15,000 actions (in-dashboard, 29 Nov 2026)",
};

// ---- Credit policy (settled - keep every mention in the product consistent
// with this block and with the pricing-page FAQ):
//  - ONE balance for everything (searches, enrichments, upgrades). We mirror
//    Clay's mechanics quality, NOT its two-balance split.
//  - Rollover: subscription credits roll over up to 1 month's worth. This
//    activates when the subscription price is set (SUBSCRIPTION.priceSet) -
//    no subscription price is shown anywhere in the product, so no rollover is applied yet.
//  - Top-up credits do not expire. The sign-up grant (1,500 credits) is
//    valid for 30 days; any unused part is then removed by a "Sign-up
//    grant expired" ledger entry so the balance still explains itself.
//  - No charge when a lookup/enrichment returns no result; cached repeats
//    are charged the action's cached price and tagged CACHE.
//  - The balance can never go negative: charges are pre-checked per row and
//    applyCredits (lib/credits.ts) refuses a negative balance.
// Low-balance warning threshold: below the cost of one upgrade action the
// wallet warns and a notification is raised (app layout + AppShell).
export const LOW_BALANCE_THRESHOLD = UPGRADES.call.credits;

export function fmtCredits(n: number): string {
  return n.toLocaleString("en-US");
}
