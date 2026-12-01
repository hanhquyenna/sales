import { prisma } from "./prisma";
import { ACTIONS, UPGRADES, CREDIT_USD, type ActionKey } from "./pricing";
import { SWEEP_VENDORS } from "./vendor-tracking-sweep";

// ---- Admin vendor TRACKING seed (read-only reference data). ----
// Every price below is copied from a research file on disk and carries its
// source + source date; the admin view displays both and flags stale rows.
// Prices are NEVER edited in admin — refresh the research, then update the
// seed here. A price that does not exist on disk is seeded as null
// ("not tracked") rather than invented.
//
// Sources:
//  - credit-price-book.csv (platform-plan, 29 Nov 2026)
//  - api_mcp_sweep.csv (api-mcp-sweep-20261128, 28 Nov 2026)
//  - licence-gap-closure.md (free-tier-sweep-20261129, 29 Nov 2026)
//  - first-outreach-drafts.md (supplier-outreach, 29 Nov 2026)
//  - us-base-cost.md (us-market-pass-20261128, 28 Nov 2026)
//  - sync-design.md (vendor-input-verification-20261129, 29 Nov 2026)

export interface TrackedPrice {
  actionKey: string; // ActionKey | "call" | "meeting" | "" (non-action service)
  service: string;
  price: number | null;
  currency?: string; // default USD
  // USD equivalent stated in a research source for the SAME service (used
  // only for the credits view when the tracked price is not in USD; never
  // an invented FX rate — the source is named in priceNote).
  usdEquivalent?: number;
  priceNote?: string;
  pricingModel: string;
  source: string;
  sourceDate: string; // ISO date
}

export interface TrackedVendor {
  vendor: string;
  kind: "data" | "outcome";
  sells: string;
  markets?: string;
  resale: string;
  guaranteeTerms?: string;
  // Free / trial capacity the vendor states publicly (e.g. "Free tier:
  // 100 credits/mo", "First meeting free") — the Admin Vendors rotation
  // console reads this to show free capacity at a glance. Sourced-only,
  // copied from a research file like every other field here; unset when
  // no source states an allowance (a stated "no free credits" is recorded
  // as such — it is information the rotation needs, not a gap).
  freeAllowance?: string;
  pipelineStatus: "researched" | "contacted" | "replied" | "connected";
  websiteUrl?: string;
  pricingUrl?: string;
  docsUrl?: string;
  dashboardUrl?: string;
  notes?: string;
  // Payment terms — same rule as prices: copied from a research file with
  // a source + date (termsSource/termsDate); a field with nothing on disk
  // stays unset and renders as "Not tracked", never invented.
  billingTrigger?: string; // when the charge lands (at held / at booked / per result…)
  paymentTiming?: string; // prepay / postpay / net days
  fixedFees?: string; // setup / infrastructure / seat fees
  minimumCommitment?: string;
  contactEmail?: string; // order contact, from the outreach files
  intakeMethod?: string; // how a brief / order reaches the vendor
  paymentShort?: string; // one-line payment summary shown in the list view
  termsSource?: string;
  termsDate?: string; // ISO date
  // Connection — how an order reaches the vendor and which account/email
  // it goes to. Same rule as payment terms: copied from a research file
  // with a source + date (connectionSource/connectionDate); a field with
  // nothing on disk stays unset and renders as "Not tracked", never
  // invented. The connection STATUS (Connected / Manual / Not configured)
  // and the key status are COMPUTED at render time from these fields plus
  // the stored Connections rows: "Has key" only when a Connection row is
  // stored for the vendor; Manual only for email/brief ordering with no API.
  connectionMethod?: string; // "API key" | "email order" | "manual" | "" (not tracked)
  connectionAccount?: string; // account / order email used, or its status ("No account yet")
  connectionSource?: string;
  connectionDate?: string; // ISO date
  // Required inputs — the standardized field keys (lib/standard-inputs.ts)
  // a booking must carry before it may route to this vendor. Same rule as
  // prices and terms: copied from a research file with a source + date
  // (requiredInputsSource/requiredInputsDate); a vendor with NO documented
  // set leaves this UNSET, which the router reads as "inputs unknown —
  // not routable yet", never as "requires nothing" (absent ≠ empty).
  requiredInputs?: string[];
  requiredInputsPartial?: boolean; // the source's itemised list is incomplete — do not treat the set as complete
  requiredInputsNote?: string; // intake facts that are not themselves Hub fields (approvals, delivery switches, defaults)
  requiredInputsSource?: string;
  requiredInputsDate?: string; // ISO date
  prices: TrackedPrice[];
}

const SWEEP = "api_mcp_sweep.csv (28 Nov 2026)";
const BOOK = "credit-price-book.csv (29 Nov 2026)";
const LICENCE = "licence-gap-closure.md (29 Nov 2026)";
const FIT = "vendor-input-fit-20261130/report.md (sources captured 29 Nov 2026)";
const INPUTS = "vendor-inputs-table-20261201.md §2 (supplier pages re-read 2026-11-29)";
const FIELDS = "needed_data_fields.csv (29 Nov 2026)";
const OUTREACH = "first-outreach-drafts.md (29 Nov 2026)";
const D28 = "2026-11-28";
const D29 = "2026-11-29";

const SEED_VENDORS: TrackedVendor[] = [
  // ---------------- Data vendors ----------------
  {
    vendor: "Icypeas", kind: "data",
    sells: "Email finder, email verifier, people/company search, phone finder",
    resale: "Allowed — terms expressly grant the right to resell output, including inside our own products",
    guaranteeTerms: "Finder charges only when an email is found; trial 50 credits (one-time)",
    freeAllowance: "Trial 50 credits (one-time)",
    pipelineStatus: "researched",
    websiteUrl: "https://icypeas.com",
    docsUrl: "https://api-doc.icypeas.com/getting-started/",
    notes: "Our primary find-email route (waterfall #1). No account yet — signup rejects Gmail; needs the beeblast.co mailbox.",
    billingTrigger: "Per found result, charged at find — a miss is free (search: per result returned)",
    paymentTiming: "Prepay — credits are bought on a plan before use",
    fixedFees: "Basic plan $19/mo incl. 1,000 credits; larger plans lower the per-credit price",
    intakeMethod: "API — the table rows are the input (first + last name + company domain or company name)",
    paymentShort: "Per found · prepaid credits",
    connectionMethod: "API key",
    connectionAccount: "No account yet",
    connectionSource: `${FIT} + ${SWEEP}`,
    connectionDate: D29,
    termsSource: `${FIT} + ${SWEEP}`, termsDate: D29,
    prices: [
      { actionKey: "find_email", service: "Find work email", price: 0.019, pricingModel: "per result", priceNote: "1 credit per found email; Basic $19/mo = 1,000 credits ($0.019/credit); miss free", source: `${SWEEP} + ${BOOK}`, sourceDate: D28 },
      { actionKey: "find_company", service: "Find company (search)", price: 0.0004, pricingModel: "per result", priceNote: "People/Company Search 0.02 credit per result at $0.019/credit", source: SWEEP, sourceDate: D28 },
      { actionKey: "find_people", service: "Find people (search)", price: 0.0004, pricingModel: "per result", priceNote: "People/Company Search 0.02 credit per result at $0.019/credit", source: SWEEP, sourceDate: D28 },
      { actionKey: "verify_email", service: "Verify email", price: 0.0019, pricingModel: "per call", priceNote: "Verifier 0.1 credit per address at $0.019/credit", source: SWEEP, sourceDate: D28 },
      { actionKey: "find_mobile", service: "Find mobile number", price: null, pricingModel: "per result", priceNote: "Phone Finder is 50 credits (≈$0.95 by third-party summary), but the official page read 'coming soon — no price' when verified 29 Nov 2026 — unconfirmed", source: BOOK, sourceDate: D29 },
    ],
  },
  {
    vendor: "Enrow", kind: "data",
    sells: "Email finder, email verifier, phone finder",
    resale: "Banned (standard/free) — resell/sub-licence only under a broker-type arrangement expressly authorised in writing by Enrow",
    guaranteeTerms: "Finder miss free (low-success exception: terms cl. 8.6 — below 12% success over 10,000+ searches in 7 days, no-result searches cost 0.25 credits until the rate recovers)",
    freeAllowance: "Free plan 50 credits (no API key on the free plan)",
    pipelineStatus: "researched",
    websiteUrl: "https://enrow.io",
    docsUrl: "https://docs.enrow.io/api-overview",
    notes: "Price-book backup for find email (behind Icypeas; named alongside Findymail). Resale banned on standard terms like Findymail/Prospeo — not routable until a broker-type arrangement is authorised in writing. API key only on paid plans; free plan 50 credits, no API key.",
    billingTrigger: "Per found result, charged at find — a miss is free (subject to the cl. 8.6 low-success exception)",
    paymentTiming: "Prepay — monthly plan credits; pay-as-you-go packs never expire",
    fixedFees: "Start $17/mo incl. 1,000 credits; Pro $87/mo 10,000; Scale $397/mo 50,000",
    intakeMethod: "API — fullname + company domain or company name, or a LinkedIn profile URL (single only)",
    paymentShort: "Per found · prepaid credits",
    connectionMethod: "API key",
    connectionAccount: "No account yet",
    connectionSource: `${SWEEP} + data-vendors-part2-leadmagic-enrow-hunter.md (29 Nov 2026)`,
    connectionDate: D29,
    termsSource: `${SWEEP} + ${LICENCE} + data-vendors-part2-leadmagic-enrow-hunter.md (29 Nov 2026)`, termsDate: D29,
    prices: [
      { actionKey: "find_email", service: "Find work email", price: 0.017, pricingModel: "per result", priceNote: "1 credit per email found (miss free); Start $17/mo = 1,000 credits ($0.017/credit); Pro $0.0087, Scale $0.0079", source: `${SWEEP} + data-vendors-part2-leadmagic-enrow-hunter.md (29 Nov 2026)`, sourceDate: D28 },
      { actionKey: "verify_email", service: "Verify email", price: 0.00425, pricingModel: "per call", priceNote: "Verifier 0.25 credits per check at $0.017/credit", source: `${SWEEP} + data-vendors-part2-leadmagic-enrow-hunter.md (29 Nov 2026)`, sourceDate: D28 },
      { actionKey: "find_mobile", service: "Find mobile number", price: 0.68, pricingModel: "per result", priceNote: "Phone Finder 40 credits per number found at $0.017/credit (legacy plans 50 credits)", source: `${SWEEP} + data-vendors-part2-leadmagic-enrow-hunter.md (29 Nov 2026)`, sourceDate: D28 },
    ],
  },
  {
    vendor: "Findymail", kind: "data",
    sells: "Email finder, email verifier, phone finder",
    resale: "Banned on standard terms — internal use only; resale only under a separate API Use Agreement",
    guaranteeTerms: "Finder miss free; found emails are already verified",
    pipelineStatus: "researched",
    docsUrl: "https://app.findymail.com/docs",
    dashboardUrl: "https://app.findymail.com",
    notes: "Removed from the find_email waterfall 30 Nov 2026 (AUD-168) — resale is banned on standard terms; replaced by LeadMagic as waterfall #2. Re-add only once the API Use Agreement is on file.",
    billingTrigger: "Per found email (1 finder credit, miss free); the verifier charges per attempt, any result",
    paymentTiming: "Prepay — plan credits",
    fixedFees: "Basic $49/mo incl. 1,000 finder credits + 1,000 verifier credits",
    intakeMethod: "API — full name + domain, or LinkedIn URL",
    paymentShort: "Per found · prepaid plan",
    connectionMethod: "API key",
    connectionSource: `${FIT} + ${SWEEP}`,
    connectionDate: D29,
    termsSource: `${FIT} + ${SWEEP}`, termsDate: D29,
    prices: [
      { actionKey: "find_email", service: "Find work email", price: 0.049, pricingModel: "per result", priceNote: "1 finder credit per email found (miss free); Basic $49/mo incl. 1,000 finder credits", source: SWEEP, sourceDate: D28 },
      { actionKey: "verify_email", service: "Verify email", price: 0.049, pricingModel: "per call", priceNote: "1 verifier credit per attempt, any result; Basic plan incl. 1,000 verifier credits", source: SWEEP, sourceDate: D28 },
    ],
  },
  {
    vendor: "MillionVerifier", kind: "data",
    sells: "Email verification",
    resale: "Allowed — terms §2 expressly permits verifying third-party addresses and delivering results to clients",
    guaranteeTerms: "One-off packs never expire; catch-all/unknown via API may not be deducted (discretionary)",
    pipelineStatus: "connected",
    websiteUrl: "https://millionverifier.com",
    docsUrl: "https://developer.millionverifier.com",
    notes: "Our verify route. Account exists with 0 credits — first pack purchase needs owner approval.",
    billingTrigger: "Per verification call",
    paymentTiming: "Prepay — one-off credit packs, never expire (10,000-credit pack $39)",
    fixedFees: "None — packs only, no subscription",
    intakeMethod: "API or file upload — the email address is the only input",
    paymentShort: "Per check · prepaid packs",
    connectionMethod: "API key",
    connectionAccount: "Account exists",
    connectionSource: `${FIT} + ${SWEEP}`,
    connectionDate: D29,
    termsSource: `${FIT} + ${SWEEP}`, termsDate: D29,
    prices: [
      { actionKey: "verify_email", service: "Verify email", price: 0.0039, pricingModel: "per call", priceNote: "10,000-credit pack $39 (in-account EUR table: 10K = €35). 100,000 pack drops to $0.00149/email", source: `${SWEEP} + ${BOOK}`, sourceDate: D28 },
    ],
  },
  {
    vendor: "People Data Labs", kind: "data",
    sells: "Person + company enrichment, search",
    resale: "Allowed — display route only: data may be shown to our end users inside our platform; no raw resale or dataset export",
    guaranteeTerms: "Charged per successful match only (404 free)",
    freeAllowance: "Free tier: 100 credits/mo (contact fields obfuscated)",
    pipelineStatus: "researched",
    websiteUrl: "https://peopledatalabs.com",
    docsUrl: "https://docs.peopledatalabs.com",
    notes: "Our enrich route. Free tier: 100 credits/mo, contact fields obfuscated.",
    billingTrigger: "Per successful match — no match (404) is free",
    paymentTiming: "Prepay — monthly subscription credits",
    fixedFees: "Person Pro from $98/mo (350 credits); Company Pro $100/mo (1,000 records)",
    intakeMethod: "API — identity set: name + company/domain, LinkedIn URL, or email",
    paymentShort: "Per match · subscription",
    connectionMethod: "API key",
    connectionSource: `${FIT} + ${SWEEP}`,
    connectionDate: D29,
    termsSource: `${FIT} + ${SWEEP}`, termsDate: D29,
    prices: [
      { actionKey: "enrich_person", service: "Enrich person", price: 0.28, pricingModel: "per result", priceNote: "Person Pro entry $98/mo = 350 credits ($0.28/credit), 1 credit per successful match", source: SWEEP, sourceDate: D28 },
      { actionKey: "enrich_company", service: "Enrich company", price: 0.10, pricingModel: "per result", priceNote: "Company Pro $100/mo = 1,000 records ($0.10/credit)", source: SWEEP, sourceDate: D28 },
    ],
  },
  {
    vendor: "Prospeo", kind: "data",
    sells: "People/company search, enrichment",
    resale: "Banned — terms prohibit reselling or redistributing output, or building a competing database",
    guaranteeTerms: "—",
    pipelineStatus: "connected",
    websiteUrl: "https://prospeo.io",
    docsUrl: "https://prospeo.io/api-docs",
    notes: "Account exists (Free, 100 credits/mo) — internal testing only while the resale ban stands. Named as a find source in our pricing copy; routing must read the licence flag.",
    freeAllowance: "Free tier: 100 credits/mo",
    billingTrigger: "Per search page (up to 25 results) / per enriched record",
    paymentTiming: "Prepay — monthly plan credits (Free tier: 100 credits/mo)",
    intakeMethod: "API / web app — search filters build the request",
    paymentShort: "Per result · plan credits",
    connectionMethod: "API key",
    connectionAccount: "Account exists",
    connectionSource: SWEEP,
    connectionDate: D29,
    termsSource: SWEEP, termsDate: D29,
    prices: [
      { actionKey: "find_company", service: "Find company (search)", price: 0.0007, pricingModel: "per result", priceNote: "Search 1 credit per page of up to 25 results at $0.0184/credit", source: SWEEP, sourceDate: D28 },
      { actionKey: "find_people", service: "Find people (search)", price: 0.0007, pricingModel: "per result", priceNote: "Search 1 credit per page of up to 25 results at $0.0184/credit", source: SWEEP, sourceDate: D28 },
      { actionKey: "enrich_person", service: "Enrich person", price: 0.0184, pricingModel: "per result", priceNote: "Enrich Person verified email 1 credit at $0.0184/credit — internal use only (resale banned)", source: SWEEP, sourceDate: D28 },
    ],
  },
  {
    vendor: "Companies House", kind: "data",
    sells: "UK company register data (official API)",
    resale: "Allowed — Open Government Licence v3.0",
    guaranteeTerms: "Free; rate limit 600 requests per 5 minutes per API key",
    freeAllowance: "Fully free — no per-call price (Open Government Licence v3.0)",
    pipelineStatus: "connected",
    websiteUrl: "https://find-and-update.company-information.service.gov.uk",
    docsUrl: "https://developer.company-information.service.gov.uk",
    notes: "Free UK base data. Named in our enrich-company copy but not yet in the waterfall — cheapest-match routing puts it first for UK companies.",
    billingTrigger: "Free — no charge",
    paymentTiming: "Free under the Open Government Licence v3.0",
    fixedFees: "None",
    intakeMethod: "API — company name or company number",
    paymentShort: "Free",
    connectionMethod: "API key",
    connectionSource: SWEEP,
    connectionDate: D29,
    termsSource: SWEEP, termsDate: D29,
    prices: [
      { actionKey: "find_company", service: "Find company (UK register)", price: 0, pricingModel: "free", priceNote: "Official register API — no per-call price", source: SWEEP, sourceDate: D28 },
      { actionKey: "enrich_company", service: "Enrich company (UK register)", price: 0, pricingModel: "free", priceNote: "Official register API — no per-call price", source: SWEEP, sourceDate: D28 },
    ],
  },
  {
    vendor: "Reoon", kind: "data",
    sells: "Email verification",
    resale: "Allowed — conditional: verification may be an add-on feature of a different product; the product's main purpose must not be verification",
    guaranteeTerms: "Unknown results refunded; free tier up to 600 verifications/month",
    freeAllowance: "Free tier up to 600 verifications/month",
    pipelineStatus: "researched",
    websiteUrl: "https://emailverifier.reoon.com",
    docsUrl: "https://emailverifier.reoon.com",
    notes: "Licence-clean recurring verify pool — covers the free-sample engine alongside Companies House + Icypeas trial.",
    billingTrigger: "Per verification — unknown results are refunded",
    paymentTiming: "Prepay — instant packs ($11.90 / 10,000) or daily plans from $9/mo",
    intakeMethod: "API — the email address",
    paymentShort: "Per check · prepaid packs",
    connectionMethod: "API key",
    connectionSource: `${FIT} + ${SWEEP} + ${LICENCE}`,
    connectionDate: D29,
    termsSource: `${FIT} + ${SWEEP} + ${LICENCE}`, termsDate: D29,
    prices: [
      { actionKey: "verify_email", service: "Verify email", price: 0.00119, pricingModel: "per call", priceNote: "Instant pack $11.90 / 10,000 verifications; daily plans from $9/mo", source: `${SWEEP} + ${LICENCE}`, sourceDate: D29 },
    ],
  },
  {
    vendor: "LeadMagic", kind: "data",
    sells: "Email finder, email validation, mobile finder",
    resale: "Allowed — §7.3 expressly allows reselling outputs on self-serve plans (cleanest paid licence found)",
    guaranteeTerms: "Charged per valid result; no free credits (official FAQ)",
    freeAllowance: "No free credits (official FAQ)",
    pipelineStatus: "researched",
    websiteUrl: "https://leadmagic.io",
    docsUrl: "https://leadmagic.io/docs/v1/introduction",
    notes: "Cheapest resale-clean find-email and the only priced resale-clean mobile route. No account yet (signup needs a business email + phone).",
    billingTrigger: "Per valid result only",
    paymentTiming: "Prepay — pay-as-you-go credits from $0.0071",
    intakeMethod: "API — LinkedIn profile URL, or name + domain",
    paymentShort: "Per valid result · prepaid credits",
    connectionMethod: "API key",
    connectionAccount: "No account yet",
    connectionSource: `${FIT} + ${SWEEP}`,
    connectionDate: D29,
    termsSource: `${FIT} + ${SWEEP}`, termsDate: D29,
    prices: [
      { actionKey: "find_email", service: "Find work email", price: 0.0071, pricingModel: "per result", priceNote: "Email Finder 1 credit per valid email; credits from $0.0071", source: SWEEP, sourceDate: D28 },
      { actionKey: "verify_email", service: "Verify email", price: 0.0018, pricingModel: "per call", priceNote: "Email Validation 0.25 credits per conclusive result at $0.0071/credit (≈$0.0018)", source: SWEEP, sourceDate: D28 },
      { actionKey: "find_mobile", service: "Find mobile number", price: 0.0355, pricingModel: "per result", priceNote: "Mobile Finder 5 credits per valid mobile at $0.0071/credit (up to $0.099 on other plans)", source: SWEEP, sourceDate: D28 },
    ],
  },
  {
    vendor: "Coresignal", kind: "data",
    sells: "Company + employee search and enrichment (API-first)",
    resale: "Not stated on disk — not confirmed",
    guaranteeTerms: "Search returns IDs only and is free; collect/enrich is charged per record",
    pipelineStatus: "researched",
    websiteUrl: "https://coresignal.com",
    pricingUrl: "https://coresignal.com/pricing/",
    docsUrl: "https://mcp.coresignal.com/mcp/v2",
    notes: "Router fallback for find/enrich (after People Data Labs). No account yet. REST request/response shape is NOT in the research files — the router adapter is a test double until the shape is verified (router-core, 30 Nov 2026).",
    billingTrigger: "Per record collected/enriched; search (IDs only) free",
    paymentTiming: "Prepay — API plan credits (Mini $49/mo = 2,500 credits)",
    fixedFees: "Mini plan $49/mo incl. 2,500 credits ($0.0196/credit); larger plans lower the per-credit price",
    intakeMethod: "API — company/employee identifiers or search filters",
    paymentShort: "Per record · prepaid plan credits",
    connectionMethod: "API key",
    connectionAccount: "No account yet",
    connectionSource: SWEEP,
    connectionDate: D29,
    termsSource: SWEEP, termsDate: D28,
    prices: [
      { actionKey: "find_company", service: "Find company (search + collect)", price: 0.392, pricingModel: "per result", priceNote: "Full company record 20 credits at $0.0196/credit (Mini $49/mo = 2,500 credits); ID-only search is free", source: SWEEP, sourceDate: D28 },
      { actionKey: "find_people", service: "Find people (search + collect)", price: 0.392, pricingModel: "per result", priceNote: "Full employee record 20 credits at $0.0196/credit (Mini $49/mo = 2,500 credits); ID-only search is free", source: SWEEP, sourceDate: D28 },
      { actionKey: "enrich_person", service: "Enrich person", price: 0.392, pricingModel: "per result", priceNote: "Full employee record 20 credits at $0.0196/credit", source: SWEEP, sourceDate: D28 },
      { actionKey: "enrich_company", service: "Enrich company", price: 0.392, pricingModel: "per result", priceNote: "Full company record 20 credits at $0.0196/credit", source: SWEEP, sourceDate: D28 },
    ],
  },
  // ---------------- Outcome suppliers ----------------
  {
    vendor: "Vivin", kind: "outcome",
    sells: "Pay-per-appointment / pay-per-lead / pay-per-close programs (white-label partner)",
    markets: "Canada | US — UK delivery unconfirmed (asked 29 Nov 2026)",
    resale: "Allowed — published white-label partner terms",
    guaranteeTerms: "5-business-day dispute window; replacement, not refund; 4-gate qualification (Fit / Authority / Need / Timing); signed per-program profile",
    pipelineStatus: "contacted",
    websiteUrl: "https://vivinsales.ca",
    pricingUrl: "https://vivinsales.ca/pay-per-appointment/",
    notes: "The only Tier A supplier in the 165-name map. Emailed 29 Nov 2026 (contact@vivinsales.ca): UK delivery + a fixed rate inside the band. No reply on disk.",
    billingTrigger: "At held — per attended meeting (5-business-day dispute window; replacement, not refund)",
    fixedFees: "$497/mo infrastructure on pay-per-close programs only; none stated for appointment programs",
    contactEmail: "contact@vivinsales.ca",
    intakeMethod: "Signed per-program profile (lead agreement): region, size band, industries, titles with authority, need triggers, timing window, suppression list — criteria, copy and call script approved before launch",
    paymentShort: "Bills at held",
    connectionMethod: "email order",
    connectionAccount: "contact@vivinsales.ca",
    connectionSource: `${FIT} + ${FIELDS} + ${OUTREACH}`,
    connectionDate: D29,
    termsSource: `${FIT} + ${FIELDS} + ${OUTREACH}`, termsDate: D29,
    requiredInputs: ["industries", "locations", "companySize", "jobTitles", "suppression", "buyingSignals", "calendarLink", "timingWindow"],
    requiredInputsNote: "Launch also requires the client to approve the criteria, email copy and call script first — a status (registry S1 launchApproval), not an input field.",
    requiredInputsSource: `${INPUTS} L57 + ${FIT} §5`, requiredInputsDate: D29,
    prices: [
      { actionKey: "meeting", service: "Held meeting", price: 100, pricingModel: "per attended meeting", priceNote: "Published partner band $100–500 per attended meeting; floor shown. UK rate not confirmed", source: "first-outreach-drafts.md + credit-price-book.csv (29 Nov 2026)", sourceDate: D29 },
    ],
  },
  {
    vendor: "ScaliQ", kind: "outcome",
    sells: "Pay-per-qualified-attended-meeting, white-label platform seats",
    resale: "Not confirmed — white-label is published for the software seat; whether it covers the performance (meeting) service is unconfirmed",
    guaranteeTerms: "No published dispute/replacement window",
    pipelineStatus: "contacted",
    websiteUrl: "https://scaliq.ai",
    pricingUrl: "https://scaliq.ai/pay-per-meeting",
    docsUrl: "https://docs.scaliq.ai",
    notes: "Cheapest held-meeting floor in the model. Emailed 29 Nov 2026 (maxime@scaliq.ai): fixed floor rate + white-label scope + dispute window. No reply on disk.",
    billingTrigger: "At held — per qualified attended meeting (no published dispute window)",
    fixedFees: "White-label platform seat ≈$29/mo per seat; a paid workspace is required for API access",
    contactEmail: "maxime@scaliq.ai",
    intakeMethod: "Written ICP (industry, size, geography, title & seniority, business model, revenue, technologies, hiring activity, buying signals, exclusions) + offer review; outreach runs through a named, authorised client profile",
    paymentShort: "Bills at held · seat ≈$29/mo",
    connectionMethod: "email order",
    connectionAccount: "maxime@scaliq.ai",
    connectionSource: `${FIT} + part5-outcome-suppliers.csv (28 Nov 2026) + ${OUTREACH}`,
    connectionDate: D29,
    termsSource: `${FIT} + part5-outcome-suppliers.csv (28 Nov 2026) + ${OUTREACH}`, termsDate: D29,
    requiredInputs: ["industries", "locations", "companySize", "jobTitles", "seniorityLevels", "suppression", "buyingSignals", "businessModel", "revenueRange", "technologies", "whatYouSell", "problemSolved", "dealSize", "positioning", "proofPoints", "toneRules", "calendarLink", "hostNameTitle", "hostLinkedin"],
    requiredInputsSource: `${INPUTS} L58 + ${FIT} §5`, requiredInputsDate: D29,
    prices: [
      { actionKey: "meeting", service: "Held meeting", price: 99, pricingModel: "per attended meeting", priceNote: "Published band $99–499; floor shown. Segment-risk case: if our segment prices at $299, full base cost rises to ≈$325 (us-base-cost.md)", source: "first-outreach-drafts.md + credit-price-book.csv (29 Nov 2026)", sourceDate: D29 },
      { actionKey: "", service: "White-label platform seat", price: 29, pricingModel: "per month", priceNote: "≈$29/mo per partner seat (Oct 2026 read)", source: "part5-outcome-suppliers.csv (28 Nov 2026)", sourceDate: D28 },
    ],
  },
  {
    vendor: "Trynetix", kind: "outcome",
    sells: "Pay-per-held-meeting (white-label), no retainer",
    markets: "Americas | EMEA (UK published)",
    resale: "Allowed — resale/white-label stated on published partner pages",
    guaranteeTerms: "Held-only billing; dispute/replacement window not published (we need ≥ our 7 days — asked 29 Nov)",
    pipelineStatus: "contacted",
    websiteUrl: "https://trynetix.com",
    notes: "Emailed 29 Nov 2026 (info@trynetix.com): fixed per-held-meeting fee for UK delivery + written resale + window. No reply on disk.",
    billingTrigger: "At held — held-only billing (dispute / replacement window not published)",
    fixedFees: "None published — no deposit or prepay for the outcome itself",
    contactEmail: "info@trynetix.com",
    intakeMethod: "Brief agreed on the intro call (sector, company size, territory, job titles, buying signals); meetings are delivered into the client's CRM",
    paymentShort: "Bills at held",
    connectionMethod: "email order",
    connectionAccount: "info@trynetix.com",
    connectionSource: `${FIT} + ${FIELDS} + ${OUTREACH}`,
    connectionDate: D29,
    termsSource: `${FIT} + ${FIELDS} + ${OUTREACH}`, termsDate: D29,
    requiredInputs: ["industries", "locations", "companySize", "jobTitles", "buyingSignals", "calendarLink"],
    requiredInputsNote: "Meetings are delivered into the client's CRM — served by the registry's crmDelivery switch (B9), a default-off preference, never a blocker.",
    requiredInputsSource: `${INPUTS} L59 + ${FIT} §5`, requiredInputsDate: D29,
    prices: [
      { actionKey: "meeting", service: "Held meeting", price: null, pricingModel: "per attended meeting", priceNote: "Price never published — call-quoted only. A fixed fee was asked for on 29 Nov 2026", source: "first-outreach-drafts.md (29 Nov 2026)", sourceDate: D29 },
    ],
  },
  {
    vendor: "ConnectLead", kind: "outcome",
    sells: "Pay-per-meeting appointment setting for SaaS / B2B tech",
    resale: "Not confirmed — resale terms not found after three research rounds (asked in writing 29 Nov)",
    guaranteeTerms: "No published replacement rule; own pages conflict on the billing trigger ('booked and confirmed' vs 'confirmed, attended')",
    pipelineStatus: "contacted",
    websiteUrl: "https://www.connectleadagency.com",
    pricingUrl: "https://www.connectleadagency.com/pricing/",
    notes: "Emailed 29 Nov 2026 (info@connectleadagency.com): written resale + which trigger bills + fixed rate incl. infra. No reply on disk. Not routable until resale + trigger are confirmed.",
    fixedFees: "$200/mo infrastructure — runs regardless of meeting volume; no setup fee or retainer",
    contactEmail: "info@connectleadagency.com",
    intakeMethod: "Fit gate (deal size above $10,000, a defined ICP, a sales team ready to take discovery calls) + strategy call; qualification standard agreed in writing; CRM updated after every interaction",
    paymentShort: "Trigger not tracked · $200/mo infra",
    connectionMethod: "email order",
    connectionAccount: "info@connectleadagency.com",
    connectionSource: `${FIT} + ${FIELDS} + ${OUTREACH}`,
    connectionDate: D29,
    termsSource: `${FIT} + ${FIELDS} + ${OUTREACH}`, termsDate: D29,
    requiredInputs: ["industries", "companySize", "jobTitles", "seniorityLevels", "dealSize", "calendarLink", "salesTeamReady"],
    requiredInputsSource: `${INPUTS} L60 + ${FIT} §5`, requiredInputsDate: D29,
    prices: [
      { actionKey: "meeting", service: "Held meeting", price: 100, pricingModel: "per meeting", priceNote: "Published band $100–300 per meeting; floor shown; billing trigger unconfirmed (see terms)", source: "first-outreach-drafts.md (29 Nov 2026)", sourceDate: D29 },
      { actionKey: "", service: "Infrastructure fee", price: 200, pricingModel: "per month", priceNote: "$200/month, runs regardless of meeting volume", source: "needed_data_fields.csv (29 Nov 2026)", sourceDate: D29 },
    ],
  },
  {
    vendor: "Arbyn Partners", kind: "outcome",
    sells: "Pay-per-held-meeting appointment setting",
    markets: "UK + US priced",
    resale: "Not stated on disk — needs supplier confirmation",
    guaranteeTerms: "First meeting free; competitors and existing clients excluded by its qualification rule",
    freeAllowance: "First meeting free",
    pipelineStatus: "researched",
    websiteUrl: "https://meetarbyn.pl",
    notes: "Cheapest *verified* held-meeting route after re-verification on its own site (29 Nov 2026). Not yet contacted.",
    billingTrigger: "At held — per held meeting (a billable meeting lasts at least 10 minutes); first meeting free",
    fixedFees: "None published — no deposit or prepay for the outcome itself",
    intakeMethod: "15-minute call brief: type of business, size, location / area, exclusions",
    paymentShort: "Bills at held · first free",
    connectionMethod: "manual",
    connectionSource: `${FIT} + ${FIELDS}`,
    connectionDate: D29,
    termsSource: `${FIT} + ${FIELDS}`, termsDate: D29,
    requiredInputs: ["industries", "locations", "companySize", "suppression", "disqualifiers", "calendarLink"],
    requiredInputsSource: `${INPUTS} L61 + ${FIT} §5`, requiredInputsDate: D29,
    prices: [
      { actionKey: "meeting", service: "Held meeting (US)", price: 200, pricingModel: "per attended meeting", priceNote: "US rate $200 per held meeting, first meeting free", source: "sync-design.md — re-verified on arbyn site (29 Nov 2026)", sourceDate: D29 },
      { actionKey: "meeting", service: "Held meeting (UK)", price: 150, currency: "GBP", usdEquivalent: 200, pricingModel: "per attended meeting", priceNote: "UK rate £150 per held meeting, first meeting free. Credits use the US rate for the same service ($200, credit-price-book.csv row 11) as the USD equivalent — no FX rate invented", source: "sync-design.md — re-verified on arbyn site (29 Nov 2026)", sourceDate: D29 },
    ],
  },
  {
    vendor: "Revenue Inbox", kind: "outcome",
    sells: "Pay-per-booked-meeting, Basic tier $0 monthly base",
    markets: "No geographic restriction published; US delivery not explicitly published",
    resale: "Not stated on disk",
    guaranteeTerms: "Qualification criteria agreed before launch; bills at booked (not attended)",
    pipelineStatus: "researched",
    websiteUrl: "https://www.therevenueinbox.com",
    notes: "Price-book primary for the booked-call package. Bills at booked while we collect at held — we carry the no-show gap on this route.",
    billingTrigger: "At booked — per qualified booked meeting (we collect at held, so the no-show gap sits with us)",
    fixedFees: "Monthly base fee by plan: $0 (Basic) / $1,500 / $2,500",
    intakeMethod: "Qualification criteria agreed before launch; strategy-call inputs (what you sell, who buys it); calendar link required",
    paymentShort: "Bills at booked · $0 base (Basic)",
    connectionMethod: "manual",
    connectionSource: `${FIT} + ${FIELDS}`,
    connectionDate: D29,
    termsSource: `${FIT} + ${FIELDS}`, termsDate: D29,
    requiredInputs: ["industries", "locations", "companySize", "jobTitles", "seniorityLevels", "whatYouSell", "calendarLink"],
    requiredInputsPartial: true,
    requiredInputsNote: "The supplier's itemised intake list is not published — this set is assembled from its 'qualification criteria agreed before launch' plus 'what you sell / who buys it' (the targeting group), and is marked partial: do not treat it as complete.",
    requiredInputsSource: `${INPUTS} L64 + ${FIT} §5`, requiredInputsDate: D29,
    prices: [
      { actionKey: "call", service: "Booked discovery call", price: 100, pricingModel: "per booked call", priceNote: "$100 per qualified booked meeting, Basic tier $0/mo base", source: "us-base-cost.md / suppliers.csv (28 Nov 2026)", sourceDate: D28 },
    ],
  },
  {
    vendor: "ProspectOut", kind: "outcome",
    sells: "Pay-per-meeting appointment setting (US-registered)",
    markets: "US (confirmed)",
    resale: "Not stated on disk",
    guaranteeTerms: "Billing trigger not itemised on disk — needs supplier confirmation",
    pipelineStatus: "researched",
    websiteUrl: "https://prospectout.com",
    notes: "US-confirmed alternative for the booked-call package; the $300/mo infra makes its unit cost volume-dependent ($130/meeting at 10 calls/mo).",
    fixedFees: "$300/mo infrastructure (unit cost ≈$130/meeting at 10 calls/mo)",
    intakeMethod: "Onboarding — detail not published; billing trigger also unconfirmed",
    paymentShort: "Trigger not tracked · $300/mo infra",
    connectionSource: FIT,
    connectionDate: D29,
    termsSource: FIT, termsDate: D29,
    prices: [
      { actionKey: "call", service: "Booked discovery call", price: 100, pricingModel: "per booked call", priceNote: "$100 per meeting, before infrastructure amortisation", source: "us-base-cost.md (28 Nov 2026)", sourceDate: D28 },
      { actionKey: "", service: "Infrastructure", price: 300, pricingModel: "per month", priceNote: "$300/month infrastructure, amortised into the unit cost at program volume", source: "us-base-cost.md (28 Nov 2026)", sourceDate: D28 },
    ],
  },
  {
    vendor: "Outboundwell", kind: "outcome",
    sells: "Managed outbound + pay-per-meeting",
    resale: "Not stated on disk",
    guaranteeTerms: "Copy written and approved by the client before first send; qualification bar set in writing at kickoff",
    pipelineStatus: "researched",
    websiteUrl: "https://outboundwell.com",
    notes: "No public email found in the roster — the one supplier of the five not emailed on 29 Nov.",
    paymentTiming: "Prepay — setup plus the first month of managed infrastructure, invoiced at signing",
    fixedFees: "$750 one-off setup; managed infrastructure $249–999/mo by tier",
    minimumCommitment: "3-month initial term",
    intakeMethod: "Kickoff brief — qualification bar set in writing at kickoff; copy written and approved by the client before first send",
    paymentShort: "$750 at signing · 3-mo term",
    connectionMethod: "manual",
    connectionSource: `${FIELDS} + ${FIT}`,
    connectionDate: D29,
    termsSource: `${FIELDS} + ${FIT}`, termsDate: D29,
    requiredInputs: ["industries", "locations", "companySize", "jobTitles", "seniorityLevels", "whatYouSell", "calendarLink"],
    requiredInputsNote: "Its written definition of a qualified meeting is the booking confirm screen's acceptance summary (the order snapshot), not a Hub field; launch also requires the client to approve the copy first — a status (registry S1 launchApproval).",
    requiredInputsSource: `${INPUTS} L63 + ${FIT} §5`, requiredInputsDate: D29,
    prices: [
      { actionKey: "", service: "Setup fee", price: 750, pricingModel: "one-off", priceNote: "USD 750 setup plus the first month of managed infrastructure, invoiced at signing; 3-month initial term", source: "needed_data_fields.csv (29 Nov 2026)", sourceDate: D29 },
      { actionKey: "", service: "Managed infrastructure", price: 249, pricingModel: "per month", priceNote: "USD 249–999/month by tier; floor shown", source: "needed_data_fields.csv (29 Nov 2026)", sourceDate: D29 },
      { actionKey: "meeting", service: "Held meeting", price: null, pricingModel: "per attended meeting", priceNote: "Per-meeting price not published on disk", source: "needed_data_fields.csv (29 Nov 2026)", sourceDate: D29 },
    ],
  },
];

// The full tracked set = the hand-written seed above (17 vendors, deep
// terms/connection research) + the sweep expansion in
// vendor-tracking-sweep.ts (474 further vendors from
// vendor-price-sweep-20261201.md, prices + sources only: 211 with at least
// one numeric per-unit price, 263 unpriced tracked as null rows; 300
// numeric prices. Generated by parse_sweep.py rules R1-R15 +
// generate_ts.py — see ~/workspace/goals/business-opportunity-desk-research/hidden_files/vendor-sweep-import/.
// Per-unit extraction: ranges take the low end, pack/per-N prices are
// divided by N, vendor-credit counts convert at the vendor's own stated
// $/credit rate; plan/retainer/day-rate/setup-fee/minimum-only cells
// carry price null, never a guessed unit price.) Names are
// disjoint by construction — the sweep file marks seed vendors
// ALREADY-TRACKED and only NEW rows were imported.
export const TRACKED_VENDORS: TrackedVendor[] = [...SEED_VENDORS, ...SWEEP_VENDORS];

// Required-input sets for documented vendors that live in the GENERATED
// sweep file (vendor-tracking-sweep.ts is regenerated from the price
// sweep, never hand-edited): the sets are hand-maintained research data,
// so they overlay here, at the one composition point. Same source rule
// as every set above (hub-input brief §3.4).
const REQUIRED_INPUTS_OVERLAY: Record<string, Pick<TrackedVendor, "requiredInputs" | "requiredInputsPartial" | "requiredInputsNote" | "requiredInputsSource" | "requiredInputsDate">> = {
  "Archangel Group Marketing": {
    requiredInputs: ["industries", "locations", "dealSize", "calendarLink", "meetingCap"],
    requiredInputsNote: "Availability ('when the client is free to take calls') is served by timezoneHours (B6) — a defaulted field, never a blocker. Launch also requires the client to approve the customer profile and outreach messaging — a status (registry S1 launchApproval).",
    requiredInputsSource: `${INPUTS} L62 + ${FIT} §5`, requiredInputsDate: D29,
  },
  "Business Lead Agency": {
    // Data-side list delivery (not an outcome supplier): included so a
    // future list-delivery route reads the same registry.
    requiredInputs: ["industries", "locations", "companySize", "jobTitles"],
    requiredInputsSource: `${INPUTS} L65`, requiredInputsDate: D29,
  },
};
for (const v of TRACKED_VENDORS) {
  const overlay = REQUIRED_INPUTS_OVERLAY[v.vendor];
  if (overlay) Object.assign(v, overlay);
}

// ---- Connection status (§AUD-152) ----
// A tracked vendor maps to a Settings > Connections provider key only
// when the provider catalog (lib/connections.ts) carries that vendor —
// the 7 data vendors below. Companies House has no catalog entry and no
// outcome supplier does, so no stored key can ever match them and their
// key status stays "Not configured" until a catalog entry exists.
// The key status is computed at render time from the Connection rows
// actually stored in the database: "Has key" only when a row exists for
// the vendor's provider key. Nothing here reads or renders a key value.
export const CONNECTION_PROVIDER_KEY: Record<string, string> = {
  "Icypeas": "icypeas",
  "Findymail": "findymail",
  "MillionVerifier": "millionverifier",
  "People Data Labs": "people-data-labs",
  "Prospeo": "prospeo",
  "Reoon": "reoon",
  "LeadMagic": "leadmagic",
  "Coresignal": "coresignal",
  "Companies House": "companies-house",
};

export type ConnectionStatus = "Connected" | "Manual" | "Not configured";

export function connectionStatusFor(method: string, hasKey: boolean): ConnectionStatus {
  if (hasKey) return "Connected";
  if (method === "email order" || method === "manual") return "Manual";
  return "Not configured";
}

export function keyStatusFor(hasKey: boolean): "Has key" | "Not configured" {
  return hasKey ? "Has key" : "Not configured";
}

export async function ensureVendorTracking(): Promise<void> {
  // AUD-214: this used to upsert EVERY profile + price row (~1,150 sequential
  // writes) on EVERY /admin/vendors load — ~35s per load on sqlite, before
  // any admin check or redirect. The seed is still the source of truth, but
  // a row is now written only when it is missing or differs from the seed
  // (same final DB state, same update payloads). Two reads replace ~1,150
  // writes on a steady-state load.
  const [storedProfiles, storedPrices] = await Promise.all([
    prisma.vendorProfile.findMany(),
    prisma.vendorPrice.findMany(),
  ]);
  const profileByVendor = new Map(storedProfiles.map((p) => [p.vendor, p]));
  const priceByKey = new Map(storedPrices.map((p) => [`${p.vendor}\u0000${p.service}`, p]));
  const sameDay = (a: Date | null, b: Date | null) =>
    (a === null && b === null) || (a !== null && b !== null && a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10));
  const sameStr = (a: string | null | undefined, b: string | null | undefined) => (a ?? "") === (b ?? "");
  for (const v of TRACKED_VENDORS) {
    // The seed is the source of truth for every research-controlled field
    // (admin never edits tracking data), so re-seeding refreshes them —
    // same pattern as VendorPrice below.
    const profileData = {
      kind: v.kind, sells: v.sells, markets: v.markets ?? "",
      resale: v.resale, guaranteeTerms: v.guaranteeTerms ?? "", freeAllowance: v.freeAllowance ?? "", pipelineStatus: v.pipelineStatus,
      websiteUrl: v.websiteUrl ?? null, pricingUrl: v.pricingUrl ?? null,
      docsUrl: v.docsUrl ?? null, dashboardUrl: v.dashboardUrl ?? null, notes: v.notes ?? "",
      billingTrigger: v.billingTrigger ?? "", paymentTiming: v.paymentTiming ?? "",
      fixedFees: v.fixedFees ?? "", minimumCommitment: v.minimumCommitment ?? "",
      contactEmail: v.contactEmail ?? "", intakeMethod: v.intakeMethod ?? "",
      paymentShort: v.paymentShort ?? "", paymentTermsSource: v.termsSource ?? "",
      paymentTermsDate: v.termsDate ? new Date(v.termsDate) : null,
      connectionMethod: v.connectionMethod ?? "", connectionAccount: v.connectionAccount ?? "",
      connectionSource: v.connectionSource ?? "",
      connectionDate: v.connectionDate ? new Date(v.connectionDate) : null,
      requiredInputs: v.requiredInputs ? JSON.stringify(v.requiredInputs) : "",
      requiredInputsSource: v.requiredInputsSource ?? "",
      requiredInputsDate: v.requiredInputsDate ? new Date(v.requiredInputsDate) : null,
    };
    const storedProfile = profileByVendor.get(v.vendor);
    const profileSame = storedProfile !== undefined
      && sameStr(storedProfile.kind, profileData.kind)
      && sameStr(storedProfile.sells, profileData.sells)
      && sameStr(storedProfile.markets, profileData.markets)
      && sameStr(storedProfile.resale, profileData.resale)
      && sameStr(storedProfile.guaranteeTerms, profileData.guaranteeTerms)
      && sameStr(storedProfile.freeAllowance, profileData.freeAllowance)
      && sameStr(storedProfile.pipelineStatus, profileData.pipelineStatus)
      && sameStr(storedProfile.websiteUrl, profileData.websiteUrl)
      && sameStr(storedProfile.pricingUrl, profileData.pricingUrl)
      && sameStr(storedProfile.docsUrl, profileData.docsUrl)
      && sameStr(storedProfile.dashboardUrl, profileData.dashboardUrl)
      && sameStr(storedProfile.notes, profileData.notes)
      && sameStr(storedProfile.billingTrigger, profileData.billingTrigger)
      && sameStr(storedProfile.paymentTiming, profileData.paymentTiming)
      && sameStr(storedProfile.fixedFees, profileData.fixedFees)
      && sameStr(storedProfile.minimumCommitment, profileData.minimumCommitment)
      && sameStr(storedProfile.contactEmail, profileData.contactEmail)
      && sameStr(storedProfile.intakeMethod, profileData.intakeMethod)
      && sameStr(storedProfile.paymentShort, profileData.paymentShort)
      && sameStr(storedProfile.paymentTermsSource, profileData.paymentTermsSource)
      && sameDay(storedProfile.paymentTermsDate, profileData.paymentTermsDate)
      && sameStr(storedProfile.connectionMethod, profileData.connectionMethod)
      && sameStr(storedProfile.connectionAccount, profileData.connectionAccount)
      && sameStr(storedProfile.connectionSource, profileData.connectionSource)
      && sameDay(storedProfile.connectionDate, profileData.connectionDate)
      && sameStr(storedProfile.requiredInputs, profileData.requiredInputs)
      && sameStr(storedProfile.requiredInputsSource, profileData.requiredInputsSource)
      && sameDay(storedProfile.requiredInputsDate, profileData.requiredInputsDate);
    if (!profileSame) {
      await prisma.vendorProfile.upsert({
        where: { vendor: v.vendor },
        create: { vendor: v.vendor, ...profileData },
        update: profileData,
      });
    }
    for (const p of v.prices) {
      const storedPrice = priceByKey.get(`${v.vendor}\u0000${p.service}`);
      const priceSame = storedPrice !== undefined
        && storedPrice.actionKey === p.actionKey
        && (storedPrice.price ?? null) === (p.price ?? null)
        && storedPrice.currency === (p.currency ?? "USD")
        && sameStr(storedPrice.priceNote, p.priceNote ?? "")
        && storedPrice.pricingModel === p.pricingModel
        && storedPrice.source === p.source
        && sameDay(storedPrice.sourceDate, new Date(p.sourceDate));
      if (priceSame) continue;
      await prisma.vendorPrice.upsert({
        where: { vendor_service: { vendor: v.vendor, service: p.service } },
        create: {
          vendor: v.vendor, actionKey: p.actionKey, service: p.service, price: p.price,
          currency: p.currency ?? "USD", priceNote: p.priceNote ?? "", pricingModel: p.pricingModel,
          source: p.source, sourceDate: new Date(p.sourceDate),
        },
        // The seed is the source of truth: re-seeding refreshes the
        // research-controlled fields (admin never edits prices). Without
        // this, a corrected priceNote/source in the seed would never reach
        // rows created by an earlier seed.
        update: {
          price: p.price, currency: p.currency ?? "USD", priceNote: p.priceNote ?? "",
          pricingModel: p.pricingModel, source: p.source, sourceDate: new Date(p.sourceDate),
        },
      });
    }
  }
  // AUD-211: prune orphaned price rows. A seed rename (e.g. SignalHire
  // "Find mobile number (custom)" -> "Find work email") otherwise leaves the
  // old row in the DB forever and the admin view shows both. VendorPrice
  // rows are created only by this seeder, so a row whose (vendor, service)
  // key is absent from the seed is stale by definition. (Profiles are not
  // pruned: vendors are never removed from the seed.)
  const seedKeys = new Set<string>();
  for (const v of TRACKED_VENDORS) for (const p of v.prices) seedKeys.add(`${v.vendor}\u0000${p.service}`);
  const orphanIds = storedPrices
    .filter((p) => !seedKeys.has(`${p.vendor}\u0000${p.service}`))
    .map((p) => p.id);
  if (orphanIds.length > 0) {
    await prisma.vendorPrice.deleteMany({ where: { id: { in: orphanIds } } });
  }
}

// ---- View helpers (sell side + margin are computed, never stored) ----

export interface SellInfo { label: string; sellUsd: number | null; sellCredits: number | null; sellable: boolean }

export function sellInfoFor(actionKey: string): SellInfo | null {
  if (actionKey === "call") return { label: UPGRADES.call.label, sellUsd: UPGRADES.call.priceUsd, sellCredits: UPGRADES.call.credits, sellable: true };
  if (actionKey === "meeting") return { label: UPGRADES.meeting.label, sellUsd: UPGRADES.meeting.priceUsd, sellCredits: UPGRADES.meeting.credits, sellable: true };
  const def = ACTIONS[actionKey as ActionKey];
  if (!def) return null;
  return { label: def.label, sellUsd: Math.round(def.credits * CREDIT_USD * 10000) / 10000, sellCredits: def.credits, sellable: def.sellable };
}

// ---- Credits standardisation (§3c) ----
// Every tracked price ALSO in credits: USD price ÷ $0.10 per credit. A
// non-USD price converts only via a USD equivalent stated in a research
// source for the same service (TrackedPrice.usdEquivalent); without one
// the credits cell stays empty rather than guessing an FX rate.
export function costCreditsFor(p: { price: number | null; currency?: string; usdEquivalent?: number }): { credits: number; approx: boolean } | null {
  if (p.price == null) return null;
  if ((p.currency ?? "USD") === "USD") return { credits: Math.round((p.price / CREDIT_USD) * 10000) / 10000, approx: false };
  if (p.usdEquivalent != null) return { credits: Math.round((p.usdEquivalent / CREDIT_USD) * 10000) / 10000, approx: true };
  return null;
}

export function costUsdFor(p: { price: number | null; currency?: string; usdEquivalent?: number }): { usd: number; approx: boolean } | null {
  if (p.price == null) return null;
  if ((p.currency ?? "USD") === "USD") return { usd: p.price, approx: false };
  if (p.usdEquivalent != null) return { usd: p.usdEquivalent, approx: true };
  return null;
}

export function marginPct(price: number, sellUsd: number): number {
  return Math.round(((sellUsd - price) / sellUsd) * 1000) / 10;
}

export type Freshness = "fresh" | "aging" | "stale";

export function freshnessOf(sourceDate: Date, now = new Date()): { ageDays: number; tier: Freshness } {
  const ageDays = Math.max(0, Math.floor((now.getTime() - sourceDate.getTime()) / 86400000));
  return { ageDays, tier: ageDays <= 45 ? "fresh" : ageDays <= 90 ? "aging" : "stale" };
}
