import FindForm, { type FindVariant } from "@/components/app/FindForm";

const VARIANTS: FindVariant[] = ["standard", "jobs", "local", "lookalikes"];

export default async function FindCompaniesPage({ searchParams }: { searchParams: Promise<{ variant?: string; table?: string }> }) {
  const { variant, table } = await searchParams;
  const v = VARIANTS.includes(variant as FindVariant) ? (variant as FindVariant) : "standard";
  return <FindForm kind="companies" variant={v} rerunTableId={table} />;
}
