import { PageShell, FeatureCards } from "@/components/site/PageShell";

export default function TablesPage() {
  return (
    <PageShell
      eyebrow="Product"
      title="One simple table for every list"
      intro="Every list you build or buy lands in the same table. Add a column, pick what you want to find — an email address, a phone number, a booked call — and the results fill in row by row, with the price shown before anything runs."
      image="https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=1600&q=80"
    >
      <FeatureCards cards={[
        ["Prices up front", "Every column shows its price per row before you run it. Nothing is charged for a row that comes back empty."],
        ["Results you can read", "Each cell says what happened in plain words — Found, Not found, Running — next to the value itself. No guessing from colours."],
        ["One balance", "Searches, email lookups and booked meetings all pay from the same credit balance. One wallet, one bill."],
        ["Start from anything", "Start from a search, upload a CSV file, or copy rows from a table you already have."],
      ]} />
    </PageShell>
  );
}
