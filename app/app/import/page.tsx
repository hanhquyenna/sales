import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import ImportData from "@/components/app/ImportData";

export const dynamic = "force-dynamic";

// The workspace's tables are loaded server-side so the Quarry-table tab
// lists the real import targets immediately - the previous client-only
// fetch rendered "No tables yet" until (and unless) it resolved.
export default async function ImportPage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const tables = await prisma.dataTable.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { updatedAt: "desc" },
    select: { id: true, name: true, sourceType: true, _count: { select: { rows: true } } },
  });
  const hubspotCount = await prisma.connection.count({
    where: { workspaceId: ctx.workspace.id, provider: "hubspot" },
  });
  return <ImportData initialTables={tables} hubspotConnected={hubspotCount > 0} />;
}
