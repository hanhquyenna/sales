import { PageShell, FeatureCards } from "@/components/site/PageShell";

export default function FindCompaniesPage() {
  return (
    <PageShell
      eyebrow="Product"
      title="Find companies that fit"
      intro="Pick the filters — where a company is, how big it is, what it does — and see matching companies right away. Save the ones you like as a table and find the people who work there next."
      image="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1600&q=80"
    >
      <FeatureCards cards={[
        ["Filters anyone can use", "Location, company size, industry and more — set them with simple forms, no code and no training."],
        ["See matches as you type", "The preview updates while you set your filters, so you know the list is right before you save it."],
        ["Straight into a table", "One click turns your search into a table, ready for email addresses, phone numbers or booked calls."],
      ]} />
    </PageShell>
  );
}
