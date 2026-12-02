// ---- Outcome routing (hub-input Slice 3 — the AUD-160 match) ----
//
// The data-action chains (lib/router/chains.ts + the ActionChain
// table) cover find/verify/enrich only. Outcome orders (booked
// discovery call / held meeting) were placed with NO vendor match at
// all until this module — the placement Job carried the placeholder
// "Supplier (manual fulfilment)" and no vendor was recorded on the
// order. This module is the match the hub-input brief §4.1 specifies:
// it runs server-side when a booking is prepared and again when it is
// placed, over the workspace's standardized inputs (lib/standard-
// inputs.ts), and its result — the routed vendor's key — is recorded
// on the order snapshot (owner-side only; the customer never sees a
// vendor's name, brief §4.1 step 2).
//
// The candidate rule is AUD-160 (vendor-input-fit-20261130/report.md
// §3.1), applied to the tracked-vendor registry (lib/vendor-
// tracking.ts — research data with source + date, never invented):
//
//   a vendor is a candidate for (action, geography) only when ALL of
//   these hold:
//   1. Documented required-input set. A vendor with NO documented set
//      is not routable, never "requires nothing" (brief §3.4) — this
//      is what keeps ProspectOut out: it publishes no intake.
//   2. Priced, with a fresh fixed rate. A numeric tracked price for
//      the action must exist (Trynetix and Outboundwell publish none
//      → not routable, FIT §3.1) and be fresh: a price whose source
//      is more than 90 days old is not routable until re-verified
//      (FIT §3.3 rule 3). Teaser rows are not unit costs: a $0 /
//      "trial" row (e.g. Archangel's first-3-free) never prices a
//      program. A non-USD row counts only at the USD equivalent its
//      own source states — no FX rate is invented here.
//   3. Terms complete: the billing trigger is tracked. ConnectLead's
//      trigger is untracked (its own pages conflict) → not a
//      candidate today, exactly as FIT §3.1 rules.
//   4. Market matches the geography: every region the customer's
//      saved locations name must be inside the vendor's confirmed
//      coverage. A region a source names as UNCONFIRMED is not
//      coverage (Vivin's UK delivery is unconfirmed → Vivin is not a
//      candidate for UK bookings). Requirements are never silently
//      dropped to force a match (FIT §3.3 edge 1). No saved locations
//      yet = no geography stated, so the market test excludes nobody
//      — locations is itself gap-filled when the routed vendor
//      requires it, and the dialog re-runs this match when a
//      targeting field is edited (brief §4.1 step 3).
//   5. Not ruled out by a named research determination (below).
//
//   Route = cheapest unit cost; ties break on the fresher price
//   source, then the vendor name (deterministic). FIT §3.1's fuller
//   cost model (amortised fixed fees, dispute-window bridge) feeds
//   the DYNAMIC quote, which is not enacted — the customer price
//   stays the decided flat price (brief §4.5) — and no candidate
//   today carries fixed fees that would change the order, so the
//   tracked unit price is the routing cost.
//
// Requirements satisfiability is deliberately NOT a candidate test:
// every registry field is askable in the booking dialog, so a vendor
// is excluded only by things the dialog cannot fix (brief §4.1
// step 4). What the chosen vendor still needs is missingForVendor's
// answer, computed by the caller.

import { TRACKED_VENDORS, type TrackedVendor, type TrackedPrice } from "../vendor-tracking";
import type { StandardInputs } from "../standard-inputs";

export type OutcomeAction = "call" | "meeting";

// Named research determinations that override the mechanical tests.
// Each entry is a vendor the sources rule out for a reason the
// tracked fields cannot express mechanically; the citation is the
// authority, and the entry dies when the source position changes.
const NOT_ROUTABLE: Record<string, string> = {
  // No fixed written rate for our segment exists (its published price
  // is a band floor; the segment-risk case prices it far higher) —
  // hub-input brief §6 Q7, applying the FIT §2.8 price-book guard.
  // The set ships in the registry; the vendor stays out of the pool.
  "ScaliQ": "no fixed written rate for our segment (hub-input brief §6 Q7)",
};

// ---- Geography: saved location strings → coverage regions ----
//
// Locations are free text ("United Kingdom", "North West", "Texas").
// A location maps to a region when it names the country, a part of
// it, or a well-known city/region of it. A location that maps to no
// region is ignored by the market test — it excludes nobody, the
// same as stating no geography (the honest reading: we cannot prove
// a mismatch from a string we cannot place).
const REGION_HINTS: Array<[string, RegExp]> = [
  ["UK", /\b(uk|united kingdom|great britain|britain|england|scotland|wales|northern ireland|london|north west|north-west|north east|west midlands|east midlands|midlands|yorkshire|manchester|birmingham|liverpool|leeds|sheffield|newcastle|bristol|glasgow|edinburgh|cardiff|belfast|leicester|nottingham|coventry)\b/i],
  ["US", /\b(us|usa|u\.s\.a?\.|united states|america|american|new york|california|texas|florida|illinois|washington|massachusetts|colorado|arizona|georgia|ohio|virginia|north carolina|south carolina|tennessee|seattle|austin|denver|chicago|boston|atlanta|dallas|houston|phoenix|portland|los angeles|san francisco|miami)\b/i],
  ["CA", /\b(canada|canadian|toronto|vancouver|ontario|quebec|québec|montreal|alberta|calgary)\b/i],
  ["EU", /\b(eu|europe|european|emea|germany|france|netherlands|holland|spain|italy|belgium|ireland|poland|portugal|sweden|norway|denmark|finland|austria|switzerland|amsterdam|berlin|paris|madrid|munich|hamburg)\b/i],
  ["AU", /\b(australia|australian|sydney|melbourne|brisbane|perth|new zealand|auckland)\b/i],
];

export function regionsForText(text: string): string[] {
  const out: string[] = [];
  for (const [region, re] of REGION_HINTS) {
    if (re.test(text) && !out.includes(region)) out.push(region);
  }
  return out;
}

export function regionsForLocations(locations: unknown): string[] {
  if (!Array.isArray(locations)) return [];
  const out: string[] = [];
  for (const loc of locations) {
    if (typeof loc !== "string") continue;
    for (const region of regionsForText(loc)) {
      if (!out.includes(region)) out.push(region);
    }
  }
  return out;
}

// ---- Vendor markets: the tracked free-text → coverage ----

export interface VendorMarkets {
  // True when the vendor publishes no geographic restriction (or no
  // market statement is tracked at all): it matches any region its
  // unconfirmed set does not name.
  unrestricted: boolean;
  confirmed: Set<string>;
  unconfirmed: Set<string>;
}

export function parseVendorMarkets(markets: string | undefined): VendorMarkets {
  const text = (markets ?? "").trim();
  const confirmed = new Set<string>();
  const unconfirmed = new Set<string>();
  if (!text) return { unrestricted: true, confirmed, unconfirmed };
  const unrestricted = /no geographic restriction/i.test(text);
  // A region is unconfirmed when the words around its mention say so
  // ("UK delivery unconfirmed", "UK rate not confirmed"). The check
  // runs over the clause that follows the mention, up to the next
  // region mention or the end of the string. A weaker research note
  // that a region is "not explicitly published" under a blanket
  // no-restriction statement (Revenue Inbox / US) does NOT exclude:
  // the vendor's own published position is that it has no geographic
  // restriction.
  const mentions: Array<{ region: string; at: number }> = [];
  for (const [region, re] of REGION_HINTS) {
    const m = re.exec(text);
    if (m) mentions.push({ region, at: m.index });
  }
  mentions.sort((a, b) => a.at - b.at);
  mentions.forEach((mention, i) => {
    const end = i + 1 < mentions.length ? mentions[i + 1].at : text.length;
    const clause = text.slice(mention.at, end);
    if (/unconfirmed|not confirmed/i.test(clause)) unconfirmed.add(mention.region);
    else confirmed.add(mention.region);
  });
  return { unrestricted, confirmed, unconfirmed };
}

function marketMatches(markets: VendorMarkets, regions: string[]): boolean {
  if (regions.length === 0) return true;
  if (markets.unrestricted) return regions.every((r) => !markets.unconfirmed.has(r));
  return regions.every((r) => markets.confirmed.has(r) && !markets.unconfirmed.has(r));
}

// ---- Prices ----

const PRICE_FRESH_DAYS = 90; // FIT §3.3 rule 3: stale > 90 days is not routable.

function isTeaserRow(p: TrackedPrice): boolean {
  // A free-trial row is an allowance, not the program's unit cost.
  return p.price === 0 || /\btrial\b/i.test(p.service);
}

function freshPriceRows(vendor: TrackedVendor, action: OutcomeAction, now: Date): TrackedPrice[] {
  const cutoff = now.getTime() - PRICE_FRESH_DAYS * 24 * 60 * 60 * 1000;
  return vendor.prices.filter((p) => {
    if (p.actionKey !== action || p.price === null || isTeaserRow(p)) return false;
    if ((p.currency ?? "USD") !== "USD" && p.usdEquivalent === undefined) return false; // no invented FX
    const t = Date.parse(p.sourceDate);
    return !Number.isNaN(t) && t >= cutoff; // an undatable price cannot be verified fresh
  });
}

function unitCostUsd(p: TrackedPrice): number {
  return (p.currency ?? "USD") === "USD" ? (p.price as number) : (p.usdEquivalent as number);
}

// ---- The match ----

export interface OutcomeMatch {
  vendor: TrackedVendor;
  unitCostUsd: number;
  priceSourceDate: string;
}

// Returns the routed vendor for (action, saved inputs), or null when
// no vendor can take the booking — the caller renders that plainly
// ("No booking partner covers <geography> yet"), never a forced
// match. `vendors`/`now` are injectable for the harness; production
// callers take the tracked registry and the real clock.
export function matchOutcomeVendor(
  action: OutcomeAction,
  inputs: StandardInputs,
  opts?: { vendors?: TrackedVendor[]; now?: Date },
): OutcomeMatch | null {
  const vendors = opts?.vendors ?? TRACKED_VENDORS;
  const now = opts?.now ?? new Date();
  const regions = regionsForLocations(inputs.fields.locations?.value);

  const candidates: OutcomeMatch[] = [];
  for (const vendor of vendors) {
    if (vendor.kind !== "outcome") continue;
    if (!vendor.requiredInputs || vendor.requiredInputs.length === 0) continue; // (1) documented set
    if (NOT_ROUTABLE[vendor.vendor]) continue; // (5) named determination
    if (!vendor.billingTrigger || !vendor.billingTrigger.trim()) continue; // (3) terms complete
    const rows = freshPriceRows(vendor, action, now);
    if (rows.length === 0) continue; // (2) priced + fresh
    if (!marketMatches(parseVendorMarkets(vendor.markets), regions)) continue; // (4) market
    let best = rows[0];
    for (const row of rows) if (unitCostUsd(row) < unitCostUsd(best)) best = row;
    candidates.push({ vendor, unitCostUsd: unitCostUsd(best), priceSourceDate: best.sourceDate });
  }
  candidates.sort((a, b) =>
    a.unitCostUsd - b.unitCostUsd
    || Date.parse(b.priceSourceDate) - Date.parse(a.priceSourceDate) // fresher source first
    || a.vendor.vendor.localeCompare(b.vendor.vendor),
  );
  return candidates[0] ?? null;
}
