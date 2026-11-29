import { PageShell, FeatureCards } from "@/components/site/PageShell";

export default function AboutPage() {
  return (
    <PageShell
      eyebrow="Company"
      title="Every source. One table."
      intro="Quarry exists because buying B2B data meant juggling five subscriptions, three credit systems and a spreadsheet — and still ending up unsure what one finished lead actually cost."
      image="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80"
    >
      <FeatureCards cards={[
        ["Aggregate, don't resell files", "Quarry never buys data inventory. Each run buys live from supplier APIs at wholesale per-call prices and charges a marked-up per-result price. Nothing sits in a warehouse going stale."],
        ["The outcome is the product", "The same credit balance that buys a 1-credit search also buys a held meeting. Leads, calls and meetings are one product ladder, not three vendors."],
        ["Honest by default", "Demo data is labelled demo. Unset prices say chưa chốt instead of inventing a number. Statuses move only on verified supplier reports."],
      ]} />
    </PageShell>
  );
}
