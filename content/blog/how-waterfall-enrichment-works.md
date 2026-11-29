---
title: How waterfall enrichment works
date: 2026-11-29
excerpt: One column, many suppliers in sequence, stop at the first hit. Why waterfalls find more emails than any single provider — and why you should only pay for the hit.
image: https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=1600&q=80
---

Ask one data provider for a person's work email and you will get an answer maybe half the time. Ask three providers in sequence and the picture changes: the first provider's misses are exactly where the second and third providers are strong — different databases, different coverage by country and company size.

That sequence is a **waterfall**:

1. **Check the cache first.** If this exact lookup was bought before, serve it again at the cached price instead of paying a provider twice.
2. **Ask provider one.** On Quarry, the find-email waterfall starts with Icypeas. If it returns an email, the waterfall stops.
3. **Fall through on a miss.** Only if provider one finds nothing does the next provider get asked. Each step is only paid when it is actually used.
4. **Verify before you trust it.** A found email can still be dead. A separate verification step (1 credit on Quarry, via MillionVerifier) checks deliverability, so "found" and "safe to send" stay two different facts.

Two rules make waterfalls economical rather than wasteful:

- **Stop at the first hit.** You never pay every provider for the same row — only the ones that were actually tried, and the charge lands on the result, not on the attempts.
- **No result, no charge.** A row nobody can resolve costs nothing. That is what makes it safe to run a waterfall over a whole table instead of hand-picking rows.

On Quarry the waterfall order is not hardcoded — it lives in an admin-editable configuration, so when a cheaper or better provider appears, the order changes without a code release. The customer never sees any of this: they add one column, press run, and watch each cell resolve to *found*, *verified*, *not found*, or *CACHE* — always as a colour plus words, never colour alone.
