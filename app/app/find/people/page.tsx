import FindForm from "@/components/app/FindForm";

export default async function FindPeoplePage({ searchParams }: { searchParams: Promise<{ table?: string; fromTable?: string }> }) {
  const { table, fromTable } = await searchParams;
  return <FindForm kind="people" rerunTableId={table} fromTableId={fromTable} />;
}
