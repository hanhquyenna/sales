import { PageShell, FeatureCards } from "@/components/site/PageShell";

export default function AudiencesPage() {
  return (
    <PageShell
      eyebrow="Product"
      title="Audiences"
      intro="Saved segments of people and companies. Build them once with the same filter forms as Find, keep them as tables, and enrich or upgrade them whenever you need."
      image="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1600&q=80"
    >
      <FeatureCards cards={[
        ["People segments", "Filter by job title, seniority (Board member → Manager), country and languages. Preview the match count before a single credit moves."],
        ["Company segments", "Filter by industry, country, company size, company type, annual revenue, year founded and location type — the full company form."],
        ["Always a table", "A segment is a table: add waterfall columns, verify emails, export CSV, or upgrade selected people to calls and meetings."],
      ]} />
    </PageShell>
  );
}
