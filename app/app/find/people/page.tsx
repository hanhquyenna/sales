import FindForm from "@/components/app/FindForm";

export default async function FindPeoplePage({ searchParams }: { searchParams: Promise<{ table?: string; fromTable?: string; fromStore?: string; toStore?: string }> }) {
  const { table, fromTable, fromStore, toStore } = await searchParams;
  return <FindForm kind="people" rerunTableId={table} fromTableId={fromTable} fromStore={fromStore === "1"} toStore={toStore === "1"} />;
}
