import { PageShell, FeatureCards } from "@/components/site/PageShell";

export default function AudiencesPage() {
  return (
    <PageShell
      eyebrow="Product"
      title="Audiences"
      intro="Your saved lists of people and companies. Build a list once with the same simple forms as Find, keep it as a table, and fill in details or turn rows into calls and meetings whenever you need."
      image="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1600&q=80"
    >
      <FeatureCards cards={[
        ["Saved lists of people", "Filter by job title, job level (Board member → Manager), country and languages. See how many people match before you spend a credit."],
        ["Saved lists of companies", "Filter by industry, country, company size, company type, yearly revenue, year founded and location type — the full company form."],
        ["Always a table", "A saved list is a table: add columns that fill in emails, check emails, download a CSV file, or turn selected people into calls and meetings."],
      ]} />
    </PageShell>
  );
}
