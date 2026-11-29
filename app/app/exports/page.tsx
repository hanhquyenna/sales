import { prisma } from "@/lib/prisma";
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
      <h1 className="text-2xl font-bold">Exports</h1>
      <p className="mt-1 text-sm text-ink-soft">Download any table as CSV. Exports download immediately in this build.</p>
      <div className="mt-5"><ExportsClient tables={data} /></div>
    </div>
  );
}
