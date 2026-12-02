import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import TableView, { type RowData } from "@/components/app/TableView";
import { isFindSetup, parseTableFilters } from "@/lib/find-setup";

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
  // LAND-33 (AUD-333): saved views ({ active, list }) — null when the
  // table has never saved one; the client seeds its Default view then.
  let savedViews: unknown = null;
  try { savedViews = table.views ? JSON.parse(table.views) : null; } catch { savedViews = null; }
  // HubSpot sync state lives in the table's filters JSON (AUD-276:
  // every table can sync back, not just imported ones). Surface the
  // import origin (for the tooltip) and the last-sync record (for the
  // live "Last synced" line), plus whether the workspace has a HubSpot
  // connection at all — the table view shows the sync button when it
  // does, and a "Connect HubSpot to sync" door when it does not.
  let hubspot: { listName: string; lastSyncAt: string | null; lastSyncUpdated: number | null; lastSyncCreated: number | null } | undefined;
  try {
    const f = JSON.parse(table.filters || "{}");
    if (f.importedFrom === "hubspot" || f.hubspotLastSyncAt) {
      hubspot = {
        listName: f.importedFrom === "hubspot" ? String(f.hubspotListName ?? "") : "",
        lastSyncAt: f.hubspotLastSyncAt ? String(f.hubspotLastSyncAt) : null,
        lastSyncUpdated: typeof f.hubspotLastSyncUpdated === "number" ? f.hubspotLastSyncUpdated : null,
        lastSyncCreated: typeof f.hubspotLastSyncCreated === "number" ? f.hubspotLastSyncCreated : null,
      };
    }
  } catch { /* no filters - no sync state yet */ }
  const hubspotConnected = (await prisma.connection.count({
    where: { workspaceId: ctx.workspace.id, provider: "hubspot" },
  })) > 0;
  // AUD-317: a table created from a Find keeps its setup — the table
  // view offers "Find setup" (reopen + re-run with Add/Replace) when the
  // table came from a find of its own kind and still carries the stored
  // find record. Store/import/demo tables have no setup to reopen.
  const findKind: "people" | "companies" | null =
    (table.sourceType === "people" || table.sourceType === "companies") && isFindSetup(parseTableFilters(table.filters))
      ? table.sourceType
      : null;
  return (
    <TableView
      table={{ id: table.id, name: table.name, sourceType: table.sourceType, sandboxOf: table.sandboxOf, hubspot, hubspotConnected, findKind, runMode: table.runMode, keepExistingResults: table.keepExistingResults }}
      initialRows={rows}
      initialColumns={table.columns.map((c) => ({ id: c.id, actionKey: c.actionKey, label: c.label, config: c.config }))}
      initialColumnState={columnState}
      initialViews={savedViews}
    />
  );
}
