// ---- Admin vendor TRACKING - sweep expansion (generated, do not hand-edit). ----
// Generated 2026-12-01 from vendor-price-sweep-20261201.md (sections 1a/1b,
// 2b, 4, 6) by parse_sweep.py (rules R1-R15) + generate_ts.py:
// 474 NEW vendors (194 with at least one numeric price,
// 280 unpriced, tracked as null rows), 278 numeric
// prices (verified 2026-12-01, AUD-211 fix pass). Regenerate from the sweep
// file rather than editing rows here; the AUD-210 fix script
// (fix_sweep_errors_aud210_20261201.py) is the documented exception.
// This replaces the 1 Dec 00:28 file whose "first amount stated" rule
// mis-priced systematic cases - credit counts read as dollars (AI Ark
// 0.5 credits as $0.50), per-1000 prices undivided (AmeriLINK $25/1000
// names as $25/name), plan prices as unit prices (Apify $0.13/$0.16),
// day rates as unit prices (Acceor EUR 350/day). Those are corrected here;
// freeAllowance values (20 vendors) are carried over from that file.
// Fidelity rules (same as the seed):
//  - Every price row keeps its source file + line and its source date; the
//    sweep's recorded date text is appended to `source` when it is not a
//    plain ISO date. Month-only / quarter dates are normalized to the 1st
//    and flagged in priceNote ("Date note: ...").
//  - priceNote carries the sweep's price text VERBATIM after any derived
//    prefix ("range ...; low end used", "N vendor credits at $X/credit",
//    "per-1,000 price divided by 1,000") - nothing in the source text is
//    altered. The numeric `price` is the per-unit price the text states
//    (low end of a stated range; pack and per-N prices divided by N;
//    vendor-credit counts converted at the vendor's own stated $/credit
//    rate, same-period only). No FX conversion is ever applied; non-USD
//    rows get a credits figure only when the source states a USD
//    equivalent (see costCreditsFor / usdEquivalent).
//  - A row whose cell states only a plan, retainer, day rate, setup fee
//    or minimum (no per-unit figure) carries price = null with the source
//    text in the note - never a guessed unit price.
//  - Resale / terms / connection are not tracked for sweep vendors: the
//    research base does not record them, so nothing is invented. Resale
//    shows the licence-gap-closure.md verdict where one exists, else
//    "Not confirmed".

import type { TrackedVendor } from "./vendor-tracking";

export const SWEEP_VENDORS: TrackedVendor[] = [
  {
    "vendor": "4LeadGen",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 400.0,
        "currency": "SAR",
        "usdEquivalent": 107.0,
        "priceNote": "Sourced: From 400 SAR per qualified appointment, pay as you go; three qualified appointments free to start (own site). SAR 400 shown as about $107 in GrowAxis's published conversion / Qualified (SQL) meetings with decision-makers",
        "pricingModel": "per qualified",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L13",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "A-Sales",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 500.0,
        "currency": "USD",
        "priceNote": "Sourced: from 500 per held qualified meeting; managed option from 4000/mo / Held, qualified meeting",
        "pricingModel": "per held",
        "source": "us-market-pass-20261128/us_roster.csv L68",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Acceor",
    "kind": "outcome",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 350 € HT per day, minimum 10 days/month (3 500 € HT/mois), data file included / B2B appointment setting sold by the day",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L10",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "ActiScale",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 200.0,
        "currency": "USD",
        "priceNote": "Sourced: 200 per qualified appointment held + 2800 one-time setup / Qualified appointment with decision-maker in client's name | source date month-only; day set to 01 by convention | Also sourced at 200 USD (promise-suppliers-20261128/suppliers.csv L31, 2026-11-01) | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per qualified",
        "source": "us-market-pass-20261128/us_roster.csv L56",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Actovia",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Ad Hoc Data",
    "kind": "data",
    "sells": "Record",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.08,
        "currency": "EUR",
        "priceNote": "range 0.08–0.09 as sourced; low end used | Sourced: from EUR 0.08-0.09/record / Subscription options (price not_found) / Per-record purchase or subscription",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L84",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Adbeat",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Adsora",
    "kind": "data",
    "sells": "Lead (exclusive)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead (exclusive)",
        "price": 50.0,
        "currency": "USD",
        "priceNote": "range 50–120 as sourced; low end used | Sourced: not_found / $50-120/lead exclusive / No minimum purchase; no long-term contract | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L44",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Adyntel",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "AG Consulting",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Aged Lead Store",
    "kind": "data",
    "sells": "Lead (exclusive); Record (86-365d, 25000+); Record (31-85d, 25000+); Pricing (details in note); …",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead (exclusive)",
        "price": 0.17,
        "currency": "USD",
        "priceNote": "range 0.17–1.5 as sourced; low end used | Sourced: 0.17-1.50 per lead by age band (via VA Horizon benchmarks); fresh exclusive leads 50-300; one directory read: life/FE 1.50-2.50 at 15-85 days, IUL 7-8 at 86-365 days, 100 minimum / Aged (previously sold) internet leads, ",
        "pricingModel": "per lead",
        "source": "us-market-pass-20261128/us_roster.csv L88",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Record (86-365d, 25000+)",
        "price": 0.25,
        "currency": "USD",
        "priceNote": "multiple sourced prices 0.25–3.5; low end used | Sourced: $0.25/record (86-365d, 25000+) / $3.50/record (3-30d, 1-249) / $100 minimum order",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L2",
        "sourceDate": "2026-11-09"
      },
      {
        "actionKey": "",
        "service": "Record (31-85d, 25000+)",
        "price": 0.7,
        "currency": "USD",
        "priceNote": "multiple sourced prices 0.7–2; low end used | Sourced: $0.70/record (31-85d, 25000+) / $2.00/record (31-85d, 1-249) / $100 minimum order",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L3",
        "sourceDate": "2026-11-09"
      },
      {
        "actionKey": "",
        "service": "Pricing (details in note)",
        "price": 0.25,
        "currency": "USD",
        "priceNote": "Sourced: 0.25 / auto insurance 86-365 days old at 25000+ order size; $100 minimum order / aged_consumer_record_bulk / $100 minimum order",
        "pricingModel": "per days",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L25",
        "sourceDate": "2026-10-08"
      },
      {
        "actionKey": "",
        "service": "Record (366-2000d)",
        "price": 0.17,
        "currency": "USD",
        "priceNote": "range 0.17–0.2 as sourced; low end used; multiple sourced prices 0.17–1.2; low end used | Sourced: $0.17-0.20/record (366-2000d) / $1.20-1.50/record (30-85d); fresh exclusive framed $50-300 / Volume discounts at 1000+",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L4",
        "sourceDate": "2026-07-30"
      },
      {
        "actionKey": "",
        "service": "Record (365d+)",
        "price": 0.15,
        "currency": "USD",
        "priceNote": "range 0.15–0.3 as sourced; low end used; multiple sourced prices 0.15–1.5; low end used | Sourced: $0.15-0.30/record (365d+) / $1.50-1.88/record (15-45d) / not_found | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L6",
        "sourceDate": "2026-07-01"
      },
      {
        "actionKey": "",
        "service": "Record (aged, by line)",
        "price": 0.15,
        "currency": "USD",
        "priceNote": "range 0.15–0.5 as sourced; low end used | Sourced: $0.15-0.50/record (aged, by line) / Fresh exclusive $25-100+ by line (ACA $30-80; Medicare $40-100+) / Per-record ladder $2.00 down to $0.10 | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L5",
        "sourceDate": "2026-03-01"
      }
    ]
  },
  {
    "vendor": "Aged Leads Direct",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 0.25,
        "currency": "USD",
        "priceNote": "multiple sourced prices 0.25–0.55; low end used | Sourced: $0.25/lead (7-90d) / $0.55/lead (next day) / $1000 minimum order | Also sourced at 0.25 USD (data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L8, 2026-11-24) | Also sourced at 0.25 USD (data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L9, 2026-11-24) | Also sourced at 0.25 USD (data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L10, 2026-11-24)",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L7",
        "sourceDate": "2026-11-24"
      }
    ]
  },
  {
    "vendor": "Aged Life Leads",
    "kind": "outcome",
    "sells": "Lead (exclusive)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead (exclusive)",
        "price": 1.5,
        "currency": "USD",
        "priceNote": "tier prices 1.5–3.5 as sourced; low end used; multiple sourced prices 1.5–3.5; low end used | Sourced: aged: FEX 1.50 / veteran 2.50 / IUL 3.00 / mortgage protection 3.50 per lead; semi-fresh exclusive (20-60 days, never contacted): FEX 13 / veteran 14 / IUL 16 / mortgage protection 17 / Aged lead (30-180+ day real campai",
        "pricingModel": "per lead",
        "source": "us-market-pass-20261128/us_roster.csv L90",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Agency Y",
    "kind": "outcome",
    "sells": "Plan / subscription pricing; Interested lead (pay-per-lead cold calling and cold email)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 105-120 USD per interested lead (cold calling); 90-110 USD per interested lead (cold email) / Own site published pricing, accessed 2026-11-29 / Interested lead (pay-per-lead cold calling and cold email)",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L3",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "",
        "service": "Interested lead (pay-per-lead cold calling and cold email)",
        "price": 90.0,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): low end of the cold-email channel range (90-110); calling is 105-120 separately | Sourced: 105-120 USD per interested lead (cold calling); 90-110 USD per interested lead (cold email)",
        "pricingModel": "per lead",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L3",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "AI Ark",
    "kind": "data",
    "sells": "Per-result credits from docs: People Preview; Reverse lookup; Plan / subscription pricing; Find work email; …",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): no resell/rent/lease/licence or distribution of Exported Data as a stand-alone asset",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Per-result credits from docs: People Preview",
        "price": 0.0098,
        "currency": "USD",
        "priceNote": "1 vendor credits at $0.0098/credit (plan $49 per month for 5000 credits (per month) (api-mcp-sweep-20261128/api_mcp_sweep.csv L44)) | Sourced: Per-result credits from docs: People Preview 1/page",
        "pricingModel": "per page",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L44",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Reverse lookup",
        "price": 0.0049,
        "currency": "USD",
        "priceNote": "0.5 vendor credits at $0.0098/credit (plan $49 per month for 5000 credits (per month) (api-mcp-sweep-20261128/api_mcp_sweep.csv L44)) | Sourced: reverse lookup 0.5",
        "pricingModel": "per result",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L44",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: personality 4",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L44",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.0098,
        "currency": "USD",
        "priceNote": "1 vendor credits at $0.0098/credit (plan $49 per month for 5000 credits (per month) (api-mcp-sweep-20261128/api_mcp_sweep.csv L44)) | Sourced: email finder 1/found valid email",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L44",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.049,
        "currency": "USD",
        "priceNote": "5 vendor credits at $0.0098/credit (plan $49 per month for 5000 credits (per month) (api-mcp-sweep-20261128/api_mcp_sweep.csv L44)) | Sourced: mobile 5/found phone",
        "pricingModel": "per phone",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L44",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_people",
        "service": "Find people",
        "price": 0.0049,
        "currency": "USD",
        "priceNote": "0.5 vendor credits at $0.0098/credit (plan $49 per month for 5000 credits (per month) (api-mcp-sweep-20261128/api_mcp_sweep.csv L44)) | Sourced: People Search 0.5/result",
        "pricingModel": "per result",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L44",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email (≈$0.0098)",
        "price": 0.0098,
        "currency": "USD",
        "priceNote": "1 credit at $0.0098/credit (Usage-Based $49/mo 5000 credits/mo, api-mcp-sweep-20261128/api_mcp_sweep.csv L44) | Sourced: $49/mo 5,000 credits; verified email 1 credit (approx $0.0098); profile 0.5 credit; mobile 5 credits | FIX 2026-12-01: parser had read 0 credits; aligned to the sibling verify row at $0.0098",
        "pricingModel": "per email",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L28",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_company",
        "service": "Find company",
        "price": 0.00098,
        "currency": "USD",
        "priceNote": "0.1 vendor credits at $0.0098/credit (plan $49 per month for 5000 credits (per month) (api-mcp-sweep-20261128/api_mcp_sweep.csv L44)) | Sourced: Company/Job Search 0.1/result",
        "pricingModel": "per result",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L44",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email (mo 5000 credits)",
        "price": 0.0098,
        "currency": "USD",
        "priceNote": "Sourced: Usage-Based $49/mo 5000 credits/mo ($470/yr 60000) = ~$0.0098/verified email",
        "pricingModel": "per verified",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L44",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "algoacquisition",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "AmeriLINK Consumer Database",
    "kind": "data",
    "sells": "Name",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Name",
        "price": 0.025,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000 | Sourced: $25/1000 names; phone +$10/1000 / not_found / $250 minimum payment | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per names",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L74",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Angi (Angi Leads/HomeAdvisor)",
    "kind": "data",
    "sells": "Lead (exclusive)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead (exclusive)",
        "price": 15.0,
        "currency": "USD",
        "priceNote": "range 15–100 as sourced; low end used | Sourced: not_found / $15-100+/lead (avg ~$44.50 Q2 2026); exclusive $75-150+ / ~$285-300/yr membership plus per-lead | source date is a quarter; set to quarter start by convention | Date note: source date is a quarter; set to quarter start by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L36",
        "sourceDate": "2026-04-01"
      }
    ]
  },
  {
    "vendor": "AnyAPI",
    "kind": "data",
    "sells": "Find work email",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.011,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): per-1,000 price was divided twice (1.1e-05); source states $0.0110 per lookup | per-1,000 price divided by 1,000 | Sourced: $0.0110 per lookup ($11.00 per 1,000) / Email finder from a LinkedIn profile URL only; returns deliverability, validation status, quality score; 36 endpoints",
        "pricingModel": "per lookup",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L23",
        "sourceDate": "2026-11-22"
      }
    ]
  },
  {
    "vendor": "Anysite",
    "kind": "data",
    "sells": "Find work email",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.003598,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): per-1,000 price was divided twice (4e-06); source states $0.003598 per lookup | per-1,000 price divided by 1,000 | Sourced: $0.003598 per lookup ($3.60 per 1,000) — live catalog price read 22 Nov 2026 / Work-email lookup API (name + company domain); 119 endpoints listed",
        "pricingModel": "per lookup",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L19",
        "sourceDate": "2026-11-22"
      }
    ]
  },
  {
    "vendor": "Apex Mainline",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Apify",
    "kind": "data",
    "sells": "CU; Place; Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "CU",
        "price": 0.2,
        "currency": "USD",
        "priceNote": "Sourced: Platform $0.20/CU Free/Starter",
        "pricingModel": "per cu",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L46",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Place",
        "price": 0.004,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000 | Sourced: Google Maps Scraper pay-per-event $4/1K places Free | Also sourced at 0.004 USD (data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L16, 2026-11-18)",
        "pricingModel": "per places",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L46",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: $0.13 Business; Sourced price text: $0.16 Scale; Sourced price text: $1.50 Business plus add-ons; Sourced price text: $2 Scale; Sourced price text: $3 Starter",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L46",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Apollo.io",
    "kind": "data",
    "sells": "Find company; Enrich company; Find people; Plan / subscription pricing; …",
    "resale": "Banned (standard/free) — licence-gap-closure.md (29 Nov 2026): licence is internal-use only, no integration into own products",
    "pipelineStatus": "researched",
    "freeAllowance": "Free 900 credits/yr",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_company",
        "service": "Find company",
        "price": 0.0196,
        "currency": "USD",
        "priceNote": "1 vendor credit at $0.0196/credit (plan $49 per month annualised x12 for 30000 credits/yr) | Sourced: org search 1 per page up to 100",
        "pricingModel": "per company",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L10",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "enrich_company",
        "service": "Enrich company",
        "price": 0.0196,
        "currency": "USD",
        "priceNote": "1 vendor credit at $0.0196/credit (plan $49 per month annualised x12 for 30000 credits/yr) | Sourced: org enrichment 1",
        "pricingModel": "per company",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L10",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_people",
        "service": "Find people",
        "price": 0.0,
        "currency": "USD",
        "priceNote": "0 vendor credits per unit as sourced (free on vendor plan) | Sourced: 0 credits — People API Search (per search) —  ; 1–9 credits — People Enrichment (per person) —  ; 1–9 credits — Bulk people enrichment (per person, ≤10/request) —  ; 1–4 credits (some 20+) — Email waterfall (per person,  | Also sourced at 0 USD (api-mcp-sweep-20261128/api_mcp_sweep.csv L10, 2026-11-28)",
        "pricingModel": "per unit",
        "source": "platform-io-capture-20261129/clean/platform_commercial.csv L167–183",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: org enrichment 1; Sourced price text: org search 1 per page up to 100; Sourced price text: people enrichment 1-9 credits (1 email/demographics +8 mobile); Sourced price text: plans: Free 900 credits/yr, Basic $49/seat/mo annual 30000 credits/yr, Professional $79 48000/yr, Organization $119 72000/yr; Sourced price text: waterfall email typically 1-4 (20+ possible) phone 8-25 (45+ possible)",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L10",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.0196,
        "currency": "USD",
        "priceNote": "Sourced: 0.0196 / 1 credit; Basic $49/seat/mo annual = 30000 credits/yr / email / monthly billing available at $65/seat",
        "pricingModel": "per unit",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L4",
        "sourceDate": "2026-10-04"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.1568,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): mobile is 8 of the 9 enrichment credits (1 is email/demographics); 8 x $0.0196 = $0.1568 | Sourced: 0.157 / 8 credits per phone reveal / mobile / monthly billing available at $65/seat",
        "pricingModel": "per unit",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L5",
        "sourceDate": "2026-04-01"
      }
    ]
  },
  {
    "vendor": "Appointly Solutions (Appointly)",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 125.0,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): low end of the own-site range 125-175 per booked appointment (FB 149-199 range kept in the source text as a conflict) | Sourced: 125-175 / USD per booked appointment on own site (getappointly.co, checked 2026-11-29); CONFLICT kept: FB post 2026-11-16 states $149-$199 per qualified appointment with ad spend at cost - both ranges kept / Booked appoi | Also sourced at 149 USD (global-supplier-sweep-20261128/parts/facebook.csv L3, 2026-11-29)",
        "pricingModel": "per qualified",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L38",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "AppointmentSetter",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "AppointmentSetters.us",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 250.0,
        "currency": "USD",
        "priceNote": "pack 2500/10 (250 ea); low end of pack range used | Sourced: 2500/10 (250 ea) to 15000/100 (150 ea) per attended appointment / Attended appointment",
        "pricingModel": "per meeting",
        "source": "us-market-pass-20261128/us_roster.csv L77",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "AppointSet",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 175.0,
        "currency": "USD",
        "priceNote": "Sourced: 175 / USD per shown appointment on the Pilot pay-per-appointment tier, minimum 5 appointments (own pricing section, checked 2026-11-29); Scale tier $1800/mo for 10 guaranteed shown appointments also published / Shown app | Also sourced at 175 USD (global-supplier-sweep-20261128/parts/video-communities.csv L9, 2026-11-29)",
        "pricingModel": "per unit",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L48",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Appointure",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Packages: Pilot $750/mo base, Growth $2,000+/mo (per-meeting fee not published — EXHAUSTED)",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L21",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Archangel Group Marketing",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "freeAllowance": "first 3 qualified appointments free",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call (trial — first 3 free)",
        "price": 0.0,
        "currency": "USD",
        "priceNote": "Sourced: $0 for the first 3 qualified appointments — Qualified booked appointment — trial (3-Appointment Proof-of-Concept) — USD ; $100 each — Qualified booked appointment (after trial) — USD",
        "pricingModel": "per unit",
        "source": "platform-io-capture-20261129/clean/platform_commercial.csv L14–15",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "call",
        "service": "Booked discovery call (Qualified booked appointment)",
        "price": 100.0,
        "currency": "USD",
        "priceNote": "Sourced: 100 / USD per qualified booked appointment; first 3 qualified appointments free; no retainer, no long-term contract, pause anytime, weekly cap set by client (FB posts 2026-11-07 / 2026-11-18 and own site checked 2026-11-",
        "pricingModel": "per unit",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L37",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 100 / USD per qualified booked appointment; first 3 qualified appointments free; no retainer, no long-term contract, pause anytime, weekly cap set by client (FB posts 2026-11-07 / 2026-11-18 and own site checked 2026-11-29) / Qualified boo…",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-20261128/parts/facebook.csv L2",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Argorant",
    "kind": "data",
    "sells": "Verify email",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 0.02,
        "currency": "USD",
        "priceNote": "Sourced: Starter $99/mo ($79 annual) for 5,000 contacts (~$0.02/contact); 10,000-contact tier $149/mo ($119 annual) / Verified corporate email lists at volume, valid-only exports, agent-led exports",
        "pricingModel": "per contact",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L31",
        "sourceDate": "2026-08-20"
      }
    ]
  },
  {
    "vendor": "Astoria Company",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "AutoCarLeads",
    "kind": "data",
    "sells": "Lead (exclusive)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead (exclusive)",
        "price": 20.0,
        "currency": "USD",
        "priceNote": "Sourced: not_found / $20/lead flat exclusive / Order 20 leads (sent 22) | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L66",
        "sourceDate": "2026-09-01"
      }
    ]
  },
  {
    "vendor": "Automatevo",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 500.0,
        "currency": "USD",
        "priceNote": "Sourced: 1500 USD for 3 qualified meetings in 60 days (pilot, paid upfront, full refund if 3 not delivered) = 500 USD per meeting implied / Own site published pilot pricing, opened 2026-11-29 / Qualified meeting (pilot package of | Also sourced at 500 USD (global-supplier-sweep-20261128/parts/europe.csv L5, 2026-11-29)",
        "pricingModel": "per meeting",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L5",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Autonomics AI (AutonomicsAI LLP)",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 350.0,
        "currency": "USD",
        "priceNote": "Sourced: 1495 pilot for 5 held meetings; then 350 per held meeting / USD — own published price table 2026-11-29: Pilot $1495 paid up front; each held meeting after pilot $350 / Held meeting | Also sourced at 350 USD (global-supplier-sweep-20261128/parts/asia.csv L3, 2026-11-29)",
        "pricingModel": "per held",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L12",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Autonomo AI (Autonomo)",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Aviato",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "AWS Data Exchange",
    "kind": "data",
    "sells": "Marketplace (fee structure only)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Marketplace (fee structure only)",
        "price": null,
        "currency": "USD",
        "priceNote": "Fee structure only (no purchasable unit price): Subscription or one-time per product, seller-set price, billed via AWS / 3% on public offers; private offers 3% under $1M / 2% $1M-$10M / 1.5% at $10M+; 1.5% renewals; +1% for South Korea buyers",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L3",
        "sourceDate": "2026-11-07"
      }
    ]
  },
  {
    "vendor": "B2B Atlantic",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 67.0,
        "currency": "EUR",
        "priceNote": "Sourced: 400 EUR entry pack for 5 meetings + 1 free (approx 67 EUR per meeting); custom packs from 10 meetings/month priced on call / Own site published pack pricing, opened 2026-11-29 / Booked meeting (pack) | Also sourced at 67 EUR (global-supplier-sweep-20261128/parts/europe.csv L7, 2026-11-29)",
        "pricingModel": "per meeting",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L7",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "B2B Warm Lead",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "B2B-Datenbank.de",
    "kind": "data",
    "sells": "Record",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.06,
        "currency": "EUR",
        "priceNote": "multiple sourced prices 0.06–0.13; low end used | Sourced: Direct purchase from 0,06 € per record (volume/filter dependent); credit packs from 197 € (1,500 credits = 0,13 €/record, no expiry, no subscription) / DACH company addresses with contacts and mobile numbers, 100+ filter",
        "pricingModel": "per record",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L28",
        "sourceDate": "2026-10-30"
      }
    ]
  },
  {
    "vendor": "Bark",
    "kind": "data",
    "sells": "Vendor credit; Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Vendor credit",
        "price": null,
        "currency": "GBP",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | multiple sourced prices 1.8–9; low end used | Sourced: GBP 1.80/credit ex VAT (official) / Leads 5-20+ credits = ~GBP 9-36+ per lead / No membership; credits expire 3 months",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L45",
        "sourceDate": "2026-11-05"
      },
      {
        "actionKey": "",
        "service": "Vendor credit",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | Sourced: not_found / $2.35/credit; most leads 6-12 credits (~$15-30); up to ~$50 reported / Prepaid credit packs; credits expire 3 months (from Nov 2025) | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L38",
        "sourceDate": "2026-09-01"
      },
      {
        "actionKey": "",
        "service": "Lead",
        "price": 9.0,
        "currency": "GBP",
        "priceNote": "FIX 2026-12-01 (AUD-211): low end of 5-20+ credits at GBP 1.80/credit ex VAT | Sourced: GBP 1.80/credit ex VAT (official); Leads 5-20+ credits = ~GBP 9-36+ per lead",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L45",
        "sourceDate": "2026-11-05"
      }
    ]
  },
  {
    "vendor": "BatchLeads",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: not_found / $119-749/mo subscription / Subscription (owned by PropStream since Jul 2025)",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L60",
        "sourceDate": "2026-11-06"
      }
    ]
  },
  {
    "vendor": "Beauhurst",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Before Hello",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: $1,899 / $2,799 / $3,699 per month for 10 / 20 / 40 mailboxes; no minimum commitment (own site, via GrowAxis check of company sites) | FIX 2026-12-01: monthly mailbox plan, not a per-meeting price",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L12",
        "sourceDate": "2026-11-26"
      }
    ]
  },
  {
    "vendor": "Belkins",
    "kind": "outcome",
    "sells": "Booked discovery call; Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 750.0,
        "currency": "USD",
        "priceNote": "Sourced: 750 per appointment from + 1500 one-time setup (non-refundable) / Qualified appointment (6 agreed criteria; email + LinkedIn)",
        "pricingModel": "per appointment",
        "source": "us-market-pass-20261128/us_roster.csv L39",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 750.0,
        "currency": "USD",
        "priceNote": "Sourced: 750 / USD per appointment from + 1500 USD one-time setup (non-refundable) / Qualified appointment meeting 6 agreed criteria (email + LinkedIn)",
        "pricingModel": "per unit",
        "source": "promise-suppliers-20261128/suppliers.csv L21",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "BetterContact",
    "kind": "data",
    "sells": "Find work email; Plan / subscription pricing; Find mobile number; Find company; Enrich person",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): internal business purposes only, non-sublicensable",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.075,
        "currency": "USD",
        "priceNote": "Sourced: Starter $15/mo 200 credits (~$0.075/email) | Also sourced at 0.075 USD (data-sources-exhaustive-20261128/cluster-A-clay-providers.csv L11, 2026-10-25)",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L35",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 1 credit/valid work email (incl verification); Sourced price text: 10 credits/verified mobile; Sourced price text: Company Finder 0.1 credit/company; Sourced price text: Pro $49/mo 1000 up to $1999/50000; Sourced price text: company profile 0; Sourced price text: lead profile enrich 0.1",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L35",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.75,
        "currency": "USD",
        "priceNote": "mobile 10 credits ~$0.75 (stated in same cell) | Sourced: 0.075 / $15/mo for 200 credits (email = 1 credit ~$0.075; mobile = 10 credits ~$0.75) / email;mobile",
        "pricingModel": "per mobile",
        "source": "data-sources-exhaustive-20261128/cluster-A-clay-providers.csv L11",
        "sourceDate": "2026-10-25"
      },
      {
        "actionKey": "find_company",
        "service": "Find company",
        "price": 0.0075,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): Company Finder 0.1 credit/company at $0.075/credit (Starter $15/200) | Sourced: Company Finder 0.1 credit/company; Starter $15/mo 200 credits (~$0.075/email)",
        "pricingModel": "per company",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L35",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "enrich_person",
        "service": "Enrich person",
        "price": 0.0075,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): lead profile enrich 0.1 credit at $0.075/credit | Sourced: lead profile enrich 0.1; Starter $15/mo 200 credits (~$0.075/email)",
        "pricingModel": "per person",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L35",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Beyond Codes",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Blessora Growth Agency",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 200.0,
        "currency": "USD",
        "priceNote": "Sourced: 200 / USD per appointment starting at $200 - own page 'Starting at $200/appt', checked 2026-11-29 / Pay-per-appointment (home care consultation) | Also sourced at 200 USD (global-supplier-sweep-20261128/parts/video-communities.csv L4, 2026-11-29)",
        "pricingModel": "per unit",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L43",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "BlitzAPI",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "BlueZebra LATAM",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "BobLead",
    "kind": "outcome",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 0.15,
        "currency": "USD",
        "priceNote": "multiple sourced prices 0.15–0.29; low end used | Sourced: 0.29/lead (100-pack, 29) to 0.15/lead (1000-pack, 149) / Business lead list (quality-scored)",
        "pricingModel": "per lead",
        "source": "us-market-pass-20261128/us_roster.csv L84",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "BoldData (CompanyData.com)",
    "kind": "data",
    "sells": "Find mobile number",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.386,
        "currency": "USD",
        "priceNote": "Sourced: $0.386 per company profile at 1,000 records, falling to $0.030 at 1,000,000; one-time $175 selection fee for custom lists / Company profiles with CEO name, email, phone/mobile, registry data from trade registers (DACH + ",
        "pricingModel": "per company",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L29",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Bombora",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "BookedTeam",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "BookYourData",
    "kind": "data",
    "sells": "Verify email",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): tier-dependent — $0.40/$0.30/$0.16/$0.10/$0.01 per contact across pack sizes; no single per-verify price (R19) | multiple sourced prices 0.01–0.4; low end used | Sourced: $99/250 credits ($0.40/contact), $299/1,000 ($0.30), $799/5,000 ($0.16), $999/10,000 ($0.10), up to $24,999/2,500,000 (~$0.01/contact) / Pay-as-you-go B2B contact credits; 1 credit = full contact (email + mobile direct d",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L27",
        "sourceDate": "2026-11-26"
      }
    ]
  },
  {
    "vendor": "Bouncer",
    "kind": "data",
    "sells": "Verify email",
    "resale": "Unclear — licence-gap-closure.md (29 Nov 2026): no public terms document found",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 0.008,
        "currency": "USD",
        "priceNote": "Sourced: 0.008 / 1 credit per check; 1000-credit one-time pack = $8 / email_verification / $8 one-time minimum",
        "pricingModel": "per unit",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L18",
        "sourceDate": "2026-10-15"
      }
    ]
  },
  {
    "vendor": "BPO Hive",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Validation Sprint from $4,000/month for 10,000 touchpoints (monthly, not per-outcome; own site via GrowAxis check of company sites) / Appointment setting by phone, email and LinkedIn for the GCC and North America",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L14",
        "sourceDate": "2026-11-26"
      }
    ]
  },
  {
    "vendor": "BrandDirect",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Bright Data",
    "kind": "data",
    "sells": "Record (SERP); GB; Record (1K records); Record (mo $1.30); …",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record (SERP)",
        "price": 0.0015,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000 | Sourced: Web Scraper/SERP/Unlocker PAYG $1.50/1K records/requests",
        "pricingModel": "per records",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L45",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "GB",
        "price": 8.0,
        "currency": "USD",
        "priceNote": "Sourced: Browser $8/GB",
        "pricingModel": "per gb",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L45",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Record (1K records)",
        "price": 0.0025,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000 | Sourced: Datasets from $2.50/1K records",
        "pricingModel": "per records",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L45",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Record (mo $1.30)",
        "price": 0.0013,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000 | Sourced: Scale $499/mo $1.30/1K",
        "pricingModel": "per records",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L45",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Record ($0.0025/record)",
        "price": 0.00075,
        "currency": "USD",
        "priceNote": "range 0.75–0.001 as sourced; low end used; per-1,000 price divided by 1,000; multiple sourced prices 0.00075–0.0025; low end used | Sourced: datasets $2.50 per 1,000 records base ($0.0025/record), refresh discounts to 80%; scraper APIs from $0.75-1.00 per 1,000 results / per-record / per-1,000-results; monthly minimum billed up front (amount not_found) / pre-",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L5",
        "sourceDate": "2026-11-09"
      }
    ]
  },
  {
    "vendor": "Bright Data Dataset Marketplace",
    "kind": "data",
    "sells": "Record",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.0025,
        "currency": "USD",
        "priceNote": "per-100,000 price divided by 100,000 | Sourced: Per-record: from $250 per 100000 records ($0.0025/record, $250 minimum order); refresh subscriptions discounted 25% (biannual) / 50% (quarterly) / 80% (monthly) / n/a - single-seller marketplace",
        "pricingModel": "per records",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L16",
        "sourceDate": "2026-11-09"
      }
    ]
  },
  {
    "vendor": "BuiltWith",
    "kind": "data",
    "sells": "PAYG API credits; Domain; Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "PAYG API credits",
        "price": 0.0495,
        "currency": "USD",
        "priceNote": "Sourced: PAYG API credits $99/2000 ($0.0495/lookup)",
        "pricingModel": "per lookup",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L27",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Domain",
        "price": 0.0495,
        "currency": "USD",
        "priceNote": "Sourced: PAYG API $99/2,000 credits = $0.0495 per domain lookup, credits never expire, no charge on failure; plans $295/$495/$995 per mo incl. credits / pay-as-you-go credits or subscription / technographics (website technology d",
        "pricingModel": "per domain",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L8",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 10000 credits $259; Sourced price text: Free and Trends APIs 0 credits; Sourced price text: most endpoints 1 credit/domain",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L27",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Business Lead Agency",
    "kind": "data",
    "sells": "Verify email",
    "resale": "Unclear — licence-gap-closure.md (29 Nov 2026): site has no Terms page; onward resale unaddressed",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 0.06,
        "currency": "USD",
        "priceNote": "per-500 price divided by 500; multiple sourced prices 0.06–0.07; low end used | Sourced: $30 per 500 leads — B2B Lead Generation (per 500 leads) — USD ; $20 per 500 verified emails — Email List Building (per 500 verified emails) — USD ; $20 per 500 profiles — LinkedIn Prospecting (per 500 profiles) — USD ; $ | Also sourced at 0.06 USD (us-market-pass-20261128/us_roster.csv L19, 2026-11-28) | Also sourced at 0.06 USD (promise-suppliers-20261128/suppliers.csv L14, 2026-11-28)",
        "pricingModel": "per leads",
        "source": "platform-io-capture-20261129/clean/platform_commercial.csv L10–13",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "BuyerCaddy",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Buyerlink",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "BuyFEXLeads",
    "kind": "outcome",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 29.17,
        "currency": "USD",
        "priceNote": "multiple sourced prices 29.17–1750; low end used | Sourced: 1750 / USD for 50 leads + 10 free on first paid order (60 leads total; approx $29.17 per lead arithmetic, ASSUMPTION); offer once per agent, up to 25 leads per week, pace depends on states and ad volume (FB post 2026-09- | Also sourced at 29.17 USD (global-supplier-sweep-20261128/parts/facebook.csv L4, 2026-11-29)",
        "pricingModel": "per lead",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L39",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "BuyIntentLeads",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 0.5,
        "currency": "EUR",
        "priceNote": "multiple sourced prices 0.5–1; low end used | Sourced: EUR 499 for 1000 credits (EUR 0.50/lead) / EUR 50 for 50 credits (EUR 1.00/lead) / Credits never expire",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L85",
        "sourceDate": "2026-10-30"
      }
    ]
  },
  {
    "vendor": "By Appointment Only (BAO)",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Bytemine",
    "kind": "data",
    "sells": "Record; Vendor credit (cr cited); Vendor credit (mo 10000cr $0.025); Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "freeAllowance": "Free 100cr/mo",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.06,
        "currency": "USD",
        "priceNote": "1 vendor credits at $0.06/credit (explicit $/cr in cell (api-mcp-sweep-20261128/api_mcp_sweep.csv L56)) | Sourced: 1 credit = 1 complete contact record",
        "pricingModel": "per record",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L56",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Vendor credit (cr cited)",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | Sourced: top-up $0.06/cr cited",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L56",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Vendor credit (mo 10000cr $0.025)",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | Sourced: Starter $250/mo 10000cr $0.025/cr",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L56",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Business $1000 100000 $0.01; Sourced price text: Free 100cr/mo; Sourced price text: Growth $500 25000 $0.02; Sourced price text: Scale $2500 300000 ~$0.0083",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L56",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "ByzzLeads",
    "kind": "outcome",
    "sells": "Lead; Lead (10%)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 17.0,
        "currency": "GBP",
        "priceNote": "multiple sourced prices 17–20; low end used | Sourced: £20.00 per lead — Lead — Base tier — GBP ; £19.00 per lead — Lead — Silver tier — GBP ; £18.00 per lead — Lead — Gold tier — GBP ; £17.00 per lead — Lead — Platinum tier — GBP",
        "pricingModel": "per lead",
        "source": "platform-io-capture-20261129/clean/platform_commercial.csv L24–27",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "",
        "service": "Lead (10%)",
        "price": 20.0,
        "currency": "GBP",
        "priceNote": "Sourced: UK £20.00/lead for every lead type; tiers Silver £19 (5%), Gold £18 (10%), Platinum £17 (15%) on rolling 30-day spend £1,000+/£1,500+/£3,000+ [https://byzzleads.com/pricing, 2026-11-28]. Minimum top-up £500 excl. VAT, no",
        "pricingModel": "per lead",
        "source": "promise-suppliers-20261128/package_anatomy.csv L18",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "C17 Lab",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Caldwell List Company",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Call Motivated Sellers",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: per-meeting price not_found; hourly 35-55 [third-party list] / Cold-calling service with per-meeting outcome pricing option",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L103",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Callbox",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 6667 USD per pod per month (own estimator Oct 2026); CONFLICTS kept: own blog 16000-32000/pod/mo; own FAQ 20000-40000/quarter; third-party per-lead 150-600 and per-appointment 200-800 (Miniloop May 2026) | FIX 2026-12-01: monthly retainer per pod, not a per-call price",
        "pricingModel": "not tracked",
        "source": "promise-suppliers-20261128/suppliers.csv L15",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Captain Prospect",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Carbon Arc",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Cars.com / AutoTrader / CarGurus / TrueCar / CarsDirect-KBB / Edmunds",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 150.0,
        "currency": "USD",
        "priceNote": "range 150–200 as sourced; low end used; multiple sourced prices 150–200; low end used | Sourced: not_found / Cars.com $175-225; AutoTrader $130-175; CarGurus $80-120; TrueCar $250-400; CarsDirect/KBB $90-140; Edmunds $150-200 per lead / Volume contracts/monthly commitments typical | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L64",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "CaseFoundry",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 325.0,
        "currency": "USD",
        "priceNote": "Sourced: not_found / PI $325/lead + state ($35-55); auto accident injury $660; DUI $225; criminal defense $225; immigration $110; traffic $75 / Prepay for agreed number of leads",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L55",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "CB Insights",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Central Tact",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Champify",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Checkatrade",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 16.0,
        "currency": "GBP",
        "priceNote": "range 16–37.5 as sourced; low end used | Sourced: not_found / Membership from GBP 30/mo (name-search, no leads); lead plans from GBP 59/mo; members report GBP 80-500/mo; derived GBP 16-37.50/lead / 12-month plans typical",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L46",
        "sourceDate": "2026-11-05"
      }
    ]
  },
  {
    "vendor": "CIENCE",
    "kind": "data",
    "sells": "Vendor credit (mo then $0.05); Vendor credit (mo (10,000 credits); Vendor credit (mo (75,000 credits); Plan / subscription pricing",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): reselling of data in any form strictly prohibited",
    "pipelineStatus": "researched",
    "freeAllowance": "5,000 starter credits",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Vendor credit (mo then $0.05)",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | Sourced: 250 credits/mo then $0.05/credit)",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L104",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Vendor credit (mo (10,000 credits)",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | Sourced: Team $99/mo (10,000 credits/mo then $0.015/credit)",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L104",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Vendor credit (mo (75,000 credits)",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | Sourced: Platform $499/mo (75,000 credits/mo then $0.0067/credit)",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L104",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 1750 offshore / 3500 US-Europe / USD per SDR per month + 2000 USD/mo campaign team + 499 USD/mo graph8 platform + setup (amount not published) + bonus / Managed SDR capacity (email phone social) - NOT pure pay-per-outcome; bonus tied to he…; Sourced price text: 1750 offshore / 3500 US-Europe per SDR/mo + 2000/mo campaign team + 499/mo platform + setup not published / Managed SDR capacity (email/phone/social) - NOT pay-per-outcome; Sourced price text: graph8 Build pricing (checked 2026-11-28): Free $0 for verified companies (5,000 starter credits",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L104",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Clay",
    "kind": "data",
    "sells": "Plan / subscription pricing; Find mobile number; Find work email",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): no resell/redistribute Clay Technology or Marketplace Data as a standalone product",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 0 — Free plan — USD ; 167/mo — Launch plan — USD ; 446/mo — Growth plan — USD ; 0.05 each — Data Credits (per credit, starting price) — USD ; <0.01 each — Actions (per action, starting price) — USD; Sourced price text: Data Credits from $0.05 each, Actions <$0.01 each; Sourced price text: HTTP API call 1 action; Sourced price text: Launch $167/mo annual (15K actions + 2500 data credits/mo), Growth $446/mo annual (40K + 6000); Sourced price text: People/Company search via Public API 0 data credits 0 actions; Sourced price text: Public API at api.clay.com/public/v0 plus Routi",
        "pricingModel": "not tracked",
        "source": "platform-io-capture-20261129/clean/platform_commercial.csv L192–197",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.025,
        "currency": "USD",
        "priceNote": "0.5 vendor credits at $0.05/credit (explicit $/credit in cell (data-middleman-margin-20261128/vendor_wholesale_pricing.csv L2)) | Sourced: marketplace enrichments 0.5-10+ data credits by type (work email waterfall ~1.1, providers 0.2-1.5, phone waterfall ~10, FullEnrich phone up to 25 in live app)",
        "pricingModel": "per mobile",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L11",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.029,
        "currency": "USD",
        "priceNote": "Sourced: 0.029 / 0.5 data credit at $0.05 per credit plus ~$0.004 per action / email_find / monthly plan from $185/mo ($167 annual)",
        "pricingModel": "per unit",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L2",
        "sourceDate": "2026-11-24"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number (5-25 data credits depending on provider chose)",
        "price": 0.25,
        "currency": "USD",
        "priceNote": "Sourced: 0.25 / 5-25 data credits depending on provider chosen in the waterfall / mobile_find / monthly plan from $185/mo ($167 annual)",
        "pricingModel": "per unit",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L3",
        "sourceDate": "2026-07-28"
      }
    ]
  },
  {
    "vendor": "Clay Mobile Waterfall (blended)",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Clay Work Email Waterfall (blended)",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "ClayVengers",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 2500.0,
        "currency": "USD",
        "priceNote": "Sourced: 2500 per qualified meeting + 500 one-time setup / Qualified meeting",
        "pricingModel": "per qualified",
        "source": "us-market-pass-20261128/us_roster.csv L82",
        "sourceDate": "2026-09-17"
      }
    ]
  },
  {
    "vendor": "Clean Energy Experts",
    "kind": "outcome",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 15.0,
        "currency": "USD",
        "priceNote": "tier prices 15–1000 as sourced; low end used | Sourced: 15 (ND/MN) to 1000+ (West Coast) per lead by state / Solar pay-per-lead",
        "pricingModel": "per lead",
        "source": "us-market-pass-20261128/us_roster.csv L92",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Clearbit (HubSpot Breeze Intelligence)",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: $150/mo 1000 credits; Sourced price text: $700/mo 10000 credits - requires paid HubSpot subscription; Sourced price text: Breeze add-on from $45/mo for 100 credits",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L61",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Clearout",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Unclear — licence-gap-closure.md (29 Nov 2026): only sell-restriction found covers the account, not results",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Cleverly",
    "kind": "outcome",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: $297/mo; retainer, 3-month minimum / LinkedIn outreach / conversations",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L17",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Clientflow",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 200,
        "currency": "GBP",
        "priceNote": "Range £200–300 per meeting that shows up; low end used. Plus £750/mo tech fee. GBP pricing, no explicit US market statement. Sourced: x-reddit-notes.md L41 | Date note: source file gives no per-row date; sweep read date used",
        "pricingModel": "per meeting",
        "source": "global-supplier-sweep-20261128/parts/x-reddit-notes.md L41",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Cold Agency",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Cold Outreach Systems",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "cold.email",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): per meeting-ready LEAD, not per discovery call (R21) | range 150–175 as sourced; low end used | Sourced: ~150-175 per meeting-ready lead [secondary-source strength: DemandDept list; own-page direct verification thin] / Meeting-ready lead (a lead who asks for a call - bills earlier than a booking) | source date unparseable in sweep; set to sweep build date 2026-12-01 — verify | Date note: source date unparseable in sweep; set to sweep build date 2026-12-01 — verify",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L70",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "ColdTorch",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): per meeting-ready LEAD, not per discovery call (R21) | tier prices 100–500 as sourced; low end used | Sourced: 50-100 small deals / 200-400 SMB-mid-market / 500+ enterprise per meeting-ready lead / Meeting-ready lead (ICP-fit decision-maker who replies clearly asking for a call; client approves)",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L71",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Company Check",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: £35/mo or £350/yr ex VAT / subscription / UK company data, credit reports",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L32",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Contactlevel",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "ContactOut",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Unclear — licence-gap-closure.md (29 Nov 2026): decisive Subscription Agreement is not published",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Public API reference exists (token auth, per-endpoint credit rules for search/email/phone credits, webhooks, bulk v2 up to 1000 profiles) but per-call API credit pricing NOT published; Sourced price text: app plans reported conflicting ~$49-$99/mo Email and ~$99-$199/mo Email+Phone in secondary sources - treat as unverified",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L20",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "ContractorGrowth",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Contwre (Contwre GTM Solutions)",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Own retainers from $3,000/mo (the $230/held figure in this source is a MODELLED cost, not a billed price — excluded)",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L48",
        "sourceDate": "2026-10-20"
      }
    ]
  },
  {
    "vendor": "Coresignal",
    "kind": "data",
    "sells": "Plan / subscription pricing; Find work email",
    "resale": "Raw resale banned, derivative works allowed — licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Full employee/company record 20 credits, core 10, first bundle +4, additional +3/+2, email contact enrichment 10 per email found, job posting 1, social post 1, agentic search fast 20 / reasoning 100, search free (IDs only); Sourced price text: full employee/company record 20 credits; email found 10 credits; job posting 1 credit; datasets from $1,000 / credit plans $49-$5,000/mo; datasets yearly contract / employee records, company records, job postings, datasets; Sourced price text: plans Mini $49/mo 2500 credits, Starter $199 12000, Pro $499 35000, Growth $1000 150000, Pre",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L3",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.196,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): email contact enrichment 10 credits/email at $0.0196/credit (Mini $49/2500); regen used the 20-credit full-record figure | Sourced: email contact enrichment 10 per email found; Mini plan $49/2500 credits",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L16",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Crossbeam",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Crunchbase",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: API/data licensing sales-only; Vendr median contract $20,000/yr (71 purchases, range $4,440-$51,377); Pro $49/mo billed annually is web/MCP only, NO REST API; per-record price not_found / annual licence / company profiles, funding data",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L29",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Crustdata",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Banned (exports) — licence-gap-closure.md (29 Nov 2026): exports internal use only, no resale/redistribution",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Search (person/company/job) 0.03 credits/result + premium groups 0.1-0.2+; Sourced price text: live enrich higher (live person enrich 7 credits per vendor comparison page; Sourced price text: live job search 2/result); Sourced price text: person enrich 1-14 per record, company enrich from 2 (up to 9 with add-ons), identify 1 per match (0.2 for company identify from 2026-11-24 per secondary tracker), contact enrich: business email 1, personal email 2, phone 2, verified +0.5 …; Sourced price text: search 0.03 credits/result; cached enrich 1 credit; live enrich 7 credits; lowe | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L4",
        "sourceDate": "2026-07-01"
      }
    ]
  },
  {
    "vendor": "CUFinder",
    "kind": "data",
    "sells": "Record; Enrich person; Enrich company; Find work email; …",
    "resale": "Unclear — licence-gap-closure.md (29 Nov 2026): no Terms/API-terms page exists on cufinder.io",
    "pipelineStatus": "researched",
    "freeAllowance": "50 free credits/mo",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.043,
        "currency": "USD",
        "priceNote": "1 credit/record at $0.043/credit (Standard $129/mo for 3000 credits, api-mcp-sweep-20261128/api_mcp_sweep.csv L41) | Sourced: name-to-domain 1 credit/record found (failed free) | FIX 2026-12-01: parser had read the $49 Lite plan price as $/credit",
        "pricingModel": "per record",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L41",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "enrich_person",
        "service": "Enrich person",
        "price": 0.043,
        "currency": "USD",
        "priceNote": "1 credit/call at $0.043/credit (Standard $129/mo for 3000 credits, api-mcp-sweep-20261128/api_mcp_sweep.csv L41) | Sourced: people/company enrich 1 credit/call; 50 free credits/mo is the free allowance, not a price | FIX 2026-12-01: parser had used the free-allowance count as the price",
        "pricingModel": "per person",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L43",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "enrich_company",
        "service": "Enrich company",
        "price": 0.043,
        "currency": "USD",
        "priceNote": "1 credit/call at $0.043/credit (Standard $129/mo for 3000 credits, api-mcp-sweep-20261128/api_mcp_sweep.csv L41) | Sourced: people/company enrich 1 credit/call | FIX 2026-12-01: parser had read the $49 Lite plan price as $/credit",
        "pricingModel": "per company",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L41",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.086,
        "currency": "USD",
        "priceNote": "2 credits/call at $0.043/credit (Standard $129/mo for 3000 credits, api-mcp-sweep-20261128/api_mcp_sweep.csv L41) | Sourced: email finder 2 credits/call implied (3000 credits = 1500 calls on Standard) | FIX 2026-12-01: parser had multiplied 3000 plan credits by the $49 plan price as if $/credit",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L41",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Lite $49/mo 1000 credits; Sourced price text: Premium $449/20000; Sourced price text: Pro $299/10000; Sourced price text: Standard $129/3000",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L41",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Curral",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 200.0,
        "currency": "USD",
        "priceNote": "Sourced: 200 / GBP per appointment + 2000 GBP/mo mobilisation (own pricing page curral.london/pricing, 2026-11-28); CONFLICT kept: own FAQ on same page says EUR 187.50/apt. Earlier secondary $200-vs-$400 conflict resolved: GBP 40",
        "pricingModel": "per unit",
        "source": "promise-suppliers-20261128/suppliers.csv L26",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 200.0,
        "currency": "GBP",
        "priceNote": "Sourced: GBP 200 per appointment + GBP 2000/mo mobilisation (own FAQ conflict kept: EUR 187.50) / BANT-qualified appointments that happen | Also sourced at 200 GBP (promise-suppliers-20261128/package_anatomy.csv L16, 2026-11-28)",
        "pricingModel": "per appointment",
        "source": "us-market-pass-20261128/us_roster.csv L54",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "D&B Hoovers",
    "kind": "data",
    "sells": "Vendor credit",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Vendor credit",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | multiple sourced prices 0.29–0.33; low end used | Sourced: $49/mo = 150 contact credits (~$0.33/credit) / $529/yr for 1800 contact credits (~$0.29/credit) / Subscription; cancel anytime",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L70",
        "sourceDate": "2026-11-17"
      }
    ]
  },
  {
    "vendor": "Data Axle (Salesgenie)",
    "kind": "data",
    "sells": "Name (Occupation Database); Name (datacard 2026)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Name (Occupation Database)",
        "price": 0.18,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000 | Sourced: $180/1000 names + $125/1000 for emails (Occupation Database) / Salesgenie subscription $99-299/mo (12-month term) + download credits / Minimum 7500 names or $750",
        "pricingModel": "per names",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L68",
        "sourceDate": "2026-11-17"
      },
      {
        "actionKey": "",
        "service": "Name (datacard 2026)",
        "price": 0.1,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000; multiple sourced prices 0.1–110; low end used | Sourced: $100/1000 names base (datacard 2026); email +$225/1000; phone +$30/1000 / Occupation Database $180/1000 names + $125/1000 emails; Salesgenie from $99/mo / Minimum 7500 names or $750 + $110/file | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per names",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L67",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "data.world Data Marketplace",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Database360",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Databricks Marketplace",
    "kind": "data",
    "sells": "Marketplace (fee structure only)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Marketplace (fee structure only)",
        "price": null,
        "currency": "USD",
        "priceNote": "Fee structure only (no purchasable unit price): Free or paid listings; commercial transactions take place directly between provider and consumer / 0% per Databricks' own blog: 'no fee for providers to list... we don't take a cut of the revenue'",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L5",
        "sourceDate": "2026-11-09"
      }
    ]
  },
  {
    "vendor": "Datafiniti",
    "kind": "data",
    "sells": "Record",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.063,
        "currency": "USD",
        "priceNote": "multiple sourced prices 0.063–0.19; low end used | Sourced: Per-record subscription credits: People from $19/mo for 100 records/mo (~$0.19/record) down to ~$0.063/record at 50K records/mo; Business from $59/mo per 1K records; Property from $119/mo per 1K records / n/a - single-pr",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L17",
        "sourceDate": "2026-11-20"
      }
    ]
  },
  {
    "vendor": "Datagma",
    "kind": "data",
    "sells": "Enrich person; Find mobile number; Verify email; Plan / subscription pricing; …",
    "resale": "Banned (standard/free) — licence-gap-closure.md (29 Nov 2026): internal requirements only, no resale",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "enrich_person",
        "service": "Enrich person",
        "price": 0.0264,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): 2 vendor credits at $0.0132/credit (plan $99 for 7500 credits — first/entry plan per R23/F9) | Sourced: /v2/full enrichment 2 credits/match",
        "pricingModel": "per person",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L34",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.396,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): 30 vendor credits at $0.0132/credit (plan $99 for 7500 credits — first/entry plan per R23/F9) | Sourced: 30 credits/mobile",
        "pricingModel": "per mobile",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L34",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 0.0132,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): 1 vendor credits at $0.0132/credit (plan $99 for 7500 credits — first/entry plan per R23/F9) | Sourced: 1 credit/verified email",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L34",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Expert $249/22500; Sourced price text: Popular $99/7500; Sourced price text: Regular $49/mo 3000 credits/mo (36000/yr); Sourced price text: annual $39/$79/$209 per mo",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L34",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): bare 0.02 figure with no unit; not a per-email price (R21) | Sourced: 0.02 / $39/mo billed annually (1200 phones + 36000 emails/yr) / email;mobile;company",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-A-clay-providers.csv L6",
        "sourceDate": "2026-10-25"
      }
    ]
  },
  {
    "vendor": "Datamagnet",
    "kind": "data",
    "sells": "Vendor credit; Profile; Find company; Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Vendor credit",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | Sourced: PAYG from $0.02/credit ($10/200 credits to $2000/100000)",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L43",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Profile",
        "price": 0.02,
        "currency": "USD",
        "priceNote": "1 vendor credits at $0.02/credit (explicit $/credit in cell (api-mcp-sweep-20261128/api_mcp_sweep.csv L43)) | Sourced: profile 1 credit",
        "pricingModel": "per result",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L43",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_company",
        "service": "Find company ($0.0099)",
        "price": 0.02,
        "currency": "USD",
        "priceNote": "Sourced: 1 credit per person/company profile; PAYG from $0.02/credit; plans $39/1,000, $99/10,000 ($0.0099), $199/25,000 ($0.008); Company Search DB 0.1 credit/company ≈ $0.0008-0.002 per company / credits / pay-as-you-go / Linke",
        "pricingModel": "per credit",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L24",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_company",
        "service": "Find company",
        "price": 0.002,
        "currency": "USD",
        "priceNote": "0.1 vendor credits at $0.02/credit (explicit $/credit in cell (api-mcp-sweep-20261128/api_mcp_sweep.csv L43)) | Sourced: company search DB 0.1 credit/company",
        "pricingModel": "per company",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L43",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Pro $99/10000; Sourced price text: Scale $199/25000; Sourced price text: activity/posts/search pages 10; Sourced price text: funding 5; Sourced price text: plans Starter $39/mo 1000 credits",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L43",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "datapoint.market",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Datarade",
    "kind": "data",
    "sells": "Marketplace (fee structure only)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Marketplace (fee structure only)",
        "price": null,
        "currency": "USD",
        "priceNote": "Fee structure only (no purchasable unit price): Seller-set per dataset (per record, per file, or subscription); buyers use marketplace free / 30% commission-only plan ($0/yr); 20% on Bronze ($6000/yr); 15% on Silver ($12000/yr); Gold custom",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L2",
        "sourceDate": "2026-11-07"
      }
    ]
  },
  {
    "vendor": "Datastreamer",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Usage-based DVU pricing for buyers: $0.205/DVU base (1 DVU per job run + 1 DVU per 100 documents), volume tiers down to $0.043/DVU; ~$150/month minimum reported / not_found - partners set data feed pricing with no markup applied by Datastr… | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L11",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Dawex",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "DealForce",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 499.0,
        "currency": "USD",
        "priceNote": "Sourced: 289 or 499 per confirmed sales meeting (rate agreed in writing pre-engagement, own Service Agreement) + 3.5% transaction fee; CONFLICT kept: pricing page adds 2% commission on first invoice / Confirmed sales meeting",
        "pricingModel": "per confirmed",
        "source": "us-market-pass-20261128/us_roster.csv L66",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "DealMachine",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: not_found / $119/seat/mo; $179 bundle; $599 package / Per-seat subscription",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L62",
        "sourceDate": "2026-11-06"
      }
    ]
  },
  {
    "vendor": "Dealroom",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "DeBounce",
    "kind": "data",
    "sells": "Verify email; Enrich person; Plan / subscription pricing",
    "resale": "Unclear — licence-gap-closure.md (29 Nov 2026): terms transcript shows no redistribution clause; live read still owed",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 0.003,
        "currency": "USD",
        "priceNote": "1 vendor credit at $0.003/credit (plan $15 for 5000 credits) | Sourced: 1 credit/validation",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L25",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "enrich_person",
        "service": "Enrich person",
        "price": 0.06,
        "currency": "USD",
        "priceNote": "20 vendor credits at $0.003/credit (plan $15 for 5000 credits) | Sourced: append enrichment +20 credits",
        "pricingModel": "per person",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L25",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 1 credit/validation; Sourced price text: PAYG packs from $15/5000 credits ($3.00/1000) to $750/1M ($0.75/1000) per pricing summaries; Sourced price text: append enrichment +20 credits; Sourced price text: photo +1 credit",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L25",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "DebtReliefLeadsCo",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 1.0,
        "currency": "USD",
        "priceNote": "Sourced: Aged $1/lead (90d+); shared from $15 / Exclusive up to $95 (debt $50k+); aged 1-7d $8 / $500 minimum first wallet load",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L17",
        "sourceDate": "2026-11-06"
      }
    ]
  },
  {
    "vendor": "Defined.ai",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Per-dataset licence, terms approved by the partner; research licence at 20% of commercial licence price (Nov 2026); speech plan example: Elite 3125 hours for EUR 500000 / not_found - partners earn 'licensing fees from marketplace sales'; r…",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L22",
        "sourceDate": "2026-11-10"
      }
    ]
  },
  {
    "vendor": "Definitive Healthcare",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "DemandNexus",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 699.0,
        "currency": "USD",
        "priceNote": "Sourced: 699 per meeting (6-pack) / 579 (10+) / 449 (25+) / Realised appointment (BANT-verified positioning)",
        "pricingModel": "per meeting",
        "source": "us-market-pass-20261128/us_roster.csv L69",
        "sourceDate": "2026-11-03"
      }
    ]
  },
  {
    "vendor": "Demyst (acquired by Feedzai Apr 2025)",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Pay-as-you-go: US$1 = 100 credits; 3-credit platform fee per transaction plus per-connector charges; enterprise agreements by quote / not_found - no marketplace commission published; Demyst sits between supplier and institution under its o… | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L13",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "DialExpert",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "DialsDone",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 250.0,
        "currency": "USD",
        "priceNote": "Sourced: 250 per meeting held / Meeting HELD (prospect attends, any length/outcome)",
        "pricingModel": "per meeting",
        "source": "us-market-pass-20261128/us_roster.csv L64",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Diffbot",
    "kind": "data",
    "sells": "Extract; Page; Vendor credit (mo 250K credits overage $0.001); Vendor credit (mo 1M credits $0.0009); …",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "freeAllowance": "free 10,000 credits/mo",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Extract",
        "price": 0.001,
        "currency": "USD",
        "priceNote": "1 vendor credits at $0.001/credit (explicit $/credit in cell (api-mcp-sweep-20261128/api_mcp_sweep.csv L48)) | Sourced: Extract 1 credit/page",
        "pricingModel": "per page",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L48",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Page",
        "price": 0.0012,
        "currency": "USD",
        "priceNote": "Sourced: free 10,000 credits/mo; KG entity export 25 credits; Startup $299/mo 250,000 credits (≈$0.030/entity; extract 1 credit ≈ $0.0012/page); Plus $899/mo 1M credits / credits / knowledge graph entities, web page extraction",
        "pricingModel": "per page",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L25",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Vendor credit (mo 250K credits overage $0.001)",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | Sourced: Startup $299/mo 250K credits overage $0.001/credit",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L48",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Vendor credit (mo 1M credits $0.0009)",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | Sourced: Plus $899/mo 1M credits $0.0009/credit",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L48",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Enhance 25; Sourced price text: Free 10000 credits/mo; Sourced price text: KG entity 25 credits",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L48",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Digital Minds BPO",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 1092-1764 USD per setter per month (6.50-10.50 USD/hr by seniority) / Dedicated appointment setter - explicitly NOT pay per appointment (comparator only) | FIX 2026-12-01: the $10.50 is an hourly setter rate, not a per-call price",
        "pricingModel": "not tracked",
        "source": "promise-suppliers-20261128/suppliers.csv L17",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Digital Patron",
    "kind": "outcome",
    "sells": "Booked discovery call; Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 800-6000+ USD per month per client programme / White-label cold email fulfilment for agencies - retainer NOT pay-per-meeting (explicitly no per-meeting pricing/rev share/guarantees) | FIX 2026-12-01: monthly programme, not a per-call price",
        "pricingModel": "not tracked",
        "source": "promise-suppliers-20261128/suppliers.csv L12",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Plans $800-$6,000+/mo retainer, billed USD; Indian clients INR+GST [https://digitalpatron.in/pricing, 2026-11-28]. No reseller price list/discount — same plans, partner prices to client freely. Infrastructure setup included; tool seats (In…",
        "pricingModel": "not tracked",
        "source": "promise-suppliers-20261128/package_anatomy.csv L10",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Division50",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Domailfix",
    "kind": "data",
    "sells": "Verify email",
    "resale": "Unclear — licence-gap-closure.md (29 Nov 2026): full Terms read, no clause settles resale either way",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 0.0049,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): 1 vendor credit at $0.0049/credit (explicit $/credit in cell; 1,000-credit pack $4.90 — the $0.00126 rate applies only at the 1M pack) | Sourced: Credit packs on own site: 1,000 credits $4.90; 10,000 $31.50; 100,000 $209.30; 1,000,000 $1,259.30 -> verify from about $0.0049 per credit at the 1k pack down to about $0.00126 per credit at the 1M pack / Email verificat",
        "pricingModel": "per credit",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L18",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Downpour",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Dropcontact",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): any act with the aim of reselling strictly prohibited",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 1 credit per verified email found via POST /v1/enrich/all (refunded if none); Sourced price text: EUR79/4000 (EUR0.0198 ea); Sourced price text: Growth EUR120/4000; Sourced price text: Starter from EUR29/mo 500 credits; Sourced price text: verification of a supplied email 1 credit per attempt",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L36",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Dropleads",
    "kind": "data",
    "sells": "Find work email",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.0145,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): per-1,000 price was divided twice (1.5e-05); source states $0.0145 per lookup | per-1,000 price divided by 1,000 | Sourced: $0.0145 per lookup ($14.50 per 1,000) / Email/contact lookup API",
        "pricingModel": "per lookup",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L24",
        "sourceDate": "2026-11-22"
      }
    ]
  },
  {
    "vendor": "Dun & Bradstreet (US Business Masterfile via mailinglists.com)",
    "kind": "data",
    "sells": "Record",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.075,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000 | Sourced: $75/1000 records universe rate; email +$25/1000; mobile +$20/1000; selects $5-10/1000 each / Full record with selects ~$120-145/1000 (sum of published components) / Minimum 5000 names or $500",
        "pricingModel": "per records",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L69",
        "sourceDate": "2026-08-20"
      }
    ]
  },
  {
    "vendor": "Eagle Alpha",
    "kind": "data",
    "sells": "Marketplace (fee structure only)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Marketplace (fee structure only)",
        "price": null,
        "currency": "USD",
        "priceNote": "Fee structure only (no purchasable unit price): Discovery only - buyers subscribe to Eagle Alpha; deals are struck directly with vendors / 0% - no listing fees, commissions or referral fees charged to sellers",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L23",
        "sourceDate": "2026-11-09"
      }
    ]
  },
  {
    "vendor": "EazyReach",
    "kind": "data",
    "sells": "Find work email",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.03159,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000 | Sourced: Starter INR 2,500/month including 5,000 credits; LinkedIn email lookups $31.59 per 1,000 (Datacircle price sheet, read 2026-11-01, compiled from provider pricing pages) / Email finder API (LinkedIn and company-domain ema",
        "pricingModel": "per records",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L19",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "EducationDynamics / Encoura / Niche",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 15.0,
        "currency": "USD",
        "priceNote": "range 15–50 as sourced; low end used | Sourced: Shared $15-50/lead (aggregators $15-35 bulk) / Exclusive $75-250+; specialized programs $300-1000+ / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L57",
        "sourceDate": "2026-02-02"
      }
    ]
  },
  {
    "vendor": "Ekata / Mastercard Identity",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: quote-based; ~$500/mo entry historically; $0.05-$0.15 per query at millions volume (third-party estimate) / per-query (volume) / identity verification queries",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L36",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Elvate",
    "kind": "outcome",
    "sells": "Held qualified meeting; Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 349 USD per client per month wholesale Starter (retail suggested 997); Growth 649 (retail 1849); Pro 1049 (retail 2997) - 65% margin shown by supplier | FIX 2026-12-01: monthly wholesale per client, not a per-meeting price",
        "pricingModel": "not tracked",
        "source": "promise-suppliers-20261128/suppliers.csv L61",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 349/mo wholesale per client Starter (suggested retail 997); Growth 649 (retail 1849); Pro 1049 (retail 2997) / White-label fulfilment under agency's brand - flat monthly, NOT per outcome; Sourced price text: Per client/mo wholesale: Starter $349 (suggested retail $997, margin $648/65%), Growth $649 (retail $1,849, margin $1,200), Pro $1,049 (retail $2,997, margin $1,948) [https://elvate.net/b2b-appointment-setting/, 2026-11-28]. Team plans $1,…",
        "pricingModel": "not tracked",
        "source": "promise-suppliers-20261128/package_anatomy.csv L12",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Email Lists USA",
    "kind": "data",
    "sells": "One-time per list from $39",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "One-time per list from $39",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: $2499 for 500000+ rows (~$0.005/row) / $39 for up to 249 rows (~$0.16/row) / One-time per list from $39 | FIX 2026-12-01: per-row price is volume-dependent; no single per-row figure",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L75",
        "sourceDate": "2026-11-17"
      }
    ]
  },
  {
    "vendor": "Emailable",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): licence does not include any resale",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Endole",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: £39/mo or £25/mo billed annually (£300/yr); exports capped 1,000/mo or 15,000/yr; API £0.60-£3.00 per response / subscription + per-response API / UK company + director data (Companies House + credit scores, CCJ, financials)",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L31",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "EnergySage",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 50.0,
        "currency": "USD",
        "priceNote": "range 50–150 as sourced; low end used | Sourced: not_found / Reported ~$50-150/lead plus % of closed deals / not_found | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L34",
        "sourceDate": "2026-07-01"
      }
    ]
  },
  {
    "vendor": "Enigma",
    "kind": "data",
    "sells": "Enrich person",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "enrich_person",
        "service": "Enrich person",
        "price": 0.01905,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211) (d) (R23): entry plan Pro $19.05/1000 = $0.01905/company; Max $16.00/1000; prepaid $20.00/1000 | per-1,000 price divided by 1,000; multiple sourced prices 0.016–0.1; low end used | Sourced: API subscription: Free console; Pro $20/mo with 2100 credits (~$19.05 per 1000 companies enriched); Max $200/mo with 25000 credits (~$16.00 per 1000); prepaid $100 pack at $20.00 per 1000 / n/a - single-provider API, no ",
        "pricingModel": "per records",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L14",
        "sourceDate": "2026-11-23"
      }
    ]
  },
  {
    "vendor": "Enrich CRM",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Enrich Layer (ex-Proxycurl)",
    "kind": "data",
    "sells": "Vendor credit; Find people; Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Vendor credit",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | Sourced: PAYG from $10/100 credits ($0.10/credit) down to $1000/46297 ($0.0216)",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L40",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_people",
        "service": "Find people",
        "price": 0.3,
        "currency": "USD",
        "priceNote": "3 vendor credits at $0.1/credit (explicit $/credit in cell (api-mcp-sweep-20261128/api_mcp_sweep.csv L40)) | Sourced: search 3",
        "pricingModel": "per people",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L40",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: annual Starter $588/yr 35000 credits ($0.0168) to Ultra $22788/2.954M ($0.0077); Sourced price text: company 1-10; Sourced price text: contact 1-3; Sourced price text: from $10/100 credits; ~$0.02/credit at $1,000 pack; job lookup = 2 credits / credits / LinkedIn profile data; Sourced price text: job 2; Sourced price text: per-call: person 1-3 credits",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L40",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Enrichley",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Evaboot",
    "kind": "data",
    "sells": "Find work email; Verify email; Plan / subscription pricing; Vendor credit",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.09,
        "currency": "USD",
        "priceNote": "1 vendor credits at $0.09/credit (explicit $/credit in cell (data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L14)) | Sourced: 1 credit/email found",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L38",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 0.09,
        "currency": "USD",
        "priceNote": "1 vendor credits at $0.09/credit (explicit $/credit in cell (data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L14)) | Sourced: Docs (2026-11-25): 1 credit/lead extracted with verified email | Also sourced at 0.09 USD (api-mcp-sweep-20261128/api_mcp_sweep.csv L38, 2026-11-28)",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L38",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Grow $29/400; Sourced price text: Scale $49/1000 to $299/15000; Sourced price text: plans Starter $9/mo 100 credits",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L38",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Vendor credit",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | multiple sourced prices 0.049–0.09; low end used | Sourced: 1 credit = 1 exported lead or 1 email found; Starter $9/mo 100 credits ($0.09/credit); Grow $29/400 ($0.072); Scale $49 ($0.049/credit) / credits / LinkedIn / Sales Navigator lead export, email finding",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L14",
        "sourceDate": "2026-10-02"
      }
    ]
  },
  {
    "vendor": "Ever Outbound (EverOutbound Inc.)",
    "kind": "outcome",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "freeAllowance": "first 2 closes commission-free",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 5% commission on closed deals; first 2 closes commission-free; CONFLICTS kept: own blog says plans from 97/mo; own pricing page shows Starter 397/mo and Scale 497/mo (both + 5%); independent review (busyless.space, Sep 2026) reads terms as…",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L74",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "EverQuote",
    "kind": "data",
    "sells": "Lead (exclusive)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead (exclusive)",
        "price": 6.0,
        "currency": "USD",
        "priceNote": "range 6–50 as sourced; low end used | Sourced: not_found (no bulk/aged product) / $6-50/lead (shared to max 3 agents; exclusive tier higher) / not_found | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L20",
        "sourceDate": "2026-05-01"
      }
    ]
  },
  {
    "vendor": "Exact Data",
    "kind": "data",
    "sells": "Record",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.1,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000; multiple sourced prices 0.1–0.21; low end used | Sourced: $100/1000 records; email +$50/1000; DOB +$10/1000; gender +$5/1000; $75 setup / Self-serve $0.12/lead postal; $0.21/lead with email / $750 minimum (rate card); online min $90 postal / $180 email | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per records",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L73",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Exellius",
    "kind": "data",
    "sells": "Verify email",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "freeAllowance": "free tier 75 credits/month",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Datasets from $0.01/CPL on Datarade; self-serve free tier 75 credits/month / B2B email contacts (181M+ claimed), phone contacts, Europe-focused contacts; self-serve credit plans, bulk finder/verifier/enrichment, API",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L25",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Expand-Raise",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 0.35,
        "currency": "USD",
        "priceNote": "multiple sourced prices 0.35–0.5; low end used | Sourced: $0.35/lead (Growth, 2000+) / $0.50/lead (Starter) / No minimums, no annual contracts | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L82",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Experian",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: not_found (no published rate card) / Small-business lists: $100 minimum order; multiple use within 12 months; ConsumerView by quote / $100 minimum (small-business lists); $250-500 typical minimum via brokers (reported) | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L71",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Explorium",
    "kind": "data",
    "sells": "Record; Find mobile number; Vendor credit; Plan / subscription pricing; …",
    "resale": "Banned (standard/free) — licence-gap-closure.md (29 Nov 2026): resell rights are a purchasable Enterprise add-on",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.06,
        "currency": "USD",
        "priceNote": "1 vendor credit at $0.06/credit (explicit $/credit in cell) | Sourced: Fetch 1cr/record",
        "pricingModel": "per records",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L49",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.3,
        "currency": "USD",
        "priceNote": "5 vendor credits at $0.06/credit (explicit $/credit in cell) | Sourced: email+phone 5cr",
        "pricingModel": "per mobile",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L49",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Vendor credit",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | Sourced: Credit packs: Lite $29.99/500cr $0.06/cr",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L49",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Fetch 1cr/record; Sourced price text: Growth $749.99/30000 $0.025; Sourced price text: Scale $7499.99/500000 $0.015; Sourced price text: Starter $149.99/5000 $0.03; Sourced price text: email+phone 5cr; Sourced price text: email-only 2cr; Sourced price text: waterfall phone 15cr",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L49",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "enrich_person",
        "service": "Enrich person",
        "price": 0.06,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): 1 vendor credits at $0.06/credit (Lite $29.99/500cr $0.06/cr — first/entry plan per R23/F9) | Sourced: $0.06/credit entry (500 credits $29.99) down to $0.015/credit (500k credits $7,499.99); fetch 1 credit/record, email 2 credits, phone 5 credits / prepaid credit packs / B2B enrichment API (firmographic, contacts, signals",
        "pricingModel": "per credit",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L6",
        "sourceDate": "2026-11-03"
      }
    ]
  },
  {
    "vendor": "Fantastic.jobs",
    "kind": "data",
    "sells": "Record",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.0014,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000; multiple sourced prices 0.0014–5; low end used | Sourced: $45/mo for 5,000 jobs; $9 per 1,000 at entry down to $1.40 per 1,000 at volume / credits/subscription / job postings data",
        "pricingModel": "per records",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L22",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "FELP (Final Expense Leads Pro)",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 22.0,
        "currency": "USD",
        "priceNote": "Sourced: 22 per pre-set appointment; minimum 20, prepaid / Pre-set final expense appointment (B2C consumer - NOT a B2B meeting) | Also sourced at 22 USD (promise-suppliers-20261128/suppliers.csv L63, 2026-11-28) | Also sourced at 22 USD (promise-suppliers-20261128/package_anatomy.csv L15, 2026-11-28)",
        "pricingModel": "per pre",
        "source": "us-market-pass-20261128/us_roster.csv L42",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Filtrat",
    "kind": "data",
    "sells": "Find work email",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.00625,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): per-1,000 price was divided twice (6e-06); source states $0.00625 per lookup | per-1,000 price divided by 1,000 | Sourced: $0.00625 per lookup ($6.25 per 1,000) / Email finder (name + domain); charges only on a found email, slightly more for confirmed catch-all",
        "pricingModel": "per lookup",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L21",
        "sourceDate": "2026-11-22"
      }
    ]
  },
  {
    "vendor": "Firmable",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Flamingo Leads",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 0.75,
        "currency": "USD",
        "priceNote": "Sourced: $0.75/lead flat (any vertical/state/age 1-12 months) / $0.75/lead flat; 25000+ priced per order / 100-lead minimum ($75)",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L30",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Floworks AI",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Flowstate",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): per sit (homeowner sits for the estimate), not per discovery call (R21) | Sourced: 59 per sit; first 50 sits prepaid at 29.50 ea (1475) / Sit appointment (homeowner sits for the estimate)",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L95",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Forager",
    "kind": "data",
    "sells": "Find work email; Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.08,
        "currency": "USD",
        "priceNote": "range 0.08–0.11 as sourced; low end used | Sourced: Pro $250 16200cr (~$0.08-0.11/email",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L57",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: $0.23-0.33/mobile); Sourced price text: API plans: Starter $50/mo ($45 annual) 2250cr; Sourced price text: Enterprise $1875/mo; Sourced price text: Growth $100 5250cr; Sourced price text: Scale $675/mo 1000 data credits per brief/directories",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L57",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Frinzy",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "FuelLabs Digital",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "FullContact",
    "kind": "data",
    "sells": "Enrich person",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "enrich_person",
        "service": "Enrich person",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: per matched API call; exact $/call not published = not_found; Growth $99/mo; Basic ~$500/mo; Premium ~$2,000/mo; Enterprise $10,000+/mo / per-call subscription tiers / identity enrichment (person/contact resolution)",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L12",
        "sourceDate": "2026-06-27"
      }
    ]
  },
  {
    "vendor": "FullEnrich",
    "kind": "data",
    "sells": "Find mobile number; Plan / subscription pricing; Find work email",
    "resale": "Banned (trial/standard) — licence-gap-closure.md (29 Nov 2026): reseller terms are an Enterprise add-on",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.49,
        "currency": "USD",
        "priceNote": "10 vendor credits at $0.049/credit (plan $49 per month for 1000 credits) | Sourced: Work email 1 credit, personal email 3, mobile 10 (landline free), reverse email lookup 1, standalone profile/search 0.25 per record (free when bundled)",
        "pricingModel": "per mobile",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L22",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Pro 500 $29/mo, Pro 1K $55/mo ($49 annual) 1000 credits, up to Pro 100K $3500/mo; Sourced price text: Work email 1 credit, personal email 3, mobile 10 (landline free), reverse email lookup 1, standalone profile/search 0.25 per record (free when bundled); Sourced price text: credit price $0.058 (500/mo) down to $0.035 (100K/mo), annual $0.052-$0.032",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L22",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.075,
        "currency": "USD",
        "priceNote": "Sourced: 0.075 email; 1.25 phone / ~$49/mo billed annually for 1000 credits (email = 1 credit ~$0.049; mobile = 10 credits) / email;mobile",
        "pricingModel": "per unit",
        "source": "data-sources-exhaustive-20261128/cluster-A-clay-providers.csv L12",
        "sourceDate": "2026-10-25"
      }
    ]
  },
  {
    "vendor": "G2",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "G2 Buyer Intent",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: quote-only add-on on Professional/Enterprise; reported $10K-$40K/yr mid-market, packages to $87K+; Vendr median G2 contract $28K/yr; no per-record price; Capterra is a G2 property = same seller / annual add-on / review-platform buyer inten…",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L37",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Get Green Leads",
    "kind": "outcome",
    "sells": "Closed deal (installed solar project)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Closed deal (installed solar project)",
        "price": 0.15,
        "currency": "USD",
        "priceNote": "Sourced: 0.15/W (DC) installed for new solar; 500 per battery-only project; client funds own ad spend (min 5000/mo, recommended 10-25k) / Closed deal (installed solar project)",
        "pricingModel": "per w",
        "source": "us-market-pass-20261128/us_roster.csv L98",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Get That Phone Ringing (GTPR)",
    "kind": "outcome",
    "sells": "Exclusive inbound pay-per-call lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Exclusive inbound pay-per-call lead",
        "price": 35.0,
        "currency": "USD",
        "priceNote": "range 35–150 as sourced; low end used | Sourced: 35-150 per call exclusive (own page range); deposit refundable anytime; no contract, no monthly fee / Exclusive inbound pay-per-call lead",
        "pricingModel": "per call",
        "source": "us-market-pass-20261128/us_roster.csv L100",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "GetCallers",
    "kind": "outcome",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: ~5/hr [SINGLE-SOURCE: Prospeo cold-calling guide] / Offshore cold-calling capacity",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L112",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Gigaleads",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 5.0,
        "currency": "EUR",
        "priceNote": "range 5–24 as sourced; low end used | Sourced: not_found / EUR 5-24/lead across 31 sectors (avg EUR 15); solar EUR 16; insulation EUR 24 / not_found | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L52",
        "sourceDate": "2026-10-01"
      }
    ]
  },
  {
    "vendor": "Global Empire Corporation",
    "kind": "outcome",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: per-SQO price not_found; fractional 3-5k/mo, dedicated 7.5-10k/mo [third-party list] / Outsourced SDR programme with outcome-based pricing option (per-SQO)",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L102",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Google Cloud Marketplace (incl. BigQuery sharing / Analytics Hub)",
    "kind": "data",
    "sells": "Marketplace (fee structure only)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Marketplace (fee structure only)",
        "price": null,
        "currency": "USD",
        "priceNote": "Fee structure only (no purchasable unit price): Free, BYOL, usage-based, subscription or private offers; data products delivered via BigQuery sharing / 3% standard; private offers 3% under $1M / 2% $1M-$10M / 1.5% at $10M+; 1.5% renewals, migratio…",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L6, 2026-07",
        "sourceDate": "2026-11-09"
      }
    ]
  },
  {
    "vendor": "Google Local Services Ads",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 30.0,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): low end of the stated $30-80 typical range (avg ~$53 recorded below); source Feb 2026, possibly outdated | Sourced: not_found / Avg ~$53/lead (Feb 2026 study of $6.72M spend); typical $30-80 / Per valid lead billing | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L39",
        "sourceDate": "2026-02-01"
      }
    ]
  },
  {
    "vendor": "Google Maps",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "GovSpend",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "GrowGrid",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 500.0,
        "currency": "USD",
        "priceNote": "Sourced: 500 / USD per attended meeting + 1500 USD setup / Qualified meetings via researched outbound | Also sourced at 500 USD (us-market-pass-20261128/us_roster.csv L12, 2026-11-28)",
        "pricingModel": "per unit",
        "source": "promise-suppliers-20261128/suppliers.csv L4",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "GrowGuide",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: not_found / Exclusive lead from EUR 59 all-in (incl. ad costs) / Per-lead bundles (no monthly fee)",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L53",
        "sourceDate": "2026-11-25"
      }
    ]
  },
  {
    "vendor": "GrowQuikr (GrowQuikr Online Services LLP)",
    "kind": "outcome",
    "sells": "Booked discovery call; region",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 150.0,
        "currency": "USD",
        "priceNote": "range 150–1500 as sourced; low end used | Sourced: 150-1500 per qualified lead + 650 one-time setup / B.I.T.-qualified lead / appointment | Also sourced at 150 USD (promise-suppliers-20261128/suppliers.csv L3, 2026-11-28)",
        "pricingModel": "per qualified",
        "source": "us-market-pass-20261128/us_roster.csv L34",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "region",
        "price": 150.0,
        "currency": "USD",
        "priceNote": "range 150–1500 as sourced; low end used | Sourced: $150-$1,500 per B.I.T.-qualified lead by size/region/designation/industry, exact price on strategy call and in SLA (Terms §5) [https://www.growquikr.com/terms-and-conditions, 2026-11-28] (one table says $100-$1,500 — inc",
        "pricingModel": "per b",
        "source": "promise-suppliers-20261128/package_anatomy.csv L17",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Hacquisition",
    "kind": "outcome",
    "sells": "B2B prospecting, single-channel entry packages",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "B2B prospecting, single-channel entry packages",
        "price": 790.0,
        "currency": "EUR",
        "priceNote": "Sourced: From 790 €/mois for one channel / B2B prospecting, single-channel entry packages",
        "pricingModel": "per mois",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L8",
        "sourceDate": "2026-09-26"
      }
    ]
  },
  {
    "vendor": "Harmonic.ai",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Hedgehog Growth",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "HG Insights",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Highprime Co",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 25000 INR/mo fixed + 5-10% revenue share / INR per month + % of revenue; ad spend paid by client / B2B lead generation fixed fee + revenue share (pay-per-sale component); Sourced price text: INR 25000/mo fixed + 5-10% revenue share / B2B lead generation fixed fee + revenue share",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L51",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Hirebase",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: $999 per 2M employer-sourced jobs (≈$0.0005 per job) / per-dataset bundle / job postings dataset",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L40",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "HitHorizons",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Hook Agency",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 200.0,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): euro 200-250 per qualified meeting that took place; low end used (EUR figure recorded in the USD column per convention; no FX applied) | Sourced price text: Hybride: 1 600 €/mois (4 days) + 200–250 € per qualified meeting that took place; Calling-only formula 2 400–2 800 €/mois (prices HT dated 18 Nov 2026 on own page) / B2B telemarketing / appointment setting by in-house SDRs; hybrid fixed + …",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L3",
        "sourceDate": "2026-11-18"
      }
    ]
  },
  {
    "vendor": "Hook Line (Hookline Pay Per Call)",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Hopewave Digital",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "hotLead",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Hugging Face",
    "kind": "data",
    "sells": "Marketplace (fee structure only)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Marketplace (fee structure only)",
        "price": null,
        "currency": "USD",
        "priceNote": "Fee structure only (no purchasable unit price): Hosting only - no price field or checkout for user datasets; gated repos control access, payment happens off-platform / n/a - no store; storage pricing $12/TB/month public, $18/TB/month private (per …",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L28",
        "sourceDate": "2026-11-13"
      }
    ]
  },
  {
    "vendor": "Hunter",
    "kind": "data",
    "sells": "Find work email; Enrich person; Verify email",
    "resale": "Banned (standard/free) — licence-gap-closure.md (29 Nov 2026): no sharing/reselling Hunter data without written authorisation",
    "pipelineStatus": "researched",
    "freeAllowance": "Free 50 credits/mo",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.017,
        "currency": "USD",
        "priceNote": "1 vendor credits at $0.017/credit (plan $34 per month for 2000 credits (per month) (api-mcp-sweep-20261128/api_mcp_sweep.csv L9)) | Sourced: 0 — Free — USD ; 49 — Starter — USD ; 149 — Growth — USD ; 299 — Scale — USD ; 1 credit per email found — Credit rule — find —  ; 1 credit per up to 10 emails found — Credit rule — bulk domain —  ; 0.5 credit per email v",
        "pricingModel": "per email",
        "source": "platform-io-capture-20261129/clean/platform_commercial.csv L132–145",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "enrich_person",
        "service": "Enrich person",
        "price": 0.0034,
        "currency": "USD",
        "priceNote": "0.2 vendor credits at $0.017/credit (plan $34 per month for 2000 credits (per month) (api-mcp-sweep-20261128/api_mcp_sweep.csv L9)) | Sourced: Enrichment 0.2 credit per call",
        "pricingModel": "per person",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L9",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email (Email Finder 1 credit per email found)",
        "price": 0.017,
        "currency": "USD",
        "priceNote": "1 vendor credits at $0.017/credit (plan $34 per month for 2000 credits (per month) (api-mcp-sweep-20261128/api_mcp_sweep.csv L9)) | Sourced: Domain Search / Email Finder 1 credit per email found",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L9",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 0.0085,
        "currency": "USD",
        "priceNote": "0.5 vendor credits at $0.017/credit (plan $34 per month for 2000 credits (per month) (api-mcp-sweep-20261128/api_mcp_sweep.csv L9)) | Sourced: Email Verifier 0.5 credit per verified email (unknown free)",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L9",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email (1 credit)",
        "price": 0.0245,
        "currency": "USD",
        "priceNote": "Sourced: 0.0245 / 1 credit; Starter $49/mo = 2000 credits / email_find / monthly plans available",
        "pricingModel": "per unit",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L21",
        "sourceDate": "2026-10-31"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email (~$0.034 per email at 1000/mo volume)",
        "price": 0.034,
        "currency": "USD",
        "priceNote": "Sourced: 0.02 / $34/mo billed annually for 2000 credits/mo (~$0.034 per email at 1000/mo volume) / email;email verification",
        "pricingModel": "per email",
        "source": "data-sources-exhaustive-20261128/cluster-A-clay-providers.csv L5",
        "sourceDate": "2026-10-25"
      }
    ]
  },
  {
    "vendor": "Identity Matrix",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "IgniteRelief",
    "kind": "data",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: not_found (no aged product) / $45 standard debt; $90 dual-qualified; tax $60-120; appointments $400-700 / No minimums, no contracts",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L18",
        "sourceDate": "2026-11-26"
      }
    ]
  },
  {
    "vendor": "Influencer Club",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "InStream Group",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: LinkedIn Sales EUR 1,000 net/month and Cold Mailing 2.0 EUR 1,700 net/month; 'In the CPL model you pay for the leads delivered' (own site); per-lead CPL price not_found / B2B leads and booked meetings via Cold Mailing 2.0 and LinkedIn Sale…",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L7",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "InsuranceLeadCo",
    "kind": "data",
    "sells": "Record",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 1.6,
        "currency": "USD",
        "priceNote": "Sourced: Aged Medicare from $1.60/record / Exclusive from $22.40-26.60; live transfer $56-66.50 / Prepaid wallet",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L23",
        "sourceDate": "2026-11-27"
      }
    ]
  },
  {
    "vendor": "InsureLeads",
    "kind": "data",
    "sells": "Record (365d+); Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record (365d+)",
        "price": 0.5,
        "currency": "USD",
        "priceNote": "Sourced: Aged $0.50/record (365d+) / Exclusive web $50; live transfer $110 / $2500 launch for exclusive; aged no minimum | Also sourced at 2 USD (data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L13, 2026-11-04) | Also sourced at 0.25 USD (data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L11, 2026-11-04)",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L12",
        "sourceDate": "2026-11-04"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: aged 0.25-12 by vertical and age band (own aged page, updated 2026-11-04); fresh exclusive final expense 50, contact-verified 70, live transfer 110 (OwnersLift read of its rate card, 2026-10-31) - CONFLICT kept: earlier sweep recorded fres…",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L89",
        "sourceDate": "2026-11-04"
      }
    ]
  },
  {
    "vendor": "Intellig",
    "kind": "data",
    "sells": "data queries",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "data queries",
        "price": 5.0,
        "currency": "USD",
        "priceNote": "Sourced: $5 per query flat, no minimum / per-query / data queries",
        "pricingModel": "per query",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L47",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Intellizence",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "IntentLeads",
    "kind": "data",
    "sells": "Lead; Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 0.05,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): source states 5 cents per lead, not $5.00 | Sourced: 0.10 / per-lead price 10 cents falling to 5 cents at volume; prepaid balance top-ups from $250 / intent_record_with_contacts / $250 top-up minimum",
        "pricingModel": "per lead",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L24",
        "sourceDate": "2026-11-27"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 10c falling to 5c per lead (self-export) / Shared web $15-20; exclusive $18-38 (comparators on page) / Prepaid balance; top-ups from $250",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L29",
        "sourceDate": "2026-11-27"
      }
    ]
  },
  {
    "vendor": "Intentsify",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "IntentSignal",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Retainer from $2,999/mo (per-meeting fee not published)",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L72",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Invention Solar",
    "kind": "data",
    "sells": "Plan / subscription pricing; Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 3.00 (0-7 days) down to 0.50 (91+ days) per lead [via VA Horizon benchmark table, Oct 2026 - single secondary source] / Solar lead by age tier | source date unparseable in sweep; set to sweep build date 2026-12-01 — verify | Date note: source date unparseable in sweep; set to sweep build date 2026-12-01 — verify",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L91",
        "sourceDate": "2026-12-01"
      },
      {
        "actionKey": "",
        "service": "Lead",
        "price": 0.5,
        "currency": "USD",
        "priceNote": "multiple sourced prices 0.5–2; low end used | Sourced: $0.50/lead (oldest) / $2.00/lead (freshest aged) / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L32",
        "sourceDate": "2026-11-13"
      }
    ]
  },
  {
    "vendor": "JobPhoning",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 50.0,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): euro 50 HT per validated appointment (EUR figure recorded in the USD column per convention; no FX applied) | range 50–85 as sourced; low end used | Sourced: 50–85 € HT per validated appointment by sector (~65 € typical) plus platform commission: 30% without subscription, 10–20% with a 100–500 € HT/mo subscription (own barometer, data to 30 Jun 2026) / Validated B2B appointme",
        "pricingModel": "per unit",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L2",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "JobsPipe",
    "kind": "data",
    "sells": "Record",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.00133,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000; multiple sourced prices 0.00133–25; low end used | Sourced: $49/mo for 25,000 jobs; $1.33 per 1,000 jobs (Scale); $1.30 (Business) / subscription / job postings data",
        "pricingModel": "per records",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L21",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Kaggle Datasets",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Kaspr",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): re-use beyond own internal needs excluded, resale excluded",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Kernel",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Kickbox",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): shall not resell/lease/transfer rights",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Kinetic Blocks",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Kitt AI (Trykitt.ai)",
    "kind": "data",
    "sells": "found email (first 1M; Verify email; Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "found email (first 1M",
        "price": 0.005,
        "currency": "USD",
        "priceNote": "Sourced: PAYG integrators: $0.005/found email (first 1M",
        "pricingModel": "per found",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L58",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 0.0015,
        "currency": "USD",
        "priceNote": "Sourced: $0.0015/verification (then $0.0004/ per datacircle)",
        "pricingModel": "per verification",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L58",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: +$5/user capacity; Sourced price text: then $0.0025)",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L58",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Kliqwise",
    "kind": "outcome",
    "sells": "Booked discovery call; Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 800.0,
        "currency": "USD",
        "priceNote": "Sourced: From $15/lead syndication, $30 BANT, $40 intent, $800/meeting [https://www.kliqwise.com/pricing/, 2026-11-28]; final price depends on ICP, geo, custom questions, volume. Free pilot 50 leads. Retainer/hybrid unpriced. Set",
        "pricingModel": "per meeting",
        "source": "promise-suppliers-20261128/package_anatomy.csv L3",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting (white-labelled at same rate)",
        "price": 800.0,
        "currency": "USD",
        "priceNote": "Sourced: 800 per meeting from (white-labelled at same rate); syndication leads 15; BANT leads 30; intent leads 40 / Qualified meeting; also BANT leads and intent leads",
        "pricingModel": "per meeting",
        "source": "us-market-pass-20261128/us_roster.csv L9",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting (Qualified meeting with intent/behavioural signals; also BANT and inte…)",
        "price": 40.0,
        "currency": "USD",
        "priceNote": "tier prices 40–800 as sourced; low end used | Sourced: 800 / USD per meeting from; syndication leads 15 USD; BANT leads 30 USD; intent leads 40 USD per lead / Qualified meeting with intent/behavioural signals; also BANT and intent leads",
        "pricingModel": "per lead",
        "source": "promise-suppliers-20261128/suppliers.csv L7",
        "sourceDate": "2026-11-05"
      }
    ]
  },
  {
    "vendor": "Kontabase",
    "kind": "data",
    "sells": "One-time payment; free 50-row sample",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "freeAllowance": "free 50-row sample",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "One-time payment; free 50-row sample",
        "price": 199.0,
        "currency": "EUR",
        "priceNote": "Sourced: EUR 199 per full country file one-time (e.g. NL 1.73M companies, ~EUR 0.0001/company) / EUR 29-199 per country by size / One-time payment; free 50-row sample",
        "pricingModel": "per full",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L83",
        "sourceDate": "2026-10-11"
      }
    ]
  },
  {
    "vendor": "Kular AI",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 375.0,
        "currency": "USD",
        "priceNote": "Sourced: 250 per positive reply / 375 per booked meeting / USD per result - figures from YC directory + third-party reviews (Prospeo/yespress); NOT on own homepage - single-chain secondary corroborated by YC launch post $250/lead | Also sourced at 375 USD (global-supplier-sweep-20261128/parts/startups-marketplaces.csv L3, 2026-11-29)",
        "pricingModel": "per booked",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L25",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "L&F HR Global (Lyon & Fiurex)",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: $5000/mo pre-tax for up to 150K records (Launch) / $15000/mo pre-tax full 800M+ records (Unlimited) / Monthly subscription; compliance review to activate",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L78",
        "sourceDate": "2026-09-05"
      }
    ]
  },
  {
    "vendor": "Lalaleads",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 350.0,
        "currency": "EUR",
        "priceNote": "Sourced: 350 € HT per qualified appointment + 990 € HT setup fee; or Full digital from 1 500 € HT/mois (vendor offers page, read 26 Sep 2026 by MeetMagnet/Hack'celeration) / Multichannel B2B prospecting; pay-per-appointment offer",
        "pricingModel": "per unit",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L5",
        "sourceDate": "2026-09-26"
      }
    ]
  },
  {
    "vendor": "Latinometrics",
    "kind": "outcome",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 35.71,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211) (a): $60 is the contractual worst-case cap, not a delivered price; delivered $35.71 (higher of $11.98/$35.71) | Sourced: Pilot Sprint $4,500 all-in one-time; delivered campaigns at $11.98 and $35.71 all-in cost per lead; contractual worst case $60/lead (own site, campaigns Feb-Apr 2026) / LinkedIn lead generation campaigns with a contractu",
        "pricingModel": "per lead",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L4",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Lead Smart Inc (LeadSmart)",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Lead Zolo (Drew Carrell)",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Lead411",
    "kind": "data",
    "sells": "Contact export",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Contact export",
        "price": 0.041,
        "currency": "USD",
        "priceNote": "Spark $490/yr = 12,000 exports/yr; monthly $49/mo = 1,000 exports/mo ($0.049 each). Sourced: vendor_wholesale_pricing.csv L20",
        "pricingModel": "per export",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L20",
        "sourceDate": "2026-11-15"
      }
    ]
  },
  {
    "vendor": "LeadActiv",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): 1 760 euro HT/mois retainer mis-parsed as 1 (AUD-210) | Sourced: From 1 760 € HT/mois / B2B lead generation / regular appointment flow for SMEs and mid-caps",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L7",
        "sourceDate": "2026-09-26"
      }
    ]
  },
  {
    "vendor": "LeadArc (leadarc.io)",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 200.0,
        "currency": "USD",
        "priceNote": "range 200-1000 as sourced; low end used | Sourced: 200-1000 USD per held meeting + $0.05 per email sent infrastructure (own pricing section, checked 2026-11-29); worked example on own site: 21 held calls x $300; minimum 50,000 emails/month | FIX 2026-12-01: the $0.05 is the per-email infrastructure figure, not the meeting price",
        "pricingModel": "per meeting",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L46",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "LeadConcepts",
    "kind": "data",
    "sells": "Record",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.55,
        "currency": "USD",
        "priceNote": "range 550–0.75 as sourced; low end used; per-1,000 price divided by 1,000; multiple sourced prices 0.55–30; low end used | Sourced: $550-750 per 1000 mailers (agent-reported) / $25/lead FE mail; $30/lead Medicare mail / Quote-only; minimums not published | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per records",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L28",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Leadfeeder (Dealfront)",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "LeadFlow B2B Agency",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "LeadGenPanel",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 10.0,
        "currency": "USD",
        "priceNote": "Sourced: Leads from $0.001 per lead; outreach from $0.001 per attempt; booked appointments from $10 per booked appointment (own page; page states starting rates only, final quote confirmed before purchase — treat as marketing flo",
        "pricingModel": "per booked",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L14",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "LeadHaste",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: $2,500/mo plus ~$350 infrastructure; retainer, 3-month minimum / Done-for-you outbound; booked meetings",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L16",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "LeadHeroes",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 2.0,
        "currency": "USD",
        "priceNote": "range 2–5 as sourced; low end used; multiple sourced prices 2–7; low end used | Sourced: Aged $2-5/lead; telemarketed as low as $7-10/lead / not_found / not_found | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L26",
        "sourceDate": "2026-07-01"
      }
    ]
  },
  {
    "vendor": "LeadHub EDU",
    "kind": "data",
    "sells": "Pricing (details in note)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing (details in note)",
        "price": 150.0,
        "currency": "USD",
        "priceNote": "Sourced: not_found / $150/exclusive lead flat, any program / 25-lead monthly minimum",
        "pricingModel": "per exclusive",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L58",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "LeadIQ",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "freeAllowance": "Free 50 credits/mo",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Free 50 credits/mo; Sourced price text: Pro $150/mo annual cited (slider entry $200/mo in another Nov check)",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L60",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Leadity",
    "kind": "outcome",
    "sells": "Local business records / verified mobiles / owner-name records",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Local business records / verified mobiles / owner-name records",
        "price": 0.0032,
        "currency": "USD",
        "priceNote": "Sourced: from 0.0032 per business record; verified mobile from 0.016; verified mobile with owner's name from 0.056 / Local business records / verified mobiles / owner-name records",
        "pricingModel": "per business",
        "source": "us-market-pass-20261128/us_roster.csv L83",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Leadly",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "LeadOcean",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: $97/mo flat, rate-based / subscription / lead data (rate-based, no credits)",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L46",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "LeadRoad",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Leads Reaches",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): per walkthrough, not per discovery call (R21) | Sourced: 50 per walkthrough; hybrid partner tier 20-30/walkthrough with upfront cost share / Walkthrough appointment",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L96",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Leads Up AI",
    "kind": "outcome",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: pay-per-lead 20-175+ (bid-based, exclusive); marketplace 1-150 (decays up to 48h, exclusive once bought); Club 99/mo (20 leads) or 249/mo (unlimited shared claims) / Investor lead (bid-based exclusive, or marketplace with price decay)",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L86",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "leads.solar",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 300.0,
        "currency": "USD",
        "priceNote": "Sourced: 300 per solar appointment; no setup fees, no monthly minimums / Solar appointment (exclusive, criteria tailored)",
        "pricingModel": "per solar",
        "source": "us-market-pass-20261128/us_roster.csv L94",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Leads4Africa",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "LeadShuttle",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "LeadsKangaroo",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Leadsmetric",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 100.0,
        "currency": "GBP",
        "priceNote": "range 100–500 as sourced; low end used | Sourced: GBP 100-500 per qualified meeting + GBP 1800/mo base + VAT / Qualified meeting that takes place with decision-maker on agreed list | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per qualified",
        "source": "us-market-pass-20261128/us_roster.csv L57",
        "sourceDate": "2026-11-01"
      },
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 100.0,
        "currency": "USD",
        "priceNote": "range 100–500 as sourced; low end used | Sourced: 100-500 / GBP per qualified meeting + 1800 GBP/mo base + VAT / Qualified meeting that takes place with decision-maker on clients agreed list | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per unit",
        "source": "promise-suppliers-20261128/suppliers.csv L42",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "LeadsNow AI",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 30.0,
        "currency": "USD",
        "priceNote": "range 30–400 as sourced; low end used | Sourced: 5-25% revenue share and/or fee per qualified appointment that shows; typical $30-$400+ per call; agency benchmark AUD $150-$380; also framed 1-5% of closed-deal value [https://leadsnow.ai/pricing/, 2026-11-28]. R2 agenci",
        "pricingModel": "per call",
        "source": "promise-suppliers-20261128/package_anatomy.csv L7",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "call",
        "service": "Booked discovery call (reactivation)",
        "price": 25.0,
        "currency": "USD",
        "priceNote": "tier prices 25–400 as sourced; low end used | Sourced: 30-400+ per showed appointment and/or 5-25% revenue share; scope-based setup fee unpublished / Appointment from client's OWN enquiries/no-shows/dormant leads (reactivation); fee per appointment OR revenue share",
        "pricingModel": "per appointment",
        "source": "us-market-pass-20261128/us_roster.csv L33",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "LeadSpot",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 55.0,
        "currency": "USD",
        "priceNote": "range 55–125 as sourced; low end used | Sourced: 55-125 / USD per lead (MQL $55-65, HQL $65-75, Conversion-Ready $85-125, $15000 min on top tier; 30-day pilot $10000); per-meeting dollar amount NOT published - custom / Pay-per-meeting (appointment setting) / Pay-per-le | Also sourced at 55 USD (global-supplier-sweep-20261128/parts/video-communities.csv L6, 2026-11-29)",
        "pricingModel": "per unit",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L45",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Lemniscate Growth",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Lev8",
    "kind": "data",
    "sells": "Enrich person",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "enrich_person",
        "service": "Enrich person",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Plans: Free $0/500 credits; Starter $49/5,000; Pro $199/25,000; Scale $499/65,000 per month. Action costs: lead match 1 credit, email enrichment 10, phone enrichment 30, intent scan 5/company / Live-web GTM intelligence: prospect discovery…",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L35",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Levante Leads",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "LevelUp Leads",
    "kind": "outcome",
    "sells": "Prepaid retainer",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Prepaid retainer",
        "price": null,
        "currency": "USD",
        "priceNote": "Prepaid retainer from $5,000, 3-month minimum. Sourced: us-roster.md L73",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us-roster.md L73",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "LFBBD (Lead for Business)",
    "kind": "data",
    "sells": "Record",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.001,
        "currency": "USD",
        "priceNote": "multiple sourced prices 0.001–1; low end used | Sourced: B2B contacts $1,000 per 1,000,000 records ($0.001/record) and employee profiles $500 per 1M on Datarade cards; broader range $45 per 1,000 records to $14,999/yr; Datarade listings start at $100 / Bulk B2B contact lists d",
        "pricingModel": "per record",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L26",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Limadata",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Link2Leads",
    "kind": "outcome",
    "sells": "Done-for-you cold email (monthly retainer)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Done-for-you cold email (monthly retainer)",
        "price": null,
        "currency": "USD",
        "priceNote": "Fixed published monthly fee $1,995–4,495/mo all-in; meeting booking only as a Full-Service add-on (+$1,200–1,600), no per-meeting price. Sourced: europe-notes.md L59 (read 2026-11-29)",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-20261128/parts/europe-notes.md L59",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "LinkFetch",
    "kind": "data",
    "sells": "Vendor credit; Record; Find people; Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Vendor credit",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | Sourced: packs 1000 credits $19 ($0.019/credit)",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L42",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.00019,
        "currency": "USD",
        "priceNote": "range 0.19–0.00038 as sourced; low end used; per-1,000 price divided by 1,000; multiple sourced prices 0.00019–0.05; low end used | Sourced: $0.019/credit entry (1,000 credits $19) down to $0.00945 (20,000 credits $189); jobs search 1 credit returns up to 50 jobs = $0.19-0.38 per 1,000 jobs (cheapest jobs route found); company record 1 credit; credits valid 1",
        "pricingModel": "per records",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L23",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_people",
        "service": "Find people",
        "price": 0.019,
        "currency": "USD",
        "priceNote": "1 vendor credits at $0.019/credit (explicit $/credit in cell (api-mcp-sweep-20261128/api_mcp_sweep.csv L42)) | Sourced: Flat per request: jobs search 1 credit (up to 50 jobs REST / 20 via MCP)",
        "pricingModel": "per people",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L42",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 20000 $189 ($0.00945); Sourced price text: 5000 $79 ($0.0158); Sourced price text: company search/get 1; Sourced price text: credits valid 12 months; Sourced price text: get_job 1; Sourced price text: profile via connected account 5",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L42",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "LinkUp",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Listmint",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "ListShack",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 0.75,
        "currency": "USD",
        "priceNote": "range 0.75–2.5 as sourced; low end used | Sourced: $0.75-2.50/lead / not_found / not_found | source date unparseable in sweep; set to sweep build date 2026-12-01 — verify | Date note: source date unparseable in sweep; set to sweep build date 2026-12-01 — verify",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L25",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "LiveData",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "LiveRamp Data Marketplace",
    "kind": "data",
    "sells": "Marketplace (fee structure only)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Marketplace (fee structure only)",
        "price": null,
        "currency": "USD",
        "priceNote": "Fee structure only (no purchasable unit price): Seller-set segment pricing: CPM (digital/TV/content), cost-per-click, percentage-of-media (Programmatic Hybrid, Advertiser Direct) / not_found - revenue-sharing arrangements with data sellers per Liv…",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L7, 2026-09",
        "sourceDate": "2026-11-09"
      }
    ]
  },
  {
    "vendor": "Lotame Data Marketplace (Spherical)",
    "kind": "data",
    "sells": "Marketplace (fee structure only)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Marketplace (fee structure only)",
        "price": null,
        "currency": "USD",
        "priceNote": "Fee structure only (no purchasable unit price): CPM-based: audience priced at highest node CPM; partner payout = delivered impressions/1000 x audience CPM x partner composition share, recalculated monthly / not_found - payouts shown gross before '…",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L8, 2026-11",
        "sourceDate": "2026-11-09"
      }
    ]
  },
  {
    "vendor": "Lowcountry Front Desk",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 147.0,
        "currency": "USD",
        "priceNote": "Sourced: 147 per confirmed appointment (roofing/windows/HVAC/remodeling); 197 pools/docks/outdoor living / Confirmed appointment for contractors (they run the client's FB/IG ads + AI speed-to-lead calling)",
        "pricingModel": "per confirmed",
        "source": "us-market-pass-20261128/us_roster.csv L104",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Loxo",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Lunar.io",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Lusha",
    "kind": "data",
    "sells": "Find mobile number; Find work email; Plan / subscription pricing",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): no publish/distribute/share/sell of Data to any third person",
    "pipelineStatus": "researched",
    "freeAllowance": "Free 40 credits/mo",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.468125,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): exact value 5 x $0.093625 = $0.468125 (was rounded) | 5 credits at $0.093625/credit (Starter $37.45/mo for 400 credits, data-middleman-margin-20261128/vendor_wholesale_pricing.csv L11) | Sourced: Email reveal 1 credit, phone 5, company profile via API 1, waterfall email 2 / phone 8 | FIX 2026-12-01: parser had used 1 credit for a phone reveal",
        "pricingModel": "per mobile",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L13",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.093625,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): exact value $0.093625 (was rounded) | Sourced: 0.094 / 1 credit; Starter $37.45/mo annual = 400 credits/mo / email / monthly plans available",
        "pricingModel": "per unit",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L11",
        "sourceDate": "2026-10-01"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 0.468 / 5 credits per official Lusha documentation (Oct 2026) / phone / monthly plans available; Sourced price text: plans: Free 40 credits/mo, Starter $37.45/user/mo annual 4800 credits/yr, Pro $52.45 annual 7200/yr, Premium $299.95 annual 40800/yr, Scale custom",
        "pricingModel": "not tracked",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L12",
        "sourceDate": "2026-10-01"
      }
    ]
  },
  {
    "vendor": "Madhive Data Marketplace",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "MadKudu",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Magellan Data",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Mailbanger UK Business Database",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: US$499 one-time, unlimited use; no company numbers or incorporation dates / one-time file purchase / UK business file (name, address, industry; email/phone/website where available)",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L33",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Mapbox",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Meer",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "MeetCold",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 150,
        "currency": "GBP",
        "priceNote": "Range £150–500 per show-up; low end used. Per A-Sales 2026-10-22; no US market evidence (GBP pricing). Sourced: startups-marketplaces-notes.md L47",
        "pricingModel": "per meeting",
        "source": "global-supplier-sweep-20261128/parts/startups-marketplaces-notes.md L47",
        "sourceDate": "2026-10-22"
      }
    ]
  },
  {
    "vendor": "Meetics",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Mekong Trade Intel",
    "kind": "data",
    "sells": "Find work email",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.001,
        "currency": "USD",
        "priceNote": "Sourced: Email verifier pay as you go $1.00 per 1,000 emails (= $0.001 per email); business verification $30.00 per 1,000 companies (Datacircle price sheet, read 2026-11-09, compiled from the provider's pages) / Email verifier AP",
        "pricingModel": "per email",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L20",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "memoryBlue",
    "kind": "outcome",
    "sells": "Per-SDR retainer",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Per-SDR retainer",
        "price": null,
        "currency": "USD",
        "priceNote": "Per-SDR retainer ~$11,000/mo; the $800–1,000 pay-per-appointment figure in the same source is a third-party market rate, not its offer. Sourced: us-roster.md L73",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us-roster.md L73",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "MillionInbox",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Minerva",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "MixRank",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Data APIs from $1,000/mo each; LiveScan $1,500/mo / annual subscription only / technographics, company data, job posts data",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L7",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Modash",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: AI search 0.025cr/result; Sourced price text: API sold separately: Raw API from $10000/yr; Sourced price text: Discovery API from $16200/yr; Sourced price text: Discovery credits e.g. search 0.01cr/result; Sourced price text: Enterprise from $14700/yr; Sourced price text: Performance $499/mo; Sourced price text: Platform: Essentials $199/mo billed yearly",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L67",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Modernize (QuinStreet)",
    "kind": "data",
    "sells": "Lead (exclusive)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead (exclusive)",
        "price": 35.0,
        "currency": "USD",
        "priceNote": "range 35–90 as sourced; low end used | Sourced: not_found / Shared est. $35-90/lead; solar reported $100+; exclusive est. $200-500 / No public rate card; account-manager quote | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L40",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "MoltSets",
    "kind": "data",
    "sells": "Plan / subscription pricing; Enrich person",
    "resale": "Allowed-partial — licence-gap-closure.md (29 Nov 2026): may develop and sell Customer Products incorporating Output Data; raw resale banned",
    "pipelineStatus": "researched",
    "freeAllowance": "Free 1000 calls lifetime",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Flat rate: Free 1000 calls lifetime; Sourced price text: Max $997/mo cited; Sourced price text: Pro $97/mo; Sourced price text: Solo $27/mo; Sourced price text: Team $397/mo; Sourced price text: mobiles add-on $0.15/token; Sourced price text: unlimited enrichment within rate limits (e.g. Solo 1K records/5h)",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L59",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "enrich_person",
        "service": "Enrich person",
        "price": 0.0,
        "currency": "USD",
        "priceNote": "Sourced: 0 / flat from $27/mo (unlimited core enrichment within fair-use/rate limits; mobile via phone tokens from $27/mo for 180 tokens) / email;mobile;company",
        "pricingModel": "per unit",
        "source": "data-sources-exhaustive-20261128/cluster-A-clay-providers.csv L22",
        "sourceDate": "2026-11-25"
      }
    ]
  },
  {
    "vendor": "Monsieur Lead",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): 2 400-3 000 euro/mois retainer mis-parsed as 2 (AUD-210) | Sourced: 2 400–3 000 €/mois for ~5 calling days and 6–10 announced meetings (per-meeting 240–500 € is MeetMagnet's calculation, not a vendor-published unit price) / B2B telemarketing days",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L9",
        "sourceDate": "2026-09-26"
      }
    ]
  },
  {
    "vendor": "Mortgage Leads Co",
    "kind": "data",
    "sells": "Lead (360d+); Lead (poor credit purchase)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead (360d+)",
        "price": 0.3,
        "currency": "USD",
        "priceNote": "multiple sourced prices 0.3–2.63; low end used | Sourced: $0.30/lead (360d+); -20% at 1000+ / $2.63/lead (30-59d) / None - buy one at a time",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L15",
        "sourceDate": "2026-10-25"
      },
      {
        "actionKey": "",
        "service": "Lead (poor credit purchase)",
        "price": 6.0,
        "currency": "USD",
        "priceNote": "Sourced: Shared from $6/lead (poor credit purchase) / Exclusive up to $41.25 (reverse); live transfer up to $112.50 / None; wallet packs from $250",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L16",
        "sourceDate": "2026-10-25"
      }
    ]
  },
  {
    "vendor": "Munzai Solutions",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 399 per Starter job (list 499; 150 leads, 300 dials); dedicated SDR 1800/mo; Announcement 1.20/lead / Dedicated SDR + pay-as-you-go dial jobs - expressly NOT pay-per-meeting billing | FIX 2026-12-01: the $1.20 is a per-lead announcement figure, not a per-call price",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L46",
        "sourceDate": "2026-10-14"
      }
    ]
  },
  {
    "vendor": "MV3 Marketing",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 50.0,
        "currency": "USD",
        "priceNote": "range 50–60 as sourced; low end used | Sourced: 50-60 / USD per MQL (tiers 2997 USD/mo=50 leads; 5997=100; 9997=200) / Guaranteed MQLs delivered to CRM vs signed ICP - NOT meetings | Also sourced at 50 USD (us-market-pass-20261128/us_roster.csv L36, 2026-11-28)",
        "pricingModel": "per unit",
        "source": "promise-suppliers-20261128/suppliers.csv L36",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "My Town Ads",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "MyBuilder",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 5.0,
        "currency": "GBP",
        "priceNote": "range 5–35 as sourced; low end used | Sourced: not_found / Shortlist fee from GBP 7 ex VAT official; reported GBP 5-35/lead (up to ~GBP 100 extensions) / No joining/membership fee",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L47",
        "sourceDate": "2026-11-02"
      }
    ]
  },
  {
    "vendor": "Myntmore",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Narrative",
    "kind": "data",
    "sells": "Marketplace (fee structure only)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Marketplace (fee structure only)",
        "price": null,
        "currency": "USD",
        "priceNote": "Fee structure only (no purchasable unit price): Pay-as-you-go per record/attribute; buyers build custom datasets and pay only for matching records, dedupe option so no record is paid for twice / 25% transaction services fee on licensed data fees (…",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L12",
        "sourceDate": "2026-11-09"
      }
    ]
  },
  {
    "vendor": "Nasdaq Data Link",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Naukrigulf",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: $200 for 3-day CV search (100 CV views / 300 emails) / $450 for 7-day + 5 job postings (250 CV views / 750 emails) / Plan purchase",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L81",
        "sourceDate": "2026-11-27"
      }
    ]
  },
  {
    "vendor": "NBS (Japan)",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "NCHCR",
    "kind": "data",
    "sells": "Record",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.003,
        "currency": "USD",
        "priceNote": "Sourced: Physician database perpetual licence $2750 (1.03M records, ~$0.003/record) / PA database licence $300; membership $150/mo; Passive Candidate DB $150-250/mo / One-time perpetual licences $300-2750 | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L79",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Need-A-Lead",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 31.0,
        "currency": "USD",
        "priceNote": "range 31–35 as sourced; low end used | Sourced: not_found / $31-35/lead fixed price (direct mail); roundups $25-45 / not_found | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L27",
        "sourceDate": "2026-07-01"
      }
    ]
  },
  {
    "vendor": "Networx",
    "kind": "data",
    "sells": "Lead (exclusive)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead (exclusive)",
        "price": 10.0,
        "currency": "USD",
        "priceNote": "range 10–100 as sourced; low end used; multiple sourced prices 10–15; low end used | Sourced: not_found / Shared $10-100/lead; exclusive $15-120/lead / $150-300 refundable deposit | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L41",
        "sourceDate": "2026-09-01"
      }
    ]
  },
  {
    "vendor": "Neudata",
    "kind": "data",
    "sells": "Marketplace (fee structure only)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Marketplace (fee structure only)",
        "price": null,
        "currency": "USD",
        "priceNote": "Fee structure only (no purchasable unit price): Discovery/research subscription paid by buyers (investors, PE/VC, corporates, AI companies; 1000+ qualified buyers claimed) / 0% commission from vendors per Neudata",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L24",
        "sourceDate": "2026-11-09"
      }
    ]
  },
  {
    "vendor": "NeverBounce",
    "kind": "data",
    "sells": "Vendor credit; Plan / subscription pricing",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): results for own B2B sales/marketing/recruiting only",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Vendor credit",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | Sourced: PAYG 1000 credits $8 ($0.008/credit) falling to $0.002 at 2M pack",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L24",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 1 credit/unique valid email; Sourced price text: Growth $49/mo up to 10000 emails/mo",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L24",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Newson",
    "kind": "outcome",
    "sells": "Held qualified meeting; Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 300.0,
        "currency": "USD",
        "priceNote": "Sourced: 100 booked / 300 held GBP [SINGLE-SOURCE: VA Horizon explainer only]; own site publishes memberships GBP 495-2995/mo + reseller membership USD 295/mo | FIX 2026-12-01: GBP 300 per held meeting (file records GBP figures in the USD column per convention; GBP 100 is the booked-meeting figure)",
        "pricingModel": "per meeting",
        "source": "us-market-pass-20261128/us_roster.csv L59",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Direct monthly GBP: Leads £600/£595/£995/£1,995; Appointments £495/£995/£1,650/£2,995 (averages, not guarantees) [https://newson.io/plans, 2026-11-28]. Agency USD $295/$695/$995/$1,995/mo [https://newson.io/white-label/, 2026-11-28]. Per-m…",
        "pricingModel": "not tracked",
        "source": "promise-suppliers-20261128/package_anatomy.csv L4",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Next Client Co.",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 200.0,
        "currency": "USD",
        "priceNote": "Sourced: 200 / EUR per qualified meeting on the Pay-Per-Result plan (zero upfront monthly fee) - own site published pricing, accessed 2026-11-29 / Qualified meeting (Pay-Per-Result plan)",
        "pricingModel": "per unit",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L52",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Next Leads (nextleads.com.br)",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Own guide publishes the models it sells: fixed monthly fee R$ 8.000–25.000/mês; cost per qualified lead (CPL) R$ 150–800; cost per booked/confirmed meeting R$ 400–1.500 (ranges presented as market averages on the vendor's own page) / B2B l…",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L13",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Nimbler",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Noord50",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Oakie.ai",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "OBI Services (Orange Bamboo Inc)",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Ocean Market (Ocean Protocol)",
    "kind": "data",
    "sells": "Marketplace (fee structure only)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Marketplace (fee structure only)",
        "price": null,
        "currency": "USD",
        "priceNote": "Fee structure only (no purchasable unit price): Fixed price in OCEAN, free, or dynamic AMM price discovery, set at publish / 0% publish fee stated; marketplace swap fee percentage not_found in sources checked; blockchain gas costs apply",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L21",
        "sourceDate": "2026-10-08"
      }
    ]
  },
  {
    "vendor": "Oliverlist",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 250.0,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): euro 250 HT per honoured (held) appointment (EUR figure recorded in the USD column per convention; no FX applied) | Sourced: 1 500 € HT/mois + 250 € HT per honoured (held) appointment; no-shows and off-target not billed; no setup fee / Qualified B2B appointments (cold email + cold call); hybrid platform fee + per held meeting",
        "pricingModel": "per unit",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L4",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Omni Haus",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "OneAway",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 2% of client ACV per held meeting, min 150 - on top of plans Intro 3250/mo / Managed 6200 / Scale 11500 (3-month min); CONFLICT kept: DemandDept/beleaded read 299/499 setup fees, own pricing page says no setup | FIX 2026-12-01: percentage-of-ACV pricing, not a $2 flat price",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L81",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Online Lead Exchange",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Only B2B",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "OpenCorporates",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Essentials £2,250/yr (500 API calls/mo); Starter £6,600/yr; Basic £12,000/yr; free 200 requests/mo / annual subscription / company registry data (global)",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L17",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Opendatabay",
    "kind": "data",
    "sells": "Marketplace (fee structure only)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Marketplace (fee structure only)",
        "price": null,
        "currency": "USD",
        "priceNote": "Fee structure only (no purchasable unit price): Self-serve checkout priced by seller, or brokered deals at an agreed Provider Price / Free listing; tiered commission per transaction: 30% on $1-$100 sliding progressively to 5% at $250001+; commissi…",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L18",
        "sourceDate": "2026-11-09"
      }
    ]
  },
  {
    "vendor": "Openmart",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Origami AI",
    "kind": "data",
    "sells": "Enrich person",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "freeAllowance": "Free tier",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "enrich_person",
        "service": "Enrich person",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Free tier; Starter $29/mo (2,000 credits); Pro $129/mo (9,000); Scale $499/mo (40,000); pricing read from origami.chat/pricing Aug 2026 / AI prospecting platform; live web-crawling agents build/enrich lead lists from plain-English prompts | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L34",
        "sourceDate": "2026-08-01"
      }
    ]
  },
  {
    "vendor": "Outbase Pro",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Outscraper",
    "kind": "data",
    "sells": "Record (1K); Find mobile number; Record (30d then $3); Verify email",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record (1K)",
        "price": 0.003,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000; multiple sourced prices 0.003–0.5; low end used | Sourced: Emails & Contacts 500 free then $3/1K",
        "pricingModel": "per records",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L54",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.005,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000 | Sourced: Phone Lookup $5/1K",
        "pricingModel": "per records",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L54",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Record (30d then $3)",
        "price": 0.001,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000; multiple sourced prices 0.001–0.5; low end used | Sourced: PAYG no subscription: Google Maps 500 free/30d then $3/1K to 100K then $1/1K",
        "pricingModel": "per records",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L54",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 0.003,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000; multiple sourced prices 0.003–0.025; low end used | Sourced: Email Verifier 25 free then $3/1K",
        "pricingModel": "per records",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L54",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Owler",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Oxylabs",
    "kind": "data",
    "sells": "Record (Amazon no-JS); Record (1K no-JS $1.35 JS); Record (1K); Plan / subscription pricing; …",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record (Amazon no-JS)",
        "price": 0.0005,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000 | Sourced: Scrape from $0.50/1K results (Amazon no-JS)",
        "pricingModel": "per records",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L47",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Record (1K no-JS $1.35 JS)",
        "price": 0.001,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000 | Sourced: Google $1.00/1K no-JS $1.35 JS",
        "pricingModel": "per records",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L47",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Record (1K)",
        "price": 0.00115,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000 | Sourced: Other $1.15/1K",
        "pricingModel": "per records",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L47",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: plans Starter $15/mo in Nov 2026 check (older $49 Micro listed Jun 2026)",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L47",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Record (search, ecommerce, general web)",
        "price": 0.0005,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000 | Sourced: from $0.50 per 1,000 results down to $0.25 at 10M+ volume; success-based billing / per-1,000-results subscription / web scraper APIs (search, ecommerce, general web)",
        "pricingModel": "per records",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L27",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "PakForge",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 1000-2000 USD per month per rep by tier (or 10-22 USD/hr) / Dedicated SDR / appointment setter hire - billed per rep not per meeting | FIX 2026-12-01: the $22 is an hourly rep rate, not a per-call price",
        "pricingModel": "not tracked",
        "source": "promise-suppliers-20261128/suppliers.csv L19",
        "sourceDate": "2026-11-24"
      }
    ]
  },
  {
    "vendor": "Pancake",
    "kind": "data",
    "sells": "Find work email",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.17,
        "currency": "USD",
        "priceNote": "range 0.17–0.83 as sourced; low end used | Sourced: $99/mo per workspace for 60,000 credits (~120–600 qualified leads, i.e. ~$0.17–0.83 per qualified lead); found work email +50 credits; White Glove $3,000/mo / AI-agent GTM platform bundling 30+ data providers; qualified ",
        "pricingModel": "per qualified",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L33",
        "sourceDate": "2026-10-19"
      }
    ]
  },
  {
    "vendor": "Peak Leads",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 19950 / ZAR per month + 9950 ZAR setup (US equiv 1999 USD/mo + 950); Sourced price text: ZAR 19950/mo + 9950 setup (US equiv 1999/mo + 950)",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L22",
        "sourceDate": "2026-10-05"
      }
    ]
  },
  {
    "vendor": "Pearl Lemon Leads",
    "kind": "outcome",
    "sells": "Booked discovery call; Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 200.0,
        "currency": "USD",
        "priceNote": "range 200–1000 as sourced; low end used | Sourced: 200-1000 per B2B lead unit; managed campaigns from GBP 1497/mo / Lead / booked appointment vs agreed criteria; also cost-per-sale option | Also sourced at 200 USD (promise-suppliers-20261128/suppliers.csv L57, 2026-09-26)",
        "pricingModel": "per b",
        "source": "us-market-pass-20261128/us_roster.csv L31",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Lead",
        "price": 200.0,
        "currency": "USD",
        "priceNote": "range 200–1000 as sourced; low end used | Sourced: Pay-per-lead $200-$1,000/lead (currency unspecified in quoted sentence) [https://vivinsales.ca/compare/pay-per-lead-companies/, 2026-11-28]; OSP reports ~£250+ (conflict). Managed campaigns £1,497-£6,697+/mo by channel. ",
        "pricingModel": "per lead",
        "source": "promise-suppliers-20261128/package_anatomy.csv L6",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "PGM LeadConnect",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "PhantomBuster",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Grow $159 ($128) 80h; Sourced price text: Scale $439 ($352) 300h; Sourced price text: plans meter execution hours/slots: Start $69/mo ($56 annual) 20h 500 email credits; Sourced price text: time-based not per record: Start $69/mo (20 execution hrs + 500 email credits); Grow $159; Scale $439; derived ~$0.012 per search-export lead on Start (third-party math) / subscription (execution time) / scraping/automation outputs (Linked…",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L15",
        "sourceDate": "2026-11-09"
      }
    ]
  },
  {
    "vendor": "PinPoint Legal Marketing",
    "kind": "data",
    "sells": "Lead (exclusive)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead (exclusive)",
        "price": 100.0,
        "currency": "USD",
        "priceNote": "range 100–150 as sourced; low end used | Sourced: not_found / Exclusive general PI $100-150/lead; car accident $350-550; workers comp $125-200 / Typical starting order ~$8000-10000 prepaid | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L54",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Pipecorn",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Pipl (now Elephant)",
    "kind": "data",
    "sells": "Find people",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_people",
        "service": "Find people",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: quote-only enterprise; buyer-reported median ~$10K/yr, range $8K-$55.6K (conflict: gtmstack says likely $50K+/yr — both kept); per-query price not_found / annual contract / identity / fraud data (person search)",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L35",
        "sourceDate": "2026-10-10"
      }
    ]
  },
  {
    "vendor": "PitchBook",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "PlyneHQ",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 250.0,
        "currency": "USD",
        "priceNote": "Sourced: 250 per meeting (agencies) / 350 (SaaS) + setup 1499 (agencies) / 2000 (SaaS); full-cycle plan 12% on closed deals / Meeting + commission option | Also sourced at 250 USD (promise-suppliers-20261128/suppliers.csv L58, 2026-10-19)",
        "pricingModel": "per meeting",
        "source": "us-market-pass-20261128/us_roster.csv L32",
        "sourceDate": "2026-10-19"
      }
    ]
  },
  {
    "vendor": "Porch",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 15.0,
        "currency": "USD",
        "priceNote": "range 15–85 as sourced; low end used | Sourced: not_found / $15-85/lead / not_found | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L42",
        "sourceDate": "2026-09-01"
      }
    ]
  },
  {
    "vendor": "PredictLeads",
    "kind": "data",
    "sells": "Discover; Vendor credit; Enrich person; Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "freeAllowance": "100 free credits/mo",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Discover",
        "price": 0.002,
        "currency": "USD",
        "priceNote": "1 vendor credits at $0.002/credit (explicit $/credit in cell (data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L19)) | Sourced: Discover 1 credit/result",
        "pricingModel": "per result",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L31",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Vendor credit",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | Sourced: API from $40/mo; $0.04 down to $0.002 per credit; 100 free credits/mo / credits / company events, technographics, job data",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L19",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "enrich_person",
        "service": "Enrich person",
        "price": 0.002,
        "currency": "USD",
        "priceNote": "1 vendor credits at $0.002/credit (explicit $/credit in cell (data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L19)) | Sourced: Enrich 1 credit/page up to 1000 results",
        "pricingModel": "per page",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L31",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Current pricing page: 1 credit = $0.03 headline; Sourced price text: Track 1 credit/signal with filters or 0.1 without; Sourced price text: credits valid 12 months; Sourced price text: packs $0.04 entry down to $0.0025 largest",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L31",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Premium Qualified Leads",
    "kind": "data",
    "sells": "Exclusive lead by vertical; Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Exclusive lead by vertical",
        "price": 60.0,
        "currency": "USD",
        "priceNote": "range 60–120 as sourced; low end used | Sourced: MCA 100-475; MCA debt relief 120-250; debt relief 50-90; tax debt 60-120 per exclusive lead; bankruptcy quoted / Exclusive lead by vertical",
        "pricingModel": "per exclusive",
        "source": "us-market-pass-20261128/us_roster.csv L87",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: not_found / MCA leads $100-475; MCA debt relief $120-250; debt relief $50-90; tax debt $60-120 / Pilot up to 100 leads/mo",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L19",
        "sourceDate": "2026-11-26"
      }
    ]
  },
  {
    "vendor": "Primal Lead Agency",
    "kind": "outcome",
    "sells": "Pay-per-lead (exclusive lead)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pay-per-lead (exclusive lead)",
        "price": 30.0,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): $5 was a mis-parse of 5+ leads/day; own pricing page states $30/lead at 5+ leads/day, $50 under 5/day | multiple sourced prices 5–50; low end used | Sourced: 30-50 / USD per lead: $30/lead at 5+ leads/day; $50/lead under 5/day (own pricing page 2026-11-29) / Pay-per-lead (exclusive lead) | Also sourced at 5 USD (global-supplier-sweep-20261128/parts/startups-marketplaces.csv L9, 2026-11-29)",
        "pricingModel": "per day",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L31",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Prometiam",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: €9.99/mo for 1,000 credits / credits / EU company registry data",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L41",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "PropertyRadar",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: not_found / $119-599/mo subscription / Subscription",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L61",
        "sourceDate": "2026-11-06"
      }
    ]
  },
  {
    "vendor": "ProPlus Agency",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "PropStream",
    "kind": "data",
    "sells": "Record",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.004,
        "currency": "USD",
        "priceNote": "Sourced: Subscription $99/mo incl. 25000 exports (~$0.004/record at full use, ASSUMPTION on utilisation); skip trace 12c/contact / Elite $699/mo incl. 100000 exports; skip trace 10c/contact on higher tiers / $99-699/mo subscripti",
        "pricingModel": "per record",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L59",
        "sourceDate": "2026-08-05"
      }
    ]
  },
  {
    "vendor": "Prosperyze",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Pubrio",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Pursuit",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "QuickEnrich",
    "kind": "data",
    "sells": "Find work email",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.00483,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): per-1,000 price was divided twice (5e-06); source states $0.00483 per lookup | per-1,000 price divided by 1,000 | Sourced: $0.00483 per lookup ($4.83 per 1,000) / Email finder (LinkedIn URL or name + website), phone finder, domain search; charges only when an email is returned",
        "pricingModel": "per lookup",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L20",
        "sourceDate": "2026-11-22"
      }
    ]
  },
  {
    "vendor": "QuoteWizard (LendingTree)",
    "kind": "data",
    "sells": "Lead; Lead (exclusive)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 30.0,
        "currency": "USD",
        "priceNote": "range 30–100 as sourced; low end used | Sourced: not_found / $30-100/lead reported (one request to up to 5 lenders) / Bankrate comparator: $20000/mo minimum reported for Bankrate (not LendingTree)",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L35",
        "sourceDate": "2026-10-15"
      },
      {
        "actionKey": "",
        "service": "Lead (exclusive)",
        "price": 3.0,
        "currency": "USD",
        "priceNote": "range 3–50 as sourced; low end used | Sourced: not_found / $3-50/lead (shared max 4 agents; exclusive tier higher) / not_found | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L21",
        "sourceDate": "2026-05-01"
      }
    ]
  },
  {
    "vendor": "Rainmaker (by Pyratz)",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 15.0,
        "currency": "USD",
        "priceNote": "Sourced: 15 / USD per held meeting PLUS $79/mo base (covers agent + first 500 leads; extra leads $0.05 each) - own founders page 2026-11-29 / Held meeting | Also sourced at 15 USD (global-supplier-sweep-20261128/parts/startups-marketplaces.csv L17, 2026-11-29)",
        "pricingModel": "per unit",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L36",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Rankings.io (market benchmark)",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 50.0,
        "currency": "USD",
        "priceNote": "range 50–150 as sourced; low end used | Sourced: Shared form-fill $50-150/lead / Exclusive live transfer $250-600+; truck accident $500-1500+ / not_found | source date unparseable in sweep; set to sweep build date 2026-12-01 — verify | Date note: source date unparseable in sweep; set to sweep build date 2026-12-01 — verify",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L56",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "RankMeHi",
    "kind": "outcome",
    "sells": "Approved lead (trades) - pay only for leads the buyer approves",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "freeAllowance": "first 3 leads free",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Approved lead (trades) - pay only for leads the buyer approves",
        "price": 20.0,
        "currency": "USD",
        "priceNote": "Sourced: from 20 per approved lead (priced per trade before signing) + 490 setup + 99/mo hosting/call tracking; first 3 leads free / Approved lead (trades) - pay only for leads the buyer approves",
        "pricingModel": "per approved",
        "source": "us-market-pass-20261128/us_roster.csv L99",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "RB2B",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Pro from $149/mo; Sourced price text: Pro+ from $199/mo overage $0.25/resolution; Sourced price text: Starter $79/mo 300 resolutions overage $0.45/resolution; Sourced price text: Web pricing only: Free $0 company-level 150 resolutions/mo",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L64",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Re-Com",
    "kind": "outcome",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: From 1 290 €/mois (digital); phone offer from 1 690 €/mois; multichannel from 2 490 €/mois / B2B prospecting (digital and/or phone) on monthly packages",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L6",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "ReachUP",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 300.0,
        "currency": "USD",
        "priceNote": "Sourced: 300 / EUR per qualified meeting that shows up / Qualified meeting in target market",
        "pricingModel": "per unit",
        "source": "promise-suppliers-20261128/suppliers.csv L32",
        "sourceDate": "2026-11-22"
      },
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 300.0,
        "currency": "EUR",
        "priceNote": "Sourced: EUR 300 per qualified meeting that shows up / Qualified meeting in target market",
        "pricingModel": "per qualified",
        "source": "us-market-pass-20261128/us_roster.csv L11",
        "sourceDate": "2026-11-22"
      }
    ]
  },
  {
    "vendor": "Red Panda Leads",
    "kind": "outcome",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 50.0,
        "currency": "USD",
        "priceNote": "tier prices 50–350 as sourced; low end used | Sourced: 50 nationwide / 75+ statewide / 100 metropolitan / 125+ county / 350 Titanium per lead / Triple-verified motivated seller lead (OTP + AI motivation scoring)",
        "pricingModel": "per lead",
        "source": "us-market-pass-20261128/us_roster.csv L85",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "ReDesign Solutions",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "ReplyLead",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 2023 USD per month infrastructure from (25000 emails; 2841 at 50000) + agreed % of closed revenue (percentage set on intro call not published) / Closed revenue share + qualified meetings booked to calendar | FIX 2026-12-01: monthly infrastructure, not a per-call price",
        "pricingModel": "not tracked",
        "source": "promise-suppliers-20261128/suppliers.csv L51",
        "sourceDate": "2026-09-26"
      }
    ]
  },
  {
    "vendor": "Reuniones LATAM",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Revelio Labs",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Revenue Share Leads",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "RevenueFlow",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 750.0,
        "currency": "USD",
        "priceNote": "Sourced: 750 (1-50 emp) / 1000 (51-500) / 1250 (501-5000) / 1750 (5001+) - CONFLICT kept: RecursiveScale read 500 at the 1-50 band (2026-09-17) / Qualified, attended AND accepted meeting",
        "pricingModel": "per unit",
        "source": "us-market-pass-20261128/us_roster.csv L65",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Reverse Contact",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Revnew",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 500.0,
        "currency": "USD",
        "priceNote": "Sourced: from ~500 per booked meeting (SalesHive vendor profile); content syndication from ~120/lead (20k min); HQLs from ~150/lead (30k min); appointments 30k min; retainers from ~2900/mo / Booked meeting (appointment setting)",
        "pricingModel": "per booked",
        "source": "us-market-pass-20261128/us_roster.csv L67",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "RGR Marketing",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211) (e) (R21): per-LEAD price (250-450 per solar appointment lead), not a per-call price; source Jan 2026, possibly outdated | range 250–450 as sourced; low end used | Sourced: 250-450 per solar appointment lead (via Gigabit solar guide); shared leads also reported 20-60 / Solar appointment-set lead",
        "pricingModel": "per solar",
        "source": "us-market-pass-20261128/us_roster.csv L93",
        "sourceDate": "2026-01-22"
      }
    ]
  },
  {
    "vendor": "RocketReach",
    "kind": "data",
    "sells": "Plan / subscription pricing; Profile",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): no sell/rent/sub-licence of Lookup Information",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Standard API lookup 1 export per lookup returning data; Sourced price text: Universal credits: person search 1 credit/page up to 100, company search 2/page, professional email 2/profile, personal email 3, phone 6, detailed enrichment 1, email verify 1 verification credit (refunded if unknown); Sourced price text: plans: Essentials $33/mo annual ($399/yr, 1200 exports/yr), Pro $75 annual ($899, 3600), Ultimate $142 annual ($1699, 20000), Custom from $6000/yr",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L14",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Profile",
        "price": 0.316,
        "currency": "USD",
        "priceNote": "tier prices 0.316–1 as sourced; low end used | Sourced: 0.316 / 1 lookup per profile reveal; Pro $79/mo = 250 lookups/mo / lookup_email_or_phone / monthly plans from $39/mo",
        "pricingModel": "per profile",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L10",
        "sourceDate": "2026-11-18"
      }
    ]
  },
  {
    "vendor": "ROI Maximizer",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "RunsForYou (Runs For You LLC)",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Runtime Leads",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "ryhive",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "SalDev",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 250.0,
        "currency": "USD",
        "priceNote": "Sourced: 250 / USD per held qualified meeting + 10% of first-year revenue those meetings close; one-time setup 1500 USD (email only) / 2500 USD (multichannel incl. X) - own site published pricing, accessed 2026-11-29 / Qualified ",
        "pricingModel": "per unit",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L49",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Sales Analytics Institute",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Sales Service",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Sales.co",
    "kind": "data",
    "sells": "Industry list record",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Industry list record",
        "price": 0.032,
        "currency": "USD",
        "priceNote": "Flat $295 one-time per industry list; median list 9,171 contacts; hard bounces refunded proportionally. Sourced: vendor_wholesale_pricing.csv L23",
        "pricingModel": "per record",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L23",
        "sourceDate": "2026-11-15"
      }
    ]
  },
  {
    "vendor": "SalesAR",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Appointment setting / SDR outsourcing, retainer + commission hybrid, engagements from $2,500/mo (via Salesforge listing cited in notes)",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-20261128/parts/europe-notes.md L54",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "SalesDriver",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 250.0,
        "currency": "USD",
        "priceNote": "Sourced: 250 / USD per qualified booked appointment PLUS $999/mo outbound system fee (hybrid - not pure outcome) / Qualified booked appointment | Also sourced at 250 USD (global-supplier-sweep-20261128/parts/startups-marketplaces.csv L7, 2026-11-29)",
        "pricingModel": "per unit",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L29",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "SalesGent",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 250.0,
        "currency": "USD",
        "priceNote": "Sourced: 250 / USD per held qualified meeting from / Qualified meeting with ICP decision-maker showing interest | Also sourced at 250 USD (us-market-pass-20261128/us_roster.csv L10, 2026-09-17)",
        "pricingModel": "per unit",
        "source": "promise-suppliers-20261128/suppliers.csv L39",
        "sourceDate": "2026-09-17"
      }
    ]
  },
  {
    "vendor": "SalesMENA",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 399-909 packages; commission 10-20% [SINGLE-SOURCE secondary] / USD/mo Meeting Hub packages: $399/mo (<=30 contacts) / $909/mo (<=70), shown discounted $279.30/$636.30 + $2,000 appointment-setter add-on (own site via Gro...) | FIX 2026-12-01: monthly package, not a per-call price",
        "pricingModel": "not tracked",
        "source": "promise-suppliers-20261128/suppliers.csv L27",
        "sourceDate": "2026-11-15"
      }
    ]
  },
  {
    "vendor": "Sampath Kumar (solo operator)",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 50.0,
        "currency": "USD",
        "priceNote": "Sourced: 50 / USD per booked meeting + 350 USD setup; SQL commission rate not_found / Booked meeting (MQL) + commission on closed deal (SQL) | Also sourced at 50 USD (us-market-pass-20261128/us_roster.csv L15, 2026-11-28)",
        "pricingModel": "per unit",
        "source": "promise-suppliers-20261128/suppliers.csv L8",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "ScaleRev",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Schober (Capaneo)",
    "kind": "data",
    "sells": "Record",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 1.66,
        "currency": "EUR",
        "priceNote": "Sourced: Worked example: 1,500 roofing companies in Germany with all add-on groups = 2.489,98 € (1,66 € per record), 1-year licence / DACH company address selection via address shop, add-on field groups, 1-year usage licence",
        "pricingModel": "per record",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L30",
        "sourceDate": "2026-10-30"
      }
    ]
  },
  {
    "vendor": "SE Ranking",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Second Chance Leads",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 0.002,
        "currency": "USD",
        "priceNote": "per-250 price divided by 250; multiple sourced prices 0.002–1; low end used | Sourced: $0.02/lead (50000) / $0.50/lead (250) / 250 leads / $125 | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L14",
        "sourceDate": "2026-09-01"
      }
    ]
  },
  {
    "vendor": "Sellfire",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 600.0,
        "currency": "USD",
        "priceNote": "Sourced: 600 per qualified meeting held + 5000/mo engine fee; 10000 starting refundable budget / Qualified demo/meeting (cold-calling led) | Also sourced at 600 USD (promise-suppliers-20261128/suppliers.csv L33, 2026-11-14)",
        "pricingModel": "per qualified",
        "source": "us-market-pass-20261128/us_roster.csv L35",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Sellium Group",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Semrush",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "SeniorLeadsCo",
    "kind": "data",
    "sells": "Lead (exclusive)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead (exclusive)",
        "price": 7.0,
        "currency": "USD",
        "priceNote": "Sourced: Aged 30d-1yr priced for dialer campaigns (price not_found) / From $7.00/lead (bid-based); exclusive 7-day window / None - buy aged one at a time",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L24",
        "sourceDate": "2026-11-27"
      }
    ]
  },
  {
    "vendor": "Sequel.io",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "SequenceO",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Serper",
    "kind": "data",
    "sells": "Record (50K $1.00); Record (500K $0.75); Record (2.5M $0.50); Record (12.5M $0.30); …",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record (50K $1.00)",
        "price": 0.001,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000; multiple sourced prices 0.001–0.05; low end used | Sourced: Prepaid packs: Starter $50/50K $1.00/1K",
        "pricingModel": "per records",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L53",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Record (500K $0.75)",
        "price": 0.00075,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000; multiple sourced prices 0.00075–0.5; low end used | Sourced: Standard $375/500K $0.75/1K",
        "pricingModel": "per records",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L53",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Record (2.5M $0.50)",
        "price": 0.0005,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000; multiple sourced prices 0.0005–1.25; low end used | Sourced: Scale $1250/2.5M $0.50/1K",
        "pricingModel": "per records",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L53",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Record (12.5M $0.30)",
        "price": 0.0003,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000; multiple sourced prices 0.0003–3.75; low end used | Sourced: Ultimate $3750/12.5M $0.30/1K",
        "pricingModel": "per records",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L53",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: credits expire 6 months",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L53",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "SerpStat",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Service Direct",
    "kind": "data",
    "sells": "Pricing (details in note); Pay-per-call lead (buyer sets own CPL, adjustable in real time)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing (details in note)",
        "price": 25.0,
        "currency": "USD",
        "priceNote": "range 25–200 as sourced; low end used | Sourced: not_found / $25-200+ per qualified call / not_found | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per qualified",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L43",
        "sourceDate": "2026-09-01"
      },
      {
        "actionKey": "",
        "service": "Pay-per-call lead (buyer sets own CPL, adjustable in real time)",
        "price": 40.0,
        "currency": "USD",
        "priceNote": "Sourced: ~40 per call average across home-service trades [SINGLE-SOURCE: via GTPR's own comparison page] / Pay-per-call lead (buyer sets own CPL, adjustable in real time)",
        "pricingModel": "per call",
        "source": "us-market-pass-20261128/us_roster.csv L101",
        "sourceDate": "2026-05-04"
      }
    ]
  },
  {
    "vendor": "Seventic",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): 3 000 euro HT/mois retainer mis-parsed as 3 (AUD-210) | Sourced: From 3 000 € HT/mois, announced for 10–25 meetings/month (vendor site, read 6 Oct 2026 by Oliverlist) / Multichannel B2B prospecting for France/Europe decision-makers",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L11",
        "sourceDate": "2026-10-06"
      }
    ]
  },
  {
    "vendor": "Siete",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: From ~$10K/project (SyncGTM agency list; not pay-per-meeting) / Qualified meetings (30-45/month claimed) via combined inbound and outbound",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L5",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "SignalHire",
    "kind": "data",
    "sells": "Company lookup; Find mobile number; Find work email",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): re-sale to any third party prohibited",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Company lookup",
        "price": 0.069,
        "currency": "USD",
        "priceNote": "1 vendor credits at $0.069/credit (plan $69 per month for 1000 credits (per month) (api-mcp-sweep-20261128/api_mcp_sweep.csv L19)) | Sourced: company lookup 1 company credit",
        "pricingModel": "per result",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L19",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.069,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): this row carried the EMAIL rate ($0.069-0.082) under a mobile label; reclassified to Find work email at the low end $0.069 | 1 vendor credits at $0.069/credit (plan $69 per month for 1000 credits (per month) (api-mcp-sweep-20261128/api_mcp_sweep.csv L19)) | Sourced: 1 credit = 1 contact reveal charged only on hit; email ≈$0.069-0.082; phone ≈$0.159; plans $49-$99/mo; Scale = bulk database licensing (custom) / credits / contact reveal (email, phone) from profiles",
        "pricingModel": "per contact",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L13",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.159,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): phone is priced at ~$0.159 per reveal (source); the $0.069 figure is the email rate | Sourced price text: 1 contact credit per successful reveal (email or phone, only on hit)",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L19",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number (mo ($57 annual) 1000 credits)",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: plans Emails $69/mo ($57 annual) 1000 credits/mo, Phones/Emails&Phones $69 ($57) 435/mo, Unlimited $79-$99/mo ($63-$83 annual) capped 2000 credits/mo in terms, Scale bulk quote | FIX 2026-12-01: the $69 plan total is not a per-mobile price; per-mobile $0.069 is tracked on the sibling row",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L19",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Similarweb",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Skrapp",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): resell without authorisation banned (quote from search-index extracts; live re-read advised)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "SMARTe",
    "kind": "data",
    "sells": "Plan / subscription pricing; Find work email",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): no resell/distribute/derivative works from Output Data",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 1 credit/call for person/email endpoints per Datacircle from docs.smarte.pro); Sourced price text: Enterprise credits $0.30 falling to $0.20 at 1M; Sourced price text: Self-serve Pro $25/mo 1000 credits ($25/1000 calls; Sourced price text: enrichment sold enterprise from $15000/yr per vendor blog",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L37",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.025,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): 1 credit/call at $25/1000 calls; Pro-tier API access disputed in source (CONFLICT flag) | Sourced: Self-serve Pro $25/mo 1000 credits ($25/1000 calls; 1 credit/call for person/email endpoints)",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L37",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Smarter Outbound",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "SmartFinancial",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 10.0,
        "currency": "USD",
        "priceNote": "range 10–12 as sourced; low end used; multiple sourced prices 10–12; low end used | Sourced: High-risk bulk reported $10-12/lead / Data leads $25-45; live transfers billed per call / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L22",
        "sourceDate": "2026-10-19"
      }
    ]
  },
  {
    "vendor": "Snitcher",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Snov.io",
    "kind": "data",
    "sells": "Plan / subscription pricing; Verify email",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): reselling extracted information forbidden",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 1 credit per prospect/email found/verification, 0 for empty results (per API reference summary); Sourced price text: phones via separate tokens $0.02 each reported; Sourced price text: plans Starter $39/mo 1000 credits, Pro S $99 5000, Pro M $189 20000, Pro L $369 50000, Ultra $738 100000",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L18",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 0.039,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): 1 credit/verification at $39/1000 credits | Sourced: 1 credit per prospect/email found/verification; Starter $39/mo 1000 credits",
        "pricingModel": "per verification",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L18",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Snowflake Marketplace",
    "kind": "data",
    "sells": "Marketplace (fee structure only)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Marketplace (fee structure only)",
        "price": null,
        "currency": "USD",
        "priceNote": "Fee structure only (no purchasable unit price): Usage-based (per query and/or monthly fee) or flat-fee subscription 1-36 months, seller-set / not_found - Snowflake provider documentation states no Snowflake fee (checked 2026-11-09); payout via Str…",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L4",
        "sourceDate": "2026-11-09"
      }
    ]
  },
  {
    "vendor": "Social Bloom (SocialBloom)",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: CONFLICT kept: original sweep found no per-meeting price (own site + Clutch, 2026-11-28); US pass found own IT-services page: 100 per Qualified Booking + one-time setup fee (amount not_found) / Qualified meetings matching agreed ICP",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L26",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "SolarReviews",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 25.0,
        "currency": "USD",
        "priceNote": "range 25–300 as sourced; low end used | Sourced: not_found / $25-300/lead (sold to 1-4 companies; avg 2.3) / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L31",
        "sourceDate": "2026-11-13"
      }
    ]
  },
  {
    "vendor": "Solvari",
    "kind": "data",
    "sells": "Vendor credit; Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Vendor credit",
        "price": null,
        "currency": "EUR",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | multiple sourced prices 1–10; low end used | Sourced: ~EUR 1/credit (BE site) / 10-20 credits/lead (up to 40) = ~EUR 10-40/lead; plus EUR 49-249/mo package / Package EUR 49-249/mo | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L50",
        "sourceDate": "2026-10-01"
      },
      {
        "actionKey": "",
        "service": "Lead",
        "price": 10.0,
        "currency": "EUR",
        "priceNote": "FIX 2026-12-01 (AUD-211): low end of ~EUR 10-40/lead; BE-site rate may differ in NL | Sourced: 10-20 credits/lead (up to 40) = ~EUR 10-40/lead; plus EUR 49-249/mo package",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L50",
        "sourceDate": "2026-10-01"
      }
    ]
  },
  {
    "vendor": "Spade",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "StackSolutions.dev (Veristria)",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 100.0,
        "currency": "USD",
        "priceNote": "tier prices 100–399 as sourced; low end used | Sourced: 399 USD/mo per block of 4 booked meetings (approx 100 USD per meeting) + 200 USD setup per block; leads 199 USD/mo per block of 4 (approx 50 USD each) + 100 USD setup / Own site + Terms of Service published pricing, acce | Also sourced at 100 USD (global-supplier-sweep-20261128/parts/europe.csv L8, 2026-11-29)",
        "pricingModel": "per meeting",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L8",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "StarReach",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 400.0,
        "currency": "USD",
        "priceNote": "Sourced: 400 / USD per qualified meeting held + 750 USD one-time setup; optional upkeep 250 USD/mo - own site published pricing, accessed 2026-11-29 / Qualified meeting held",
        "pricingModel": "per unit",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L53",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Startupr",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 500.0,
        "currency": "USD",
        "priceNote": "range 500–750 as sourced; low end used | Sourced: 500-750 USD per meeting (reported range) / Clutch review-summary reported costs, accessed 2026-11-29 - NOT an own-site published rate card; own site publishes model only / Booked qualified meeting",
        "pricingModel": "per unit",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L9",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "StepStone DirectSearch",
    "kind": "data",
    "sells": "Per-user licence",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Per-user licence",
        "price": 5499.0,
        "currency": "EUR",
        "priceNote": "Sourced: EUR 5499/user/yr (360 days; up to 150 profile interactions/mo) / EUR 899/user for 30 days / Per-user licence | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per user",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L80",
        "sourceDate": "2024-12-01"
      }
    ]
  },
  {
    "vendor": "Store Leads",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Elite $450/mo all platforms; Sourced price text: Enterprise $950/mo higher API limits; Sourced price text: Flat subscription not per-call: API included from Pro $250/mo (unlimited searches; Sourced price text: Premium $75/mo (no export/API); Pro $250/mo (export+API); Elite $450/mo; Enterprise $950/mo / flat subscription / ecommerce store data (Shopify etc.); Sourced price text: any 2 platforms); Sourced price text: rate limit 3 req/sec per Datacircle",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L29",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "StoreCensus",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: $49-$149/mo credit plans / credits / ecommerce store data",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L42",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Sumble",
    "kind": "data",
    "sells": "Vendor credit; Plan / subscription pricing; Find mobile number",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "freeAllowance": "Free $0 500cr/mo",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Vendor credit",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | Sourced: Pro $99/user/mo 9900cr (~$0.01/cr)",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L50",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 1cr per org/person/job plus paid fields; Sourced price text: Free $0 500cr/mo; Sourced price text: email reveal 10cr; Sourced price text: phone reveal 80cr",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L50",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.8,
        "currency": "USD",
        "priceNote": "80 credits at $0.01/credit (Pro $99/user/mo = 9,900 credits) | Sourced: 1 credit per organization/person/job post; email reveal 10 credits; phone reveal 80 credits; Pro $99/user/mo = 9,900 credits (approx $0.01/credit -> org approx $0.01; email approx $0.10; phone approx $0.80); free 500 credits/mo | FIX 2026-12-01: parser had used the 1-credit org/search figure for a phone reveal",
        "pricingModel": "per mobile",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L30",
        "sourceDate": "2026-11-10"
      }
    ]
  },
  {
    "vendor": "Superhuman Prospecting",
    "kind": "outcome",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: calls only from 1998/mo; calling + email from 4995/mo / Cold-calling service (calls only, or calling + email)",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L111",
        "sourceDate": "2026-10-24"
      }
    ]
  },
  {
    "vendor": "SureConnect",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Surfe",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Swordfish",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "SyncGTM",
    "kind": "data",
    "sells": "Enrich person",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "enrich_person",
        "service": "Enrich person",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: From USD $49/mo, all enrichment providers on every plan (own site) / GTM platform: waterfall enrichment from 33+ lead sources plus intent signals for LATAM markets",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L6",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Tables.so",
    "kind": "data",
    "sells": "Find work email",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "freeAllowance": "free 100 credits",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Consumption published: 0.5 credits per company/contact record, 1 credit per email, 10 credits per mobile, 1 credit per AI enrichment/row; free 100 credits; Team/Enterprise prices not published (sales-led) / B2B prospecting platform: contac…",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L36",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Techmap / JobDataFeeds",
    "kind": "data",
    "sells": "Record",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.001,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000; multiple sourced prices 0.001–0.299; low end used | Sourced: API under $1 per 1,000 jobs; country feeds $9-$699/mo; archives $49-$5,999 one-time; via RapidAPI: Pro $29/mo 30,000 jobs, Ultra $99, Mega $299, overage $1-6 per 1,000 / subscription / per-1,000 / job postings data, coun",
        "pricingModel": "per records",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L20",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "TelTalk",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 1.0,
        "currency": "USD",
        "priceNote": "Sourced: 1 / USD for the first appointment / first qualified lead - limited-time offer only (own site via urlscan capture and GrowAxis 2026-11-25 check); ongoing per-appointment price not_found after own-site GoodFirms and Clutch",
        "pricingModel": "per unit",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L22",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "The Appointment Firm",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "The Companies API",
    "kind": "data",
    "sells": "Company; Record ($0.0019/record); Record ($1.75); Plan / subscription pricing",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): licence excludes resale/commercial use",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Company",
        "price": 0.0019,
        "currency": "USD",
        "priceNote": "Sourced: $0.0019 per company record (Startup $95/mo = 50,000 credits); Scaleup $295/250k; Enterprise $595/500k; 1 credit per company found, miss free / credits / company records (global)",
        "pricingModel": "per company",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L11",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Record ($0.0019/record)",
        "price": 0.0019,
        "currency": "USD",
        "priceNote": "Sourced: Startup $95/mo 50000 credits ($0.0019/record)",
        "pricingModel": "per record",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L32",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Record ($1.75)",
        "price": 0.0015,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000; multiple sourced prices 0.0015–0.0025; low end used | Sourced: extra credits $2.50/$1.75/$1.50 per 1000 by plan",
        "pricingModel": "per records",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L32",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 1 credit/company returned; Sourced price text: Enterprise $595/500000; Sourced price text: Scaleup $295/250000 ($0.00118); Sourced price text: ask/context 10 credits; Sourced price text: refresh=true +10 credits",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L32",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "The Demand Department",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "The Global Associates (TGA)",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 150.0,
        "currency": "USD",
        "priceNote": "range 150–600 as sourced; low end used | Sourced: 84-400+ per qualified lead; 150-600+ per appointment / USD — own-site pricing table accessed 2026-11-29 headed 'Typical Range' (retainer $2500-$15000+/mo shown alongside); treat as own-published range, not a fixed rate c | Also sourced at 150 USD (global-supplier-sweep-20261128/parts/asia.csv L7, 2026-11-29)",
        "pricingModel": "per appointment",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L16",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "The Lead Market (TLM Inside Sales)",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "The Lead Store (CloudOne)",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 150.0,
        "currency": "USD",
        "priceNote": "Sourced: not_found / Subprime $5-74; near-prime $75-149; prime $150+ per lead (bid/max-CPL model) / Wallet funding $10-10000; no subscription",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L65",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "The Leads Warehouse (TLW)",
    "kind": "outcome",
    "sells": "Pay-per-call (exclusive inbound call); Plan / subscription pricing; Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pay-per-call (exclusive inbound call)",
        "price": 100.0,
        "currency": "USD",
        "priceNote": "multiple sourced prices 100–105; low end used | Sourced: 105 / USD per addiction treatment inbound call - own article + own YouTube video description, checked 2026-11-29; minimum 25 calls/day, scaling to 100/day / Pay-per-call (exclusive inbound call)",
        "pricingModel": "per day",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L44",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 105 / USD per addiction treatment inbound call - own article + own YouTube video description, checked 2026-11-29; minimum 25 calls/day, scaling to 100/day / Pay-per-call (exclusive inbound call)",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-20261128/parts/video-communities.csv L5",
        "sourceDate": "2026-11-29"
      },
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 0.1,
        "currency": "USD",
        "priceNote": "range 0.1–10 as sourced; low end used | Sourced: Aged $0.10-10+/lead / Real-time $40-120; inbound calls $100-300+; appointments $200-400+ / not_found",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L33",
        "sourceDate": "2026-07-30"
      }
    ]
  },
  {
    "vendor": "The Org",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "The Swarm",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "TheirStack",
    "kind": "data",
    "sells": "Record; Plan / subscription pricing; Company",
    "resale": "Allowed-partial (paid data only) — licence-gap-closure.md (29 Nov 2026): reselling partially through own platform; free-plan data is evaluation-only",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Record",
        "price": 0.0011,
        "currency": "USD",
        "priceNote": "per-1,000 price divided by 1,000; multiple sourced prices 0.0011–0.03267; low end used | Sourced: API from $49/mo 1,500 credits; 1 credit = 1 job; 3 credits = company/tech/intent lookup; $32.67 per 1,000 jobs at entry down to $1.10 per 1,000 at 5M credits; full datasets quote-only / credits / job postings, technograp",
        "pricingModel": "per records",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L18",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: $155/50000; Sourced price text: $225/100000; Sourced price text: $45/5000; Sourced price text: $69/10000; Sourced price text: $85/20000; Sourced price text: 3 credits/company or tech stack; Sourced price text: API credits: 1 credit/job; Sourced price text: NEW prices Nov 2026: $19/mo 1500 credits",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L30",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Company",
        "price": 0.038,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): 3 credits/company at $19/1500 credits (Nov 2026 entry price, down from $49/mo) | Sourced: 3 credits/company or tech stack; NEW prices Nov 2026: $19/mo 1500 credits",
        "pricingModel": "per company",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L30",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Throxy",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Thumbtack",
    "kind": "data",
    "sells": "Contact",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Contact",
        "price": 10.0,
        "currency": "USD",
        "priceNote": "range 10–150 as sourced; low end used | Sourced: not_found / $10-150+/contact (2026 study median $27.17); published comparisons $5-20 / No membership; weekly budget cap | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per contact",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L37",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "TitanX",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Tomba",
    "kind": "data",
    "sells": "Find work email",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): no resell/redistribute API data",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.0089,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): per-1,000 price was divided twice (9e-06); source states $0.0089 per lookup | per-1,000 price divided by 1,000 | Sourced: $0.0089 per lookup ($8.90 per 1,000) / Email finder + verifier (name + domain/company, or LinkedIn URL); returns score, verification status, sources",
        "pricingModel": "per lookup",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L22",
        "sourceDate": "2026-11-22"
      }
    ]
  },
  {
    "vendor": "Trestle",
    "kind": "data",
    "sells": "identity / phone data; Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "identity / phone data",
        "price": 0.015,
        "currency": "USD",
        "priceNote": "Sourced: from $0.015 per query / per-query / identity / phone data",
        "pricingModel": "per query",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L44",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Decision Signals $0.10 per Nov 2026 summary; Sourced price text: Real Contact $0.03; Sourced price text: Reverse Phone/Reverse Address/Find Person/Caller ID $0.07 each; Sourced price text: Self-service PAYG per query: Phone Validation $0.015; Sourced price text: Smart CNAM $0.015; Sourced price text: add-ons litigator/email deliverability +$0.005",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L39",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Trigify.io",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "TrustATrader",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: not_found / Membership est. GBP 150-1200/yr; no per-lead price / 12 months paid up front",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L48",
        "sourceDate": "2026-11-05"
      }
    ]
  },
  {
    "vendor": "Trustoo",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: not_found / Reported EUR 5-40/request; monthly fee since 2025 / Monthly fee (amount not published) | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L51",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "TrustRadius",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Unlock Latam",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Upcell",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Upcision",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: qualified leads 130-500; booked appointments 75-1500 by seniority (SMB 75-300 / mid-market 300-600 / C-suite 600-1500+) / Qualified lead OR booked appointment (outsourced SDR)",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L73",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Upfluence",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "UpLead",
    "kind": "data",
    "sells": "Find work email",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.58,
        "currency": "USD",
        "priceNote": "1 credit returns email AND mobile together; Essentials $99/mo = 170 credits; annual billing $0.44/contact. Sourced: vendor_wholesale_pricing.csv L19",
        "pricingModel": "per result",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L19",
        "sourceDate": "2026-11-01"
      }
    ]
  },
  {
    "vendor": "Upriver",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "US Realtor List",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Whole US $1499 for 461719 agents (~$0.003/agent) / $39 for up to 249 agents (~$0.16/agent) / One-time per city/state from $39",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L76",
        "sourceDate": "2026-11-17"
      }
    ]
  },
  {
    "vendor": "USLeadList",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 0.15,
        "currency": "USD",
        "priceNote": "multiple sourced prices 0.15–1.3; low end used | Sourced: not_found / $1.30-1.80/lead standard; skip tracing $0.15/lead / Monthly county files",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L63",
        "sourceDate": "2026-11-06"
      }
    ]
  },
  {
    "vendor": "VA Horizon",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 200.0,
        "currency": "USD",
        "priceNote": "range 200–600 as sourced; low end used | Sourced: 200-600 per booked meeting by industry (SaaS 350-600) + 300 one-time setup / Booked meeting double-confirmed vs signed qualification criteria | source date month-only; day set to 01 by convention | Also sourced at 200 USD (promise-suppliers-20261128/suppliers.csv L46, 2026-08-01) | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per booked",
        "source": "us-market-pass-20261128/us_roster.csv L37",
        "sourceDate": "2026-08-01"
      }
    ]
  },
  {
    "vendor": "Vainu",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Vector",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Vector Growth (Vector Advisory)",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 15-30% one-time deals; 10-25% recurring (first-year revenue) / Closed deal - commission only on revenue its pipeline closes",
        "pricingModel": "not tracked",
        "source": "us-market-pass-20261128/us_roster.csv L40",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Vector GTM (vectorgtm.ai)",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "VerifiedOutbound",
    "kind": "data",
    "sells": "Pricing (details in note)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Pricing (details in note)",
        "price": 0.049,
        "currency": "USD",
        "priceNote": "Sourced: From $0.049 per verified contact, pay-as-you-go, no annual contract (own page) / Verified B2B decision-maker contacts for the Philippine market with live SMTP verification; CSV export",
        "pricingModel": "per verified",
        "source": "global-supplier-sweep-round2-20261129/regions.csv L21",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "VeriSure Leads",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Vermarco (Vertical Marketplace)",
    "kind": "data",
    "sells": "Marketplace (fee structure only)",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Marketplace (fee structure only)",
        "price": null,
        "currency": "USD",
        "priceNote": "Fee structure only (no purchasable unit price): Per-query pricing or full-listing purchase; payouts via Stripe Connect / 0% under $20; 5% on sales $20-$49999.99; 0.5% at $50000+ (floor $249, cap $4995)",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-C-marketplaces.csv L19",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Versium",
    "kind": "data",
    "sells": "Vendor credit (5000 match credits $0.05-$0.02); Vendor credit (yr 250000cr $0.02 down to $0.005); Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Vendor credit (5000 match credits $0.05-$0.02)",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | range 0.05–0.02 as sourced; low end used | Sourced: Credit Packages from $250/5000 match credits $0.05-$0.02/cr",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L62",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Vendor credit (yr 250000cr $0.02 down to $0.005)",
        "price": null,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210) (F4): $/credit rate, not a per-unit price. | Sourced: Annual from $5000/yr 250000cr $0.02 down to $0.005/cr",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L62",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: alt email 1cr; Sourced price text: e.g. email validation 0.5 match credits",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L62",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "ViB",
    "kind": "outcome",
    "sells": "Held qualified meeting",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "meeting",
        "service": "Held qualified meeting",
        "price": 1400.0,
        "currency": "USD",
        "priceNote": "Sourced: 1400 / USD per meeting from (varies with targeting) / Qualified meeting held | Also sourced at 1400 USD (us-market-pass-20261128/us_roster.csv L63, 2026-09-26)",
        "pricingModel": "per unit",
        "source": "promise-suppliers-20261128/suppliers.csv L60",
        "sourceDate": "2026-09-26"
      }
    ]
  },
  {
    "vendor": "Victoria AI (Version Seven)",
    "kind": "outcome",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "freeAllowance": "14-day free trial",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 999 / USD per month Agency plan (10 LinkedIn seats 20 mailboxes 6000 credits); single workspace 99 USD/mo; 14-day free trial / Booked meeting via AI SDR per client workspace (LinkedIn + email) - platform resold as a service NOT per-outcome…; Sourced price text: 999/mo Agency plan (10 LinkedIn seats, 20 mailboxes, 6000 credits); single workspace 99/mo / Booked meetings via AI SDR platform resold as a service (per-seat/credit subscription - no outcome unit); Sourced price text: Workspace $99/mo, Agency $999/mo, USD, no annual plan [https://docs.versionseven.ai/help/plans-and-",
        "pricingModel": "not tracked",
        "source": "promise-suppliers-20261128/suppliers.csv L62",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Vincenzo Viva Sales LLC Broker — Pakistan offshore sales proposal",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "VishMuKa TechWorks",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Wappalyzer",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: API credits only via plans: Business $450/mo incl 20000 API credits; Sourced price text: Enterprise $850+/mo 200000+; Sourced price text: Pro $250/mo (5,000 lookups); Business $450/mo; Enterprise $850+/mo; plan API credits expire 60 days / subscription with lookup credits / technographics; Sourced price text: live recursive 5 credits/URL; Sourced price text: standard lookup 1 credit/URL",
        "pricingModel": "not tracked",
        "source": "data-sources-exhaustive-20261128/cluster-B-longtail-vendors.csv L9",
        "sourceDate": "2026-10-01"
      }
    ]
  },
  {
    "vendor": "Warmbound",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Warmly",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "freeAllowance": "Free 250cr/mo",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Autopilot $30000/yr; Sourced price text: Chat $20000/yr; Sourced price text: Enterprise custom 2500+cr; Sourced price text: Growth $199 1000cr; Sourced price text: Platform: Deanonymization from $10000/yr; Sourced price text: Pro $499 2500cr; Sourced price text: Separate API/MCP plans: Free 250cr/mo; Sourced price text: Starter $99/mo 500cr",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L65",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Weekday",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Werkspot",
    "kind": "data",
    "sells": "Lead",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Lead",
        "price": 3.0,
        "currency": "EUR",
        "priceNote": "range 3–96 as sourced; low end used | Sourced: not_found / EUR 3-96/lead ex VAT by job type / Pay on receiving customer details | source date month-only; day set to 01 by convention | Date note: source date month-only; day set to 01 by convention",
        "pricingModel": "per lead",
        "source": "data-sources-exhaustive-20261128/cluster-D-vertical-marketplaces.csv L49",
        "sourceDate": "2026-10-01"
      }
    ]
  },
  {
    "vendor": "Wingspan Global Solutions (WGS India)",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Wiza",
    "kind": "data",
    "sells": "Plan / subscription pricing; Find mobile number; Find work email",
    "resale": "Banned (standard/free) — licence-gap-closure.md (29 Nov 2026): no sell/licence/distribute results to third parties",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: credits valid 12 months per API docs (help centre conflict: does not expire)",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L21",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_mobile",
        "service": "Find mobile number",
        "price": 0.125,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): phone 5 credits at $0.025/credit = $0.125 stated in same cell — $0.025 is the $/credit rate, not the per-mobile price | Sourced: API credits sold separately at $0.025/credit (min 2000 credits = $50, up to 200000 = $5000): email reveal 2 credits ($0.05) if valid email found, phone 5 ($0.125), profile only 1, company enrichment 2, company search 0.5",
        "pricingModel": "per mobile",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L21",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.05,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-210): email reveal 2 credits ($0.05) stated in the API-credits cell — $0.025 is the $/credit rate, not the per-email price | Sourced: API credits sold separately at $0.025/credit (min 2000 credits = $50, up to 200000 = $5000): email reveal 2 credits ($0.05) if valid email found, phone 5 ($0.125), profile only 1, company enrichment 2, company search 0.5",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L21",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "YouLead",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "ZalesMachine",
    "kind": "outcome",
    "sells": "Booked discovery call",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "call",
        "service": "Booked discovery call",
        "price": 50.0,
        "currency": "USD",
        "priceNote": "Sourced: 50 / USD per booked meeting ON TOP of monthly plan: US Lite USD 3,500/mo or US Full USD 4,500/mo (LATAM plans USD 2,200 / 3,000/mo); per-meeting fee published on own pricing page checked 2026-11-29 / Booked qualified mee",
        "pricingModel": "per unit",
        "source": "global-supplier-sweep-20261128/new_suppliers.csv L21",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "Zeal Media Solutions",
    "kind": "outcome",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "Zeliq",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  },
  {
    "vendor": "ZenRows",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Build $19/mo 45000cr (~$0.42/1Kcr); Sourced price text: Credits: Free 5000/mo; Sourced price text: Growth $199 1.2M; Sourced price text: JS render 5cr; Sourced price text: Launch $69 250K; Sourced price text: basic request 1cr; Sourced price text: both 25cr; Sourced price text: premium proxy 10cr",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L55",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "ZeroBounce",
    "kind": "data",
    "sells": "Verify email; Plan / subscription pricing; Find work email",
    "resale": "Banned (standard) — licence-gap-closure.md (29 Nov 2026): no licence/sell/resell to any third party",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "verify_email",
        "service": "Verify email",
        "price": 0.0195,
        "currency": "USD",
        "priceNote": "Sourced: PAYG $39/2000 credits ($0.0195/validation)",
        "pricingModel": "per validation",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L23",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: 1 credit/validation or AI scoring; Sourced price text: Email Finder 20 credits/successful query; Sourced price text: PAYG $39/2000 credits ($0.0195/validation); Sourced price text: ZeroBounce ONE from $99/mo 10000 credits",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L23",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "find_email",
        "service": "Find work email",
        "price": 0.198,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): Email Finder 20 credits/query at $0.0099/credit ($99/10000) | Sourced: Email Finder 20 credits/successful query; ZeroBounce ONE from $99/mo 10000 credits",
        "pricingModel": "per email",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L23",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "Zintlr",
    "kind": "data",
    "sells": "Plan / subscription pricing",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: Growth $89/mo billed half-yearly (3 seats, 600 phone + 600 email credits); Pro $69/mo billed annually (5 seats, 1,200 + 1,200 credits) / B2B data platform (120M+ individual, 35M+ company records claimed), email + phone credits",
        "pricingModel": "not tracked",
        "source": "global-supplier-sweep-round2-20261129/channels.csv L32",
        "sourceDate": "2026-11-29"
      }
    ]
  },
  {
    "vendor": "ZoomInfo",
    "kind": "data",
    "sells": "Find people; Plan / subscription pricing; Vendor credit; Enrich company",
    "resale": "Not confirmed — no resale verdict in licence-gap-closure.md (29 Nov 2026)",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "find_people",
        "service": "Find people",
        "price": 0.25,
        "currency": "USD",
        "priceNote": "5 AI credits at $0.05 each (low end of 5-15 per call as sourced) | Sourced: AI credits $0.05 each (research ~5-15 per call) | FIX 2026-12-01: parser had used the 5-credit count as a $5 price",
        "pricingModel": "per call",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L12",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Plan / subscription pricing",
        "price": null,
        "currency": "USD",
        "priceNote": "Sourced price text: data credit $0.38 at $1000 tier (5000 credits $1900 list, 70% first-purchase promo noted); Sourced price text: enrich company/contact 1 data credit per new record (free re-enrich 12 months under Records Under Management); Sourced price text: top-ups from $20",
        "pricingModel": "not tracked",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L12",
        "sourceDate": "2026-11-28"
      },
      {
        "actionKey": "",
        "service": "Vendor credit",
        "price": 4.0,
        "currency": "USD",
        "priceNote": "Sourced: 4.00 / ~5000 bulk credits bundled in $14995/yr Professional; fully loaded cost per exported contact $4-$6 / contact_export / annual contract from $14995/yr with 3-seat minimum | AUD-211 (c): $4 is the low end of the fully-loaded per-exported-contact cost ($4-$6), not a $/credit rate; kept as a cost reference, not routable",
        "pricingModel": "per credits",
        "source": "data-middleman-margin-20261128/vendor_wholesale_pricing.csv L8",
        "sourceDate": "2026-11-17"
      },
      {
        "actionKey": "enrich_company",
        "service": "Enrich company",
        "price": 0.38,
        "currency": "USD",
        "priceNote": "FIX 2026-12-01 (AUD-211): enrich 1 data credit per new record at $0.38/credit ($1000 tier); regen multiplied by 12 credits | Sourced: enrich company/contact 1 data credit per new record; data credit $0.38 at $1000 tier",
        "pricingModel": "per company",
        "source": "api-mcp-sweep-20261128/api_mcp_sweep.csv L12",
        "sourceDate": "2026-11-28"
      }
    ]
  },
  {
    "vendor": "ZoomInfo Lite",
    "kind": "data",
    "sells": "No sourced public price",
    "resale": "Banned — licence-gap-closure.md (29 Nov 2026): no commercial sale of data incorporating Licensed Materials",
    "pipelineStatus": "researched",
    "notes": "Bulk-imported 1 Dec 2026 from vendor-price-sweep-20261201.md (normalized per-unit extraction, parse_sweep.py rules R1-R15). Terms and connection fields are not tracked for sweep vendors.",
    "prices": [
      {
        "actionKey": "",
        "service": "No sourced public price",
        "price": null,
        "currency": "USD",
        "priceNote": "No sourced public price found in the research base (vendor-price-sweep-20261201.md §6, 1 Dec 2026)",
        "pricingModel": "not tracked",
        "source": "vendor-price-sweep-20261201.md §6",
        "sourceDate": "2026-12-01"
      }
    ]
  }
];
