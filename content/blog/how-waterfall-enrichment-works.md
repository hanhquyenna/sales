---
title: How checking source after source works
date: 2026-11-29
excerpt: One column, many sources in sequence, stop at the first hit. Why source-by-source checks find more emails than any single provider - and why you should only pay for the hit.
image: https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=1600&q=80
---

Ask one source for a person's work email and you will get an answer maybe half the time. Ask three sources, one after another, and the picture changes: where the first source finds nothing is often exactly where the second and third are strong - they hold different records, and each covers different countries and company sizes.

That sequence is a **source-by-source check**:

1. **Check the cache first.** If this exact lookup was bought before, serve it again at the cached price instead of paying for the same lookup twice.
2. **Ask the first source.** On Quarry, the find-email check starts with the first email finder in the sequence. If it returns an email, the check stops.
3. **Fall through on a miss.** Only if the first source finds nothing does the next one get asked.
4. **Verify before you trust it.** A found email can still be dead. A separate verification step (0.1 credits on Quarry) checks deliverability, so "found" and "safe to send" stay two different facts.

Two rules make source-by-source checks economical rather than wasteful:

- **Stop at the first hit.** You never pay for attempts - the charge lands on the result, not on the tries.
- **No result, no charge.** A row nobody can resolve costs nothing. That is what makes it safe to run a source-by-source check over a whole table instead of hand-picking rows.

On Quarry the sequence is reviewed as sources improve, so coverage keeps getting better without you changing anything. You never see any of this: they add one column, press run, and watch each cell resolve to *found*, *verified*, *not found*, or *CACHE* - always as a colour plus words, never colour alone.
