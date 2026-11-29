import { PageShell, FeatureCards } from "@/components/site/PageShell";

export default function FindPeoplePage() {
  return (
    <PageShell
      eyebrow="Product"
      title="Find the right people"
      intro="Search by job title, seniority, location and company. You get real people who match - ready to check for an email address, a phone number, or to turn into a booked call."
      image="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1600&q=80"
    >
      <FeatureCards cards={[
        ["Search by the job, not keywords", "Pick from real job levels - owner, director, manager and more - so the list matches who actually decides."],
        ["Only pay for what you get", "Finding a person's email costs credits only when we find it. Empty rows are free."],
        ["From list to meeting", "Any row can become a booked discovery call or a held meeting, paid from the same balance."],
      ]} />
    </PageShell>
  );
}
