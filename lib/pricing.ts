// Pricing - single source of truth.
// Mirrors credit-price-book.csv (platform-plan, 29 Nov 2026). 1 credit = $0.10.
// CREDIT UNIT: the unit was originally one cent per credit; on 29 Nov 2026 Ivy ordered
// the whole system divided by 10 (final decision, "$100 = 1,000 credits")
// because the old unit made every number look inflated. All real-money
// values are unchanged; only the credit denominations moved. The CSV still
// carries the old-unit figures - the percentages/margins in it carry over.
// "creditsCharged" values are platform decisions recorded in that file;
// do not change a number here without changing the CSV first.

export const CREDIT_USD = 0.1;

export type ActionKey =
  | "find_company"
  | "find_people"
  | "find_email"
  | "verify_email"
  | "enrich_person"
  | "enrich_company"
  | "find_mobile"
  | "ai_write"
  | "http_api"
  | "cached_lookup";

export interface ActionDef {
  key: ActionKey;
  label: string; // Clay-style action name
  typeLine: string; // e.g. "Enrichment · By BeeBlast" (Clay shows "· By Clay")
  credits: number; // charged per row
  cachedCredits?: number; // charged when the row resolves from LookupCache
  providers: string; // source-count chip text, e.g. "3 sources" —
// SP-12 (AUD-266, 1 Dec 2026): the old bare "+N" chip read as
// "+N columns" in the add-column panel (Enrich company "+2" added
// ONE column). The chip now says what the number counts: the
// sources the action checks (saved results count as one source
// for find_email). An action with no named source gets "" = no chip.
  sellable: boolean;
  lockedNote?: string;
  // BF-02 (AUD-266 Slice C part 10): rendered verbatim in the table Tools
  // panel, so this must stay plain business language — NO supplier names,
  // NO internal mechanics (owner pricing-truth rule, 29 Nov 2026). The old
  // descriptions named Icypeas/LeadMagic/MillionVerifier/People Data Labs
  // and were never rendered; they are rewritten, not just displayed.
  description: string;
}

export const ACTIONS: Record<ActionKey, ActionDef> = {
  find_company: {
    key: "find_company",
    label: "Find company",
    typeLine: "Source · By BeeBlast",
    credits: 0.1,
    providers: "3 sources",
    sellable: true,
    description: "Search companies by filters — industry, size, location and more.",
  },
  find_people: {
    key: "find_people",
    label: "Find people",
    typeLine: "Source · By BeeBlast",
    credits: 0.1,
    providers: "2 sources",
    sellable: true,
    description: "Search people by filters — title, seniority, company and more.",
  },
  find_email: {
    key: "find_email",
    label: "Find work email",
    typeLine: "Checks several sources · By BeeBlast",
    credits: 1,
    cachedCredits: 0.5,
    providers: "3 sources",
    sellable: true,
    description: "Find a work email for each row. Charged only when an email is found; a result you already own costs 0.5 credits.",
  },
  verify_email: {
    key: "verify_email",
    label: "Verify email",
    typeLine: "Enrichment · By BeeBlast",
    credits: 0.1,
    providers: "1 source",
    sellable: true,
    description: "Check whether an email address is deliverable.",
  },
  enrich_person: {
    key: "enrich_person",
    label: "Enrich person",
    typeLine: "Enrichment · By BeeBlast",
    credits: 5,
    cachedCredits: 0.5,
    providers: "1 source",
    sellable: true,
    description: "Fill in each person's title, seniority, company and profile details.",
  },
  enrich_company: {
    key: "enrich_company",
    label: "Enrich company",
    typeLine: "Enrichment · By BeeBlast",
    credits: 2.5,
    cachedCredits: 0.5,
    providers: "2 sources",
    sellable: true,
    description: "Add each company's size, industry, revenue and other details.",
  },
  // AUD-271 — FREE, decided by Ivy 1 Dec 2026: the proposed price
  // (1 credit per generated lead, 0.5 cached) was REJECTED, and with
  // it the fresh/cached split — Write with AI costs nothing, full
  // stop. There is deliberately NO cachedCredits here: a cache hit is
  // free like everything else in this action. The cache stays purely
  // as a speed mechanism, never a price tier.
  ai_write: {
    key: "ai_write",
    label: "Write with AI",
    typeLine: "AI writing · By BeeBlast",
    credits: 0,
    providers: "",
    sellable: true,
    description: "Write a personalised message for each row from your brief and your Knowledge Hub. Free — no credits are charged, whether the text is written fresh or a saved result is reused.",
  },
  // LAND-45 (alignment item 10) — FREE, by the same owner rule as
  // Write with AI: an HTTP API column calls the USER's own endpoint
  // with the USER's own key (Clay's HTTP API pattern — the captures
  // name the type in Clay's Enrich catalog; Clay itself bills it as
  // 1 action on their side). Our marginal cost is ~0 — we supply no
  // data and pay no provider — so the column costs no credits,
  // whether a call succeeds or fails. There is deliberately NO
  // cachedCredits: results are never served from the LookupCache
  // (the answer depends on the column's own config and the live
  // endpoint, neither of which the cache keys cover).
  http_api: {
    key: "http_api",
    label: "HTTP API",
    typeLine: "Enrichment · By BeeBlast",
    credits: 0,
    providers: "",
    sellable: true,
    description: "Call your own API endpoint for each row and store the answer. Your endpoint, your key — free, no credits charged.",
  },
  find_mobile: {
    key: "find_mobile",
    label: "Find mobile number",
    typeLine: "Waterfall · By BeeBlast",
    credits: 15,
    providers: "",
    sellable: false,
    lockedNote: "Coming soon",
    description: "Mobile numbers are not available yet - we will add this action once we can stand over the quality.",
  },
  cached_lookup: {
    key: "cached_lookup",
    label: "Cached lookup",
    typeLine: "Enrichment · By BeeBlast",
    credits: 0.5,
    providers: "",
    sellable: true,
    description: "Repeat lookup served from cache + re-verification.",
  },
};

// Actions offered in the table "Add column" Tools panel (Clay order: the
// enrichments a user adds to an existing table). Find mobile is NOT here:
// it has no licensed vendor route and is not sellable, so it must not sit
// in the panel as a dead "Coming soon" entry (AUD-266 SW-17, 1 Dec 2026).
// Its ACTIONS record stays above for the Admin price book only.
export const COLUMN_ACTIONS: ActionKey[] = [
  "find_email",
  "verify_email",
  "enrich_person",
  "enrich_company",
  "ai_write",
  "http_api",
];

export const UPGRADES = {
  call: {
    key: "call",
    label: "Book discovery call",
    credits: 2250,
    priceUsd: 225,
    note: "We arrange the call for you and confirm the time with the other side.",
  },
  meeting: {
    key: "meeting",
    label: "Book held meeting",
    credits: 3990,
    priceUsd: 399,
    note: "A qualified meeting that actually takes place, arranged for you.",
  },
} as const;

export type UpgradeKey = keyof typeof UPGRADES;

// Sign-up grant (Free plan): 150 credits, valid for 30 days. Approved by
// Ivy 29 Nov 2026 (replaces the old, much larger grant). Expiry is lazy:
// the unused part is removed by a "Sign-up grant expired" ledger entry the
// first time the balance is read after day 30 (lib/credits.ts).
export const SIGNUP_GRANT = 150;
export const SIGNUP_GRANT_REASON = "Sign-up grant";
export const SIGNUP_GRANT_EXPIRED_REASON = "Sign-up grant expired";
export const SIGNUP_GRANT_TTL_DAYS = 30;
// Referral reward (decided 29 Nov 2026): the referring workspace gets
// 500 credits when the referred workspace's first PAID subscription
// starts - not on free sign-up (anti-farming). One reward per referred
// workspace. The friend still gets the standard sign-up grant above.
export const REFERRAL_REWARD = 500;
export const REFERRAL_REWARD_REASON = "Referral reward";
// Ledger reason written by the invoice.paid webhook for plan grants.
export const PLAN_GRANT_REASON = "Monthly plan credits";
// Ledger reason written for the same grant before 29 Nov 2026; the expiry
// check matches it too so older workspaces expire on the same rule.
export const LEGACY_SIGNUP_GRANT_REASON = "Demo grant on sign-up";

// ---- Subscription plans (prices APPROVED by Ivy 29 Nov 2026) ----
// Launch $149/mo and Growth $399/mo, annual billing saves 10%. Credits are
// data-action credits only (the structural fence: subscription credits never
// pay for call/meeting upgrades - those stay on the settled packages).
// ONE balance: BeeBlast charges everything in credits (1 credit = $0.10).
// There is no second "actions" allowance - Clay's actions bucket is
// Clay's model, not ours (AUD-165).
export type PlanKey = "Free" | "Launch" | "Growth" | "Enterprise";

export interface PlanDef {
  key: PlanKey;
  priceUsdPerMonth: number | null; // null = Custom (Enterprise)
  monthlyCredits: number;
  description: string;
  // Card display fields - the ONE source for every plan card surface
  // (pricing page plan cards, Settings > Billing plan selector). Band and
  // tile are the Tailwind classes sampled from Clay's pricing cards; the
  // *Hex twins carry the same colours for surfaces that need a raw value
  // (compact summaries, inline styles).
  band: string;
  bandHex: string;
  tile: string;
  tileHex: string;
  icon: string;
  blurb: string;
  creditsLine: string;
  infoBox: string;
  plus: string | null;
  features: string[];
  cta: string;
  dark: boolean;
  recommended: boolean;
}

export const PLANS: Record<PlanKey, PlanDef> = {
  Free: {
    key: "Free",
    priceUsdPerMonth: 0,
    monthlyCredits: SIGNUP_GRANT,
    description:
      "Run your prospecting workflow - build lists, enrich, and sequence in one platform.",
    band: "bg-[#3F58F0]", bandHex: "#3F58F0", tile: "bg-[#C4DEFA]", tileHex: "#C4DEFA",
    icon: "/art/icon-plan-free.webp",
    blurb: "Try every action on a real table.",
    creditsLine: "Includes 150 credits", infoBox: "150 credits on sign-up", plus: null,
    features: ["Every action available", "Sample data clearly marked", "1 workspace"],
    cta: "Start free", dark: false, recommended: false,
  },
  Launch: {
    key: "Launch",
    priceUsdPerMonth: 149,
    monthlyCredits: 2000,
    description:
      "Run your prospecting workflow - build lists, enrich, and sequence in one platform.",
    band: "bg-[#2C6742]", bandHex: "#2C6742", tile: "bg-[#9CE5AA]", tileHex: "#9CE5AA",
    icon: "/art/icon-plan-launch.webp",
    blurb: "For a team building its first lists.",
    creditsLine: "2,000 credits every month", infoBox: "2,000 credits a month", plus: "Everything in Free, plus:",
    features: ["Find companies and people", "Find and verify work emails", "Exports and audiences"],
    cta: "Start free trial", dark: false, recommended: false,
  },
  Growth: {
    key: "Growth",
    priceUsdPerMonth: 399,
    monthlyCredits: 5500,
    description:
      "Supercharge your CRM with up-to-date enrichments and run signal-driven campaigns at scale.",
    band: "bg-[#BB299A]", bandHex: "#BB299A", tile: "bg-[#EEBCE1]", tileHex: "#EEBCE1",
    icon: "/art/icon-plan-growth.webp",
    blurb: "For teams filling tables every week.",
    creditsLine: "5,500 credits every month", infoBox: "5,500 credits a month", plus: "Everything in Launch, plus:",
    // SP-18 (1 Dec 2026): upgrade orders are NOT a Growth-only feature.
    // They are a pay-per-result purchase on every plan, paid from top-up
    // credits (2,250 a booked call, 3,990 a held meeting, 0 at placement) -
    // a Free account can place one. Listing them here implied they were
    // gated behind Growth; the plan comparison table states the same truth.
    features: ["API and CLI access", "Priority run queue"],
    cta: "Start free trial", dark: true, recommended: true,
  },
  Enterprise: {
    key: "Enterprise",
    priceUsdPerMonth: null,
    monthlyCredits: 0,
    description:
      "Orchestrate large databases and complex GTM with enterprise security, control, and dedicated support.",
    band: "bg-[#684DCE]", bandHex: "#684DCE", tile: "bg-[#D7D0FB]", tileHex: "#D7D0FB",
    icon: "/art/icon-plan-enterprise.webp",
    blurb: "For high volume and custom terms.",
    creditsLine: "Custom credit volume", infoBox: "Custom volume", plus: "Everything in Growth, plus:",
    features: ["Custom dispute windows", "Dedicated support", "Invoicing by arrangement"],
    cta: "Talk to us", dark: false, recommended: false,
  },
};

export const PLAN_ORDER: PlanKey[] = ["Free", "Launch", "Growth", "Enterprise"];
export const ANNUAL_DISCOUNT = 0.1; // "Annual · Save 10%"

// Effective per-month price for a plan under a billing period.
export function planMonthlyPrice(plan: PlanDef, period: "monthly" | "annual"): number | null {
  if (plan.priceUsdPerMonth == null) return null;
  if (period === "annual") return Math.round(plan.priceUsdPerMonth * (1 - ANNUAL_DISCOUNT) * 100) / 100;
  return plan.priceUsdPerMonth;
}

export function fmtUsd(n: number): string {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

// Whole-dollar rendering for plan prices in selectors and plan cards:
// Clay shows integers ("$185/mo"), so the display rounds to whole dollars
// (annual Launch 134.10 -> "$134"). Display-only - the exact values stay
// in the subscription record, the API and the ledger.
export function fmtUsdWhole(n: number): string {
  return "$" + Math.round(n).toLocaleString("en-US");
}

// ---- Credit policy (settled - keep every mention in the product consistent
// with this block and with the pricing-page FAQ):
//  - ONE balance for everything (searches, enrichments, upgrades). We mirror
//    Clay's mechanics quality, NOT its two-balance split.
//  - Rollover: subscription credits roll over up to 1 month's worth.
//  - Top-up credits do not expire. The sign-up grant (150 credits) is
//    valid for 30 days; any unused part is then removed by a "Sign-up
//    grant expired" ledger entry so the balance still explains itself.
//  - No charge when a lookup/enrichment returns no result; cached repeats
//    are charged the action's cached price and tagged CACHE. Exception:
//    Write with AI (ai_write) is free by owner decision (1 Dec 2026) —
//    it never charges, fresh or cached, and has no cached price tier.
//  - The balance can never go negative: charges are pre-checked per row and
//    applyCredits (lib/credits.ts) refuses a negative balance.
// Low-balance warning (AUD-185): "low" means the workspace is nearly out
// of credits relative to what its plan grants each month — under 10% of
// the monthly grant, with a floor of 10 credits so a balance with no
// meaningful grant still warns before it hits zero. The old rule (below
// the 2,250-credit cost of one booked call) labelled every free account
// "Low balance" from minute one: the full 150-credit signup grant is
// below 2,250, so the warning cried wolf permanently and meant nothing.
// A full grant is never low (150 >= 15); a drained balance still is.
export function lowBalanceThreshold(monthlyGrant: number): number {
  return Math.max(10, Math.round(monthlyGrant * 0.1));
}
export function isLowBalance(balance: number, monthlyGrant: number): boolean {
  return balance < lowBalanceThreshold(monthlyGrant);
}

// Format a credit amount for display: round to 2 decimals (kills float
// dust like 0.30000000000000004), trim trailing zeros (0.1 not 0.10, 2.5
// not 2.50), and group thousands for whole numbers (1,000 / 2,250).
export function fmtCredits(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return rounded.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

// Singular/plural for credit amounts (AUD-086, AUD-157): "1 credit", never "1 credits".
export function creditWord(n: number): string {
  return n === 1 ? "credit" : "credits";
}

// ---- Top-up packs (one-time credit purchases) ----
// The pack denominations sold on the pricing page and the in-app top-up
// card. USD is DERIVED, never stored separately: credits × CREDIT_USD
// (1,000 = $100, 5,000 = $500, 10,000 = $1,000). Stripe price lookup keys
// live in lib/stripe.ts and are built from the credit amount.
export interface TopupPack {
  credits: number;
  usd: number;
  // Card display fields - the ONE source for every pack card surface
  // (pricing page packs, Usage top-up row). Icons are a related trio in
  // the plan-icon family: short coin stack, taller stack, tallest stack
  // with strata ingots.
  benefitLine: string;
  icon: string;
}

const TOPUP_PACK_DISPLAY: Record<number, { benefitLine: string; icon: string }> = {
  1000: { benefitLine: "For a first paid run over a real list.", icon: "/art/icon-pack-1000.webp" },
  5000: { benefitLine: "For weekly table building across a team.", icon: "/art/icon-pack-5000.webp" },
  10000: { benefitLine: "For high-volume searches and upgrades.", icon: "/art/icon-pack-10000.webp" },
};

export const TOPUP_PACKS: TopupPack[] = [1000, 5000, 10000].map((credits) => ({
  credits,
  usd: Math.round(credits * CREDIT_USD * 100) / 100,
  ...TOPUP_PACK_DISPLAY[credits],
}));

// Same three facts for every pack, all stated on the pricing page:
// top-up credits do not expire (FAQ), upgrade orders are paid from
// top-up credits (plan-comparison fence line + FAQ), and packs are
// one-off for any workspace (pricing packs section intro).
export const TOPUP_PACK_FEATURES = [
  "Credits never expire",
  "Also pays for booked calls and held meetings",
  "No subscription needed",
];

// Shared card tokens for the top-up pack band (sampled from Clay).
export const PACK_BAND = "bg-[#035D44]";
export const PACK_BAND_HEX = "#035D44";
export const PACK_TILE = "bg-[#9CE5AA]";

export function topupPack(credits: number): TopupPack | undefined {
  return TOPUP_PACKS.find((p) => p.credits === credits);
}
