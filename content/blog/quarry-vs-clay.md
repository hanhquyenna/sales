---
title: Quarry vs Clay: one credit balance vs actions + data credits
date: 2026-11-29
excerpt: Clay splits its bill into actions and data credits and charges per seat. Quarry runs everything - searches, emails, even held meetings - from a single credit balance, priced per result.
image: https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1600&q=80
---

Clay is the tool Quarry's design is based on, so this comparison uses Clay's own published numbers and the numbers shown inside Clay itself, captured in November 2026. Facts first, opinions after.

## What Clay charges (as of Nov 2026)

- **Launch plan: $185/month** on monthly billing. In Clay's own plan selector, that price is composed of two parts - an actions tier and a data-credits tier (roughly $60 + $125 in the selector we captured).
- Launch includes **2,500 data credits/month** and **15,000 actions/month**.
- Clay therefore runs **two meters at once**: *actions* (rows processed, automations run) and *data credits* (what data providers charge Clay, passed through per provider - e.g. a work-email source-by-source check step can cost 0.2–0.5 credits per row depending on the provider).
- Annual billing takes about 10% off.

That model is powerful, but it means a user has to forecast two different consumables, per seat, before they know what a finished table will cost.

## What Quarry charges

- **One credit balance.** 1 credit = $0.01. Everything draws from the same wallet: a company or people search is **1 credit per row**, finding a work email is **10 credits**, verifying an email is **1 credit**, filling in one person's details is **50 credits**.
- **Outcomes are credits too.** A booked discovery call is **22,500 credits** ($225) and a held qualified meeting is **39,900 credits** ($399) - ordered from the same table, paid from the same balance.
- **No charge on no result.** If a source-by-source check finds nothing, the row is not charged. If a result comes from cache, it costs the cached price (5 credits) and is tagged CACHE.
- **Every movement is in a ledger.** Each deduction carries its reason, so the wallet always explains itself.

Quarry's per-action prices above are the real prices. Packages are priced per result: a 25-pack of leads is £99-£149 in the UK or $129-$189 in the US, a booked discovery call is £175 (UK) / $225 (US), and a held qualified meeting is £325 (UK) / $399 (US).

## The real difference: aggregation

Clay is a tool you operate: you bring provider keys, build source-by-source checks, and pay per seat. Quarry aggregates the suppliers behind one front - data vendors for lookups, and outcome suppliers for calls and meetings - and sells the *result* at one marked-up price per result. You never pick a provider, never paste an API key, and never reconcile two meters.

If you already run Clay well, Clay is excellent. If you want the finished row - or the held meeting - at a known price, that is what Quarry is for.
