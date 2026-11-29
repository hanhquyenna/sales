import { PageShell, FeatureCards } from "@/components/site/PageShell";

export default function AboutPage() {
  return (
    <PageShell
      eyebrow="Company"
      title="Every source. One table."
      intro="Quarry exists because buying business data meant juggling five subscriptions, three credit systems and a spreadsheet - and still not knowing what one finished lead really cost."
      image="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80"
    >
      <FeatureCards cards={[
        ["We bring sources together - we do not resell files", "Quarry never buys data to keep in stock. Each run buys live from source APIs at low per-call prices and charges a higher price per result. Nothing sits in storage going out of date."],
        ["The result is the product", "The same balance that buys a 0.1-credit search also buys a held meeting. Lists, calls and meetings are one set of products, not three different sellers."],
        ["Honest by default", "Sample data is clearly marked as sample data. Every price on this site is a real, decided price. A status only changes when a supplier confirms it."],
      ]} />
    </PageShell>
  );
}
