import { PageShell, FeatureCards } from "@/components/site/PageShell";

export default function WaterfallPage() {
  return (
    <PageShell
      eyebrow="Product"
      title="Waterfall enrichment"
      intro="One column, and we check several sources one by one until one has it. We stop at the first result, charge only for what we find, and give you saved results again at the lower price."
      image="https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=1600&q=80"
    >
      <FeatureCards cards={[
        ["Saved results first", "A result bought once is saved, so next time you get the saved copy for 0.5 credits instead of 1 - and it is tagged CACHE in the table so you can see it."],
        ["Stop at the first hit", "To find an email we check saved results first, then Icypeas, then Findymail. Sources after a hit are never asked, so you never pay twice for the same row."],
        ["No result, no charge", "If no source has it, the row is marked Not found and your balance does not move. Running a whole table is safe."],
        ["We can change the order", "The order we check sources in is a setting, not fixed in code. When a better or cheaper source appears, the order can change the same day."],
        ["Checked separately", "Found is not the same as safe to send. Checking an email is its own 0.1-credit step, so each label in the table means exactly one thing."],
        ["Statuses in words", "Every cell pairs its colour with text - Found, Verified, Not found, CACHE - so anyone can read a table, not just the person who ran it."],
      ]} />
    </PageShell>
  );
}
