import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import TableView, { type RowData } from "@/components/app/TableView";

export const dynamic = "force-dynamic";

export default async function TablePage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const { id } = await params;
  const table = await prisma.dataTable.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
    include: {
      rows: { orderBy: { position: "asc" } },
      columns: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!table) notFound();
  const rows: RowData[] = table.rows.map((r) => ({ id: r.id, position: r.position, data: JSON.parse(r.data) }));
  let columnState: unknown = {};
  try { columnState = JSON.parse(table.columnState || "{}"); } catch { columnState = {}; }
  // HubSpot-imported tables carry their sync link in the filters JSON;
  // surface just what the table view needs to offer "Sync to HubSpot".
  let hubspot: { listName: string; lastSyncAt: string | null; lastSyncUpdated: number | null } | undefined;
  try {
    const f = JSON.parse(table.filters || "{}");
    if (f.importedFrom === "hubspot") {
      hubspot = {
        listName: String(f.hubspotListName ?? ""),
        lastSyncAt: f.hubspotLastSyncAt ? String(f.hubspotLastSyncAt) : null,
        lastSyncUpdated: typeof f.hubspotLastSyncUpdated === "number" ? f.hubspotLastSyncUpdated : null,
      };
    }
  } catch { /* no filters - not a HubSpot table */ }
  return (
    <TableView
      table={{ id: table.id, name: table.name, sourceType: table.sourceType, sandboxOf: table.sandboxOf, hubspot }}
      initialRows={rows}
      initialColumns={table.columns.map((c) => ({ id: c.id, actionKey: c.actionKey, label: c.label }))}
      initialColumnState={columnState}
    />
  );
}
