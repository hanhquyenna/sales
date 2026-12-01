import StoreView from "@/components/app/StoreView";

export const dynamic = "force-dynamic";

// AUD-287 Slice 2: People IS the saved store — the page renders the
// store view (StoreRecord), not the old table list. Segments is dead;
// tables live in Home/workbooks.
export default function PeoplePage() {
  return <StoreView kind="person" />;
}
