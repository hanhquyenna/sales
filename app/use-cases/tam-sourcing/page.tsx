import { PageShell, FeatureCards } from "@/components/site/PageShell";

export default function TamSourcingPage() {
  return (
    <PageShell
      eyebrow="Use case"
      title="TAM sourcing for recruitment agencies"
      intro="Quarry's first shelf: UK permanent-placement recruitment agencies (5–49 staff) sourcing hiring managers at engineering and construction employers in the North West and West Midlands."
      image="https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1600&q=80"
    >
      <FeatureCards cards={[
        ["Start from the employer list", "Find Companies with industry, size and location filters builds the employer universe in one table — 1 credit per row."],
        ["Find the hiring manager", "Find People plus the email waterfall puts a named contact with a verified work email on every row that has one."],
        ["Upgrade to a conversation", "Select the best rows and order a booked discovery call (22,500 credits) or a held meeting (39,900 credits). Booked is not held — the charge is only final when the meeting happens, and a no-show means a free re-book or your credits back."],
      ]} />
    </PageShell>
  );
}
