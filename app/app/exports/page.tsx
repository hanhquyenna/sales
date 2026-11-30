import { prisma } from "@/lib/prisma";
import AppPageHeader from "@/components/ui/AppPageHeader";
import { getCurrentWorkspace } from "@/lib/auth";
import ExportsClient, { type ExportTable } from "@/components/app/ExportsClient";

export const dynamic = "force-dynamic";

export default async function ExportsPage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const tables = await prisma.dataTable.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { updatedAt: "desc" },
    include: { rows: { orderBy: { position: "asc" } }, columns: { orderBy: { createdAt: "asc" } } },
  });
  const data: ExportTable[] = tables.map((t) => ({
    id: t.id, name: t.name, sourceType: t.sourceType,
    rows: t.rows.map((r) => JSON.parse(r.data)),
    columns: t.columns.map((c) => ({ id: c.id, label: c.label })),
  }));
  return (
    <div>
      <AppPageHeader title="Exports" sub="Download any table as CSV. Exports download immediately." />
      <div className="mt-5"><ExportsClient tables={data} /></div>
    </div>
  );
}
