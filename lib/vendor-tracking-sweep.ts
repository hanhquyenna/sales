// ---- Admin vendor TRACKING — sweep expansion (generated, do not hand-edit). ----
// Generated 2026-12-01 from vendor-price-sweep-20261201.md (sections 1a/1b,
// Status == NEW rows only): the 283 roster vendors with a sourced public
// price that were not already in the hand-written seed in vendor-tracking.ts.
// Regenerate from the sweep file rather than editing rows here.
//
// Fidelity rules (same as the seed):
//  - Every price row keeps its source file + line and its source date; the
//    sweep's recorded date text is appended to `source` when it is not a
//    plain ISO date.
//  - priceNote carries the sweep's price text VERBATIM — nothing is altered.
//  - The numeric `price` is the first amount stated in that text (the floor
//    of a stated range), in the currency the amount itself is stated in —
//    the same convention the seed uses for published bands ("floor shown").
//    No FX conversion is ever applied; non-USD rows get no credits figure
//    until a source states a USD equivalent (see costCreditsFor).
//  - Sweep section 5 judgement call honoured: Experian's $100 is a minimum
//    order, not a unit price, so its row carries price = null.
//  - Fee-structure-only marketplaces (sweep section 2b) and unpriced roster
//    vendors (section 6) are NOT here — no purchasable unit price exists.
//  - Resale / terms / connection are not tracked for sweep vendors: the
//    research base does not record them, so nothing is invented.
//  - freeAllowance is set only where one of the vendor's own sourced price
//    texts states a free/trial allowance; the value is that verbatim
//    phrase (e.g. "Free 50 credits/mo"). It feeds the Admin Vendors
//    free-credit rotation view.

import type { TrackedVendor } from "./vendor-tracking";

export const SWEEP_VENDORS: TrackedVendor[] = [
  {
    "vendor": "Ad Hoc Data",
    "kind": "data",
    "sells": "Per-record purchase or subscription",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Per-record purchase or subscription",
        "price": 0.08,
        "currency": "EUR",
        "priceNote": "from EUR 0.08-0.09/record / Subscription options (price not_found) / Per-record purchase or subscription",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L84 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11-28 (crawl)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Adsora",
    "kind": "data",
    "sells": "No minimum purchase; no long-term contract",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No minimum purchase; no long-term contract",
        "price": 50,
        "currency": "USD",
        "priceNote": "not_found / $50-120/lead exclusive / No minimum purchase; no long-term contract",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L44 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Aged Lead Store",
    "kind": "data",
    "sells": "$100 minimum order; Per-record ladder $2.00 down to $0.10; Volume discounts at 1000+",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "$100 minimum order",
        "price": 0.25,
        "currency": "USD",
        "priceNote": "0.25 / auto insurance 86-365 days old at 25000+ order size; $100 minimum order / aged_consumer_record_bulk / $100 minimum order",
        "pricingModel": "as sourced",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L25 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-08"
      },
      {
        "actionKey": "",
        "service": "$100 minimum order — $0.25/record (86-365d, 25000+) / $3.",
        "price": 0.25,
        "currency": "USD",
        "priceNote": "$0.25/record (86-365d, 25000+) / $3.50/record (3-30d, 1-249) / $100 minimum order",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L2 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-09"
      },
      {
        "actionKey": "",
        "service": "$100 minimum order — $0.70/record (31-85d, 25000+) / $2.0",
        "price": 0.7,
        "currency": "USD",
        "priceNote": "$0.70/record (31-85d, 25000+) / $2.00/record (31-85d, 1-249) / $100 minimum order",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L3 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-09"
      },
      {
        "actionKey": "",
        "service": "Per-record ladder $2.00 down to $0.10",
        "price": 0.15,
        "currency": "USD",
        "priceNote": "$0.15-0.50/record (aged, by line) / Fresh exclusive $25-100+ by line (ACA $30-80; Medicare $40-100+) / Per-record ladder $2.00 down to $0.10",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L5 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-03 (guide date)]",
        "sourceDate": "2026-03-01"
      },
      {
        "actionKey": "",
        "service": "Volume discounts at 1000+",
        "price": 0.17,
        "currency": "USD",
        "priceNote": "$0.17-0.20/record (366-2000d) / $1.20-1.50/record (30-85d); fresh exclusive framed $50-300 / Volume discounts at 1000+",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L4 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-07-30"
      },
      {
        "actionKey": "",
        "service": "not_found",
        "price": 0.15,
        "currency": "USD",
        "priceNote": "$0.15-0.30/record (365d+) / $1.50-1.88/record (15-45d) / not_found",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L6 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-07]",
        "sourceDate": "2026-07-01"
      },
      {
        "actionKey": "",
        "service": "Aged (previously sold) internet leads, bulk download",
        "price": 0.17,
        "currency": "USD",
        "priceNote": "0.17-1.50 per lead by age band (via VA Horizon benchmarks); fresh exclusive leads 50-300; one directory read: life/FE 1.50-2.50 at 15-85 days, IUL 7-8 at 86-365 days, 100 minimum / Aged (previously sold) internet leads, bulk download",
        "pricingModel": "per lead",
        "source": "us-market-pass-20261128/us_roster.csv L88 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: read 2026-11-28]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Aged Leads Direct",
    "kind": "data",
    "sells": "$1000 minimum order",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "$1000 minimum order",
        "price": 0.25,
        "currency": "USD",
        "priceNote": "$0.25/lead (7-90d) / $0.55/lead (next day) / $1000 minimum order",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L7 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11-24 (crawl)]",
        "sourceDate": "2026-11-24"
      },
      {
        "actionKey": "",
        "service": "$1000 minimum order — $0.25/lead (60-90d) / $5.40/lead (1-",
        "price": 0.25,
        "currency": "USD",
        "priceNote": "$0.25/lead (60-90d) / $5.40/lead (1-3d) / $1000 minimum order",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L8 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11-24 (crawl)]",
        "sourceDate": "2026-11-24"
      },
      {
        "actionKey": "",
        "service": "$1000 minimum order — from $0.25/lead / up to $10.80/lead",
        "price": 0.25,
        "currency": "USD",
        "priceNote": "from $0.25/lead / up to $10.80/lead (freshest solar tier) / $1000 minimum order",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L9 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11-24 (crawl)]",
        "sourceDate": "2026-11-24"
      },
      {
        "actionKey": "",
        "service": "$1000 minimum order — $0.25-0.30/lead (under 90d) / not_fo",
        "price": 0.25,
        "currency": "USD",
        "priceNote": "$0.25-0.30/lead (under 90d) / not_found (90d+ on request) / $1000 minimum order",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L10 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11-24 (crawl)]",
        "sourceDate": "2026-11-24"
      }
    ]
  },
  {
    "vendor": "AI Ark",
    "kind": "data",
    "sells": "Find people (search); Find work email; Verify email; Find mobile number; people search, verified email, mobile",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 1,
        "currency": "USD",
        "priceNote": "Per-result credits from docs: People Preview 1/page",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L44 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — reverse lookup 0.5",
        "price": null,
        "currency": "USD",
        "priceNote": "reverse lookup 0.5",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L44 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — personality 4",
        "price": null,
        "currency": "USD",
        "priceNote": "personality 4",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L44 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 1,
        "currency": "USD",
        "priceNote": "email finder 1/found valid email",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L44 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 5,
        "currency": "USD",
        "priceNote": "mobile 5/found phone",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L44 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_people",
        "service": "Find people (search)",
        "price": 0.5,
        "currency": "USD",
        "priceNote": "People Search 0.5/result",
        "pricingModel": "per result",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L44 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "people search, verified email, mobile",
        "price": 49,
        "currency": "USD",
        "priceNote": "$49/mo 5,000 credits; verified email 1 credit (≈$0.0098); profile 0.5 credit; mobile 5 credits / credits / people search, verified email, mobile",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L28 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Search",
        "price": 0.1,
        "currency": "USD",
        "priceNote": "Company/Job Search 0.1/result",
        "pricingModel": "per result",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L44 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 49,
        "currency": "USD",
        "priceNote": "Usage-Based $49/mo 5000 credits/mo ($470/yr 60000) = ~$0.0098/verified email",
        "pricingModel": "per month",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L44 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "AmeriLINK Consumer Database",
    "kind": "data",
    "sells": "$250 minimum payment",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "$250 minimum payment",
        "price": 25,
        "currency": "USD",
        "priceNote": "$25/1000 names; phone +$10/1000 / not_found / $250 minimum payment",
        "pricingModel": "per 1,000",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L74 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11 (crawl)]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Angi (Angi Leads/HomeAdvisor)",
    "kind": "data",
    "sells": "~$285-300/yr membership plus per-lead",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "~$285-300/yr membership plus per-lead",
        "price": 15,
        "currency": "USD",
        "priceNote": "not_found / $15-100+/lead (avg ~$44.50 Q2 2026); exclusive $75-150+ / ~$285-300/yr membership plus per-lead",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L36 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-Q2 data]",
        "sourceDate": "2026-04-01"
      }
    ]
  },
  {
    "vendor": "Apify",
    "kind": "data",
    "sells": "actor-sold datasets: places, contacts, company registry, social",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 0.2,
        "currency": "USD",
        "priceNote": "Platform $0.20/CU Free/Starter",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L46 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — $0.16 Scale",
        "price": 0.16,
        "currency": "USD",
        "priceNote": "$0.16 Scale",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L46 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — $0.13 Business",
        "price": 0.13,
        "currency": "USD",
        "priceNote": "$0.13 Business",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L46 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Google Maps Scraper pay-per-event $4",
        "price": 4,
        "currency": "USD",
        "priceNote": "Google Maps Scraper pay-per-event $4/1K places Free",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L46 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — $3 Starter",
        "price": 3,
        "currency": "USD",
        "priceNote": "$3 Starter",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L46 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — $2 Scale",
        "price": 2,
        "currency": "USD",
        "priceNote": "$2 Scale",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L46 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — $1.50 Business plus add-ons",
        "price": 1.5,
        "currency": "USD",
        "priceNote": "$1.50 Business plus add-ons",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L46 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "actor-sold datasets: places, contacts, company registry, social",
        "price": 4,
        "currency": "USD",
        "priceNote": "actor-set pay-per-event: Google Maps Scraper $4/1,000 places (Free plan) to $1.50/1,000 (Business); maps-with-contact-details $5/1,000; Companies House actors $0.002-0.003 per company; some sellers $0.005/result / pay-per-event set by each…",
        "pricingModel": "per result",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L16 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-18"
      }
    ]
  },
  {
    "vendor": "Apollo.io",
    "kind": "data",
    "sells": "Find people (search); Enrich company; Find mobile number; monthly billing available at $65/seat",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "enrich_company",
        "service": "Enrich company",
        "price": null,
        "currency": "USD",
        "priceNote": "org enrichment 1",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L10 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 1,
        "currency": "USD",
        "priceNote": "people enrichment 1-9 credits (1 email/demographics +8 mobile)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L10 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number — waterfall email typically 1-4 (20+ p",
        "price": null,
        "currency": "USD",
        "priceNote": "waterfall email typically 1-4 (20+ possible) phone 8-25 (45+ possible)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L10 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_people",
        "service": "Find people (search)",
        "price": null,
        "currency": "USD",
        "priceNote": "People search 0 credits",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L10 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "monthly billing available at $65/seat",
        "price": 0.0196,
        "currency": "USD",
        "priceNote": "0.0196 / 1 credit; Basic $49/seat/mo annual = 30000 credits/yr / email / monthly billing available at $65/seat",
        "pricingModel": "per seat",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L4 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-04"
      },
      {
        "actionKey": "",
        "service": "monthly billing available at $65/seat — 0.157 / 8 credits per phone reveal /",
        "price": 0.157,
        "currency": "USD",
        "priceNote": "0.157 / 8 credits per phone reveal / mobile / monthly billing available at $65/seat",
        "pricingModel": "per seat",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L5 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-04-01"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 49,
        "currency": "USD",
        "priceNote": "plans: Free 900 credits/yr, Basic $49/seat/mo annual 30000 credits/yr, Professional $79 48000/yr, Organization $119 72000/yr",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L10 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Search",
        "price": 1,
        "currency": "USD",
        "priceNote": "org search 1 per page up to 100",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L10 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 10,
        "currency": "USD",
        "priceNote": "0 credits — People API Search (per search) — ; 1–9 credits — People Enrichment (per person) — ; 1–9 credits — Bulk people enrichment (per person, ≤10/request) — ; 1–4 credits (some 20+) — Email waterfall (per person, typical) — ; 8–25 …",
        "pricingModel": "as sourced",
        "source": "platform-io-capture-20261129/clean/platform_commercial.csv L167–183 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ],
    "freeAllowance": "Free 900 credits/yr"
  },
  {
    "vendor": "AutoCarLeads",
    "kind": "data",
    "sells": "Order 20 leads (sent 22)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Order 20 leads (sent 22)",
        "price": 20,
        "currency": "USD",
        "priceNote": "not_found / $20/lead flat exclusive / Order 20 leads (sent 22)",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L66 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-09 (updated ~64d before crawl)]",
        "sourceDate": "2026-09-01"
      }
    ]
  },
  {
    "vendor": "Bark",
    "kind": "data",
    "sells": "No membership; credits expire 3 months; Prepaid credit packs; credits expire 3 months (from Nov 2025)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No membership; credits expire 3 months",
        "price": 1.8,
        "currency": "GBP",
        "priceNote": "GBP 1.80/credit ex VAT (official) / Leads 5-20+ credits = ~GBP 9-36+ per lead / No membership; credits expire 3 months",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L45 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-05"
      },
      {
        "actionKey": "",
        "service": "Prepaid credit packs; credits expire 3 months (from Nov 2025)",
        "price": 2.35,
        "currency": "USD",
        "priceNote": "not_found / $2.35/credit; most leads 6-12 credits (~$15-30); up to ~$50 reported / Prepaid credit packs; credits expire 3 months (from Nov 2025)",
        "pricingModel": "as sourced",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L38 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-09]",
        "sourceDate": "2026-09-01"
      }
    ]
  },
  {
    "vendor": "BatchLeads",
    "kind": "data",
    "sells": "Subscription (owned by PropStream since Jul 2025)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Subscription (owned by PropStream since Jul 2025)",
        "price": 119,
        "currency": "USD",
        "priceNote": "not_found / $119-749/mo subscription / Subscription (owned by PropStream since Jul 2025)",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L60 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-06"
      }
    ]
  },
  {
    "vendor": "BetterContact",
    "kind": "data",
    "sells": "Verify email; Enrich person; Find mobile number; email;mobile",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Company Finder 0.1 credit/company",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L35 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — company profile 0",
        "price": null,
        "currency": "USD",
        "priceNote": "company profile 0",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L35 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "email;mobile",
        "price": 0.075,
        "currency": "USD",
        "priceNote": "0.075 / $15/mo for 200 credits (email = 1 credit ~$0.075; mobile = 10 credits ~$0.75) / email;mobile",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-A-clay-providers.csv L11 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-25"
      },
      {
        "actionKey": "enrich_person",
        "service": "Enrich person",
        "price": null,
        "currency": "USD",
        "priceNote": "lead profile enrich 0.1",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L35 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": null,
        "currency": "USD",
        "priceNote": "10 credits/verified mobile",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L35 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 15,
        "currency": "USD",
        "priceNote": "Starter $15/mo 200 credits (~$0.075/email)",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L35 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Pro $49/mo 1000 up to $1999/50000",
        "price": 49,
        "currency": "USD",
        "priceNote": "Pro $49/mo 1000 up to $1999/50000",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L35 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": null,
        "currency": "USD",
        "priceNote": "1 credit/valid work email (incl verification)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L35 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Bouncer",
    "kind": "data",
    "sells": "$8 one-time minimum",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "$8 one-time minimum",
        "price": 0.008,
        "currency": "USD",
        "priceNote": "0.008 / 1 credit per check; 1000-credit one-time pack = $8 / email_verification / $8 one-time minimum",
        "pricingModel": "one-off",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L18 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-15"
      }
    ]
  },
  {
    "vendor": "Bright Data",
    "kind": "data",
    "sells": "pre-built datasets (company/people/social), scraper APIs",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 1.5,
        "currency": "USD",
        "priceNote": "Web Scraper/SERP/Unlocker PAYG $1.50/1K records/requests",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L45 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Browser $8/GB",
        "price": 8,
        "currency": "USD",
        "priceNote": "Browser $8/GB",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L45 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Datasets from $2.50/1K records",
        "price": 2.5,
        "currency": "USD",
        "priceNote": "Datasets from $2.50/1K records",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L45 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 499,
        "currency": "USD",
        "priceNote": "Scale $499/mo $1.30/1K",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L45 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "pre-built datasets (company/people/social), scraper APIs",
        "price": 2.5,
        "currency": "USD",
        "priceNote": "datasets $2.50 per 1,000 records base ($0.0025/record), refresh discounts to 80%; scraper APIs from $0.75-1.00 per 1,000 results / per-record / per-1,000-results; monthly minimum billed up front (amount not_found) / pre-built datasets (com…",
        "pricingModel": "per 1,000",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L5 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-09"
      }
    ]
  },
  {
    "vendor": "Bright Data Dataset Marketplace",
    "kind": "data",
    "sells": "n/a - single-seller marketplace",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "n/a - single-seller marketplace",
        "price": 250,
        "currency": "USD",
        "priceNote": "Per-record: from $250 per 100000 records ($0.0025/record, $250 minimum order); refresh subscriptions discounted 25% (biannual) / 50% (quarterly) / 80% (monthly) / n/a - single-seller marketplace",
        "pricingModel": "per 1,000",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L16 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-09"
      }
    ]
  },
  {
    "vendor": "BuiltWith",
    "kind": "data",
    "sells": "technographics (website technology detection)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 99,
        "currency": "USD",
        "priceNote": "PAYG API credits $99/2000 ($0.0495/lookup)",
        "pricingModel": "per lookup",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L27 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — 10000 credits $259",
        "price": 259,
        "currency": "USD",
        "priceNote": "10000 credits $259",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L27 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — most endpoints 1 credit/domain",
        "price": null,
        "currency": "USD",
        "priceNote": "most endpoints 1 credit/domain",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L27 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Free and Trends APIs 0 credits",
        "price": null,
        "currency": "USD",
        "priceNote": "Free and Trends APIs 0 credits",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L27 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "technographics (website technology detection)",
        "price": 99,
        "currency": "USD",
        "priceNote": "PAYG API $99/2,000 credits = $0.0495 per domain lookup, credits never expire, no charge on failure; plans $295/$495/$995 per mo incl. credits / pay-as-you-go credits or subscription / technographics (website technology detection)",
        "pricingModel": "as sourced",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L8 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "BuyIntentLeads",
    "kind": "data",
    "sells": "Credits never expire",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Credits never expire",
        "price": 499,
        "currency": "EUR",
        "priceNote": "EUR 499 for 1000 credits (EUR 0.50/lead) / EUR 50 for 50 credits (EUR 1.00/lead) / Credits never expire",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L85 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-30"
      }
    ]
  },
  {
    "vendor": "Bytemine",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 500250,
        "currency": "USD",
        "priceNote": "Growth $500 25000 $0.02",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L56 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Business $1000 100000 $0.01",
        "price": 1000,
        "currency": "USD",
        "priceNote": "Business $1000 100000 $0.01",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L56 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Scale $2500 300000 ~$0.0083",
        "price": 2500,
        "currency": "USD",
        "priceNote": "Scale $2500 300000 ~$0.0083",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L56 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — 1 credit = 1 complete contact record",
        "price": null,
        "currency": "USD",
        "priceNote": "1 credit = 1 complete contact record",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L56 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — top-up $0.06/cr cited",
        "price": 0.06,
        "currency": "USD",
        "priceNote": "top-up $0.06/cr cited",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L56 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": null,
        "currency": "USD",
        "priceNote": "Free 100cr/mo",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L56 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Starter $250/mo 10000cr $0.025/cr",
        "price": 250,
        "currency": "USD",
        "priceNote": "Starter $250/mo 10000cr $0.025/cr",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L56 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ],
    "freeAllowance": "Free 100cr/mo"
  },
  {
    "vendor": "Cars.com / AutoTrader / CarGurus / TrueCar / CarsDirect-KBB / Edmunds",
    "kind": "data",
    "sells": "Volume contracts/monthly commitments typical",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Volume contracts/monthly commitments typical",
        "price": 175,
        "currency": "USD",
        "priceNote": "not_found / Cars.com $175-225; AutoTrader $130-175; CarGurus $80-120; TrueCar $250-400; CarsDirect/KBB $90-140; Edmunds $150-200 per lead / Volume contracts/monthly commitments typical",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L64 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11 (benchmarks)]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "CaseFoundry",
    "kind": "data",
    "sells": "Prepay for agreed number of leads",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Prepay for agreed number of leads",
        "price": 325,
        "currency": "USD",
        "priceNote": "not_found / PI $325/lead + state ($35-55); auto accident injury $660; DUI $225; criminal defense $225; immigration $110; traffic $75 / Prepay for agreed number of leads",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L55 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11-28 (crawl)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Checkatrade",
    "kind": "data",
    "sells": "12-month plans typical",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "12-month plans typical",
        "price": 30,
        "currency": "GBP",
        "priceNote": "not_found / Membership from GBP 30/mo (name-search, no leads); lead plans from GBP 59/mo; members report GBP 80-500/mo; derived GBP 16-37.50/lead / 12-month plans typical",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L46 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-05"
      }
    ]
  },
  {
    "vendor": "CIENCE",
    "kind": "data",
    "sells": "Verify email; Managed SDR capacity (email/phone/social) - NOT pay-per-outcome",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan",
        "price": 0.05,
        "currency": "USD",
        "priceNote": "250 credits/mo then $0.05/credit)",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L104 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Team $99/mo (10,000 credits/mo then",
        "price": 99,
        "currency": "USD",
        "priceNote": "Team $99/mo (10,000 credits/mo then $0.015/credit)",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L104 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Platform $499/mo (75,000 credits/mo",
        "price": 499,
        "currency": "USD",
        "priceNote": "Platform $499/mo (75,000 credits/mo then $0.0067/credit)",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L104 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 0,
        "currency": "USD",
        "priceNote": "graph8 Build pricing (checked 2026-11-28): Free $0 for verified companies (5,000 starter credits",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L104 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Managed SDR capacity (email/phone/social) - NOT pay-per-outcome",
        "price": 1750,
        "currency": "USD",
        "priceNote": "1750 offshore / 3500 US-Europe per SDR/mo + 2000/mo campaign team + 499/mo platform + setup not published / Managed SDR capacity (email/phone/social) - NOT pay-per-outcome",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L38 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 1750,
        "currency": "USD",
        "priceNote": "1750 offshore / 3500 US-Europe / USD per SDR per month + 2000 USD/mo campaign team + 499 USD/mo graph8 platform + setup (amount not published) + bonus / Managed SDR capacity (email phone social) - NOT pure pay-per-outcome; bonus tied to he…",
        "pricingModel": "per month",
        "source": "promise-suppliers-20261128/suppliers.csv L38 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: partner page 2026-11-28; pricing 2026-11-06/26]",
        "sourceDate": "2026-11-28"
      }
    ],
    "freeAllowance": "5,000 starter credits"
  },
  {
    "vendor": "Clay",
    "kind": "data",
    "sells": "Find company (search); Find mobile number; monthly plan from $185/mo ($167 annual)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Public API at api.clay.com/public/v0 plus Routines API",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L11 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — HTTP API call 1 action",
        "price": null,
        "currency": "USD",
        "priceNote": "HTTP API call 1 action",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L11 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Data Credits from $0.05 each, Action",
        "price": 0.05,
        "currency": "USD",
        "priceNote": "Data Credits from $0.05 each, Actions <$0.01 each",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L11 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_company",
        "service": "Find company (search)",
        "price": null,
        "currency": "USD",
        "priceNote": "People/Company search via Public API 0 data credits 0 actions",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L11 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": null,
        "currency": "USD",
        "priceNote": "marketplace enrichments 0.5-10+ data credits by type (work email waterfall ~1.1, providers 0.2-1.5, phone waterfall ~10, FullEnrich phone up to 25 in live app)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L11 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "monthly plan from $185/mo ($167 annual)",
        "price": 0.029,
        "currency": "USD",
        "priceNote": "0.029 / 0.5 data credit at $0.05 per credit plus ~$0.004 per action / email_find / monthly plan from $185/mo ($167 annual)",
        "pricingModel": "per month",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L2 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-24"
      },
      {
        "actionKey": "",
        "service": "monthly plan from $185/mo ($167 annual) — 0.25 / 5-25 data credits depending o",
        "price": 0.25,
        "currency": "USD",
        "priceNote": "0.25 / 5-25 data credits depending on provider chosen in the waterfall / mobile_find / monthly plan from $185/mo ($167 annual)",
        "pricingModel": "per month",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L3 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-07-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 167,
        "currency": "USD",
        "priceNote": "Launch $167/mo annual (15K actions + 2500 data credits/mo), Growth $446/mo annual (40K + 6000)",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L11 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 0,
        "currency": "USD",
        "priceNote": "0 — Free plan — USD ; 167/mo — Launch plan — USD ; 446/mo — Growth plan — USD ; 0.05 each — Data Credits (per credit, starting price) — USD ; <0.01 each — Actions (per action, starting price) — USD",
        "pricingModel": "per month",
        "source": "platform-io-capture-20261129/clean/platform_commercial.csv L192–197 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Clearbit (HubSpot Breeze Intelligence)",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan",
        "price": 45,
        "currency": "USD",
        "priceNote": "Breeze add-on from $45/mo for 100 credits",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L61 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — $150/mo 1000 credits",
        "price": 150,
        "currency": "USD",
        "priceNote": "$150/mo 1000 credits",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L61 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — $700/mo 10000 credits - requires pai",
        "price": 700,
        "currency": "USD",
        "priceNote": "$700/mo 10000 credits - requires paid HubSpot subscription",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L61 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Company Check",
    "kind": "data",
    "sells": "UK company data, credit reports",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "UK company data, credit reports",
        "price": 35,
        "currency": "GBP",
        "priceNote": "£35/mo or £350/yr ex VAT / subscription / UK company data, credit reports",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L32 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "ContactOut",
    "kind": "data",
    "sells": "Find mobile number",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 1000,
        "currency": "USD",
        "priceNote": "Public API reference exists (token auth, per-endpoint credit rules for search/email/phone credits, webhooks, bulk v2 up to 1000 profiles) but per-call API credit pricing NOT published",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L20 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number — app plans reported conflicting ~$49-",
        "price": 49,
        "currency": "USD",
        "priceNote": "app plans reported conflicting ~$49-$99/mo Email and ~$99-$199/mo Email+Phone in secondary sources - treat as unverified",
        "pricingModel": "per month",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L20 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Coresignal",
    "kind": "data",
    "sells": "Find work email; employee records, company records, job postings, datasets",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "employee records, company records, job postings, datasets",
        "price": 1000,
        "currency": "USD",
        "priceNote": "full employee/company record 20 credits; email found 10 credits; job posting 1 credit; datasets from $1,000 / credit plans $49-$5,000/mo; datasets yearly contract / employee records, company records, job postings, datasets",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L3 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 3,
        "currency": "USD",
        "priceNote": "Full employee/company record 20 credits, core 10, first bundle +4, additional +3/+2, email contact enrichment 10 per email found, job posting 1, social post 1, agentic search fast 20 / reasoning 100, search free (IDs only)",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L16 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 49,
        "currency": "USD",
        "priceNote": "plans Mini $49/mo 2500 credits, Starter $199 12000, Pro $499 35000, Growth $1000 150000, Premium $1500 1M, Scale $3000 4M, Elite $5000 10M",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L16 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Crunchbase",
    "kind": "data",
    "sells": "company profiles, funding data",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "company profiles, funding data",
        "price": 20000,
        "currency": "USD",
        "priceNote": "API/data licensing sales-only; Vendr median contract $20,000/yr (71 purchases, range $4,440-$51,377); Pro $49/mo billed annually is web/MCP only, NO REST API; per-record price not_found / annual licence / company profiles, funding data",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L29 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Crustdata",
    "kind": "data",
    "sells": "Enrich person; Find mobile number; company search, people search, enrichment (cached/live)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "company search, people search, enrichment (cached/live)",
        "price": 95,
        "currency": "USD",
        "priceNote": "search 0.03 credits/result; cached enrich 1 credit; live enrich 7 credits; lowest tier ~$95/mo ($/credit set by plan) / credits / company search, people search, enrichment (cached/live)",
        "pricingModel": "per result",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L4 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-07]",
        "sourceDate": "2026-07-01"
      },
      {
        "actionKey": "enrich_person",
        "service": "Enrich person",
        "price": null,
        "currency": "USD",
        "priceNote": "live enrich higher (live person enrich 7 credits per vendor comparison page",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L17 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 14,
        "currency": "USD",
        "priceNote": "person enrich 1-14 per record, company enrich from 2 (up to 9 with add-ons), identify 1 per match (0.2 for company identify from 2026-11-24 per secondary tracker), contact enrich: business email 1, personal email 2, phone 2, verified +0.5 …",
        "pricingModel": "per record",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L17 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Search",
        "price": null,
        "currency": "USD",
        "priceNote": "Search (person/company/job) 0.03 credits/result + premium groups 0.1-0.2+",
        "pricingModel": "per result",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L17 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Search — live job search 2/result)",
        "price": 2,
        "currency": "USD",
        "priceNote": "live job search 2/result)",
        "pricingModel": "per result",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L17 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "CUFinder",
    "kind": "data",
    "sells": "Find work email; Enrich company; company/contact enrichment",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Credits by endpoint: name-to-domain 1 credit/record found (failed free)",
        "pricingModel": "per record",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L41 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Standard $129/3000",
        "price": 129,
        "currency": "USD",
        "priceNote": "Standard $129/3000",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L41 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Pro $299/10000",
        "price": 299,
        "currency": "USD",
        "priceNote": "Pro $299/10000",
        "pricingModel": "per 1,000",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L41 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Premium $449/20000",
        "price": 449,
        "currency": "USD",
        "priceNote": "Premium $449/20000",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L41 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "company/contact enrichment",
        "price": 50,
        "currency": "USD",
        "priceNote": "50 free credits/mo; plans from $49 / credits / company/contact enrichment",
        "pricingModel": "per contact",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L43 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "enrich_company",
        "service": "Enrich company",
        "price": null,
        "currency": "USD",
        "priceNote": "people/company enrich 1 credit/call",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L41 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 1500,
        "currency": "USD",
        "priceNote": "email finder 2 credits/call implied (3000 credits = 1500 calls on Standard)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L41 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 49,
        "currency": "USD",
        "priceNote": "Lite $49/mo 1000 credits",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L41 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ],
    "freeAllowance": "50 free credits/mo"
  },
  {
    "vendor": "D&B Hoovers",
    "kind": "data",
    "sells": "Subscription; cancel anytime",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Subscription; cancel anytime",
        "price": 49,
        "currency": "USD",
        "priceNote": "$49/mo = 150 contact credits (~$0.33/credit) / $529/yr for 1800 contact credits (~$0.29/credit) / Subscription; cancel anytime",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L70 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-17"
      }
    ]
  },
  {
    "vendor": "Data Axle (Salesgenie)",
    "kind": "data",
    "sells": "Minimum 7500 names or $750; Minimum 7500 names or $750 + $110/file",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Minimum 7500 names or $750",
        "price": 180,
        "currency": "USD",
        "priceNote": "$180/1000 names + $125/1000 for emails (Occupation Database) / Salesgenie subscription $99-299/mo (12-month term) + download credits / Minimum 7500 names or $750",
        "pricingModel": "per 1,000",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L68 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-17"
      },
      {
        "actionKey": "",
        "service": "Minimum 7500 names or $750 + $110/file",
        "price": 100,
        "currency": "USD",
        "priceNote": "$100/1000 names base (datacard 2026); email +$225/1000; phone +$30/1000 / Occupation Database $180/1000 names + $125/1000 emails; Salesgenie from $99/mo / Minimum 7500 names or $750 + $110/file",
        "pricingModel": "per 1,000",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L67 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Datafiniti",
    "kind": "data",
    "sells": "n/a - single-provider API, no marketplace commission",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "n/a - single-provider API, no marketplace commission",
        "price": 19,
        "currency": "USD",
        "priceNote": "Per-record subscription credits: People from $19/mo for 100 records/mo (~$0.19/record) down to ~$0.063/record at 50K records/mo; Business from $59/mo per 1K records; Property from $119/mo per 1K records / n/a - single-provider API, no mark…",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L17 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-20"
      }
    ]
  },
  {
    "vendor": "Datagma",
    "kind": "data",
    "sells": "Verify email; Find mobile number; email;mobile;company",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 99,
        "currency": "USD",
        "priceNote": "Popular $99/7500",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L34 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Expert $249/22500",
        "price": 249,
        "currency": "USD",
        "priceNote": "Expert $249/22500",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L34 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — annual $39/$79/$209 per mo",
        "price": 39,
        "currency": "USD",
        "priceNote": "annual $39/$79/$209 per mo",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L34 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "email;mobile;company",
        "price": 0.02,
        "currency": "USD",
        "priceNote": "0.02 / $39/mo billed annually (1200 phones + 36000 emails/yr) / email;mobile;company",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-A-clay-providers.csv L6 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-25"
      },
      {
        "actionKey": "",
        "service": "Enrichment",
        "price": 2,
        "currency": "USD",
        "priceNote": "/v2/full enrichment 2 credits/match",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L34 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": null,
        "currency": "USD",
        "priceNote": "30 credits/mobile",
        "pricingModel": "per month",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L34 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 49,
        "currency": "USD",
        "priceNote": "Regular $49/mo 3000 credits/mo (36000/yr)",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L34 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": null,
        "currency": "USD",
        "priceNote": "1 credit/verified email",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L34 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Datamagnet",
    "kind": "data",
    "sells": "Find company (search); LinkedIn profiles, company profiles, company search DB (no emails/pho…",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 0.02,
        "currency": "USD",
        "priceNote": "PAYG from $0.02/credit ($10/200 credits to $2000/100000)",
        "pricingModel": "per 1,000",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L43 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Pro $99/10000",
        "price": 99,
        "currency": "USD",
        "priceNote": "Pro $99/10000",
        "pricingModel": "per 1,000",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L43 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Scale $199/25000",
        "price": 199,
        "currency": "USD",
        "priceNote": "Scale $199/25000",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L43 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — profile 1 credit",
        "price": null,
        "currency": "USD",
        "priceNote": "profile 1 credit",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L43 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — funding 5",
        "price": null,
        "currency": "USD",
        "priceNote": "funding 5",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L43 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "LinkedIn profiles, company profiles, company search DB (no emails/pho…",
        "price": 0.02,
        "currency": "USD",
        "priceNote": "1 credit per person/company profile; PAYG from $0.02/credit; plans $39/1,000, $99/10,000 ($0.0099), $199/25,000 ($0.008); Company Search DB 0.1 credit/company ≈ $0.0008-0.002 per company / credits / pay-as-you-go / LinkedIn profiles, compa…",
        "pricingModel": "as sourced",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L24 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_company",
        "service": "Find company (search)",
        "price": null,
        "currency": "USD",
        "priceNote": "company search DB 0.1 credit/company",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L43 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 39,
        "currency": "USD",
        "priceNote": "plans Starter $39/mo 1000 credits",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L43 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Search",
        "price": null,
        "currency": "USD",
        "priceNote": "activity/posts/search pages 10",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L43 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Datastreamer",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 0.205,
        "currency": "USD",
        "priceNote": "Usage-based DVU pricing for buyers: $0.205/DVU base (1 DVU per job run + 1 DVU per 100 documents), volume tiers down to $0.043/DVU; ~$150/month minimum reported / not_found - partners set data feed pricing with no markup applied by Datastr…",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L11 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "DealMachine",
    "kind": "data",
    "sells": "Per-seat subscription",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Per-seat subscription",
        "price": 119,
        "currency": "USD",
        "priceNote": "not_found / $119/seat/mo; $179 bundle; $599 package / Per-seat subscription",
        "pricingModel": "per seat",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L62 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-06"
      }
    ]
  },
  {
    "vendor": "DeBounce",
    "kind": "data",
    "sells": "Verify email",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 15,
        "currency": "USD",
        "priceNote": "PAYG packs from $15/5000 credits ($3.00/1000) to $750/1M ($0.75/1000) per pricing summaries",
        "pricingModel": "per 1,000",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L25 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — photo +1 credit",
        "price": null,
        "currency": "USD",
        "priceNote": "photo +1 credit",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L25 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Enrichment",
        "price": null,
        "currency": "USD",
        "priceNote": "append enrichment +20 credits",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L25 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": null,
        "currency": "USD",
        "priceNote": "1 credit/validation",
        "pricingModel": "per validation",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L25 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "DebtReliefLeadsCo",
    "kind": "data",
    "sells": "$500 minimum first wallet load",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "$500 minimum first wallet load",
        "price": 1,
        "currency": "USD",
        "priceNote": "Aged $1/lead (90d+); shared from $15 / Exclusive up to $95 (debt $50k+); aged 1-7d $8 / $500 minimum first wallet load",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L17 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-06"
      }
    ]
  },
  {
    "vendor": "Defined.ai",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 500000,
        "currency": "EUR",
        "priceNote": "Per-dataset licence, terms approved by the partner; research licence at 20% of commercial licence price (Nov 2026); speech plan example: Elite 3125 hours for EUR 500000 / not_found - partners earn 'licensing fees from marketplace sales'; r…",
        "pricingModel": "as sourced",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L22 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-10"
      }
    ]
  },
  {
    "vendor": "Demyst (acquired by Feedzai Apr 2025)",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 1,
        "currency": "USD",
        "priceNote": "Pay-as-you-go: US$1 = 100 credits; 3-credit platform fee per transaction plus per-connector charges; enterprise agreements by quote / not_found - no marketplace commission published; Demyst sits between supplier and institution under its o…",
        "pricingModel": "as sourced",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L13 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Diffbot",
    "kind": "data",
    "sells": "knowledge graph entities, web page extraction",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Extract 1 credit/page",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L48 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — KG entity 25 credits",
        "price": null,
        "currency": "USD",
        "priceNote": "KG entity 25 credits",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L48 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Enhance 25",
        "price": null,
        "currency": "USD",
        "priceNote": "Enhance 25",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L48 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "knowledge graph entities, web page extraction",
        "price": 299,
        "currency": "USD",
        "priceNote": "free 10,000 credits/mo; KG entity export 25 credits; Startup $299/mo 250,000 credits (≈$0.030/entity; extract 1 credit ≈ $0.0012/page); Plus $899/mo 1M credits / credits / knowledge graph entities, web page extraction",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L25 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": null,
        "currency": "USD",
        "priceNote": "Free 10000 credits/mo",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L48 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Startup $299/mo 250K credits overage",
        "price": 299,
        "currency": "USD",
        "priceNote": "Startup $299/mo 250K credits overage $0.001/credit",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L48 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Plus $899/mo 1M credits $0.0009/cred",
        "price": 899,
        "currency": "USD",
        "priceNote": "Plus $899/mo 1M credits $0.0009/credit",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L48 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ],
    "freeAllowance": "free 10,000 credits/mo"
  },
  {
    "vendor": "Dropcontact",
    "kind": "data",
    "sells": "Verify email",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 79,
        "currency": "USD",
        "priceNote": "EUR79/4000 (EUR0.0198 ea)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L36 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Growth EUR120/4000",
        "price": 120,
        "currency": "USD",
        "priceNote": "Growth EUR120/4000",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L36 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 29,
        "currency": "USD",
        "priceNote": "Starter from EUR29/mo 500 credits",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L36 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 1,
        "currency": "USD",
        "priceNote": "1 credit per verified email found via POST /v1/enrich/all (refunded if none)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L36 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email — verification of a supplied email 1 c",
        "price": null,
        "currency": "USD",
        "priceNote": "verification of a supplied email 1 credit per attempt",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L36 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Dun & Bradstreet (US Business Masterfile via mailinglists.com)",
    "kind": "data",
    "sells": "Minimum 5000 names or $500",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Minimum 5000 names or $500",
        "price": 75,
        "currency": "USD",
        "priceNote": "$75/1000 records universe rate; email +$25/1000; mobile +$20/1000; selects $5-10/1000 each / Full record with selects ~$120-145/1000 (sum of published components) / Minimum 5000 names or $500",
        "pricingModel": "per 1,000",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L69 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-08-20 (datacard update)]",
        "sourceDate": "2026-08-20"
      }
    ]
  },
  {
    "vendor": "EducationDynamics / Encoura / Niche",
    "kind": "data",
    "sells": "not_found",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "not_found",
        "price": 15,
        "currency": "USD",
        "priceNote": "Shared $15-50/lead (aggregators $15-35 bulk) / Exclusive $75-250+; specialized programs $300-1000+ / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L57 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-02-02"
      }
    ]
  },
  {
    "vendor": "Ekata / Mastercard Identity",
    "kind": "data",
    "sells": "identity verification queries",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "identity verification queries",
        "price": 500,
        "currency": "USD",
        "priceNote": "quote-based; ~$500/mo entry historically; $0.05-$0.15 per query at millions volume (third-party estimate) / per-query (volume) / identity verification queries",
        "pricingModel": "per query",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L36 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Email Lists USA",
    "kind": "data",
    "sells": "One-time per list from $39",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "One-time per list from $39",
        "price": 2499,
        "currency": "USD",
        "priceNote": "$2499 for 500000+ rows (~$0.005/row) / $39 for up to 249 rows (~$0.16/row) / One-time per list from $39",
        "pricingModel": "one-off",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L75 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-17"
      }
    ]
  },
  {
    "vendor": "Endole",
    "kind": "data",
    "sells": "UK company + director data (Companies House + credit scores, CCJ, fin…",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "UK company + director data (Companies House + credit scores, CCJ, fin…",
        "price": 39,
        "currency": "GBP",
        "priceNote": "£39/mo or £25/mo billed annually (£300/yr); exports capped 1,000/mo or 15,000/yr; API £0.60-£3.00 per response / subscription + per-response API / UK company + director data (Companies House + credit scores, CCJ, financials)",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L31 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "EnergySage",
    "kind": "data",
    "sells": "not_found",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "not_found",
        "price": 50,
        "currency": "USD",
        "priceNote": "not_found / Reported ~$50-150/lead plus % of closed deals / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L34 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-07]",
        "sourceDate": "2026-07-01"
      }
    ]
  },
  {
    "vendor": "Enigma",
    "kind": "data",
    "sells": "n/a - single-provider API, no marketplace",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "n/a - single-provider API, no marketplace",
        "price": 20,
        "currency": "USD",
        "priceNote": "API subscription: Free console; Pro $20/mo with 2100 credits (~$19.05 per 1000 companies enriched); Max $200/mo with 25000 credits (~$16.00 per 1000); prepaid $100 pack at $20.00 per 1000 / n/a - single-provider API, no marketplace",
        "pricingModel": "per 1,000",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L14 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-23"
      }
    ]
  },
  {
    "vendor": "Enrich Layer (ex-Proxycurl)",
    "kind": "data",
    "sells": "LinkedIn profile data",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 10,
        "currency": "USD",
        "priceNote": "PAYG from $10/100 credits ($0.10/credit) down to $1000/46297 ($0.0216)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L40 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — annual Starter $588/yr 35000 credits",
        "price": 588,
        "currency": "USD",
        "priceNote": "annual Starter $588/yr 35000 credits ($0.0168) to Ultra $22788/2.954M ($0.0077)",
        "pricingModel": "per year",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L40 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — per-call: person 1-3 credits",
        "price": null,
        "currency": "USD",
        "priceNote": "per-call: person 1-3 credits",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L40 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — company 1-10",
        "price": null,
        "currency": "USD",
        "priceNote": "company 1-10",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L40 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — job 2",
        "price": null,
        "currency": "USD",
        "priceNote": "job 2",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L40 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — contact 1-3",
        "price": null,
        "currency": "USD",
        "priceNote": "contact 1-3",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L40 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "LinkedIn profile data",
        "price": 10,
        "currency": "USD",
        "priceNote": "from $10/100 credits; ~$0.02/credit at $1,000 pack; job lookup = 2 credits / credits / LinkedIn profile data",
        "pricingModel": "as sourced",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L45 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Search",
        "price": null,
        "currency": "USD",
        "priceNote": "search 3",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L40 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Evaboot",
    "kind": "data",
    "sells": "Find work email; Verify email; LinkedIn / Sales Navigator lead export, email finding",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 29,
        "currency": "USD",
        "priceNote": "Grow $29/400",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L38 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Scale $49/1000 to $299/15000",
        "price": 49,
        "currency": "USD",
        "priceNote": "Scale $49/1000 to $299/15000",
        "pricingModel": "per 1,000",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L38 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "LinkedIn / Sales Navigator lead export, email finding",
        "price": 9,
        "currency": "USD",
        "priceNote": "1 credit = 1 exported lead or 1 email found; Starter $9/mo 100 credits ($0.09/credit); Grow $29/400 ($0.072); Scale $49 ($0.049/credit) / credits / LinkedIn / Sales Navigator lead export, email finding",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L14 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-02"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": null,
        "currency": "USD",
        "priceNote": "1 credit/email found",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L38 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 9,
        "currency": "USD",
        "priceNote": "plans Starter $9/mo 100 credits",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L38 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": null,
        "currency": "USD",
        "priceNote": "Docs (2026-11-25): 1 credit/lead extracted with verified email",
        "pricingModel": "per lead",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L38 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email — 1 credit/email validated",
        "price": null,
        "currency": "USD",
        "priceNote": "1 credit/email validated",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L38 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "EverQuote",
    "kind": "data",
    "sells": "not_found",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "not_found",
        "price": 6,
        "currency": "USD",
        "priceNote": "not_found (no bulk/aged product) / $6-50/lead (shared to max 3 agents; exclusive tier higher) / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L20 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-05]",
        "sourceDate": "2026-05-01"
      }
    ]
  },
  {
    "vendor": "Exact Data",
    "kind": "data",
    "sells": "$750 minimum (rate card); online min $90 postal / $180 email",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "$750 minimum (rate card); online min $90 postal / $180 email",
        "price": 100,
        "currency": "USD",
        "priceNote": "$100/1000 records; email +$50/1000; DOB +$10/1000; gender +$5/1000; $75 setup / Self-serve $0.12/lead postal; $0.21/lead with email / $750 minimum (rate card); online min $90 postal / $180 email",
        "pricingModel": "per 1,000",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L73 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11 (crawl)]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Expand-Raise",
    "kind": "data",
    "sells": "No minimums, no annual contracts",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No minimums, no annual contracts",
        "price": 0.35,
        "currency": "USD",
        "priceNote": "$0.35/lead (Growth, 2000+) / $0.50/lead (Starter) / No minimums, no annual contracts",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L82 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11 (crawl)]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Experian",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "not_found (no published rate card) / Small-business lists: $100 minimum order; multiple use within 12 months; ConsumerView by quote / $100 minimum (small-business lists); $250-500 typical minimum via brokers (reported)",
        "pricingModel": "as sourced",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L71 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11 (crawl)]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Explorium",
    "kind": "data",
    "sells": "Find mobile number; B2B enrichment API (firmographic, contacts, signals)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 29.99,
        "currency": "USD",
        "priceNote": "Credit packs: Lite $29.99/500cr $0.06/cr",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L49 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Starter $149.99/5000 $0.03",
        "price": 149.99,
        "currency": "USD",
        "priceNote": "Starter $149.99/5000 $0.03",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L49 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Growth $749.99/30000 $0.025",
        "price": 749.99,
        "currency": "USD",
        "priceNote": "Growth $749.99/30000 $0.025",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L49 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Scale $7499.99/500000 $0.015",
        "price": 7499.99,
        "currency": "USD",
        "priceNote": "Scale $7499.99/500000 $0.015",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L49 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Fetch 1cr/record",
        "price": null,
        "currency": "USD",
        "priceNote": "Fetch 1cr/record",
        "pricingModel": "per record",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L49 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — email-only 2cr",
        "price": null,
        "currency": "USD",
        "priceNote": "email-only 2cr",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L49 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "B2B enrichment API (firmographic, contacts, signals)",
        "price": 0.06,
        "currency": "USD",
        "priceNote": "$0.06/credit entry (500 credits $29.99) down to $0.015/credit (500k credits $7,499.99); fetch 1 credit/record, email 2 credits, phone 5 credits / prepaid credit packs / B2B enrichment API (firmographic, contacts, signals)",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L6 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-03"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": null,
        "currency": "USD",
        "priceNote": "email+phone 5cr",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L49 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number — waterfall phone 15cr",
        "price": null,
        "currency": "USD",
        "priceNote": "waterfall phone 15cr",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L49 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Fantastic.jobs",
    "kind": "data",
    "sells": "job postings data",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "job postings data",
        "price": 45,
        "currency": "USD",
        "priceNote": "$45/mo for 5,000 jobs; $9 per 1,000 at entry down to $1.40 per 1,000 at volume / credits/subscription / job postings data",
        "pricingModel": "per 1,000",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L22 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Flamingo Leads",
    "kind": "data",
    "sells": "100-lead minimum ($75)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "100-lead minimum ($75)",
        "price": 0.75,
        "currency": "USD",
        "priceNote": "$0.75/lead flat (any vertical/state/age 1-12 months) / $0.75/lead flat; 25000+ priced per order / 100-lead minimum ($75)",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L30 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11-28 (crawl)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Forager",
    "kind": "data",
    "sells": "Find mobile number",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 100525,
        "currency": "USD",
        "priceNote": "Growth $100 5250cr",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L57 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Pro $250 16200cr (~$0.08-0.11/email",
        "price": 250162,
        "currency": "USD",
        "priceNote": "Pro $250 16200cr (~$0.08-0.11/email",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L57 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.23,
        "currency": "USD",
        "priceNote": "$0.23-0.33/mobile)",
        "pricingModel": "per month",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L57 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 50,
        "currency": "USD",
        "priceNote": "API plans: Starter $50/mo ($45 annual) 2250cr",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L57 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Scale $675/mo 1000 data credits per",
        "price": 675,
        "currency": "USD",
        "priceNote": "Scale $675/mo 1000 data credits per brief/directories",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L57 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Enterprise $1875/mo",
        "price": 1875,
        "currency": "USD",
        "priceNote": "Enterprise $1875/mo",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L57 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "FullContact",
    "kind": "data",
    "sells": "identity enrichment (person/contact resolution)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "identity enrichment (person/contact resolution)",
        "price": 99,
        "currency": "USD",
        "priceNote": "per matched API call; exact $/call not published = not_found; Growth $99/mo; Basic ~$500/mo; Premium ~$2,000/mo; Enterprise $10,000+/mo / per-call subscription tiers / identity enrichment (person/contact resolution)",
        "pricingModel": "per contact",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L12 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-06-27"
      }
    ]
  },
  {
    "vendor": "FullEnrich",
    "kind": "data",
    "sells": "Find mobile number; email;mobile",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "email;mobile",
        "price": 0.075,
        "currency": "USD",
        "priceNote": "0.075 email; 1.25 phone / ~$49/mo billed annually for 1000 credits (email = 1 credit ~$0.049; mobile = 10 credits) / email;mobile",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-A-clay-providers.csv L12 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-25"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.25,
        "currency": "USD",
        "priceNote": "Work email 1 credit, personal email 3, mobile 10 (landline free), reverse email lookup 1, standalone profile/search 0.25 per record (free when bundled)",
        "pricingModel": "per record",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L22 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 0.058,
        "currency": "USD",
        "priceNote": "credit price $0.058 (500/mo) down to $0.035 (100K/mo), annual $0.052-$0.032",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L22 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Pro 500 $29/mo, Pro 1K $55/mo ($49 a",
        "price": 29,
        "currency": "USD",
        "priceNote": "Pro 500 $29/mo, Pro 1K $55/mo ($49 annual) 1000 credits, up to Pro 100K $3500/mo",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L22 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "G2 Buyer Intent",
    "kind": "data",
    "sells": "review-platform buyer intent signals (account-level, no contacts)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "review-platform buyer intent signals (account-level, no contacts)",
        "price": 10,
        "currency": "USD",
        "priceNote": "quote-only add-on on Professional/Enterprise; reported $10K-$40K/yr mid-market, packages to $87K+; Vendr median G2 contract $28K/yr; no per-record price; Capterra is a G2 property = same seller / annual add-on / review-platform buyer inten…",
        "pricingModel": "per year",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L37 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Gigaleads",
    "kind": "data",
    "sells": "not_found",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "not_found",
        "price": 5,
        "currency": "EUR",
        "priceNote": "not_found / EUR 5-24/lead across 31 sectors (avg EUR 15); solar EUR 16; insulation EUR 24 / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L52 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-10]",
        "sourceDate": "2026-10-01"
      }
    ]
  },
  {
    "vendor": "Google Local Services Ads",
    "kind": "data",
    "sells": "Per valid lead billing",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Per valid lead billing",
        "price": 53,
        "currency": "USD",
        "priceNote": "not_found / Avg ~$53/lead (Feb 2026 study of $6.72M spend); typical $30-80 / Per valid lead billing",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L39 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-02]",
        "sourceDate": "2026-02-01"
      }
    ]
  },
  {
    "vendor": "GrowGuide",
    "kind": "data",
    "sells": "Per-lead bundles (no monthly fee)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Per-lead bundles (no monthly fee)",
        "price": 59,
        "currency": "EUR",
        "priceNote": "not_found / Exclusive lead from EUR 59 all-in (incl. ad costs) / Per-lead bundles (no monthly fee)",
        "pricingModel": "as sourced",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L53 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-25"
      }
    ]
  },
  {
    "vendor": "Hirebase",
    "kind": "data",
    "sells": "job postings dataset",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "job postings dataset",
        "price": 999,
        "currency": "USD",
        "priceNote": "$999 per 2M employer-sourced jobs (≈$0.0005 per job) / per-dataset bundle / job postings dataset",
        "pricingModel": "as sourced",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L40 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Hunter",
    "kind": "data",
    "sells": "Find work email; Verify email; email;email verification; monthly plans available",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "email;email verification",
        "price": 0.02,
        "currency": "USD",
        "priceNote": "0.02 / $34/mo billed annually for 2000 credits/mo (~$0.034 per email at 1000/mo volume) / email;email verification",
        "pricingModel": "per email",
        "source": "data-sources-exhaustive-20261128/cluster-A-clay-providers.csv L5 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-25"
      },
      {
        "actionKey": "",
        "service": "Enrichment",
        "price": null,
        "currency": "USD",
        "priceNote": "Enrichment 0.2 credit per call",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L9 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": null,
        "currency": "USD",
        "priceNote": "Domain Search / Email Finder 1 credit per email found",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L9 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "monthly plans available",
        "price": 0.0245,
        "currency": "USD",
        "priceNote": "0.0245 / 1 credit; Starter $49/mo = 2000 credits / email_find / monthly plans available",
        "pricingModel": "per month",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L21 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-31"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": null,
        "currency": "USD",
        "priceNote": "Email Verifier 0.5 credit per verified email (unknown free)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L9 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email — Discover/Email Count free. Plans: Fr",
        "price": 34,
        "currency": "USD",
        "priceNote": "Discover/Email Count free. Plans: Free 50 credits/mo, Starter $34/mo billed annually ($49 monthly) 2000 credits/mo, Growth $104/$149 10000, Scale $209/$299 25000. Separate API-only Data Platform prepaid: search credits $0.05 down to $0.005…",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L9 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 0,
        "currency": "USD",
        "priceNote": "0 — Free — USD ; 49 — Starter — USD ; 149 — Growth — USD ; 299 — Scale — USD ; 1 credit per email found — Credit rule — find — ; 1 credit per up to 10 emails found — Credit rule — bulk domain — ; 0.5 credit per email verified — Credit ru…",
        "pricingModel": "per email",
        "source": "platform-io-capture-20261129/clean/platform_commercial.csv L132–145 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ],
    "freeAllowance": "Free 50 credits/mo"
  },
  {
    "vendor": "IgniteRelief",
    "kind": "data",
    "sells": "No minimums, no contracts",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No minimums, no contracts",
        "price": 45,
        "currency": "USD",
        "priceNote": "not_found (no aged product) / $45 standard debt; $90 dual-qualified; tax $60-120; appointments $400-700 / No minimums, no contracts",
        "pricingModel": "as sourced",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L18 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11-26 (crawl)]",
        "sourceDate": "2026-11-26"
      }
    ]
  },
  {
    "vendor": "InsuranceLeadCo",
    "kind": "data",
    "sells": "Prepaid wallet",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Prepaid wallet",
        "price": 1.6,
        "currency": "USD",
        "priceNote": "Aged Medicare from $1.60/record / Exclusive from $22.40-26.60; live transfer $56-66.50 / Prepaid wallet",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L23 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11-27 (rate card checked)]",
        "sourceDate": "2026-11-27"
      }
    ]
  },
  {
    "vendor": "InsureLeads",
    "kind": "data",
    "sells": "$2500 launch for exclusive; aged no minimum; Exclusive campaigns $2500 launch; aged no minimum; Fresh exclusive lead / contact-verified lead / live transfer / aged l…",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "$2500 launch for exclusive; aged no minimum",
        "price": 0.5,
        "currency": "USD",
        "priceNote": "Aged $0.50/record (365d+) / Exclusive web $50; live transfer $110 / $2500 launch for exclusive; aged no minimum",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L12 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11-04 (updated)]",
        "sourceDate": "2026-11-04"
      },
      {
        "actionKey": "",
        "service": "$2500 launch for exclusive; aged no minimum — Aged $2/record (365d+) / Exclusive w",
        "price": 2,
        "currency": "USD",
        "priceNote": "Aged $2/record (365d+) / Exclusive web $125; live transfer $275 / $2500 launch for exclusive; aged no minimum",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L13 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11-04 (updated)]",
        "sourceDate": "2026-11-04"
      },
      {
        "actionKey": "",
        "service": "Exclusive campaigns $2500 launch; aged no minimum",
        "price": 0.25,
        "currency": "USD",
        "priceNote": "Aged $0.25/record (365d+) / Exclusive web $35; live transfer $90 / Exclusive campaigns $2500 launch; aged no minimum",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L11 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11-04 (updated)]",
        "sourceDate": "2026-11-04"
      },
      {
        "actionKey": "",
        "service": "Fresh exclusive lead / contact-verified lead / live transfer / aged l…",
        "price": null,
        "currency": "USD",
        "priceNote": "aged 0.25-12 by vertical and age band (own aged page, updated 2026-11-04); fresh exclusive final expense 50, contact-verified 70, live transfer 110 (OwnersLift read of its rate card, 2026-10-31) - CONFLICT kept: earlier sweep recorded fres…",
        "pricingModel": "as sourced",
        "source": "us-market-pass-20261128/us_roster.csv L89 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: updated 2026-11-04]",
        "sourceDate": "2026-11-04"
      }
    ]
  },
  {
    "vendor": "Intellig",
    "kind": "data",
    "sells": "data queries",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "data queries",
        "price": 5,
        "currency": "USD",
        "priceNote": "$5 per query flat, no minimum / per-query / data queries",
        "pricingModel": "per query",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L47 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "IntentLeads",
    "kind": "data",
    "sells": "$250 top-up minimum; Prepaid balance; top-ups from $250",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "$250 top-up minimum",
        "price": 0.1,
        "currency": "USD",
        "priceNote": "0.10 / per-lead price 10 cents falling to 5 cents at volume; prepaid balance top-ups from $250 / intent_record_with_contacts / $250 top-up minimum",
        "pricingModel": "as sourced",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L24 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-27"
      },
      {
        "actionKey": "",
        "service": "Prepaid balance; top-ups from $250",
        "price": 0.1,
        "currency": "USD",
        "priceNote": "10c falling to 5c per lead (self-export) / Shared web $15-20; exclusive $18-38 (comparators on page) / Prepaid balance; top-ups from $250",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L29 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-27"
      }
    ]
  },
  {
    "vendor": "Invention Solar",
    "kind": "data",
    "sells": "not_found; Solar lead by age tier",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "not_found",
        "price": 0.5,
        "currency": "USD",
        "priceNote": "$0.50/lead (oldest) / $2.00/lead (freshest aged) / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L32 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-13"
      },
      {
        "actionKey": "",
        "service": "Solar lead by age tier",
        "price": 3.0,
        "currency": "USD",
        "priceNote": "3.00 (0-7 days) down to 0.50 (91+ days) per lead [via VA Horizon benchmark table, Oct 2026 - single secondary source] / Solar lead by age tier",
        "pricingModel": "per lead",
        "source": "us-market-pass-20261128/us_roster.csv L91 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: Oct 2026]",
        "sourceDate": "2026-10-01"
      }
    ]
  },
  {
    "vendor": "JobsPipe",
    "kind": "data",
    "sells": "job postings data",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "job postings data",
        "price": 49,
        "currency": "USD",
        "priceNote": "$49/mo for 25,000 jobs; $1.33 per 1,000 jobs (Scale); $1.30 (Business) / subscription / job postings data",
        "pricingModel": "per 1,000",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L21 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Kitt AI (Trykitt.ai)",
    "kind": "data",
    "sells": "Verify email",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 0.005,
        "currency": "USD",
        "priceNote": "PAYG integrators: $0.005/found email (first 1M",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L58 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — then $0.0025)",
        "price": 0.0025,
        "currency": "USD",
        "priceNote": "then $0.0025)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L58 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — +$5/user capacity",
        "price": 5,
        "currency": "USD",
        "priceNote": "+$5/user capacity",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L58 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 0.0015,
        "currency": "USD",
        "priceNote": "$0.0015/verification (then $0.0004/ per datacircle)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L58 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Kontabase",
    "kind": "data",
    "sells": "One-time payment; free 50-row sample",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "One-time payment; free 50-row sample",
        "price": 199,
        "currency": "EUR",
        "priceNote": "EUR 199 per full country file one-time (e.g. NL 1.73M companies, ~EUR 0.0001/company) / EUR 29-199 per country by size / One-time payment; free 50-row sample",
        "pricingModel": "one-off",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L83 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-10-11 (figures date)]",
        "sourceDate": "2026-10-11"
      }
    ],
    "freeAllowance": "free 50-row sample"
  },
  {
    "vendor": "L&F HR Global (Lyon & Fiurex)",
    "kind": "data",
    "sells": "Monthly subscription; compliance review to activate",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Monthly subscription; compliance review to activate",
        "price": 5000,
        "currency": "USD",
        "priceNote": "$5000/mo pre-tax for up to 150K records (Launch) / $15000/mo pre-tax full 800M+ records (Unlimited) / Monthly subscription; compliance review to activate",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L78 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-09-05 (terms version)]",
        "sourceDate": "2026-09-05"
      }
    ]
  },
  {
    "vendor": "LeadConcepts",
    "kind": "data",
    "sells": "Quote-only; minimums not published",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Quote-only; minimums not published",
        "price": 550,
        "currency": "USD",
        "priceNote": "$550-750 per 1000 mailers (agent-reported) / $25/lead FE mail; $30/lead Medicare mail / Quote-only; minimums not published",
        "pricingModel": "per 1,000",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L28 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11 (crawl)]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "LeadHeroes",
    "kind": "data",
    "sells": "not_found",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "not_found",
        "price": 2,
        "currency": "USD",
        "priceNote": "Aged $2-5/lead; telemarketed as low as $7-10/lead / not_found / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L26 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-07]",
        "sourceDate": "2026-07-01"
      }
    ]
  },
  {
    "vendor": "LeadHub EDU",
    "kind": "data",
    "sells": "25-lead monthly minimum",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "25-lead monthly minimum",
        "price": 150,
        "currency": "USD",
        "priceNote": "not_found / $150/exclusive lead flat, any program / 25-lead monthly minimum",
        "pricingModel": "as sourced",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L58 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11-28 (crawl)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "LeadIQ",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan",
        "price": null,
        "currency": "USD",
        "priceNote": "Free 50 credits/mo",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L60 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Pro $150/mo annual cited (slider ent",
        "price": 150,
        "currency": "USD",
        "priceNote": "Pro $150/mo annual cited (slider entry $200/mo in another Nov check)",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L60 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ],
    "freeAllowance": "Free 50 credits/mo"
  },
  {
    "vendor": "LeadOcean",
    "kind": "data",
    "sells": "lead data (rate-based, no credits)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "lead data (rate-based, no credits)",
        "price": 97,
        "currency": "USD",
        "priceNote": "$97/mo flat, rate-based / subscription / lead data (rate-based, no credits)",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L46 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "LinkFetch",
    "kind": "data",
    "sells": "Find company (search); job postings, company records",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "get_job 1",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L42 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — profile via connected account 5",
        "price": null,
        "currency": "USD",
        "priceNote": "profile via connected account 5",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L42 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — packs 1000 credits $19 ($0.019/credi",
        "price": 19,
        "currency": "USD",
        "priceNote": "packs 1000 credits $19 ($0.019/credit)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L42 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — 5000 $79 ($0.0158)",
        "price": 5000,
        "currency": "USD",
        "priceNote": "5000 $79 ($0.0158)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L42 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — 20000 $189 ($0.00945)",
        "price": 20000,
        "currency": "USD",
        "priceNote": "20000 $189 ($0.00945)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L42 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — credits valid 12 months",
        "price": null,
        "currency": "USD",
        "priceNote": "credits valid 12 months",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L42 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_company",
        "service": "Find company (search)",
        "price": null,
        "currency": "USD",
        "priceNote": "company search/get 1",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L42 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "job postings, company records",
        "price": 0.019,
        "currency": "USD",
        "priceNote": "$0.019/credit entry (1,000 credits $19) down to $0.00945 (20,000 credits $189); jobs search 1 credit returns up to 50 jobs = $0.19-0.38 per 1,000 jobs (cheapest jobs route found); company record 1 credit; credits valid 12 months; 500 free …",
        "pricingModel": "per 1,000",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L23 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Search",
        "price": null,
        "currency": "USD",
        "priceNote": "Flat per request: jobs search 1 credit (up to 50 jobs REST / 20 via MCP)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L42 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "ListShack",
    "kind": "data",
    "sells": "not_found",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "not_found",
        "price": 0.75,
        "currency": "USD",
        "priceNote": "$0.75-2.50/lead / not_found / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L25 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026 (possibly outdated - page ~220d old)]",
        "sourceDate": "2026-01-01"
      }
    ]
  },
  {
    "vendor": "Lusha",
    "kind": "data",
    "sells": "Find mobile number; monthly plans available",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 2,
        "currency": "USD",
        "priceNote": "Email reveal 1 credit, phone 5, company profile via API 1, waterfall email 2 / phone 8, API/MCP call 1 credit per 1-25 results, signals/premium enrichment 1 per data point",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L13 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "monthly plans available",
        "price": 0.094,
        "currency": "USD",
        "priceNote": "0.094 / 1 credit; Starter $37.45/mo annual = 400 credits/mo / email / monthly plans available",
        "pricingModel": "per month",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L11 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-01"
      },
      {
        "actionKey": "",
        "service": "monthly plans available — 0.468 / 5 credits per official Lusha",
        "price": 0.468,
        "currency": "USD",
        "priceNote": "0.468 / 5 credits per official Lusha documentation (Oct 2026) / phone / monthly plans available",
        "pricingModel": "as sourced",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L12 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-01"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 37.45,
        "currency": "USD",
        "priceNote": "plans: Free 40 credits/mo, Starter $37.45/user/mo annual 4800 credits/yr, Pro $52.45 annual 7200/yr, Premium $299.95 annual 40800/yr, Scale custom",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L13 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ],
    "freeAllowance": "Free 40 credits/mo"
  },
  {
    "vendor": "Mailbanger UK Business Database",
    "kind": "data",
    "sells": "UK business file (name, address, industry; email/phone/website where …",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "UK business file (name, address, industry; email/phone/website where …",
        "price": 499,
        "currency": "USD",
        "priceNote": "US$499 one-time, unlimited use; no company numbers or incorporation dates / one-time file purchase / UK business file (name, address, industry; email/phone/website where available)",
        "pricingModel": "one-off",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L33 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "MixRank",
    "kind": "data",
    "sells": "technographics, company data, job posts data",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "technographics, company data, job posts data",
        "price": 1000,
        "currency": "USD",
        "priceNote": "Data APIs from $1,000/mo each; LiveScan $1,500/mo / annual subscription only / technographics, company data, job posts data",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L7 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Modash",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 14700,
        "currency": "USD",
        "priceNote": "Enterprise from $14700/yr",
        "pricingModel": "per year",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L67 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — API sold separately: Raw API from $1",
        "price": 10000,
        "currency": "USD",
        "priceNote": "API sold separately: Raw API from $10000/yr",
        "pricingModel": "per year",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L67 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Discovery API from $16200/yr",
        "price": 16200,
        "currency": "USD",
        "priceNote": "Discovery API from $16200/yr",
        "pricingModel": "per year",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L67 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 199,
        "currency": "USD",
        "priceNote": "Platform: Essentials $199/mo billed yearly",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L67 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Performance $499/mo",
        "price": 499,
        "currency": "USD",
        "priceNote": "Performance $499/mo",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L67 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Search",
        "price": null,
        "currency": "USD",
        "priceNote": "Discovery credits e.g. search 0.01cr/result",
        "pricingModel": "per result",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L67 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Search — AI search 0.025cr/result",
        "price": null,
        "currency": "USD",
        "priceNote": "AI search 0.025cr/result",
        "pricingModel": "per result",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L67 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Modernize (QuinStreet)",
    "kind": "data",
    "sells": "No public rate card; account-manager quote",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No public rate card; account-manager quote",
        "price": 35,
        "currency": "USD",
        "priceNote": "not_found / Shared est. $35-90/lead; solar reported $100+; exclusive est. $200-500 / No public rate card; account-manager quote",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L40 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11 (crawl)]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "MoltSets",
    "kind": "data",
    "sells": "Find mobile number; email;mobile;company",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 1000,
        "currency": "USD",
        "priceNote": "Flat rate: Free 1000 calls lifetime",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L59 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "email;mobile;company",
        "price": 0,
        "currency": "USD",
        "priceNote": "0 / flat from $27/mo (unlimited core enrichment within fair-use/rate limits; mobile via phone tokens from $27/mo for 180 tokens) / email;mobile;company",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-A-clay-providers.csv L22 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-25"
      },
      {
        "actionKey": "",
        "service": "Enrichment",
        "price": null,
        "currency": "USD",
        "priceNote": "unlimited enrichment within rate limits (e.g. Solo 1K records/5h)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L59 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.15,
        "currency": "USD",
        "priceNote": "mobiles add-on $0.15/token",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L59 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 27,
        "currency": "USD",
        "priceNote": "Solo $27/mo",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L59 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Pro $97/mo",
        "price": 97,
        "currency": "USD",
        "priceNote": "Pro $97/mo",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L59 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Team $397/mo",
        "price": 397,
        "currency": "USD",
        "priceNote": "Team $397/mo",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L59 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Max $997/mo cited",
        "price": 997,
        "currency": "USD",
        "priceNote": "Max $997/mo cited",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L59 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ],
    "freeAllowance": "Free 1000 calls lifetime"
  },
  {
    "vendor": "Mortgage Leads Co",
    "kind": "data",
    "sells": "None - buy one at a time; None; wallet packs from $250",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "None - buy one at a time",
        "price": 0.3,
        "currency": "USD",
        "priceNote": "$0.30/lead (360d+); -20% at 1000+ / $2.63/lead (30-59d) / None - buy one at a time",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L15 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-25"
      },
      {
        "actionKey": "",
        "service": "None; wallet packs from $250",
        "price": 6,
        "currency": "USD",
        "priceNote": "Shared from $6/lead (poor credit purchase) / Exclusive up to $41.25 (reverse); live transfer up to $112.50 / None; wallet packs from $250",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L16 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-25"
      }
    ]
  },
  {
    "vendor": "MyBuilder",
    "kind": "data",
    "sells": "No joining/membership fee",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No joining/membership fee",
        "price": 7,
        "currency": "GBP",
        "priceNote": "not_found / Shortlist fee from GBP 7 ex VAT official; reported GBP 5-35/lead (up to ~GBP 100 extensions) / No joining/membership fee",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L47 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-02"
      }
    ]
  },
  {
    "vendor": "Naukrigulf",
    "kind": "data",
    "sells": "Plan purchase",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan purchase",
        "price": 200,
        "currency": "USD",
        "priceNote": "$200 for 3-day CV search (100 CV views / 300 emails) / $450 for 7-day + 5 job postings (250 CV views / 750 emails) / Plan purchase",
        "pricingModel": "as sourced",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L81 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11-27 (crawl)]",
        "sourceDate": "2026-11-27"
      }
    ]
  },
  {
    "vendor": "NCHCR",
    "kind": "data",
    "sells": "One-time perpetual licences $300-2750",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "One-time perpetual licences $300-2750",
        "price": 2750,
        "currency": "USD",
        "priceNote": "Physician database perpetual licence $2750 (1.03M records, ~$0.003/record) / PA database licence $300; membership $150/mo; Passive Candidate DB $150-250/mo / One-time perpetual licences $300-2750",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L79 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11 (profile)]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Need-A-Lead",
    "kind": "data",
    "sells": "not_found",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "not_found",
        "price": 31,
        "currency": "USD",
        "priceNote": "not_found / $31-35/lead fixed price (direct mail); roundups $25-45 / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L27 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-07]",
        "sourceDate": "2026-07-01"
      }
    ]
  },
  {
    "vendor": "Networx",
    "kind": "data",
    "sells": "$150-300 refundable deposit",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "$150-300 refundable deposit",
        "price": 10,
        "currency": "USD",
        "priceNote": "not_found / Shared $10-100/lead; exclusive $15-120/lead / $150-300 refundable deposit",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L41 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-09 (approx)]",
        "sourceDate": "2026-09-01"
      }
    ]
  },
  {
    "vendor": "NeverBounce",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 8,
        "currency": "USD",
        "priceNote": "PAYG 1000 credits $8 ($0.008/credit) falling to $0.002 at 2M pack",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L24 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — 1 credit/unique valid email",
        "price": null,
        "currency": "USD",
        "priceNote": "1 credit/unique valid email",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L24 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 49,
        "currency": "USD",
        "priceNote": "Growth $49/mo up to 10000 emails/mo",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L24 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "OpenCorporates",
    "kind": "data",
    "sells": "company registry data (global)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "company registry data (global)",
        "price": 2250,
        "currency": "GBP",
        "priceNote": "Essentials £2,250/yr (500 API calls/mo); Starter £6,600/yr; Basic £12,000/yr; free 200 requests/mo / annual subscription / company registry data (global)",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L17 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Outscraper",
    "kind": "data",
    "sells": "Verify email; Find mobile number",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 3,
        "currency": "USD",
        "priceNote": "Emails & Contacts 500 free then $3/1K",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L54 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 5,
        "currency": "USD",
        "priceNote": "Phone Lookup $5/1K",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L54 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 3,
        "currency": "USD",
        "priceNote": "PAYG no subscription: Google Maps 500 free/30d then $3/1K to 100K then $1/1K",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L54 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 3,
        "currency": "USD",
        "priceNote": "Email Verifier 25 free then $3/1K",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L54 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Oxylabs",
    "kind": "data",
    "sells": "web scraper APIs (search, ecommerce, general web)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 0.5,
        "currency": "USD",
        "priceNote": "Scrape from $0.50/1K results (Amazon no-JS)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L47 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Google $1.00/1K no-JS $1.35 JS",
        "price": 1.0,
        "currency": "USD",
        "priceNote": "Google $1.00/1K no-JS $1.35 JS",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L47 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Other $1.15/1K",
        "price": 1.15,
        "currency": "USD",
        "priceNote": "Other $1.15/1K",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L47 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 15,
        "currency": "USD",
        "priceNote": "plans Starter $15/mo in Nov 2026 check (older $49 Micro listed Jun 2026)",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L47 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "web scraper APIs (search, ecommerce, general web)",
        "price": 0.5,
        "currency": "USD",
        "priceNote": "from $0.50 per 1,000 results down to $0.25 at 10M+ volume; success-based billing / per-1,000-results subscription / web scraper APIs (search, ecommerce, general web)",
        "pricingModel": "per 1,000",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L27 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "PhantomBuster",
    "kind": "data",
    "sells": "scraping/automation outputs (LinkedIn, web), email credits",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 159,
        "currency": "USD",
        "priceNote": "Grow $159 ($128) 80h",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L52 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Scale $439 ($352) 300h",
        "price": 439,
        "currency": "USD",
        "priceNote": "Scale $439 ($352) 300h",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L52 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 69,
        "currency": "USD",
        "priceNote": "plans meter execution hours/slots: Start $69/mo ($56 annual) 20h 500 email credits",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L52 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "scraping/automation outputs (LinkedIn, web), email credits",
        "price": 69,
        "currency": "USD",
        "priceNote": "time-based not per record: Start $69/mo (20 execution hrs + 500 email credits); Grow $159; Scale $439; derived ~$0.012 per search-export lead on Start (third-party math) / subscription (execution time) / scraping/automation outputs (Linked…",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L15 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-09"
      }
    ]
  },
  {
    "vendor": "PinPoint Legal Marketing",
    "kind": "data",
    "sells": "Typical starting order ~$8000-10000 prepaid",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Typical starting order ~$8000-10000 prepaid",
        "price": 100,
        "currency": "USD",
        "priceNote": "not_found / Exclusive general PI $100-150/lead; car accident $350-550; workers comp $125-200 / Typical starting order ~$8000-10000 prepaid",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L54 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11 (updated 11d before crawl)]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Pipl (now Elephant)",
    "kind": "data",
    "sells": "identity / fraud data (person search)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "identity / fraud data (person search)",
        "price": 10,
        "currency": "USD",
        "priceNote": "quote-only enterprise; buyer-reported median ~$10K/yr, range $8K-$55.6K (conflict: gtmstack says likely $50K+/yr — both kept); per-query price not_found / annual contract / identity / fraud data (person search)",
        "pricingModel": "per year",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L35 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-10"
      }
    ]
  },
  {
    "vendor": "Porch",
    "kind": "data",
    "sells": "not_found",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "not_found",
        "price": 15,
        "currency": "USD",
        "priceNote": "not_found / $15-85/lead / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L42 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-09]",
        "sourceDate": "2026-09-01"
      }
    ]
  },
  {
    "vendor": "PredictLeads",
    "kind": "data",
    "sells": "company events, technographics, job data",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 0.03,
        "currency": "USD",
        "priceNote": "Current pricing page: 1 credit = $0.03 headline",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L31 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Discover 1 credit/result",
        "price": null,
        "currency": "USD",
        "priceNote": "Discover 1 credit/result",
        "pricingModel": "per result",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L31 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Track 1 credit/signal with filters o",
        "price": null,
        "currency": "USD",
        "priceNote": "Track 1 credit/signal with filters or 0.1 without",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L31 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — packs $0.04 entry down to $0.0025 la",
        "price": 0.04,
        "currency": "USD",
        "priceNote": "packs $0.04 entry down to $0.0025 largest",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L31 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — credits valid 12 months",
        "price": null,
        "currency": "USD",
        "priceNote": "credits valid 12 months",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L31 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "company events, technographics, job data",
        "price": 40,
        "currency": "USD",
        "priceNote": "API from $40/mo; $0.04 down to $0.002 per credit; 100 free credits/mo / credits / company events, technographics, job data",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L19 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Enrichment",
        "price": 1000,
        "currency": "USD",
        "priceNote": "Enrich 1 credit/page up to 1000 results",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L31 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ],
    "freeAllowance": "100 free credits/mo"
  },
  {
    "vendor": "Premium Qualified Leads",
    "kind": "data",
    "sells": "Pilot up to 100 leads/mo; Exclusive lead by vertical",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pilot up to 100 leads/mo",
        "price": 100,
        "currency": "USD",
        "priceNote": "not_found / MCA leads $100-475; MCA debt relief $120-250; debt relief $50-90; tax debt $60-120 / Pilot up to 100 leads/mo",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L19 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11-26 (crawl)]",
        "sourceDate": "2026-11-26"
      },
      {
        "actionKey": "",
        "service": "Exclusive lead by vertical",
        "price": 120,
        "currency": "USD",
        "priceNote": "MCA 100-475; MCA debt relief 120-250; debt relief 50-90; tax debt 60-120 per exclusive lead; bankruptcy quoted / Exclusive lead by vertical",
        "pricingModel": "as sourced",
        "source": "us-market-pass-20261128/us_roster.csv L87 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Prometiam",
    "kind": "data",
    "sells": "EU company registry data",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "EU company registry data",
        "price": 9.99,
        "currency": "EUR",
        "priceNote": "€9.99/mo for 1,000 credits / credits / EU company registry data",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L41 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "PropertyRadar",
    "kind": "data",
    "sells": "Subscription",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Subscription",
        "price": 119,
        "currency": "USD",
        "priceNote": "not_found / $119-599/mo subscription / Subscription",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L61 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-06"
      }
    ]
  },
  {
    "vendor": "PropStream",
    "kind": "data",
    "sells": "$99-699/mo subscription; 7-day trial",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "$99-699/mo subscription; 7-day trial",
        "price": 99,
        "currency": "USD",
        "priceNote": "Subscription $99/mo incl. 25000 exports (~$0.004/record at full use, ASSUMPTION on utilisation); skip trace 12c/contact / Elite $699/mo incl. 100000 exports; skip trace 10c/contact on higher tiers / $99-699/mo subscription; 7-day trial",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L59 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-08-05"
      }
    ]
  },
  {
    "vendor": "QuoteWizard (LendingTree)",
    "kind": "data",
    "sells": "Bankrate comparator: $20000/mo minimum reported for Bankrate (not Len…; not_found",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Bankrate comparator: $20000/mo minimum reported for Bankrate (not Len…",
        "price": 30,
        "currency": "USD",
        "priceNote": "not_found / $30-100/lead reported (one request to up to 5 lenders) / Bankrate comparator: $20000/mo minimum reported for Bankrate (not LendingTree)",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L35 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-15"
      },
      {
        "actionKey": "",
        "service": "not_found",
        "price": 3,
        "currency": "USD",
        "priceNote": "not_found / $3-50/lead (shared max 4 agents; exclusive tier higher) / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L21 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-05]",
        "sourceDate": "2026-05-01"
      }
    ]
  },
  {
    "vendor": "Rankings.io (market benchmark)",
    "kind": "data",
    "sells": "not_found",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "not_found",
        "price": 50,
        "currency": "USD",
        "priceNote": "Shared form-fill $50-150/lead / Exclusive live transfer $250-600+; truck accident $500-1500+ / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L56 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026 (analysis of $3.3M spend)]",
        "sourceDate": "2026-01-01"
      }
    ]
  },
  {
    "vendor": "RB2B",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan",
        "price": 0,
        "currency": "USD",
        "priceNote": "Web pricing only: Free $0 company-level 150 resolutions/mo",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L64 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Starter $79/mo 300 resolutions overa",
        "price": 79,
        "currency": "USD",
        "priceNote": "Starter $79/mo 300 resolutions overage $0.45/resolution",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L64 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Pro from $149/mo",
        "price": 149,
        "currency": "USD",
        "priceNote": "Pro from $149/mo",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L64 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Pro+ from $199/mo overage $0.25/reso",
        "price": 199,
        "currency": "USD",
        "priceNote": "Pro+ from $199/mo overage $0.25/resolution",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L64 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "RocketReach",
    "kind": "data",
    "sells": "Find mobile number; monthly plans from $39/mo",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Standard API lookup 1 export per lookup returning data",
        "pricingModel": "per lookup",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L14 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 2,
        "currency": "USD",
        "priceNote": "Universal credits: person search 1 credit/page up to 100, company search 2/page, professional email 2/profile, personal email 3, phone 6, detailed enrichment 1, email verify 1 verification credit (refunded if unknown)",
        "pricingModel": "per profile",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L14 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "monthly plans from $39/mo",
        "price": 0.316,
        "currency": "USD",
        "priceNote": "0.316 / 1 lookup per profile reveal; Pro $79/mo = 250 lookups/mo / lookup_email_or_phone / monthly plans from $39/mo",
        "pricingModel": "per month",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L10 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-18"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 33,
        "currency": "USD",
        "priceNote": "plans: Essentials $33/mo annual ($399/yr, 1200 exports/yr), Pro $75 annual ($899, 3600), Ultimate $142 annual ($1699, 20000), Custom from $6000/yr",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L14 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Second Chance Leads",
    "kind": "data",
    "sells": "250 leads / $125",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "250 leads / $125",
        "price": 0.02,
        "currency": "USD",
        "priceNote": "$0.02/lead (50000) / $0.50/lead (250) / 250 leads / $125",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L14 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-09 (updated ~61d before Nov 2026 crawl)]",
        "sourceDate": "2026-09-01"
      }
    ]
  },
  {
    "vendor": "SeniorLeadsCo",
    "kind": "data",
    "sells": "None - buy aged one at a time",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "None - buy aged one at a time",
        "price": 7.0,
        "currency": "USD",
        "priceNote": "Aged 30d-1yr priced for dialer campaigns (price not_found) / From $7.00/lead (bid-based); exclusive 7-day window / None - buy aged one at a time",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L24 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11-27 (crawl)]",
        "sourceDate": "2026-11-27"
      }
    ]
  },
  {
    "vendor": "Serper",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 50,
        "currency": "USD",
        "priceNote": "Prepaid packs: Starter $50/50K $1.00/1K",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L53 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Standard $375/500K $0.75/1K",
        "price": 375,
        "currency": "USD",
        "priceNote": "Standard $375/500K $0.75/1K",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L53 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Scale $1250/2.5M $0.50/1K",
        "price": 1250,
        "currency": "USD",
        "priceNote": "Scale $1250/2.5M $0.50/1K",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L53 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Ultimate $3750/12.5M $0.30/1K",
        "price": 3750,
        "currency": "USD",
        "priceNote": "Ultimate $3750/12.5M $0.30/1K",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L53 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — credits expire 6 months",
        "price": null,
        "currency": "USD",
        "priceNote": "credits expire 6 months",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L53 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Service Direct",
    "kind": "data",
    "sells": "not_found; Pay-per-call lead (buyer sets own CPL, adjustable in real time)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "not_found",
        "price": 25,
        "currency": "USD",
        "priceNote": "not_found / $25-200+ per qualified call / not_found",
        "pricingModel": "as sourced",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L43 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-09]",
        "sourceDate": "2026-09-01"
      },
      {
        "actionKey": "",
        "service": "Pay-per-call lead (buyer sets own CPL, adjustable in real time)",
        "price": 40,
        "currency": "USD",
        "priceNote": "~40 per call average across home-service trades [SINGLE-SOURCE: via GTPR's own comparison page] / Pay-per-call lead (buyer sets own CPL, adjustable in real time)",
        "pricingModel": "as sourced",
        "source": "us-market-pass-20261128/us_roster.csv L101 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: updated 2026-05-04]",
        "sourceDate": "2026-05-04"
      }
    ]
  },
  {
    "vendor": "SignalHire",
    "kind": "data",
    "sells": "Find mobile number; contact reveal (email, phone) from profiles",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "company lookup 1 company credit",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L19 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "contact reveal (email, phone) from profiles",
        "price": 0.069,
        "currency": "USD",
        "priceNote": "1 credit = 1 contact reveal charged only on hit; email ≈$0.069-0.082; phone ≈$0.159; plans $49-$99/mo; Scale = bulk database licensing (custom) / credits / contact reveal (email, phone) from profiles",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L13 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 1,
        "currency": "USD",
        "priceNote": "1 contact credit per successful reveal (email or phone, only on hit)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L19 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number — plans Emails $69/mo ($57 annual) 100",
        "price": 69,
        "currency": "USD",
        "priceNote": "plans Emails $69/mo ($57 annual) 1000 credits/mo, Phones/Emails&Phones $69 ($57) 435/mo, Unlimited $79-$99/mo ($63-$83 annual) capped 2000 credits/mo in terms, Scale bulk quote",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L19 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "SMARTe",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "1 credit/call for person/email endpoints per Datacircle from docs.smarte.pro)",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L37 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Enterprise credits $0.30 falling to",
        "price": 0.3,
        "currency": "USD",
        "priceNote": "Enterprise credits $0.30 falling to $0.20 at 1M",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L37 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Enrichment",
        "price": 15000,
        "currency": "USD",
        "priceNote": "enrichment sold enterprise from $15000/yr per vendor blog",
        "pricingModel": "per year",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L37 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 25,
        "currency": "USD",
        "priceNote": "Self-serve Pro $25/mo 1000 credits ($25/1000 calls",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L37 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "SmartFinancial",
    "kind": "data",
    "sells": "not_found",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "not_found",
        "price": 10,
        "currency": "USD",
        "priceNote": "High-risk bulk reported $10-12/lead / Data leads $25-45; live transfers billed per call / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L22 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-19"
      }
    ]
  },
  {
    "vendor": "Snov.io",
    "kind": "data",
    "sells": "Verify email; Find mobile number",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.02,
        "currency": "USD",
        "priceNote": "phones via separate tokens $0.02 each reported",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L18 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 39,
        "currency": "USD",
        "priceNote": "plans Starter $39/mo 1000 credits, Pro S $99 5000, Pro M $189 20000, Pro L $369 50000, Ultra $738 100000",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L18 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": null,
        "currency": "USD",
        "priceNote": "1 credit per prospect/email found/verification, 0 for empty results (per API reference summary)",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L18 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "SolarReviews",
    "kind": "data",
    "sells": "not_found",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "not_found",
        "price": 25,
        "currency": "USD",
        "priceNote": "not_found / $25-300/lead (sold to 1-4 companies; avg 2.3) / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L31 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-13"
      }
    ]
  },
  {
    "vendor": "Solvari",
    "kind": "data",
    "sells": "Package EUR 49-249/mo",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Package EUR 49-249/mo",
        "price": 1,
        "currency": "EUR",
        "priceNote": "~EUR 1/credit (BE site) / 10-20 credits/lead (up to 40) = ~EUR 10-40/lead; plus EUR 49-249/mo package / Package EUR 49-249/mo",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L50 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-10]",
        "sourceDate": "2026-10-01"
      }
    ]
  },
  {
    "vendor": "StepStone DirectSearch",
    "kind": "data",
    "sells": "Per-user licence",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Per-user licence",
        "price": 5499,
        "currency": "EUR",
        "priceNote": "EUR 5499/user/yr (360 days; up to 150 profile interactions/mo) / EUR 899/user for 30 days / Per-user licence",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L80 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2024-12]",
        "sourceDate": "2024-12-01"
      }
    ]
  },
  {
    "vendor": "Store Leads",
    "kind": "data",
    "sells": "ecommerce store data (Shopify etc.)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "any 2 platforms)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L29 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — rate limit 3 req/sec per Datacircle",
        "price": null,
        "currency": "USD",
        "priceNote": "rate limit 3 req/sec per Datacircle",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L29 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "ecommerce store data (Shopify etc.)",
        "price": 75,
        "currency": "USD",
        "priceNote": "Premium $75/mo (no export/API); Pro $250/mo (export+API); Elite $450/mo; Enterprise $950/mo / flat subscription / ecommerce store data (Shopify etc.)",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L10 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 450,
        "currency": "USD",
        "priceNote": "Elite $450/mo all platforms",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L29 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Enterprise $950/mo higher API limits",
        "price": 950,
        "currency": "USD",
        "priceNote": "Enterprise $950/mo higher API limits",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L29 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Search",
        "price": 250,
        "currency": "USD",
        "priceNote": "Flat subscription not per-call: API included from Pro $250/mo (unlimited searches",
        "pricingModel": "per month",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L29 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "StoreCensus",
    "kind": "data",
    "sells": "ecommerce store data",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "ecommerce store data",
        "price": 49,
        "currency": "USD",
        "priceNote": "$49-$149/mo credit plans / credits / ecommerce store data",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L42 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Sumble",
    "kind": "data",
    "sells": "Find mobile number; technographics, org charts, teams, hiring signals (from job posts)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "1cr per org/person/job plus paid fields",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L50 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — email reveal 10cr",
        "price": null,
        "currency": "USD",
        "priceNote": "email reveal 10cr",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L50 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": null,
        "currency": "USD",
        "priceNote": "phone reveal 80cr",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L50 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 500,
        "currency": "USD",
        "priceNote": "Free $0 500cr/mo",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L50 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Pro $99/user/mo 9900cr (~$0.01/cr)",
        "price": 99,
        "currency": "USD",
        "priceNote": "Pro $99/user/mo 9900cr (~$0.01/cr)",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L50 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "technographics, org charts, teams, hiring signals (from job posts)",
        "price": 99,
        "currency": "USD",
        "priceNote": "1 credit per organization/person/job post; email reveal 10 credits; phone reveal 80 credits; Pro $99/user/mo = 9,900 credits (≈$0.01/credit → org ≈$0.01; email ≈$0.10; phone ≈$0.80); free 500 credits/mo; unmatched inputs free / credits / t…",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L30 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-10"
      }
    ],
    "freeAllowance": "Free $0 500cr/mo"
  },
  {
    "vendor": "Techmap / JobDataFeeds",
    "kind": "data",
    "sells": "job postings data, country job feeds, archives",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "job postings data, country job feeds, archives",
        "price": 1,
        "currency": "USD",
        "priceNote": "API under $1 per 1,000 jobs; country feeds $9-$699/mo; archives $49-$5,999 one-time; via RapidAPI: Pro $29/mo 30,000 jobs, Ultra $99, Mega $299, overage $1-6 per 1,000 / subscription / per-1,000 / job postings data, country job feeds, arch…",
        "pricingModel": "per 1,000",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L20 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "The Companies API",
    "kind": "data",
    "sells": "company records (global)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "1 credit/company returned",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L32 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Scaleup $295/250000 ($0.00118)",
        "price": 295,
        "currency": "USD",
        "priceNote": "Scaleup $295/250000 ($0.00118)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L32 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Enterprise $595/500000",
        "price": 595,
        "currency": "USD",
        "priceNote": "Enterprise $595/500000",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L32 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — refresh=true +10 credits",
        "price": null,
        "currency": "USD",
        "priceNote": "refresh=true +10 credits",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L32 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — ask/context 10 credits",
        "price": null,
        "currency": "USD",
        "priceNote": "ask/context 10 credits",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L32 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "company records (global)",
        "price": 0.0019,
        "currency": "USD",
        "priceNote": "$0.0019 per company record (Startup $95/mo = 50,000 credits); Scaleup $295/250k; Enterprise $595/500k; 1 credit per company found, miss free / credits / company records (global)",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L11 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 95,
        "currency": "USD",
        "priceNote": "Startup $95/mo 50000 credits ($0.0019/record)",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L32 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — extra credits $2.50/$1.75/$1.50 per",
        "price": 2.5,
        "currency": "USD",
        "priceNote": "extra credits $2.50/$1.75/$1.50 per 1000 by plan",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L32 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "The Lead Store (CloudOne)",
    "kind": "data",
    "sells": "Wallet funding $10-10000; no subscription",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Wallet funding $10-10000; no subscription",
        "price": 5,
        "currency": "USD",
        "priceNote": "not_found / Subprime $5-74; near-prime $75-149; prime $150+ per lead (bid/max-CPL model) / Wallet funding $10-10000; no subscription",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L65 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11-28 (crawl)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "The Leads Warehouse (TLW)",
    "kind": "data",
    "sells": "not_found; Pay-per-call (exclusive inbound call)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "not_found",
        "price": 0.1,
        "currency": "USD",
        "priceNote": "Aged $0.10-10+/lead / Real-time $40-120; inbound calls $100-300+; appointments $200-400+ / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L33 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-07-30"
      },
      {
        "actionKey": "",
        "service": "Pay-per-call (exclusive inbound call)",
        "price": 105,
        "currency": "USD",
        "priceNote": "105 / USD per addiction treatment inbound call - own article + own YouTube video description, checked 2026-11-29; minimum 25 calls/day, scaling to 100/day / Pay-per-call (exclusive inbound call)",
        "pricingModel": "as sourced",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L44 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "",
        "service": "Pay-per-call (exclusive inbound call) — 105 / USD per addiction treatment in",
        "price": 105,
        "currency": "USD",
        "priceNote": "105 / USD per addiction treatment inbound call - own article + own YouTube video description, checked 2026-11-29; minimum 25 calls/day, scaling to 100/day / Pay-per-call (exclusive inbound call)",
        "pricingModel": "as sourced",
        "source": "global-supplier-sweep-20261128/parts/video-communities.csv L5 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "TheirStack",
    "kind": "data",
    "sells": "job postings, technographics, intent signals",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "API credits: 1 credit/job",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L30 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — 3 credits/company or tech stack",
        "price": null,
        "currency": "USD",
        "priceNote": "3 credits/company or tech stack",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L30 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — $45/5000",
        "price": 45,
        "currency": "USD",
        "priceNote": "$45/5000",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L30 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — $69/10000",
        "price": 69,
        "currency": "USD",
        "priceNote": "$69/10000",
        "pricingModel": "per 1,000",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L30 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — $85/20000",
        "price": 85,
        "currency": "USD",
        "priceNote": "$85/20000",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L30 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — $155/50000",
        "price": 155,
        "currency": "USD",
        "priceNote": "$155/50000",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L30 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — $225/100000",
        "price": 225,
        "currency": "USD",
        "priceNote": "$225/100000",
        "pricingModel": "per 1,000",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L30 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "job postings, technographics, intent signals",
        "price": 49,
        "currency": "USD",
        "priceNote": "API from $49/mo 1,500 credits; 1 credit = 1 job; 3 credits = company/tech/intent lookup; $32.67 per 1,000 jobs at entry down to $1.10 per 1,000 at 5M credits; full datasets quote-only / credits / job postings, technographics, intent signals",
        "pricingModel": "per 1,000",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L18 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 19,
        "currency": "USD",
        "priceNote": "NEW prices Nov 2026: $19/mo 1500 credits",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L30 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Thumbtack",
    "kind": "data",
    "sells": "No membership; weekly budget cap",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No membership; weekly budget cap",
        "price": 10,
        "currency": "USD",
        "priceNote": "not_found / $10-150+/contact (2026 study median $27.17); published comparisons $5-20 / No membership; weekly budget cap",
        "pricingModel": "per contact",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L37 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Trestle",
    "kind": "data",
    "sells": "Find mobile number; identity / phone data",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 0.015,
        "currency": "USD",
        "priceNote": "Smart CNAM $0.015",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L39 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Real Contact $0.03",
        "price": 0.03,
        "currency": "USD",
        "priceNote": "Real Contact $0.03",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L39 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — add-ons litigator/email deliverabili",
        "price": 0.005,
        "currency": "USD",
        "priceNote": "add-ons litigator/email deliverability +$0.005",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L39 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Decision Signals $0.10 per Nov 2026",
        "price": 0.1,
        "currency": "USD",
        "priceNote": "Decision Signals $0.10 per Nov 2026 summary",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L39 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.015,
        "currency": "USD",
        "priceNote": "Self-service PAYG per query: Phone Validation $0.015",
        "pricingModel": "per query",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L39 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number — Reverse Phone/Reverse Address/Find P",
        "price": 0.07,
        "currency": "USD",
        "priceNote": "Reverse Phone/Reverse Address/Find Person/Caller ID $0.07 each",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L39 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "identity / phone data",
        "price": 0.015,
        "currency": "USD",
        "priceNote": "from $0.015 per query / per-query / identity / phone data",
        "pricingModel": "per query",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L44 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "TrustATrader",
    "kind": "data",
    "sells": "12 months paid up front",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "12 months paid up front",
        "price": 150,
        "currency": "GBP",
        "priceNote": "not_found / Membership est. GBP 150-1200/yr; no per-lead price / 12 months paid up front",
        "pricingModel": "per year",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L48 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-05"
      }
    ]
  },
  {
    "vendor": "Trustoo",
    "kind": "data",
    "sells": "Monthly fee (amount not published)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Monthly fee (amount not published)",
        "price": 5,
        "currency": "EUR",
        "priceNote": "not_found / Reported EUR 5-40/request; monthly fee since 2025 / Monthly fee (amount not published)",
        "pricingModel": "as sourced",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L51 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-11]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "US Realtor List",
    "kind": "data",
    "sells": "One-time per city/state from $39",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "One-time per city/state from $39",
        "price": 1499,
        "currency": "USD",
        "priceNote": "Whole US $1499 for 461719 agents (~$0.003/agent) / $39 for up to 249 agents (~$0.16/agent) / One-time per city/state from $39",
        "pricingModel": "one-off",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L76 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-17"
      }
    ]
  },
  {
    "vendor": "USLeadList",
    "kind": "data",
    "sells": "Monthly county files",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Monthly county files",
        "price": 1.3,
        "currency": "USD",
        "priceNote": "not_found / $1.30-1.80/lead standard; skip tracing $0.15/lead / Monthly county files",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L63 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-06"
      }
    ]
  },
  {
    "vendor": "Versium",
    "kind": "data",
    "sells": "Verify email",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 250,
        "currency": "USD",
        "priceNote": "Credit Packages from $250/5000 match credits $0.05-$0.02/cr",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L62 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Annual from $5000/yr 250000cr $0.02",
        "price": 5000,
        "currency": "USD",
        "priceNote": "Annual from $5000/yr 250000cr $0.02 down to $0.005/cr",
        "pricingModel": "per year",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L62 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — alt email 1cr",
        "price": null,
        "currency": "USD",
        "priceNote": "alt email 1cr",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L62 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": null,
        "currency": "USD",
        "priceNote": "e.g. email validation 0.5 match credits",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L62 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Wappalyzer",
    "kind": "data",
    "sells": "technographics",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "standard lookup 1 credit/URL",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L28 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — live recursive 5 credits/URL",
        "price": null,
        "currency": "USD",
        "priceNote": "live recursive 5 credits/URL",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L28 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 450,
        "currency": "USD",
        "priceNote": "API credits only via plans: Business $450/mo incl 20000 API credits",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L28 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Enterprise $850+/mo 200000+",
        "price": 850,
        "currency": "USD",
        "priceNote": "Enterprise $850+/mo 200000+",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L28 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "technographics",
        "price": 250,
        "currency": "USD",
        "priceNote": "Pro $250/mo (5,000 lookups); Business $450/mo; Enterprise $850+/mo; plan API credits expire 60 days / subscription with lookup credits / technographics",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L9 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-10-01"
      }
    ]
  },
  {
    "vendor": "Warmly",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 10000,
        "currency": "USD",
        "priceNote": "Platform: Deanonymization from $10000/yr",
        "pricingModel": "per year",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L65 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Chat $20000/yr",
        "price": 20000,
        "currency": "USD",
        "priceNote": "Chat $20000/yr",
        "pricingModel": "per year",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L65 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Autopilot $30000/yr",
        "price": 30000,
        "currency": "USD",
        "priceNote": "Autopilot $30000/yr",
        "pricingModel": "per year",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L65 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Growth $199 1000cr",
        "price": 199100,
        "currency": "USD",
        "priceNote": "Growth $199 1000cr",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L65 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Pro $499 2500cr",
        "price": 499250,
        "currency": "USD",
        "priceNote": "Pro $499 2500cr",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L65 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Enterprise custom 2500+cr",
        "price": null,
        "currency": "USD",
        "priceNote": "Enterprise custom 2500+cr",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L65 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": null,
        "currency": "USD",
        "priceNote": "Separate API/MCP plans: Free 250cr/mo",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L65 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Starter $99/mo 500cr",
        "price": 99,
        "currency": "USD",
        "priceNote": "Starter $99/mo 500cr",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L65 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ],
    "freeAllowance": "Free 250cr/mo"
  },
  {
    "vendor": "Werkspot",
    "kind": "data",
    "sells": "Pay on receiving customer details",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pay on receiving customer details",
        "price": 3,
        "currency": "EUR",
        "priceNote": "not_found / EUR 3-96/lead ex VAT by job type / Pay on receiving customer details",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L49 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026) [recorded: 2026-10]",
        "sourceDate": "2026-10-01"
      }
    ]
  },
  {
    "vendor": "Wiza",
    "kind": "data",
    "sells": "Find mobile number; email;mobile",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "credits valid 12 months per API docs (help centre conflict: does not expire)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L21 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "email;mobile",
        "price": 0.025,
        "currency": "USD",
        "priceNote": "0.025 / from $83/mo (per Clay article cited by skipcall.io) / email;mobile",
        "pricingModel": "per month",
        "source": "data-sources-exhaustive-20261128/cluster-A-clay-providers.csv L9 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-06"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.025,
        "currency": "USD",
        "priceNote": "API credits sold separately at $0.025/credit (min 2000 credits = $50, up to 200000 = $5000): email reveal 2 credits ($0.05) if valid email found, phone 5 ($0.125), profile only 1, company enrichment 2, company search 0.5/company",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L21 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "ZenRows",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 69250,
        "currency": "USD",
        "priceNote": "Launch $69 250K",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L55 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — Growth $199 1.2M",
        "price": 199,
        "currency": "USD",
        "priceNote": "Growth $199 1.2M",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L55 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — basic request 1cr",
        "price": null,
        "currency": "USD",
        "priceNote": "basic request 1cr",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L55 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — JS render 5cr",
        "price": null,
        "currency": "USD",
        "priceNote": "JS render 5cr",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L55 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — premium proxy 10cr",
        "price": null,
        "currency": "USD",
        "priceNote": "premium proxy 10cr",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L55 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — both 25cr",
        "price": null,
        "currency": "USD",
        "priceNote": "both 25cr",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L55 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 5000,
        "currency": "USD",
        "priceNote": "Credits: Free 5000/mo",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L55 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan — Build $19/mo 45000cr (~$0.42/1Kcr)",
        "price": 19,
        "currency": "USD",
        "priceNote": "Build $19/mo 45000cr (~$0.42/1Kcr)",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L55 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "ZeroBounce",
    "kind": "data",
    "sells": "Find work email; Verify email",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": null,
        "currency": "USD",
        "priceNote": "Email Finder 20 credits/successful query",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L23 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan",
        "price": 99,
        "currency": "USD",
        "priceNote": "ZeroBounce ONE from $99/mo 10000 credits",
        "pricingModel": "plan",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L23 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 39,
        "currency": "USD",
        "priceNote": "PAYG $39/2000 credits ($0.0195/validation)",
        "pricingModel": "per validation",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L23 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email — 1 credit/validation or AI scoring",
        "price": null,
        "currency": "USD",
        "priceNote": "1 credit/validation or AI scoring",
        "pricingModel": "per validation",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L23 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "ZoomInfo",
    "kind": "data",
    "sells": "Enrich company; annual contract from $14995/yr with 3-seat minimum",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "API pricing",
        "price": 0.38,
        "currency": "USD",
        "priceNote": "data credit $0.38 at $1000 tier (5000 credits $1900 list, 70% first-purchase promo noted)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L12 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "API pricing — top-ups from $20",
        "price": 20,
        "currency": "USD",
        "priceNote": "top-ups from $20",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L12 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "annual contract from $14995/yr with 3-seat minimum",
        "price": 4.0,
        "currency": "USD",
        "priceNote": "4.00 / ~5000 bulk credits bundled in $14995/yr Professional; fully loaded cost per exported contact $4-$6 / contact_export / annual contract from $14995/yr with 3-seat minimum",
        "pricingModel": "per contact",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L8 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-17"
      },
      {
        "actionKey": "enrich_company",
        "service": "Enrich company",
        "price": null,
        "currency": "USD",
        "priceNote": "enrich company/contact 1 data credit per new record (free re-enrich 12 months under Records Under Management)",
        "pricingModel": "per contact",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L12 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Search",
        "price": 0.05,
        "currency": "USD",
        "priceNote": "AI credits $0.05 each (research ~5-15 per call)",
        "pricingModel": "as sourced",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L12 — via vendor-price-sweep-20261201.md §1a (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "4LeadGen",
    "kind": "outcome",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 400,
        "currency": "SAR",
        "priceNote": "From 400 SAR per qualified appointment, pay as you go; three qualified appointments free to start (own site). SAR 400 shown as about $107 in GrowAxis's published conversion / Qualified (SQL) meetings with decision-makers in Saudi Arabia an…",
        "pricingModel": "as sourced",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L13 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "A-Sales",
    "kind": "outcome",
    "sells": "Held meeting",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held, qualified meeting",
        "price": 500,
        "currency": "USD",
        "priceNote": "from 500 per held qualified meeting; managed option from 4000/mo / Held, qualified meeting",
        "pricingModel": "per attended meeting",
        "source": "us-market-pass-20261128/us_roster.csv L68 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Acceor",
    "kind": "outcome",
    "sells": "B2B appointment setting sold by the day",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "B2B appointment setting sold by the day",
        "price": 350,
        "currency": "EUR",
        "priceNote": "350 € HT per day, minimum 10 days/month (3 500 € HT/mois), data file included / B2B appointment setting sold by the day",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L10 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-29 (accessed)]",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "ActiScale",
    "kind": "data",
    "sells": "Qualified appointment with decision-maker in client's name; Qualified appointment with decision-maker in clients name (email + Li…",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Qualified appointment with decision-maker in client's name",
        "price": 200,
        "currency": "USD",
        "priceNote": "200 per qualified appointment held + 2800 one-time setup / Qualified appointment with decision-maker in client's name",
        "pricingModel": "one-off",
        "source": "us-market-pass-20261128/us_roster.csv L56 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11 third-party reads]",
        "sourceDate": "2026-11-01"
      },
      {
        "actionKey": "",
        "service": "Qualified appointment with decision-maker in clients name (email + Li…",
        "price": 200,
        "currency": "USD",
        "priceNote": "200 / USD per qualified appointment that actually took place + 2800 USD one-time setup / Qualified appointment with decision-maker in clients name (email + LinkedIn)",
        "pricingModel": "one-off",
        "source": "promise-suppliers-20261128/suppliers.csv L31 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11 third-party reads]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Aged Life Leads",
    "kind": "outcome",
    "sells": "Aged lead (30-180+ day real campaign submissions) / semi-fresh exclus…",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Aged lead (30-180+ day real campaign submissions) / semi-fresh exclus…",
        "price": 1.5,
        "currency": "USD",
        "priceNote": "aged: FEX 1.50 / veteran 2.50 / IUL 3.00 / mortgage protection 3.50 per lead; semi-fresh exclusive (20-60 days, never contacted): FEX 13 / veteran 14 / IUL 16 / mortgage protection 17 / Aged lead (30-180+ day real campaign submissions) / s…",
        "pricingModel": "per lead",
        "source": "us-market-pass-20261128/us_roster.csv L90 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Agency Y",
    "kind": "outcome",
    "sells": "Interested lead (pay-per-lead cold calling and cold email)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Interested lead (pay-per-lead cold calling and cold email)",
        "price": 105,
        "currency": "USD",
        "priceNote": "105-120 USD per interested lead (cold calling); 90-110 USD per interested lead (cold email) / Own site published pricing, accessed 2026-11-29 / Interested lead (pay-per-lead cold calling and cold email)",
        "pricingModel": "as sourced",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L3 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "",
        "service": "Interested lead (pay-per-lead cold calling and cold email) — 105-120 USD per interested lead (col",
        "price": 105,
        "currency": "USD",
        "priceNote": "105-120 USD per interested lead (cold calling); 90-110 USD per interested lead (cold email) / Own site published pricing, accessed 2026-11-29 / Interested lead (pay-per-lead cold calling and cold email)",
        "pricingModel": "as sourced",
        "source": "global-supplier-sweep-20261128/parts/europe.csv L3 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "AnyAPI",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 0.011,
        "currency": "USD",
        "priceNote": "$0.0110 per lookup ($11.00 per 1,000) / Email finder from a LinkedIn profile URL only; returns deliverability, validation status, quality score; 36 endpoints",
        "pricingModel": "per 1,000",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L23 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-22 (catalog read date)]",
        "sourceDate": "2026-11-22"
      }
    ]
  },
  {
    "vendor": "Anysite",
    "kind": "data",
    "sells": "Work-email lookup API (name + company domain); 119 endpoints listed",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Work-email lookup API (name + company domain); 119 endpoints listed",
        "price": 0.003598,
        "currency": "USD",
        "priceNote": "$0.003598 per lookup ($3.60 per 1,000) — live catalog price read 22 Nov 2026 / Work-email lookup API (name + company domain); 119 endpoints listed",
        "pricingModel": "per 1,000",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L19 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-22 (catalog read date)]",
        "sourceDate": "2026-11-22"
      }
    ]
  },
  {
    "vendor": "Appointly Solutions (Appointly)",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked appointment (qualified homeowner estimate)",
        "price": 125,
        "currency": "USD",
        "priceNote": "125-175 / USD per booked appointment on own site (getappointly.co, checked 2026-11-29); CONFLICT kept: FB post 2026-11-16 states $149-$199 per qualified appointment with ad spend at cost - both ranges kept / Booked appointment (qualified h…",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L38 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "call",
        "service": "Booked appointment (qualified homeowner estimate) — 125-175 / USD per booked appointment",
        "price": 125,
        "currency": "USD",
        "priceNote": "125-175 / USD per booked appointment on own site (getappointly.co, checked 2026-11-29); CONFLICT kept: FB post 2026-11-16 states $149-$199 per qualified appointment with ad spend at cost - both ranges kept / Booked appointment (qualified h…",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-20261128/parts/facebook.csv L3 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "AppointmentSetters.us",
    "kind": "outcome",
    "sells": "Held meeting",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Attended appointment",
        "price": 2500,
        "currency": "USD",
        "priceNote": "2500/10 (250 ea) to 15000/100 (150 ea) per attended appointment / Attended appointment",
        "pricingModel": "per attended meeting",
        "source": "us-market-pass-20261128/us_roster.csv L77 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep, via Ciente)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "AppointSet",
    "kind": "outcome",
    "sells": "Held meeting",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Shown appointment (BANT-qualified)",
        "price": 175,
        "currency": "USD",
        "priceNote": "175 / USD per shown appointment on the Pilot pay-per-appointment tier, minimum 5 appointments (own pricing section, checked 2026-11-29); Scale tier $1800/mo for 10 guaranteed shown appointments also published / Shown appointment (BANT-qual…",
        "pricingModel": "per attended meeting",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L48 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "meeting",
        "service": "Shown appointment (BANT-qualified) — 175 / USD per shown appointment on t",
        "price": 175,
        "currency": "USD",
        "priceNote": "175 / USD per shown appointment on the Pilot pay-per-appointment tier, minimum 5 appointments (own pricing section, checked 2026-11-29); Scale tier $1800/mo for 10 guaranteed shown appointments also published / Shown appointment (BANT-qual…",
        "pricingModel": "per attended meeting",
        "source": "global-supplier-sweep-20261128/parts/video-communities.csv L9 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Appointure",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 750,
        "currency": "USD",
        "priceNote": "Packages: Pilot $750/mo base, Growth $2,000+/mo (per-meeting fee not published — EXHAUSTED)",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L21 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Archangel Group Marketing",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 0,
        "currency": "USD",
        "priceNote": "$0 for the first 3 qualified appointments — Qualified booked appointment — trial (3-Appointment Proof-of-Concept) — USD ; $100 each — Qualified booked appointment (after trial) — USD",
        "pricingModel": "as sourced",
        "source": "platform-io-capture-20261129/clean/platform_commercial.csv L14–15 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "call",
        "service": "Qualified booked appointment",
        "price": 100,
        "currency": "USD",
        "priceNote": "100 / USD per qualified booked appointment; first 3 qualified appointments free; no retainer, no long-term contract, pause anytime, weekly cap set by client (FB posts 2026-11-07 / 2026-11-18 and own site checked 2026-11-29) / Qualified boo…",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L37 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "call",
        "service": "Qualified booked appointment — 100 / USD per qualified booked appoi",
        "price": 100,
        "currency": "USD",
        "priceNote": "100 / USD per qualified booked appointment; first 3 qualified appointments free; no retainer, no long-term contract, pause anytime, weekly cap set by client (FB posts 2026-11-07 / 2026-11-18 and own site checked 2026-11-29) / Qualified boo…",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-20261128/parts/facebook.csv L2 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ],
    "freeAllowance": "first 3 qualified appointments free"
  },
  {
    "vendor": "Argorant",
    "kind": "data",
    "sells": "Verified corporate email lists at volume, valid-only exports, agent-l…",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Verified corporate email lists at volume, valid-only exports, agent-l…",
        "price": 99,
        "currency": "USD",
        "priceNote": "Starter $99/mo ($79 annual) for 5,000 contacts (~$0.02/contact); 10,000-contact tier $149/mo ($119 annual) / Verified corporate email lists at volume, valid-only exports, agent-led exports",
        "pricingModel": "per contact",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L31 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-08-20 (page review date)]",
        "sourceDate": "2026-08-20"
      }
    ]
  },
  {
    "vendor": "Automatevo",
    "kind": "outcome",
    "sells": "Qualified meeting (pilot package of 3)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Qualified meeting (pilot package of 3)",
        "price": 1500,
        "currency": "USD",
        "priceNote": "1500 USD for 3 qualified meetings in 60 days (pilot, paid upfront, full refund if 3 not delivered) = 500 USD per meeting implied / Own site published pilot pricing, opened 2026-11-29 / Qualified meeting (pilot package of 3)",
        "pricingModel": "per meeting",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L5 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "",
        "service": "Qualified meeting (pilot package of 3) — 1500 USD for 3 qualified meetings in",
        "price": 1500,
        "currency": "USD",
        "priceNote": "1500 USD for 3 qualified meetings in 60 days (pilot, paid upfront, full refund if 3 not delivered) = 500 USD per meeting implied / Own site published pilot pricing, opened 2026-11-29 / Qualified meeting (pilot package of 3)",
        "pricingModel": "per meeting",
        "source": "global-supplier-sweep-20261128/parts/europe.csv L5 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Autonomics AI (AutonomicsAI LLP)",
    "kind": "outcome",
    "sells": "Held meeting",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held meeting",
        "price": 1495,
        "currency": "USD",
        "priceNote": "1495 pilot for 5 held meetings; then 350 per held meeting / USD — own published price table 2026-11-29: Pilot $1495 paid up front; each held meeting after pilot $350 / Held meeting",
        "pricingModel": "per attended meeting",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L12 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "meeting",
        "service": "Held meeting — 1495 pilot for 5 held meetings; then",
        "price": 1495,
        "currency": "USD",
        "priceNote": "1495 pilot for 5 held meetings; then 350 per held meeting / USD — own published price table 2026-11-29: Pilot $1495 paid up front; each held meeting after pilot $350 / Held meeting",
        "pricingModel": "per attended meeting",
        "source": "global-supplier-sweep-20261128/parts/asia.csv L3 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "B2B Atlantic",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked meeting (pack)",
        "price": 400,
        "currency": "EUR",
        "priceNote": "400 EUR entry pack for 5 meetings + 1 free (approx 67 EUR per meeting); custom packs from 10 meetings/month priced on call / Own site published pack pricing, opened 2026-11-29 / Booked meeting (pack)",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L7 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "call",
        "service": "Booked meeting (pack) — 400 EUR entry pack for 5 meetings +",
        "price": 400,
        "currency": "EUR",
        "priceNote": "400 EUR entry pack for 5 meetings + 1 free (approx 67 EUR per meeting); custom packs from 10 meetings/month priced on call / Own site published pack pricing, opened 2026-11-29 / Booked meeting (pack)",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-20261128/parts/europe.csv L7 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "B2B-Datenbank.de",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 0.06,
        "currency": "EUR",
        "priceNote": "Direct purchase from 0,06 € per record (volume/filter dependent); credit packs from 197 € (1,500 credits = 0,13 €/record, no expiry, no subscription) / DACH company addresses with contacts and mobile numbers, 100+ filters, CSV/Excel export",
        "pricingModel": "per record",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L28 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-10-30 (comparison price date)]",
        "sourceDate": "2026-10-30"
      }
    ]
  },
  {
    "vendor": "Before Hello",
    "kind": "outcome",
    "sells": "Done-for-you outbound email aimed at qualified sales meetings",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Done-for-you outbound email aimed at qualified sales meetings",
        "price": 1899,
        "currency": "USD",
        "priceNote": "$1,899 / $2,799 / $3,699 per month for 10 / 20 / 40 mailboxes; no minimum commitment (own site, via GrowAxis check of company sites) / Done-for-you outbound email aimed at qualified sales meetings",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L12 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-26"
      }
    ]
  },
  {
    "vendor": "Belkins",
    "kind": "data",
    "sells": "Qualified appointment (6 agreed criteria; email + LinkedIn); Qualified appointment meeting 6 agreed criteria (email + LinkedIn)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Qualified appointment (6 agreed criteria; email + LinkedIn)",
        "price": 750,
        "currency": "USD",
        "priceNote": "750 per appointment from + 1500 one-time setup (non-refundable) / Qualified appointment (6 agreed criteria; email + LinkedIn)",
        "pricingModel": "per appointment",
        "source": "us-market-pass-20261128/us_roster.csv L39 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Qualified appointment meeting 6 agreed criteria (email + LinkedIn)",
        "price": 750,
        "currency": "USD",
        "priceNote": "750 / USD per appointment from + 1500 USD one-time setup (non-refundable) / Qualified appointment meeting 6 agreed criteria (email + LinkedIn)",
        "pricingModel": "per appointment",
        "source": "promise-suppliers-20261128/suppliers.csv L21 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 crawl]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Blessora Growth Agency",
    "kind": "outcome",
    "sells": "Pay-per-appointment (home care consultation)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pay-per-appointment (home care consultation)",
        "price": 200,
        "currency": "USD",
        "priceNote": "200 / USD per appointment starting at $200 - own page 'Starting at $200/appt', checked 2026-11-29 / Pay-per-appointment (home care consultation)",
        "pricingModel": "per appointment",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L43 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "",
        "service": "Pay-per-appointment (home care consultation) — 200 / USD per appointment starting a",
        "price": 200,
        "currency": "USD",
        "priceNote": "200 / USD per appointment starting at $200 - own page 'Starting at $200/appt', checked 2026-11-29 / Pay-per-appointment (home care consultation)",
        "pricingModel": "per appointment",
        "source": "global-supplier-sweep-20261128/parts/video-communities.csv L4 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "BobLead",
    "kind": "outcome",
    "sells": "Business lead list (quality-scored)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Business lead list (quality-scored)",
        "price": 0.29,
        "currency": "USD",
        "priceNote": "0.29/lead (100-pack, 29) to 0.15/lead (1000-pack, 149) / Business lead list (quality-scored)",
        "pricingModel": "per lead",
        "source": "us-market-pass-20261128/us_roster.csv L84 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "BoldData (CompanyData.com)",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 0.386,
        "currency": "USD",
        "priceNote": "$0.386 per company profile at 1,000 records, falling to $0.030 at 1,000,000; one-time $175 selection fee for custom lists / Company profiles with CEO name, email, phone/mobile, registry data from trade registers (DACH + worldwide); API or …",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L29 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-29 (accessed)]",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "BookYourData",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 99,
        "currency": "USD",
        "priceNote": "$99/250 credits ($0.40/contact), $299/1,000 ($0.30), $799/5,000 ($0.16), $999/10,000 ($0.10), up to $24,999/2,500,000 (~$0.01/contact) / Pay-as-you-go B2B contact credits; 1 credit = full contact (email + mobile direct dial), verified at e…",
        "pricingModel": "per contact",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L27 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-26 (pricing page read date)]",
        "sourceDate": "2026-11-26"
      }
    ]
  },
  {
    "vendor": "BPO Hive",
    "kind": "outcome",
    "sells": "Appointment setting by phone, email and LinkedIn for the GCC and Nort…",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Appointment setting by phone, email and LinkedIn for the GCC and Nort…",
        "price": 4000,
        "currency": "USD",
        "priceNote": "Validation Sprint from $4,000/month for 10,000 touchpoints (monthly, not per-outcome; own site via GrowAxis check of company sites) / Appointment setting by phone, email and LinkedIn for the GCC and North America",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L14 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-26"
      }
    ]
  },
  {
    "vendor": "Business Lead Agency",
    "kind": "data",
    "sells": "Delivered verified lead list (ICP fit only - no interest qualificatio…",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Delivered verified lead list (ICP fit only - no interest qualificatio…",
        "price": 0.06,
        "currency": "USD",
        "priceNote": "0.06 per lead (30 per 500); email list 20/500; LinkedIn 20/500; cleansing 35/500 / Delivered verified lead list (ICP fit only - no interest qualification)",
        "pricingModel": "per lead",
        "source": "us-market-pass-20261128/us_roster.csv L19 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 30,
        "currency": "USD",
        "priceNote": "30 / USD per 500 leads (0.06 USD/lead); email list 20/500; LinkedIn 20/500; cleansing 35/500 / Delivered verified lead list (ICP fit only - no interest qualification no meeting)",
        "pricingModel": "per lead",
        "source": "promise-suppliers-20261128/suppliers.csv L14 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 crawl]",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing — $30 per 500 leads — B2B Lead Generat",
        "price": 30,
        "currency": "USD",
        "priceNote": "$30 per 500 leads — B2B Lead Generation (per 500 leads) — USD ; $20 per 500 verified emails — Email List Building (per 500 verified emails) — USD ; $20 per 500 profiles — LinkedIn Prospecting (per 500 profiles) — USD ; $35 per 500 records …",
        "pricingModel": "as sourced",
        "source": "platform-io-capture-20261129/clean/platform_commercial.csv L10–13 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "BuyFEXLeads",
    "kind": "outcome",
    "sells": "Final expense lead (phone-verified, 30-day exclusive)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Final expense lead (phone-verified, 30-day exclusive)",
        "price": 1750,
        "currency": "USD",
        "priceNote": "1750 / USD for 50 leads + 10 free on first paid order (60 leads total; approx $29.17 per lead arithmetic, ASSUMPTION); offer once per agent, up to 25 leads per week, pace depends on states and ad volume (FB post 2026-09-28) / Final expense…",
        "pricingModel": "per lead",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L39 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "",
        "service": "Final expense lead (phone-verified, 30-day exclusive) — 1750 / USD for 50 leads + 10 free on",
        "price": 1750,
        "currency": "USD",
        "priceNote": "1750 / USD for 50 leads + 10 free on first paid order (60 leads total; approx $29.17 per lead arithmetic, ASSUMPTION); offer once per agent, up to 25 leads per week, pace depends on states and ad volume (FB post 2026-09-28) / Final expense…",
        "pricingModel": "per lead",
        "source": "global-supplier-sweep-20261128/parts/facebook.csv L4 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "ByzzLeads",
    "kind": "outcome",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 20.0,
        "currency": "GBP",
        "priceNote": "UK £20.00/lead for every lead type; tiers Silver £19 (5%), Gold £18 (10%), Platinum £17 (15%) on rolling 30-day spend £1,000+/£1,500+/£3,000+ [https://byzzleads.com/pricing, 2026-11-28]. Minimum top-up £500 excl. VAT, no subscription/month…",
        "pricingModel": "per lead",
        "source": "promise-suppliers-20261128/package_anatomy.csv L18 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing — £20.00 per lead — Lead — Base tier —",
        "price": 20.0,
        "currency": "GBP",
        "priceNote": "£20.00 per lead — Lead — Base tier — GBP ; £19.00 per lead — Lead — Silver tier — GBP ; £18.00 per lead — Lead — Gold tier — GBP ; £17.00 per lead — Lead — Platinum tier — GBP",
        "pricingModel": "per lead",
        "source": "platform-io-capture-20261129/clean/platform_commercial.csv L24–27 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Call Motivated Sellers",
    "kind": "outcome",
    "sells": "Cold-calling service with per-meeting outcome pricing option",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Cold-calling service with per-meeting outcome pricing option",
        "price": null,
        "currency": "USD",
        "priceNote": "per-meeting price not_found; hourly 35-55 [third-party list] / Cold-calling service with per-meeting outcome pricing option",
        "pricingModel": "as sourced",
        "source": "us-market-pass-20261128/us_roster.csv L103 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Callbox",
    "kind": "data",
    "sells": "Appointment setting / lead generation - NOT pay-per-outcome on own si…",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Appointment setting / lead generation - NOT pay-per-outcome on own si…",
        "price": 6667,
        "currency": "USD",
        "priceNote": "6667 / USD per pod per month (own estimator Oct 2026); CONFLICTS kept: own blog 16000-32000/pod/mo; own FAQ 20000-40000/quarter; third-party per-lead 150-600 and per-appointment 200-800 (Miniloop May 2026) / Appointment setting / lead gene…",
        "pricingModel": "per month",
        "source": "promise-suppliers-20261128/suppliers.csv L15 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: brochure undated (crawled 2026-11-28); pricing checks 2026-10-14 to 2026-11-17]",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 6667,
        "currency": "USD",
        "priceNote": "6667 per pod/mo (own estimator Oct 2026); CONFLICTS kept: own blog 16000-32000/pod/mo; FAQ 20000-40000/quarter; third-party per-appointment 200-800 / Appointment setting / lead generation on subscription Campaign Pods - own FAQ: fee NOT ba…",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L43 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-10 to 2026-11 checks]",
        "sourceDate": "2026-10-01"
      }
    ]
  },
  {
    "vendor": "ClayVengers",
    "kind": "outcome",
    "sells": "Qualified meeting",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Qualified meeting",
        "price": 2500,
        "currency": "USD",
        "priceNote": "2500 per qualified meeting + 500 one-time setup / Qualified meeting",
        "pricingModel": "one-off",
        "source": "us-market-pass-20261128/us_roster.csv L82 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: read 2026-09-17]",
        "sourceDate": "2026-09-17"
      }
    ]
  },
  {
    "vendor": "Clean Energy Experts",
    "kind": "outcome",
    "sells": "Solar pay-per-lead",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Solar pay-per-lead",
        "price": 15,
        "currency": "USD",
        "priceNote": "15 (ND/MN) to 1000+ (West Coast) per lead by state / Solar pay-per-lead",
        "pricingModel": "per lead",
        "source": "us-market-pass-20261128/us_roster.csv L92 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Cleverly",
    "kind": "outcome",
    "sells": "LinkedIn outreach / conversations",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "LinkedIn outreach / conversations",
        "price": 297,
        "currency": "USD",
        "priceNote": "$297/mo; retainer, 3-month minimum / LinkedIn outreach / conversations",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L17 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-29 (accessed); prices as reported Sep 2026]",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "cold.email",
    "kind": "outcome",
    "sells": "Meeting-ready lead (a lead who asks for a call - bills earlier than a…",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Meeting-ready lead (a lead who asks for a call - bills earlier than a…",
        "price": 150,
        "currency": "USD",
        "priceNote": "~150-175 per meeting-ready lead [secondary-source strength: DemandDept list; own-page direct verification thin] / Meeting-ready lead (a lead who asks for a call - bills earlier than a booking)",
        "pricingModel": "per meeting",
        "source": "us-market-pass-20261128/us_roster.csv L70 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: Oct 2026 (via DemandDept)]",
        "sourceDate": "2026-10-01"
      }
    ]
  },
  {
    "vendor": "ColdTorch",
    "kind": "outcome",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 50,
        "currency": "USD",
        "priceNote": "50-100 small deals / 200-400 SMB-mid-market / 500+ enterprise per meeting-ready lead / Meeting-ready lead (ICP-fit decision-maker who replies clearly asking for a call; client approves)",
        "pricingModel": "per meeting",
        "source": "us-market-pass-20261128/us_roster.csv L71 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Contwre (Contwre GTM Solutions)",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 3000,
        "currency": "USD",
        "priceNote": "Own retainers from $3,000/mo (the $230/held figure in this source is a MODELLED cost, not a billed price — excluded)",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L48 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: model dated 2026-10-20]",
        "sourceDate": "2026-10-20"
      }
    ]
  },
  {
    "vendor": "Curral",
    "kind": "data",
    "sells": "BANT-qualified appointments / qualified meetings that happen; BANT-qualified appointments that happen",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "BANT-qualified appointments / qualified meetings that happen",
        "price": 200,
        "currency": "GBP",
        "priceNote": "200 / GBP per appointment + 2000 GBP/mo mobilisation (own pricing page curral.london/pricing, 2026-11-28); CONFLICT kept: own FAQ on same page says EUR 187.50/apt. Earlier secondary $200-vs-$400 conflict resolved: GBP 400 = all-in average …",
        "pricingModel": "per appointment",
        "source": "promise-suppliers-20261128/suppliers.csv L26 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: own page 2026-11-28 crawl; secondary checked 2026-11-15]",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "BANT-qualified appointments that happen",
        "price": 200,
        "currency": "GBP",
        "priceNote": "GBP 200 per appointment + GBP 2000/mo mobilisation (own FAQ conflict kept: EUR 187.50) / BANT-qualified appointments that happen",
        "pricingModel": "per appointment",
        "source": "us-market-pass-20261128/us_roster.csv L54 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 200,
        "currency": "GBP",
        "priceNote": "Performance fee £200/appointment invoiced on delivery pro-rata (£2,000/pm at 10) [https://curral.london/pricing, 2026-11-28]; CONFLICT on same page FAQ: €187.50 per qualified appointment confirmed by team. Mobilisation fee £2,000/mo. Setup…",
        "pricingModel": "per appointment",
        "source": "promise-suppliers-20261128/package_anatomy.csv L16 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "DealForce",
    "kind": "outcome",
    "sells": "Confirmed sales meeting",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Confirmed sales meeting",
        "price": 289,
        "currency": "USD",
        "priceNote": "289 or 499 per confirmed sales meeting (rate agreed in writing pre-engagement, own Service Agreement) + 3.5% transaction fee; CONFLICT kept: pricing page adds 2% commission on first invoice / Confirmed sales meeting",
        "pricingModel": "as sourced",
        "source": "us-market-pass-20261128/us_roster.csv L66 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "DemandNexus",
    "kind": "outcome",
    "sells": "Realised appointment (BANT-verified positioning)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Realised appointment (BANT-verified positioning)",
        "price": 699,
        "currency": "USD",
        "priceNote": "699 per meeting (6-pack) / 579 (10+) / 449 (25+) / Realised appointment (BANT-verified positioning)",
        "pricingModel": "per meeting",
        "source": "us-market-pass-20261128/us_roster.csv L69 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: read via ReplyLead guide 2026-11-03 + RecursiveScale]",
        "sourceDate": "2026-11-03"
      }
    ]
  },
  {
    "vendor": "DialsDone",
    "kind": "outcome",
    "sells": "Held meeting",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Meeting HELD (prospect attends, any length/outcome)",
        "price": 250,
        "currency": "USD",
        "priceNote": "250 per meeting held / Meeting HELD (prospect attends, any length/outcome)",
        "pricingModel": "per attended meeting",
        "source": "us-market-pass-20261128/us_roster.csv L64 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Digital Minds BPO",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 1092,
        "currency": "USD",
        "priceNote": "1092-1764 / USD per setter per month (6.50-10.50 USD/hr by seniority) / Dedicated appointment setter - explicitly NOT pay per appointment (comparator only)",
        "pricingModel": "per appointment",
        "source": "promise-suppliers-20261128/suppliers.csv L17 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 crawl]",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing — Voice rate card USD hourly (168h est",
        "price": 6.5,
        "currency": "USD",
        "priceNote": "Voice rate card USD hourly (168h est.): Entry $6.50/hr=$1,092/mo, Mid $8.50=$1,428, Expert $10.50=$1,764 [https://digitalmindsbpo.com/appointment-setting/, 2026-11-28]. Minimum 3 setters ($3,276/mo Entry). No setup/recruitment/management f…",
        "pricingModel": "per appointment",
        "source": "promise-suppliers-20261128/package_anatomy.csv L8 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing — 1092-1764 per setter/mo (6.50-10.50/",
        "price": 1092,
        "currency": "USD",
        "priceNote": "1092-1764 per setter/mo (6.50-10.50/hr by seniority) / Dedicated appointment-setter seats billed hourly - expressly NOT pay per appointment",
        "pricingModel": "per appointment",
        "source": "us-market-pass-20261128/us_roster.csv L45 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Digital Patron",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 800,
        "currency": "USD",
        "priceNote": "800-6000+ / USD per month per client programme / White-label cold email fulfilment for agencies - retainer NOT pay-per-meeting (explicitly no per-meeting pricing/rev share/guarantees)",
        "pricingModel": "per month",
        "source": "promise-suppliers-20261128/suppliers.csv L12 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 crawl; pricing verified 2026-11-01]",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing — Plans $800-$6,000+/mo retainer, bill",
        "price": 800,
        "currency": "USD",
        "priceNote": "Plans $800-$6,000+/mo retainer, billed USD; Indian clients INR+GST [https://digitalpatron.in/pricing, 2026-11-28]. No reseller price list/discount — same plans, partner prices to client freely. Infrastructure setup included; tool seats (In…",
        "pricingModel": "per month",
        "source": "promise-suppliers-20261128/package_anatomy.csv L10 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing — 800-6000+ per month per client progr",
        "price": 800,
        "currency": "USD",
        "priceNote": "800-6000+ per month per client programme / White-label cold-email fulfilment for agencies - retainer, expressly NOT pay-per-meeting",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L44 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: pricing verified 2026-11-01]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Domailfix",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 4.9,
        "currency": "USD",
        "priceNote": "Credit packs on own site: 1,000 credits $4.90; 10,000 $31.50; 100,000 $209.30; 1,000,000 $1,259.30 -> verify from about $0.0049 per credit at the 1k pack down to about $0.00126 per credit at the 1M pack / Email verification (1 credit per c…",
        "pricingModel": "as sourced",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L18 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Dropleads",
    "kind": "data",
    "sells": "Email/contact lookup API",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Email/contact lookup API",
        "price": 0.0145,
        "currency": "USD",
        "priceNote": "$0.0145 per lookup ($14.50 per 1,000) / Email/contact lookup API",
        "pricingModel": "per 1,000",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L24 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-22 (catalog read date)]",
        "sourceDate": "2026-11-22"
      }
    ]
  },
  {
    "vendor": "EazyReach",
    "kind": "data",
    "sells": "Email finder API (LinkedIn and company-domain emails) and enrichment",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Email finder API (LinkedIn and company-domain emails) and enrichment",
        "price": 2500,
        "currency": "INR",
        "priceNote": "Starter INR 2,500/month including 5,000 credits; LinkedIn email lookups $31.59 per 1,000 (Datacircle price sheet, read 2026-11-01, compiled from provider pricing pages) / Email finder API (LinkedIn and company-domain emails) and enrichment",
        "pricingModel": "per 1,000",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L19 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Elvate",
    "kind": "data",
    "sells": "White-label fulfilment under agency's brand - flat monthly, NOT per o…",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 349,
        "currency": "USD",
        "priceNote": "349 / USD per client per month wholesale Starter (retail suggested 997); Growth 649 (retail 1849); Pro 1049 (retail 2997) - 65% margin shown by supplier / Qualified meetings booked onto clients calendar - fulfilment under agencys brand (bi…",
        "pricingModel": "per month",
        "source": "promise-suppliers-20261128/suppliers.csv L61 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: crawled 2026-11-28]",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing — Per client/mo wholesale: Starter $34",
        "price": 349,
        "currency": "USD",
        "priceNote": "Per client/mo wholesale: Starter $349 (suggested retail $997, margin $648/65%), Growth $649 (retail $1,849, margin $1,200), Pro $1,049 (retail $2,997, margin $1,948) [https://elvate.net/b2b-appointment-setting/, 2026-11-28]. Team plans $1,…",
        "pricingModel": "per month",
        "source": "promise-suppliers-20261128/package_anatomy.csv L12 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "White-label fulfilment under agency's brand - flat monthly, NOT per o…",
        "price": 349,
        "currency": "USD",
        "priceNote": "349/mo wholesale per client Starter (suggested retail 997); Growth 649 (retail 1849); Pro 1049 (retail 2997) / White-label fulfilment under agency's brand - flat monthly, NOT per outcome",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L49 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Ever Outbound (EverOutbound Inc.)",
    "kind": "outcome",
    "sells": "Closed deal (pay-per-close)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Closed deal (pay-per-close)",
        "price": 97,
        "currency": "USD",
        "priceNote": "5% commission on closed deals; first 2 closes commission-free; CONFLICTS kept: own blog says plans from 97/mo; own pricing page shows Starter 397/mo and Scale 497/mo (both + 5%); independent review (busyless.space, Sep 2026) reads terms as…",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L74 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ],
    "freeAllowance": "first 2 closes commission-free"
  },
  {
    "vendor": "Exellius",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 0.01,
        "currency": "USD",
        "priceNote": "Datasets from $0.01/CPL on Datarade; self-serve free tier 75 credits/month / B2B email contacts (181M+ claimed), phone contacts, Europe-focused contacts; self-serve credit plans, bulk finder/verifier/enrichment, API",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L25 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-29 (accessed)]",
        "sourceDate": "2026-11-29"
      }
    ],
    "freeAllowance": "free tier 75 credits/month"
  },
  {
    "vendor": "FELP (Final Expense Leads Pro)",
    "kind": "data",
    "sells": "Pre-set final expense appointment (B2C consumer - NOT a B2B meeting)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pre-set final expense appointment (B2C consumer - NOT a B2B meeting)",
        "price": 22,
        "currency": "USD",
        "priceNote": "22 per pre-set appointment; minimum 20, prepaid / Pre-set final expense appointment (B2C consumer - NOT a B2B meeting)",
        "pricingModel": "as sourced",
        "source": "us-market-pass-20261128/us_roster.csv L42 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 22,
        "currency": "USD",
        "priceNote": "22 / USD per pre-set appointment / Pre-set final expense appointment - scheduled conversation with a consumer prospect who agreed to speak with a licensed insurance agent at a specific time (B2C consumer insurance - NOT a B2B meeting)",
        "pricingModel": "as sourced",
        "source": "promise-suppliers-20261128/suppliers.csv L63 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 crawl]",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing — $22 per appointment, minimum 20 (ord",
        "price": 22,
        "currency": "USD",
        "priceNote": "$22 per appointment, minimum 20 (order page 'minimum' vs appointment page 'recommended minimum' — amount same) [https://finalexpenseleadspro.com/place-your-order/, 2026-11-28]. Other units: leads $15 min 20; live transfers $20/$25/$30 by 9…",
        "pricingModel": "per appointment",
        "source": "promise-suppliers-20261128/package_anatomy.csv L15 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Filtrat",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 0.00625,
        "currency": "USD",
        "priceNote": "$0.00625 per lookup ($6.25 per 1,000) / Email finder (name + domain); charges only on a found email, slightly more for confirmed catch-all",
        "pricingModel": "per 1,000",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L21 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-22 (catalog read date)]",
        "sourceDate": "2026-11-22"
      }
    ]
  },
  {
    "vendor": "Flowstate",
    "kind": "outcome",
    "sells": "Held meeting",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Sit appointment (homeowner sits for the estimate)",
        "price": 59,
        "currency": "USD",
        "priceNote": "59 per sit; first 50 sits prepaid at 29.50 ea (1475) / Sit appointment (homeowner sits for the estimate)",
        "pricingModel": "per attended meeting",
        "source": "us-market-pass-20261128/us_roster.csv L95 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Get Green Leads",
    "kind": "outcome",
    "sells": "Closed deal (installed solar project)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Closed deal (installed solar project)",
        "price": 0.15,
        "currency": "USD",
        "priceNote": "0.15/W (DC) installed for new solar; 500 per battery-only project; client funds own ad spend (min 5000/mo, recommended 10-25k) / Closed deal (installed solar project)",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L98 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Get That Phone Ringing (GTPR)",
    "kind": "outcome",
    "sells": "Exclusive inbound pay-per-call lead",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Exclusive inbound pay-per-call lead",
        "price": 35,
        "currency": "USD",
        "priceNote": "35-150 per call exclusive (own page range); deposit refundable anytime; no contract, no monthly fee / Exclusive inbound pay-per-call lead",
        "pricingModel": "as sourced",
        "source": "us-market-pass-20261128/us_roster.csv L100 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "GetCallers",
    "kind": "outcome",
    "sells": "Offshore cold-calling capacity",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Offshore cold-calling capacity",
        "price": 5,
        "currency": "USD",
        "priceNote": "~5/hr [SINGLE-SOURCE: Prospeo cold-calling guide] / Offshore cold-calling capacity",
        "pricingModel": "as sourced",
        "source": "us-market-pass-20261128/us_roster.csv L112 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Global Empire Corporation",
    "kind": "outcome",
    "sells": "Outsourced SDR programme with outcome-based pricing option (per-SQO)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Outsourced SDR programme with outcome-based pricing option (per-SQO)",
        "price": null,
        "currency": "USD",
        "priceNote": "per-SQO price not_found; fractional 3-5k/mo, dedicated 7.5-10k/mo [third-party list] / Outsourced SDR programme with outcome-based pricing option (per-SQO)",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L102 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "GrowGrid",
    "kind": "data",
    "sells": "Qualified meetings via researched outbound",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Qualified meetings via researched outbound",
        "price": 500,
        "currency": "USD",
        "priceNote": "500 / USD per attended meeting + 1500 USD setup / Qualified meetings via researched outbound",
        "pricingModel": "as sourced",
        "source": "promise-suppliers-20261128/suppliers.csv L4 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 crawl]",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Qualified meetings via researched outbound — 500 per attended meeting + 1500 setu",
        "price": 500,
        "currency": "USD",
        "priceNote": "500 per attended meeting + 1500 setup / Qualified meetings via researched outbound",
        "pricingModel": "as sourced",
        "source": "us-market-pass-20261128/us_roster.csv L12 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "GrowQuikr (GrowQuikr Online Services LLP)",
    "kind": "data",
    "sells": "B.I.T.-qualified lead / appointment",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "B.I.T.-qualified lead / appointment",
        "price": 150,
        "currency": "USD",
        "priceNote": "150-1500 per qualified lead + 650 one-time setup / B.I.T.-qualified lead / appointment",
        "pricingModel": "one-off",
        "source": "us-market-pass-20261128/us_roster.csv L34 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 150,
        "currency": "USD",
        "priceNote": "150-1500 / USD per qualified lead + 650 USD one-time setup / B.I.T.-qualified lead / appointment (Budget Interest Timeline confirmed with proof)",
        "pricingModel": "one-off",
        "source": "promise-suppliers-20261128/suppliers.csv L3 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 crawl]",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing — $150-$1,500 per B.I.T.-qualified lea",
        "price": 150,
        "currency": "USD",
        "priceNote": "$150-$1,500 per B.I.T.-qualified lead by size/region/designation/industry, exact price on strategy call and in SLA (Terms §5) [https://www.growquikr.com/terms-and-conditions, 2026-11-28] (one table says $100-$1,500 — inconsistency kept). O…",
        "pricingModel": "as sourced",
        "source": "promise-suppliers-20261128/package_anatomy.csv L17 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Hacquisition",
    "kind": "outcome",
    "sells": "B2B prospecting, single-channel entry packages",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "B2B prospecting, single-channel entry packages",
        "price": 790,
        "currency": "EUR",
        "priceNote": "From 790 €/mois for one channel / B2B prospecting, single-channel entry packages",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L8 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-09-26 (comparison read date)]",
        "sourceDate": "2026-09-26"
      }
    ]
  },
  {
    "vendor": "Highprime Co",
    "kind": "data",
    "sells": "B2B lead generation fixed fee + revenue share; B2B lead generation fixed fee + revenue share (pay-per-sale component)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "B2B lead generation fixed fee + revenue share",
        "price": 25000,
        "currency": "INR",
        "priceNote": "INR 25000/mo fixed + 5-10% revenue share / B2B lead generation fixed fee + revenue share",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L51 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "B2B lead generation fixed fee + revenue share (pay-per-sale component)",
        "price": 25000,
        "currency": "INR",
        "priceNote": "25000 INR/mo fixed + 5-10% revenue share / INR per month + % of revenue; ad spend paid by client / B2B lead generation fixed fee + revenue share (pay-per-sale component)",
        "pricingModel": "per month",
        "source": "promise-suppliers-20261128/suppliers.csv L11 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 crawl]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Hook Agency",
    "kind": "outcome",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 1600,
        "currency": "EUR",
        "priceNote": "Hybride: 1 600 €/mois (4 days) + 200–250 € per qualified meeting that took place; Calling-only formula 2 400–2 800 €/mois (prices HT dated 18 Nov 2026 on own page) / B2B telemarketing / appointment setting by in-house SDRs; hybrid fixed + …",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L3 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-18 (price date stated on page)]",
        "sourceDate": "2026-11-18"
      }
    ]
  },
  {
    "vendor": "InStream Group",
    "kind": "outcome",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 1000,
        "currency": "EUR",
        "priceNote": "LinkedIn Sales EUR 1,000 net/month and Cold Mailing 2.0 EUR 1,700 net/month; 'In the CPL model you pay for the leads delivered' (own site); per-lead CPL price not_found / B2B leads and booked meetings via Cold Mailing 2.0 and LinkedIn Sale…",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L7 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "IntentSignal",
    "kind": "outcome",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 2999,
        "currency": "USD",
        "priceNote": "Retainer from $2,999/mo (per-meeting fee not published)",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L72 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "JobPhoning",
    "kind": "outcome",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 50,
        "currency": "EUR",
        "priceNote": "50–85 € HT per validated appointment by sector (~65 € typical) plus platform commission: 30% without subscription, 10–20% with a 100–500 € HT/mo subscription (own barometer, data to 30 Jun 2026) / Validated B2B appointments booked by freel…",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L2 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-29 (accessed); page data as of 2026-06-30]",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Kliqwise",
    "kind": "data",
    "sells": "Qualified meeting with intent/behavioural signals; also BANT and inte…; Qualified meeting; also BANT leads and intent leads",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 15,
        "currency": "USD",
        "priceNote": "From $15/lead syndication, $30 BANT, $40 intent, $800/meeting [https://www.kliqwise.com/pricing/, 2026-11-28]; final price depends on ICP, geo, custom questions, volume. Free pilot 50 leads. Retainer/hybrid unpriced. Setup fee, minimums (f…",
        "pricingModel": "per lead",
        "source": "promise-suppliers-20261128/package_anatomy.csv L3 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Qualified meeting with intent/behavioural signals; also BANT and inte…",
        "price": 800,
        "currency": "USD",
        "priceNote": "800 / USD per meeting from; syndication leads 15 USD; BANT leads 30 USD; intent leads 40 USD per lead / Qualified meeting with intent/behavioural signals; also BANT and intent leads",
        "pricingModel": "per lead",
        "source": "promise-suppliers-20261128/suppliers.csv L7 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-05"
      },
      {
        "actionKey": "",
        "service": "Qualified meeting; also BANT leads and intent leads",
        "price": 800,
        "currency": "USD",
        "priceNote": "800 per meeting from (white-labelled at same rate); syndication leads 15; BANT leads 30; intent leads 40 / Qualified meeting; also BANT leads and intent leads",
        "pricingModel": "per meeting",
        "source": "us-market-pass-20261128/us_roster.csv L9 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Kular AI",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Qualified lead / positive reply; also booked meeting",
        "price": 250,
        "currency": "USD",
        "priceNote": "250 per positive reply / 375 per booked meeting / USD per result - figures from YC directory + third-party reviews (Prospeo/yespress); NOT on own homepage - single-chain secondary corroborated by YC launch post $250/lead ($150 YC alumni) /…",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L25 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "call",
        "service": "Qualified lead / positive reply; also booked meeting — 250 per positive reply / 375 per boo",
        "price": 250,
        "currency": "USD",
        "priceNote": "250 per positive reply / 375 per booked meeting / USD per result - figures from YC directory + third-party reviews (Prospeo/yespress); NOT on own homepage - single-chain secondary corroborated by YC launch post $250/lead ($150 YC alumni) /…",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-20261128/parts/startups-marketplaces.csv L3 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Lalaleads",
    "kind": "outcome",
    "sells": "Multichannel B2B prospecting; pay-per-appointment offer",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Multichannel B2B prospecting; pay-per-appointment offer",
        "price": 350,
        "currency": "EUR",
        "priceNote": "350 € HT per qualified appointment + 990 € HT setup fee; or Full digital from 1 500 € HT/mois (vendor offers page, read 26 Sep 2026 by MeetMagnet/Hack'celeration) / Multichannel B2B prospecting; pay-per-appointment offer",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L5 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-09-26 (comparison read date)]",
        "sourceDate": "2026-09-26"
      }
    ]
  },
  {
    "vendor": "Latinometrics",
    "kind": "outcome",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 4500,
        "currency": "USD",
        "priceNote": "Pilot Sprint $4,500 all-in one-time; delivered campaigns at $11.98 and $35.71 all-in cost per lead; contractual worst case $60/lead (own site, campaigns Feb-Apr 2026) / LinkedIn lead generation campaigns with a contractual lead floor of 75…",
        "pricingModel": "per lead",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L4 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "LeadActiv",
    "kind": "outcome",
    "sells": "B2B lead generation / regular appointment flow for SMEs and mid-caps",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "B2B lead generation / regular appointment flow for SMEs and mid-caps",
        "price": 1760,
        "currency": "EUR",
        "priceNote": "From 1 760 € HT/mois / B2B lead generation / regular appointment flow for SMEs and mid-caps",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L7 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-09-26 (comparison read date)]",
        "sourceDate": "2026-09-26"
      }
    ]
  },
  {
    "vendor": "LeadArc (leadarc.io)",
    "kind": "outcome",
    "sells": "Held meeting",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held meeting (showed & qualified call)",
        "price": 200,
        "currency": "USD",
        "priceNote": "200-1000 / USD per held meeting + $0.05 per email sent infrastructure (own pricing section, checked 2026-11-29); worked example on own site: 21 held calls x $300; minimum 50,000 emails/month / Held meeting (showed & qualified call)",
        "pricingModel": "per attended meeting",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L46 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "meeting",
        "service": "Held meeting (showed & qualified call) — 200-1000 / USD per held meeting + $0",
        "price": 200,
        "currency": "USD",
        "priceNote": "200-1000 / USD per held meeting + $0.05 per email sent infrastructure (own pricing section, checked 2026-11-29); worked example on own site: 21 held calls x $300; minimum 50,000 emails/month / Held meeting (showed & qualified call)",
        "pricingModel": "per attended meeting",
        "source": "global-supplier-sweep-20261128/parts/video-communities.csv L7 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "LeadGenPanel",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "B2B lead lists, done-for-you outreach, pay-per-booked-appointment cam…",
        "price": 0.001,
        "currency": "USD",
        "priceNote": "Leads from $0.001 per lead; outreach from $0.001 per attempt; booked appointments from $10 per booked appointment (own page; page states starting rates only, final quote confirmed before purchase — treat as marketing floor, not a bookable …",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L14 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-29 (accessed)]",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "LeadHaste",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Done-for-you outbound; booked meetings",
        "price": 2500,
        "currency": "USD",
        "priceNote": "$2,500/mo plus ~$350 infrastructure; retainer, 3-month minimum / Done-for-you outbound; booked meetings",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L16 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-29 (accessed); prices as reported Sep 2026]",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Leadity",
    "kind": "outcome",
    "sells": "Local business records / verified mobiles / owner-name records",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Local business records / verified mobiles / owner-name records",
        "price": 0.0032,
        "currency": "USD",
        "priceNote": "from 0.0032 per business record; verified mobile from 0.016; verified mobile with owner's name from 0.056 / Local business records / verified mobiles / owner-name records",
        "pricingModel": "as sourced",
        "source": "us-market-pass-20261128/us_roster.csv L83 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: read 2026-11-28 (Q3 2026 data cited on page)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Leads Reaches",
    "kind": "outcome",
    "sells": "Held meeting",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Walkthrough appointment",
        "price": 50,
        "currency": "USD",
        "priceNote": "50 per walkthrough; hybrid partner tier 20-30/walkthrough with upfront cost share / Walkthrough appointment",
        "pricingModel": "per attended meeting",
        "source": "us-market-pass-20261128/us_roster.csv L96 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Leads Up AI",
    "kind": "outcome",
    "sells": "Investor lead (bid-based exclusive, or marketplace with price decay)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Investor lead (bid-based exclusive, or marketplace with price decay)",
        "price": 99,
        "currency": "USD",
        "priceNote": "pay-per-lead 20-175+ (bid-based, exclusive); marketplace 1-150 (decays up to 48h, exclusive once bought); Club 99/mo (20 leads) or 249/mo (unlimited shared claims) / Investor lead (bid-based exclusive, or marketplace with price decay)",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L86 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "leads.solar",
    "kind": "outcome",
    "sells": "Solar appointment (exclusive, criteria tailored)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Solar appointment (exclusive, criteria tailored)",
        "price": 300,
        "currency": "USD",
        "priceNote": "300 per solar appointment; no setup fees, no monthly minimums / Solar appointment (exclusive, criteria tailored)",
        "pricingModel": "as sourced",
        "source": "us-market-pass-20261128/us_roster.csv L94 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Leadsmetric",
    "kind": "data",
    "sells": "Qualified meeting that takes place with decision-maker on agreed list; Qualified meeting that takes place with decision-maker on clients agr…",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Qualified meeting that takes place with decision-maker on agreed list",
        "price": 100,
        "currency": "GBP",
        "priceNote": "GBP 100-500 per qualified meeting + GBP 1800/mo base + VAT / Qualified meeting that takes place with decision-maker on agreed list",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L57 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: checked 2026-11]",
        "sourceDate": "2026-11-01"
      },
      {
        "actionKey": "",
        "service": "Qualified meeting that takes place with decision-maker on clients agr…",
        "price": 100,
        "currency": "GBP",
        "priceNote": "100-500 / GBP per qualified meeting + 1800 GBP/mo base + VAT / Qualified meeting that takes place with decision-maker on clients agreed list",
        "pricingModel": "per month",
        "source": "promise-suppliers-20261128/suppliers.csv L42 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11 checked]",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "LeadsNow AI",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 30,
        "currency": "USD",
        "priceNote": "5-25% revenue share and/or fee per qualified appointment that shows; typical $30-$400+ per call; agency benchmark AUD $150-$380; also framed 1-5% of closed-deal value [https://leadsnow.ai/pricing/, 2026-11-28]. R2 agencies: booked-call cos…",
        "pricingModel": "per lead",
        "source": "promise-suppliers-20261128/package_anatomy.csv L7 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing — 30-400+ per showed appointment and/o",
        "price": 30,
        "currency": "USD",
        "priceNote": "30-400+ per showed appointment and/or 5-25% revenue share; scope-based setup fee unpublished / Appointment from client's OWN enquiries/no-shows/dormant leads (reactivation); fee per appointment OR revenue share",
        "pricingModel": "per appointment",
        "source": "us-market-pass-20261128/us_roster.csv L33 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "LeadSpot",
    "kind": "outcome",
    "sells": "Pay-per-meeting (appointment setting) / Pay-per-lead (content syndica…",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pay-per-meeting (appointment setting) / Pay-per-lead (content syndica…",
        "price": 55,
        "currency": "USD",
        "priceNote": "55-125 / USD per lead (MQL $55-65, HQL $65-75, Conversion-Ready $85-125, $15000 min on top tier; 30-day pilot $10000); per-meeting dollar amount NOT published - custom / Pay-per-meeting (appointment setting) / Pay-per-lead (content syndica…",
        "pricingModel": "per lead",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L45 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "",
        "service": "Pay-per-meeting (appointment setting) / Pay-per-lead (content syndica… — 55-125 / USD per lead (MQL $55-65, H",
        "price": 55,
        "currency": "USD",
        "priceNote": "55-125 / USD per lead (MQL $55-65, HQL $65-75, Conversion-Ready $85-125, $15000 min on top tier; 30-day pilot $10000); per-meeting dollar amount NOT published - custom / Pay-per-meeting (appointment setting) / Pay-per-lead (content syndica…",
        "pricingModel": "per lead",
        "source": "global-supplier-sweep-20261128/parts/video-communities.csv L6 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Lev8",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 0,
        "currency": "USD",
        "priceNote": "Plans: Free $0/500 credits; Starter $49/5,000; Pro $199/25,000; Scale $499/65,000 per month. Action costs: lead match 1 credit, email enrichment 10, phone enrichment 30, intent scan 5/company / Live-web GTM intelligence: prospect discovery…",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L35 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-29 (accessed)]",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "LFBBD (Lead for Business)",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 1000,
        "currency": "USD",
        "priceNote": "B2B contacts $1,000 per 1,000,000 records ($0.001/record) and employee profiles $500 per 1M on Datarade cards; broader range $45 per 1,000 records to $14,999/yr; Datarade listings start at $100 / Bulk B2B contact lists delivered as CSV/XLS…",
        "pricingModel": "per 1,000",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L26 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-29 (accessed)]",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Lowcountry Front Desk",
    "kind": "outcome",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 147,
        "currency": "USD",
        "priceNote": "147 per confirmed appointment (roofing/windows/HVAC/remodeling); 197 pools/docks/outdoor living / Confirmed appointment for contractors (they run the client's FB/IG ads + AI speed-to-lead calling)",
        "pricingModel": "as sourced",
        "source": "us-market-pass-20261128/us_roster.csv L104 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Mekong Trade Intel",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 1.0,
        "currency": "USD",
        "priceNote": "Email verifier pay as you go $1.00 per 1,000 emails (= $0.001 per email); business verification $30.00 per 1,000 companies (Datacircle price sheet, read 2026-11-09, compiled from the provider's pages) / Email verifier API; Vietnam business…",
        "pricingModel": "per 1,000",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L20 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Monsieur Lead",
    "kind": "outcome",
    "sells": "B2B telemarketing days",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "B2B telemarketing days",
        "price": 2400,
        "currency": "EUR",
        "priceNote": "2 400–3 000 €/mois for ~5 calling days and 6–10 announced meetings (per-meeting 240–500 € is MeetMagnet's calculation, not a vendor-published unit price) / B2B telemarketing days",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L9 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-09-26 (comparison read date)]",
        "sourceDate": "2026-09-26"
      }
    ]
  },
  {
    "vendor": "Munzai Solutions",
    "kind": "data",
    "sells": "Dedicated SDR + pay-as-you-go dial jobs - expressly NOT pay-per-meeti…",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Dedicated SDR + pay-as-you-go dial jobs - expressly NOT pay-per-meeti…",
        "price": 399,
        "currency": "USD",
        "priceNote": "399 per Starter job (list 499; 150 leads, 300 dials); dedicated SDR 1800/mo; Announcement 1.20/lead / Dedicated SDR + pay-as-you-go dial jobs - expressly NOT pay-per-meeting billing",
        "pricingModel": "per lead",
        "source": "us-market-pass-20261128/us_roster.csv L46 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: published 2026-10-14; updated ~2026-11-13]",
        "sourceDate": "2026-10-14"
      },
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 399,
        "currency": "USD",
        "priceNote": "399 / USD per Starter job launch price (499 list; 150 leads 300 dials); dedicated SDR 1800 USD/mo; Announcement 1.20 USD/lead launch / Dedicated SDR + pay-as-you-go dial jobs - explicitly NOT pay-per-meeting billing",
        "pricingModel": "per lead",
        "source": "promise-suppliers-20261128/suppliers.csv L18 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: prices published 2026-10-14; updated ~2026-11-13]",
        "sourceDate": "2026-10-14"
      }
    ]
  },
  {
    "vendor": "MV3 Marketing",
    "kind": "data",
    "sells": "Guaranteed MQLs delivered to CRM vs signed ICP - NOT meetings",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Guaranteed MQLs delivered to CRM vs signed ICP - NOT meetings",
        "price": 50,
        "currency": "USD",
        "priceNote": "50-60 / USD per MQL (tiers 2997 USD/mo=50 leads; 5997=100; 9997=200) / Guaranteed MQLs delivered to CRM vs signed ICP - NOT meetings",
        "pricingModel": "per month",
        "source": "promise-suppliers-20261128/suppliers.csv L36 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Guaranteed MQLs delivered to CRM vs signed ICP - NOT meetings — 50-60 per MQL (tiers 2997/mo=50; 599",
        "price": 50,
        "currency": "USD",
        "priceNote": "50-60 per MQL (tiers 2997/mo=50; 5997=100; 9997=200) / Guaranteed MQLs delivered to CRM vs signed ICP - NOT meetings",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L36 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Newson",
    "kind": "outcome",
    "sells": "Held meeting",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Booked meeting OR held meeting - buyer chooses trigger tier",
        "price": 100,
        "currency": "USD",
        "priceNote": "100 booked / 300 held [SINGLE-SOURCE] / GBP per meeting per VA Horizon explainer only (Aug 2026) - SINGLE-SOURCE, own pay-per-appointment destination page tiers not retrieved 2026-11-28; own site publishes monthly memberships GBP 495-2,995…",
        "pricingModel": "per attended meeting",
        "source": "promise-suppliers-20261128/suppliers.csv L45 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-08]",
        "sourceDate": "2026-08-01"
      },
      {
        "actionKey": "meeting",
        "service": "Booked meeting OR held meeting - buyer chooses trigger tier — 100 booked / 300 held GBP [SINGLE-SO",
        "price": 100,
        "currency": "GBP",
        "priceNote": "100 booked / 300 held GBP [SINGLE-SOURCE: VA Horizon explainer only]; own site publishes memberships GBP 495-2995/mo + reseller membership USD 295/mo / Booked meeting OR held meeting - buyer chooses trigger tier",
        "pricingModel": "per attended meeting",
        "source": "us-market-pass-20261128/us_roster.csv L59 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 600,
        "currency": "GBP",
        "priceNote": "Direct monthly GBP: Leads £600/£595/£995/£1,995; Appointments £495/£995/£1,650/£2,995 (averages, not guarantees) [https://newson.io/plans, 2026-11-28]. Agency USD $295/$695/$995/$1,995/mo [https://newson.io/white-label/, 2026-11-28]. Per-m…",
        "pricingModel": "per month",
        "source": "promise-suppliers-20261128/package_anatomy.csv L4 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Next Client Co.",
    "kind": "outcome",
    "sells": "Qualified meeting (Pay-Per-Result plan)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Qualified meeting (Pay-Per-Result plan)",
        "price": 200,
        "currency": "EUR",
        "priceNote": "200 / EUR per qualified meeting on the Pay-Per-Result plan (zero upfront monthly fee) - own site published pricing, accessed 2026-11-29 / Qualified meeting (Pay-Per-Result plan)",
        "pricingModel": "as sourced",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L52 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "",
        "service": "Qualified meeting (Pay-Per-Result plan) — 200 / EUR per qualified meeting on t",
        "price": 200,
        "currency": "EUR",
        "priceNote": "200 / EUR per qualified meeting on the Pay-Per-Result plan (zero upfront monthly fee) - own site published pricing, accessed 2026-11-29 / Qualified meeting (Pay-Per-Result plan)",
        "pricingModel": "as sourced",
        "source": "global-supplier-sweep-20261128/parts/x-reddit.csv L5 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Next Leads (nextleads.com.br)",
    "kind": "outcome",
    "sells": "B2B lead generation and SDR outsourcing (BPO de SDR)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "B2B lead generation and SDR outsourcing (BPO de SDR)",
        "price": 25.0,
        "currency": "USD",
        "priceNote": "Own guide publishes the models it sells: fixed monthly fee R$ 8.000–25.000/mês; cost per qualified lead (CPL) R$ 150–800; cost per booked/confirmed meeting R$ 400–1.500 (ranges presented as market averages on the vendor's own page) / B2B l…",
        "pricingModel": "as sourced",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L13 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-29 (accessed)]",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Oliverlist",
    "kind": "outcome",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 1500,
        "currency": "EUR",
        "priceNote": "1 500 € HT/mois + 250 € HT per honoured (held) appointment; no-shows and off-target not billed; no setup fee / Qualified B2B appointments (cold email + cold call); hybrid platform fee + per held meeting",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L4 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-29 (accessed)]",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "OneAway",
    "kind": "outcome",
    "sells": "Held meeting",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held meeting - ONLY as a warm-calling add-on to monthly plans",
        "price": 3250,
        "currency": "USD",
        "priceNote": "2% of client ACV per held meeting, min 150 - on top of plans Intro 3250/mo / Managed 6200 / Scale 11500 (3-month min); CONFLICT kept: DemandDept/beleaded read 299/499 setup fees, own pricing page says no setup / Held meeting - ONLY as a wa…",
        "pricingModel": "per attended meeting",
        "source": "us-market-pass-20261128/us_roster.csv L81 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Origami AI",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 29,
        "currency": "USD",
        "priceNote": "Free tier; Starter $29/mo (2,000 credits); Pro $129/mo (9,000); Scale $499/mo (40,000); pricing read from origami.chat/pricing Aug 2026 / AI prospecting platform; live web-crawling agents build/enrich lead lists from plain-English prompts",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L34 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-08 (pricing read date)]",
        "sourceDate": "2026-08-01"
      }
    ],
    "freeAllowance": "Free tier"
  },
  {
    "vendor": "PakForge",
    "kind": "data",
    "sells": "Dedicated SDR / appointment setter hire - billed per rep not per meet…; Dedicated SDR / appointment-setter hire - billed per rep, not per mee…",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Dedicated SDR / appointment setter hire - billed per rep not per meet…",
        "price": 1000,
        "currency": "USD",
        "priceNote": "1000-2000 / USD per month per rep by tier (or 10-22 USD/hr) / Dedicated SDR / appointment setter hire - billed per rep not per meeting",
        "pricingModel": "per meeting",
        "source": "promise-suppliers-20261128/suppliers.csv L19 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-24 crawl]",
        "sourceDate": "2026-11-24"
      },
      {
        "actionKey": "",
        "service": "Dedicated SDR / appointment-setter hire - billed per rep, not per mee…",
        "price": 1000,
        "currency": "USD",
        "priceNote": "1000-2000 per month per rep by tier (or 10-22/hr) / Dedicated SDR / appointment-setter hire - billed per rep, not per meeting",
        "pricingModel": "per meeting",
        "source": "us-market-pass-20261128/us_roster.csv L47 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: crawled 2026-11-24]",
        "sourceDate": "2026-11-24"
      }
    ]
  },
  {
    "vendor": "Pancake",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 99,
        "currency": "USD",
        "priceNote": "$99/mo per workspace for 60,000 credits (~120–600 qualified leads, i.e. ~$0.17–0.83 per qualified lead); found work email +50 credits; White Glove $3,000/mo / AI-agent GTM platform bundling 30+ data providers; qualified leads with ICP matc…",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L33 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-10-19 (coverage date)]",
        "sourceDate": "2026-10-19"
      }
    ]
  },
  {
    "vendor": "Peak Leads",
    "kind": "data",
    "sells": "ZAR per month + 9950 ZAR setup (US equiv 1999 USD/mo + 950)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 19950,
        "currency": "ZAR",
        "priceNote": "ZAR 19950/mo + 9950 setup (US equiv 1999/mo + 950)",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L22 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-10-05"
      },
      {
        "actionKey": "",
        "service": "ZAR per month + 9950 ZAR setup (US equiv 1999 USD/mo + 950)",
        "price": 19950,
        "currency": "ZAR",
        "priceNote": "19950 / ZAR per month + 9950 ZAR setup (US equiv 1999 USD/mo + 950)",
        "pricingModel": "per month",
        "source": "promise-suppliers-20261128/suppliers.csv L28 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: prices current as at 2026-10-05]",
        "sourceDate": "2026-10-05"
      }
    ]
  },
  {
    "vendor": "Pearl Lemon Leads",
    "kind": "outcome",
    "sells": "Booked discovery call; Lead meeting agreed criteria; also cost-per-sale option",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Lead / booked appointment vs agreed criteria; also cost-per-sale opti…",
        "price": 200,
        "currency": "USD",
        "priceNote": "200-1000 per B2B lead unit; managed campaigns from GBP 1497/mo / Lead / booked appointment vs agreed criteria; also cost-per-sale option",
        "pricingModel": "per booked call",
        "source": "us-market-pass-20261128/us_roster.csv L31 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Lead meeting agreed criteria; also cost-per-sale option",
        "price": 200,
        "currency": "USD",
        "priceNote": "200-1000 / USD per B2B lead; managed campaigns from 1497 GBP/mo / Lead meeting agreed criteria; also cost-per-sale option",
        "pricingModel": "per month",
        "source": "promise-suppliers-20261128/suppliers.csv L57 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-09-26"
      },
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 200,
        "currency": "USD",
        "priceNote": "Pay-per-lead $200-$1,000/lead (currency unspecified in quoted sentence) [https://vivinsales.ca/compare/pay-per-lead-companies/, 2026-11-28]; OSP reports ~£250+ (conflict). Managed campaigns £1,497-£6,697+/mo by channel. No retainer/setup f…",
        "pricingModel": "per lead",
        "source": "promise-suppliers-20261128/package_anatomy.csv L6 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "PlyneHQ",
    "kind": "data",
    "sells": "Meeting + commission option",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Meeting + commission option",
        "price": 250,
        "currency": "USD",
        "priceNote": "250 per meeting (agencies) / 350 (SaaS) + setup 1499 (agencies) / 2000 (SaaS); full-cycle plan 12% on closed deals / Meeting + commission option",
        "pricingModel": "per meeting",
        "source": "us-market-pass-20261128/us_roster.csv L32 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-10-19"
      },
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 250,
        "currency": "USD",
        "priceNote": "250 agencies / 350 SaaS / USD per meeting + setup 1499 USD (agencies) / 2000 USD (SaaS); full-cycle plan 12% on closed deals on net revenue collected invoiced on cash receipt / Meeting (trigger not published - booked or attended not stated…",
        "pricingModel": "per meeting",
        "source": "promise-suppliers-20261128/suppliers.csv L58 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-10-19"
      }
    ]
  },
  {
    "vendor": "Primal Lead Agency",
    "kind": "outcome",
    "sells": "Pay-per-lead (exclusive lead)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pay-per-lead (exclusive lead)",
        "price": 30,
        "currency": "USD",
        "priceNote": "30-50 / USD per lead: $30/lead at 5+ leads/day; $50/lead under 5/day (own pricing page 2026-11-29) / Pay-per-lead (exclusive lead)",
        "pricingModel": "per lead",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L31 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "",
        "service": "Pay-per-lead (exclusive lead) — 30-50 / USD per lead: $30/lead at 5+",
        "price": 30,
        "currency": "USD",
        "priceNote": "30-50 / USD per lead: $30/lead at 5+ leads/day; $50/lead under 5/day (own pricing page 2026-11-29) / Pay-per-lead (exclusive lead)",
        "pricingModel": "per lead",
        "source": "global-supplier-sweep-20261128/parts/startups-marketplaces.csv L9 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "QuickEnrich",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 0.00483,
        "currency": "USD",
        "priceNote": "$0.00483 per lookup ($4.83 per 1,000) / Email finder (LinkedIn URL or name + website), phone finder, domain search; charges only when an email is returned",
        "pricingModel": "per 1,000",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L20 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-22 (catalog read date)]",
        "sourceDate": "2026-11-22"
      }
    ]
  },
  {
    "vendor": "Rainmaker (by Pyratz)",
    "kind": "outcome",
    "sells": "Held meeting",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held meeting",
        "price": 15,
        "currency": "USD",
        "priceNote": "15 / USD per held meeting PLUS $79/mo base (covers agent + first 500 leads; extra leads $0.05 each) - own founders page 2026-11-29 / Held meeting",
        "pricingModel": "per attended meeting",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L36 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "meeting",
        "service": "Held meeting — 15 / USD per held meeting PLUS $79/m",
        "price": 15,
        "currency": "USD",
        "priceNote": "15 / USD per held meeting PLUS $79/mo base (covers agent + first 500 leads; extra leads $0.05 each) - own founders page 2026-11-29 / Held meeting",
        "pricingModel": "per attended meeting",
        "source": "global-supplier-sweep-20261128/parts/startups-marketplaces.csv L17 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "RankMeHi",
    "kind": "outcome",
    "sells": "Approved lead (trades) - pay only for leads the buyer approves",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Approved lead (trades) - pay only for leads the buyer approves",
        "price": 20,
        "currency": "USD",
        "priceNote": "from 20 per approved lead (priced per trade before signing) + 490 setup + 99/mo hosting/call tracking; first 3 leads free / Approved lead (trades) - pay only for leads the buyer approves",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L99 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ],
    "freeAllowance": "first 3 leads free"
  },
  {
    "vendor": "Re-Com",
    "kind": "outcome",
    "sells": "B2B prospecting (digital and/or phone) on monthly packages",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "B2B prospecting (digital and/or phone) on monthly packages",
        "price": 1290,
        "currency": "EUR",
        "priceNote": "From 1 290 €/mois (digital); phone offer from 1 690 €/mois; multichannel from 2 490 €/mois / B2B prospecting (digital and/or phone) on monthly packages",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L6 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-29 (accessed)]",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "ReachUP",
    "kind": "data",
    "sells": "Qualified meeting in target market",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Qualified meeting in target market",
        "price": 300,
        "currency": "EUR",
        "priceNote": "300 / EUR per qualified meeting that shows up / Qualified meeting in target market",
        "pricingModel": "as sourced",
        "source": "promise-suppliers-20261128/suppliers.csv L32 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-22"
      },
      {
        "actionKey": "",
        "service": "Qualified meeting in target market — EUR 300 per qualified meeting that s",
        "price": 300,
        "currency": "EUR",
        "priceNote": "EUR 300 per qualified meeting that shows up / Qualified meeting in target market",
        "pricingModel": "as sourced",
        "source": "us-market-pass-20261128/us_roster.csv L11 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-22"
      }
    ]
  },
  {
    "vendor": "Red Panda Leads",
    "kind": "outcome",
    "sells": "Triple-verified motivated seller lead (OTP + AI motivation scoring)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Triple-verified motivated seller lead (OTP + AI motivation scoring)",
        "price": 50,
        "currency": "USD",
        "priceNote": "50 nationwide / 75+ statewide / 100 metropolitan / 125+ county / 350 Titanium per lead / Triple-verified motivated seller lead (OTP + AI motivation scoring)",
        "pricingModel": "per lead",
        "source": "us-market-pass-20261128/us_roster.csv L85 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "ReplyLead",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Closed revenue share + qualified meetings booked to calendar",
        "price": 2023,
        "currency": "USD",
        "priceNote": "2023 / USD per month infrastructure from (25000 emails; 2841 at 50000) + agreed % of closed revenue (percentage set on intro call not published) / Closed revenue share + qualified meetings booked to calendar",
        "pricingModel": "per booked call",
        "source": "promise-suppliers-20261128/suppliers.csv L51 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: updated 2026-09-26]",
        "sourceDate": "2026-09-26"
      },
      {
        "actionKey": "call",
        "service": "Closed revenue share + qualified meetings booked to calendar — 2023/mo infrastructure from + agreed",
        "price": 2023,
        "currency": "USD",
        "priceNote": "2023/mo infrastructure from + agreed % of closed revenue (percentage set on intro call, not published) / Closed revenue share + qualified meetings booked to calendar",
        "pricingModel": "per booked call",
        "source": "us-market-pass-20261128/us_roster.csv L50 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: updated 2026-09-26]",
        "sourceDate": "2026-09-26"
      }
    ]
  },
  {
    "vendor": "RevenueFlow",
    "kind": "outcome",
    "sells": "Qualified, attended AND accepted meeting",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Qualified, attended AND accepted meeting",
        "price": 750,
        "currency": "USD",
        "priceNote": "750 (1-50 emp) / 1000 (51-500) / 1250 (501-5000) / 1750 (5001+) - CONFLICT kept: RecursiveScale read 500 at the 1-50 band (2026-09-17) / Qualified, attended AND accepted meeting",
        "pricingModel": "as sourced",
        "source": "us-market-pass-20261128/us_roster.csv L65 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Revnew",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked meeting (appointment setting)",
        "price": 500,
        "currency": "USD",
        "priceNote": "from ~500 per booked meeting (SalesHive vendor profile); content syndication from ~120/lead (20k min); HQLs from ~150/lead (30k min); appointments 30k min; retainers from ~2900/mo / Booked meeting (appointment setting)",
        "pricingModel": "per booked call",
        "source": "us-market-pass-20261128/us_roster.csv L67 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "RGR Marketing",
    "kind": "outcome",
    "sells": "Solar appointment-set lead",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Solar appointment-set lead",
        "price": 250,
        "currency": "USD",
        "priceNote": "250-450 per solar appointment lead (via Gigabit solar guide); shared leads also reported 20-60 / Solar appointment-set lead",
        "pricingModel": "as sourced",
        "source": "us-market-pass-20261128/us_roster.csv L93 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: page dated 2026-01-22]",
        "sourceDate": "2026-01-22"
      }
    ]
  },
  {
    "vendor": "SalDev",
    "kind": "outcome",
    "sells": "Held meeting",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Qualified meeting held",
        "price": 250,
        "currency": "USD",
        "priceNote": "250 / USD per held qualified meeting + 10% of first-year revenue those meetings close; one-time setup 1500 USD (email only) / 2500 USD (multichannel incl. X) - own site published pricing, accessed 2026-11-29 / Qualified meeting held",
        "pricingModel": "per attended meeting",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L49 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "meeting",
        "service": "Qualified meeting held — 250 / USD per held qualified meeting",
        "price": 250,
        "currency": "USD",
        "priceNote": "250 / USD per held qualified meeting + 10% of first-year revenue those meetings close; one-time setup 1500 USD (email only) / 2500 USD (multichannel incl. X) - own site published pricing, accessed 2026-11-29 / Qualified meeting held",
        "pricingModel": "per attended meeting",
        "source": "global-supplier-sweep-20261128/parts/x-reddit.csv L2 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "SalesAR",
    "kind": "outcome",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 2500,
        "currency": "USD",
        "priceNote": "Appointment setting / SDR outsourcing, retainer + commission hybrid, engagements from $2,500/mo (via Salesforge listing cited in notes)",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-20261128/parts/europe-notes.md L54 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "SalesDriver",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Qualified booked appointment",
        "price": 250,
        "currency": "USD",
        "priceNote": "250 / USD per qualified booked appointment PLUS $999/mo outbound system fee (hybrid - not pure outcome) / Qualified booked appointment",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L29 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "call",
        "service": "Qualified booked appointment — 250 / USD per qualified booked appoi",
        "price": 250,
        "currency": "USD",
        "priceNote": "250 / USD per qualified booked appointment PLUS $999/mo outbound system fee (hybrid - not pure outcome) / Qualified booked appointment",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-20261128/parts/startups-marketplaces.csv L7 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "SalesGent",
    "kind": "data",
    "sells": "Qualified meeting with ICP decision-maker showing interest",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Qualified meeting with ICP decision-maker showing interest",
        "price": 250,
        "currency": "USD",
        "priceNote": "250 / USD per held qualified meeting from / Qualified meeting with ICP decision-maker showing interest",
        "pricingModel": "as sourced",
        "source": "promise-suppliers-20261128/suppliers.csv L39 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-09-17 / 2026-09]",
        "sourceDate": "2026-09-17"
      },
      {
        "actionKey": "",
        "service": "Qualified meeting with ICP decision-maker showing interest — 250 per held qualified meeting from",
        "price": 250,
        "currency": "USD",
        "priceNote": "250 per held qualified meeting from / Qualified meeting with ICP decision-maker showing interest",
        "pricingModel": "as sourced",
        "source": "us-market-pass-20261128/us_roster.csv L10 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-09-17"
      }
    ]
  },
  {
    "vendor": "SalesMENA",
    "kind": "data",
    "sells": "B2B meetings - package fee + commission",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "B2B meetings - package fee + commission",
        "price": 399,
        "currency": "USD",
        "priceNote": "399-909 packages; commission 10-20% [SINGLE-SOURCE secondary] / USD/mo Meeting Hub packages: $399/mo (<=30 contacts) / $909/mo (<=70), shown discounted $279.30/$636.30 + $2,000 appointment-setter add-on (own site via GrowAxis checked 2026-…",
        "pricingModel": "per month",
        "source": "promise-suppliers-20261128/suppliers.csv L27 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-15"
      },
      {
        "actionKey": "",
        "service": "B2B meetings - package fee + commission — 399-909/mo Meeting Hub packages + 10",
        "price": 399,
        "currency": "USD",
        "priceNote": "399-909/mo Meeting Hub packages + 10-20% commission [SINGLE-SOURCE secondary] / B2B meetings - package fee + commission",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L55 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-15"
      }
    ]
  },
  {
    "vendor": "Sampath Kumar (solo operator)",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked meeting (MQL) + commission on closed deal (SQL)",
        "price": 50,
        "currency": "USD",
        "priceNote": "50 / USD per booked meeting + 350 USD setup; SQL commission rate not_found / Booked meeting (MQL) + commission on closed deal (SQL)",
        "pricingModel": "per booked call",
        "source": "promise-suppliers-20261128/suppliers.csv L8 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 crawl]",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "call",
        "service": "Booked meeting (MQL) + commission on closed deal (SQL) — 50 per booked meeting + 350 setup; S",
        "price": 50,
        "currency": "USD",
        "priceNote": "50 per booked meeting + 350 setup; SQL commission rate not_found / Booked meeting (MQL) + commission on closed deal (SQL)",
        "pricingModel": "per booked call",
        "source": "us-market-pass-20261128/us_roster.csv L15 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Schober (Capaneo)",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 489.98,
        "currency": "EUR",
        "priceNote": "Worked example: 1,500 roofing companies in Germany with all add-on groups = 2.489,98 € (1,66 € per record), 1-year licence / DACH company address selection via address shop, add-on field groups, 1-year usage licence",
        "pricingModel": "per record",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L30 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-10-30 (comparison price date)]",
        "sourceDate": "2026-10-30"
      }
    ]
  },
  {
    "vendor": "Sellfire",
    "kind": "data",
    "sells": "Qualified demo/meeting (cold-calling led)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Qualified demo/meeting (cold-calling led)",
        "price": 600,
        "currency": "USD",
        "priceNote": "600 / USD per qualified meeting held + 5000 USD/mo engine fee - CONFIRMED first-hand on own page sellfire.com/pay-for-performance (2026-11-28): \"$5,000/mo engine fee\" + \"$600 each\" per qualified meeting held; $10,000 starting refundable bu…",
        "pricingModel": "per month",
        "source": "promise-suppliers-20261128/suppliers.csv L33 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-14 / 2026-11-28]",
        "sourceDate": "2026-11-14"
      },
      {
        "actionKey": "",
        "service": "Qualified demo/meeting (cold-calling led) — 600 per qualified meeting held + 500",
        "price": 600,
        "currency": "USD",
        "priceNote": "600 per qualified meeting held + 5000/mo engine fee; 10000 starting refundable budget / Qualified demo/meeting (cold-calling led)",
        "pricingModel": "per meeting",
        "source": "us-market-pass-20261128/us_roster.csv L35 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Seventic",
    "kind": "outcome",
    "sells": "Multichannel B2B prospecting for France/Europe decision-makers",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Multichannel B2B prospecting for France/Europe decision-makers",
        "price": 3000,
        "currency": "EUR",
        "priceNote": "From 3 000 € HT/mois, announced for 10–25 meetings/month (vendor site, read 6 Oct 2026 by Oliverlist) / Multichannel B2B prospecting for France/Europe decision-makers",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L11 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-10-06 (comparison read date)]",
        "sourceDate": "2026-10-06"
      }
    ]
  },
  {
    "vendor": "Siete",
    "kind": "outcome",
    "sells": "Qualified meetings (30-45/month claimed) via combined inbound and out…",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Qualified meetings (30-45/month claimed) via combined inbound and out…",
        "price": 10,
        "currency": "USD",
        "priceNote": "From ~$10K/project (SyncGTM agency list; not pay-per-meeting) / Qualified meetings (30-45/month claimed) via combined inbound and outbound",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L5 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Social Bloom (SocialBloom)",
    "kind": "data",
    "sells": "Qualified meetings matching agreed ICP",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Qualified meetings matching agreed ICP",
        "price": 100,
        "currency": "USD",
        "priceNote": "CONFLICT kept: original sweep found no per-meeting price (own site + Clutch, 2026-11-28); US pass found own IT-services page: 100 per Qualified Booking + one-time setup fee (amount not_found) / Qualified meetings matching agreed ICP",
        "pricingModel": "one-off",
        "source": "us-market-pass-20261128/us_roster.csv L26 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: read 2026-11-28 (US pass)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "StackSolutions.dev (Veristria)",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked meeting / Interested lead (monthly blocks)",
        "price": 399,
        "currency": "USD",
        "priceNote": "399 USD/mo per block of 4 booked meetings (approx 100 USD per meeting) + 200 USD setup per block; leads 199 USD/mo per block of 4 (approx 50 USD each) + 100 USD setup / Own site + Terms of Service published pricing, accessed 2026-11-29 / B…",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L8 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "call",
        "service": "Booked meeting / Interested lead (monthly blocks) — 399 USD/mo per block of 4 booked mee",
        "price": 399,
        "currency": "USD",
        "priceNote": "399 USD/mo per block of 4 booked meetings (approx 100 USD per meeting) + 200 USD setup per block; leads 199 USD/mo per block of 4 (approx 50 USD each) + 100 USD setup / Own site + Terms of Service published pricing, accessed 2026-11-29 / B…",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-20261128/parts/europe.csv L8 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "StarReach",
    "kind": "outcome",
    "sells": "Held meeting",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Qualified meeting held",
        "price": 400,
        "currency": "USD",
        "priceNote": "400 / USD per qualified meeting held + 750 USD one-time setup; optional upkeep 250 USD/mo - own site published pricing, accessed 2026-11-29 / Qualified meeting held",
        "pricingModel": "per attended meeting",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L53 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "meeting",
        "service": "Qualified meeting held — 400 / USD per qualified meeting held",
        "price": 400,
        "currency": "USD",
        "priceNote": "400 / USD per qualified meeting held + 750 USD one-time setup; optional upkeep 250 USD/mo - own site published pricing, accessed 2026-11-29 / Qualified meeting held",
        "pricingModel": "per attended meeting",
        "source": "global-supplier-sweep-20261128/parts/x-reddit.csv L6 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Startupr",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked qualified meeting",
        "price": 500,
        "currency": "USD",
        "priceNote": "500-750 USD per meeting (reported range) / Clutch review-summary reported costs, accessed 2026-11-29 - NOT an own-site published rate card; own site publishes model only / Booked qualified meeting",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L9 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "call",
        "service": "Booked qualified meeting — 500-750 USD per meeting (reported ra",
        "price": 500,
        "currency": "USD",
        "priceNote": "500-750 USD per meeting (reported range) / Clutch review-summary reported costs, accessed 2026-11-29 - NOT an own-site published rate card; own site publishes model only / Booked qualified meeting",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-20261128/parts/europe.csv L9 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Superhuman Prospecting",
    "kind": "outcome",
    "sells": "Cold-calling service (calls only, or calling + email)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Cold-calling service (calls only, or calling + email)",
        "price": 4995,
        "currency": "USD",
        "priceNote": "calls only from 1998/mo; calling + email from 4995/mo / Cold-calling service (calls only, or calling + email)",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L111 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: checked 2026-10-24]",
        "sourceDate": "2026-10-24"
      }
    ]
  },
  {
    "vendor": "SyncGTM",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 49,
        "currency": "USD",
        "priceNote": "From USD $49/mo, all enrichment providers on every plan (own site) / GTM platform: waterfall enrichment from 33+ lead sources plus intent signals for LATAM markets",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L6 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Tables.so",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Consumption published: 0.5 credits per company/contact record, 1 credit per email, 10 credits per mobile, 1 credit per AI enrichment/row; free 100 credits; Team/Enterprise prices not published (sales-led) / B2B prospecting platform: contac…",
        "pricingModel": "per email",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L36 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-29 (accessed)]",
        "sourceDate": "2026-11-29"
      }
    ],
    "freeAllowance": "free 100 credits"
  },
  {
    "vendor": "TelTalk",
    "kind": "outcome",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 1,
        "currency": "USD",
        "priceNote": "1 / USD for the first appointment / first qualified lead - limited-time offer only (own site via urlscan capture and GrowAxis 2026-11-25 check); ongoing per-appointment price not_found after own-site GoodFirms and Clutch checks 2026-11-29 …",
        "pricingModel": "as sourced",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L22 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "",
        "service": "Pricing — 1 / USD for the first appointment /",
        "price": 1,
        "currency": "USD",
        "priceNote": "1 / USD for the first appointment / first qualified lead - limited-time offer only (own site via urlscan capture and GrowAxis 2026-11-25 check); ongoing per-appointment price not_found after own-site GoodFirms and Clutch checks 2026-11-29 …",
        "pricingModel": "as sourced",
        "source": "global-supplier-sweep-20261128/parts/latam-mena-africa.csv L4 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "The Global Associates (TGA)",
    "kind": "outcome",
    "sells": "Pay-per-qualified-lead / Pay-per-appointment",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pay-per-qualified-lead / Pay-per-appointment",
        "price": 84,
        "currency": "USD",
        "priceNote": "84-400+ per qualified lead; 150-600+ per appointment / USD — own-site pricing table accessed 2026-11-29 headed 'Typical Range' (retainer $2500-$15000+/mo shown alongside); treat as own-published range, not a fixed rate card / Pay-per-quali…",
        "pricingModel": "per appointment",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L16 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "",
        "service": "Pay-per-qualified-lead / Pay-per-appointment — 84-400+ per qualified lead; 150-600+",
        "price": 84,
        "currency": "USD",
        "priceNote": "84-400+ per qualified lead; 150-600+ per appointment / USD — own-site pricing table accessed 2026-11-29 headed 'Typical Range' (retainer $2500-$15000+/mo shown alongside); treat as own-published range, not a fixed rate card / Pay-per-quali…",
        "pricingModel": "per appointment",
        "source": "global-supplier-sweep-20261128/parts/asia.csv L7 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Tomba",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 0.0089,
        "currency": "USD",
        "priceNote": "$0.0089 per lookup ($8.90 per 1,000) / Email finder + verifier (name + domain/company, or LinkedIn URL); returns score, verification status, sources",
        "pricingModel": "per 1,000",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L22 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-22 (catalog read date)]",
        "sourceDate": "2026-11-22"
      }
    ]
  },
  {
    "vendor": "Upcision",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Qualified lead OR booked appointment (outsourced SDR)",
        "price": 300,
        "currency": "USD",
        "priceNote": "qualified leads 130-500; booked appointments 75-1500 by seniority (SMB 75-300 / mid-market 300-600 / C-suite 600-1500+) / Qualified lead OR booked appointment (outsourced SDR)",
        "pricingModel": "per booked call",
        "source": "us-market-pass-20261128/us_roster.csv L73 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-28 (US sweep)]",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "VA Horizon",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked meeting double-confirmed vs signed qualification criteria",
        "price": 200,
        "currency": "USD",
        "priceNote": "200-600 per booked meeting by industry (SaaS 350-600) + 300 one-time setup / Booked meeting double-confirmed vs signed qualification criteria",
        "pricingModel": "per booked call",
        "source": "us-market-pass-20261128/us_roster.csv L37 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: last updated 2026-08]",
        "sourceDate": "2026-08-01"
      },
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 200,
        "currency": "USD",
        "priceNote": "200-600 / USD per booked meeting by industry (SaaS 350-600; marketing agencies 250-450; commercial insurance 300-550) + 300 USD one-time setup / Booked meeting double-confirmed vs signed qualification criteria (some pages say pay per booke…",
        "pricingModel": "one-off",
        "source": "promise-suppliers-20261128/suppliers.csv L46 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: last updated 2026-08]",
        "sourceDate": "2026-08-01"
      }
    ]
  },
  {
    "vendor": "Vector Growth (Vector Advisory)",
    "kind": "data",
    "sells": "Closed deal - commission only on revenue its pipeline closes",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Closed deal - commission only on revenue its pipeline closes",
        "price": null,
        "currency": "USD",
        "priceNote": "15-30% one-time deals; 10-25% recurring (first-year revenue) / Closed deal - commission only on revenue its pipeline closes",
        "pricingModel": "one-off",
        "source": "us-market-pass-20261128/us_roster.csv L40 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "VerifiedOutbound",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 0.049,
        "currency": "USD",
        "priceNote": "From $0.049 per verified contact, pay-as-you-go, no annual contract (own page) / Verified B2B decision-maker contacts for the Philippine market with live SMTP verification; CSV export",
        "pricingModel": "as sourced",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L21 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "ViB",
    "kind": "outcome",
    "sells": "Held meeting",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Qualified meeting held",
        "price": 1400,
        "currency": "USD",
        "priceNote": "1400 / USD per meeting from (varies with targeting) / Qualified meeting held",
        "pricingModel": "per attended meeting",
        "source": "promise-suppliers-20261128/suppliers.csv L60 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-09-26"
      },
      {
        "actionKey": "meeting",
        "service": "Qualified meeting held — 1400 per meeting from / Qualified me",
        "price": 1400,
        "currency": "USD",
        "priceNote": "1400 per meeting from / Qualified meeting held",
        "pricingModel": "per attended meeting",
        "source": "us-market-pass-20261128/us_roster.csv L63 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-09-26"
      }
    ]
  },
  {
    "vendor": "Victoria AI (Version Seven)",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 999,
        "currency": "USD",
        "priceNote": "999 / USD per month Agency plan (10 LinkedIn seats 20 mailboxes 6000 credits); single workspace 99 USD/mo; 14-day free trial / Booked meeting via AI SDR per client workspace (LinkedIn + email) - platform resold as a service NOT per-outcome…",
        "pricingModel": "per month",
        "source": "promise-suppliers-20261128/suppliers.csv L62 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: crawled 2026-11-28]",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing — Workspace $99/mo, Agency $999/mo, US",
        "price": 99,
        "currency": "USD",
        "priceNote": "Workspace $99/mo, Agency $999/mo, USD, no annual plan [https://docs.versionseven.ai/help/plans-and-add-ons, 2026-11-28]. Add-ons conflict: partner/v3 say seats $59/mo, mailboxes $12/mo on either plan; Help Center says Agency quotas fixed, …",
        "pricingModel": "per month",
        "source": "promise-suppliers-20261128/package_anatomy.csv L13 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Pricing — 999/mo Agency plan (10 LinkedIn seat",
        "price": 999,
        "currency": "USD",
        "priceNote": "999/mo Agency plan (10 LinkedIn seats, 20 mailboxes, 6000 credits); single workspace 99/mo / Booked meetings via AI SDR platform resold as a service (per-seat/credit subscription - no outcome unit)",
        "pricingModel": "per month",
        "source": "us-market-pass-20261128/us_roster.csv L41 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-28"
      }
    ],
    "freeAllowance": "14-day free trial"
  },
  {
    "vendor": "ZalesMachine",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked qualified meeting (hybrid: monthly plan + per-meeting fee)",
        "price": 50,
        "currency": "USD",
        "priceNote": "50 / USD per booked meeting ON TOP of monthly plan: US Lite USD 3,500/mo or US Full USD 4,500/mo (LATAM plans USD 2,200 / 3,000/mo); per-meeting fee published on own pricing page checked 2026-11-29 / Booked qualified meeting (hybrid: month…",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L21 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "call",
        "service": "Booked qualified meeting (hybrid: monthly plan + per-meeting fee) — 50 / USD per booked meeting ON TOP o",
        "price": 50,
        "currency": "USD",
        "priceNote": "50 / USD per booked meeting ON TOP of monthly plan: US Lite USD 3,500/mo or US Full USD 4,500/mo (LATAM plans USD 2,200 / 3,000/mo); per-meeting fee published on own pricing page checked 2026-11-29 / Booked qualified meeting (hybrid: month…",
        "pricingModel": "per booked call",
        "source": "global-supplier-sweep-20261128/parts/latam-mena-africa.csv L3 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026)",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Zintlr",
    "kind": "data",
    "sells": "See price rows (sweep import)",
    "resale": "Not tracked — resale terms for this vendor are not recorded in the research base (sweep import, 1 Dec 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md. Price text is verbatim in each price note; terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing",
        "price": 89,
        "currency": "USD",
        "priceNote": "Growth $89/mo billed half-yearly (3 seats, 600 phone + 600 email credits); Pro $69/mo billed annually (5 seats, 1,200 + 1,200 credits) / B2B data platform (120M+ individual, 35M+ company records claimed), email + phone credits",
        "pricingModel": "per month",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L32 — via vendor-price-sweep-20261201.md §1b (1 Dec 2026) [recorded: 2026-11-29 (accessed)]",
        "sourceDate": "2026-11-29"
      }
    ]
  }
];
