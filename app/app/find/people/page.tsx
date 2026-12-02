import FindForm from "@/components/app/FindForm";

export default async function FindPeoplePage({ searchParams }: { searchParams: Promise<{ table?: string }> }) {
  const { table } = await searchParams;
  return <FindForm kind="people" rerunTableId={table} />;
}
