import { PageShell, FeatureCards } from "@/components/site/PageShell";

export default function TamSourcingPage() {
  return (
    <PageShell
      eyebrow="Use case"
      title="Find everyone in your market"
      intro="For UK recruitment agencies (5–49 staff) that place people in permanent jobs: find the hiring managers at engineering and construction companies in the North West and West Midlands."
      image="https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1600&q=80"
    >
      <FeatureCards cards={[
        ["Start from the employer list", "Search companies by industry, size and place to build your full list of employers in one table - 0.1 credits per row."],
        ["Find the hiring manager", "Find People, then let us check source after source for the email - that puts a named person with a checked work email on every row that has one."],
        ["Turn a row into a conversation", "Pick the best rows and order a booked discovery call (2,250 credits) or a held meeting (3,990 credits). Booked is not held - you only pay for good when the meeting actually happens, and if the person does not show up you get a free new booking or your credits back."],
      ]} />
    </PageShell>
  );
}
