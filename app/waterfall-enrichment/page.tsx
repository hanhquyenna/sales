import { PageShell, FeatureCards } from "@/components/site/PageShell";

export default function WaterfallPage() {
  return (
    <PageShell
      eyebrow="Product"
      title="Waterfall enrichment"
      intro="One column, every supplier in sequence. The waterfall stops at the first result, charges only for what it finds, and serves repeats from cache at the cached price."
      image="https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=1600&q=80"
    >
      <FeatureCards cards={[
        ["Cache first", "A lookup bought once is served from cache next time for 5 credits instead of 10 — and tagged CACHE in the table so you can see it."],
        ["Stop at the first hit", "Find-email runs cache → Icypeas → Findymail. Providers after a hit are never called, so you never pay twice for the same row."],
        ["No result, no charge", "If every supplier misses, the row is marked Not found and your balance does not move. Running a whole table is safe."],
        ["Order is configurable", "The waterfall order lives in admin configuration, not code. When a better or cheaper supplier appears, the order changes the same day."],
        ["Verified separately", "Found is not the same as safe to send. Verification is its own 1-credit step, so each status in the grid means exactly one thing."],
        ["Statuses in words", "Every cell pairs its colour with text — Found, Verified, Not found, CACHE — so a table can be read by anyone, not just the person who ran it."],
      ]} />
    </PageShell>
  );
}
