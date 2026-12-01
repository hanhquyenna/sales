import StoreView from "@/components/app/StoreView";

export const dynamic = "force-dynamic";

// AUD-287 Slice 2: Companies IS the saved store — the page renders the
// store view (StoreRecord), not the old table list. Segments is dead;
// tables live in Home/workbooks.
export default function CompaniesPage() {
  return <StoreView kind="company" />;
}
