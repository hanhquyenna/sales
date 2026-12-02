import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { createJob, finishJob } from "@/lib/vendors";
import { selectFindRows } from "@/lib/demo";
import { resolveTableKind, tableKindForFind } from "@/lib/table-kind";
import { mergeStoredSetup, withSetupLimits } from "@/lib/find-setup";
import { autoRunNewRows } from "@/lib/auto-run";

// AUD-317 (land-24): Find re-run "Replace existing results in table" —
// Clay's second Apply choice: delete all results already in the table,
// then import only the ones matching the latest search filters. One
// transaction: the old rows go, the new selection lands at positions
// 0..n-1, and the table's stored setup becomes the latest filters (the
// HubSpot sync STATE is dropped with the rows it described; the sync
// list association stays). Enrichment COLUMN definitions are not result
// rows and are kept, as Clay keeps them; their per-row results lived in
// the deleted rows and go with them.
//
// Charging rule: exactly what a fresh save of the same results charges.
// Saving search results is FREE (SP-07, owner decision 1 Dec 2026), so
// Replace charges 0 — and rows it deletes can never be charged for:
// they were saved free, and no ledger entry is written here at all.
//
// A re-run that matches nothing is refused (no_rows) and the table is
// left untouched — a Replace must never wipe a table to empty
// (AUD-243's rule for destructive saves).
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { kind, tableId, filters, limit, perCompany } = await req.json().catch(() => ({}));
  const wsId = ctx.workspace.id;
  const findKind = kind === "people" ? "people" : "companies";
  const target = await prisma.dataTable.findFirst({
    where: { id: String(tableId || ""), workspaceId: wsId },
    include: { rows: { orderBy: { position: "asc" } } },
  });
  if (!target) return NextResponse.json({ error: "table_not_found" }, { status: 404 });
  // Same-kind backstop, same rule as append (AUD-258).
  const existingRecords = target.rows.map((r) => {
    try {
      return JSON.parse(r.data) as Record<string, any>;
    } catch {
      return {};
    }
  });
  const entityKind = tableKindForFind(findKind);
  const tableKind = resolveTableKind(target.sourceType, existingRecords);
  if (tableKind !== "unknown" && tableKind !== entityKind) {
    const noun = entityKind === "person" ? "people" : "companies";
    const tableNoun = tableKind === "person" ? "people" : "companies";
    return NextResponse.json({ error: "wrong_kind", message: `That table holds ${tableNoun}, not ${noun}. Save ${noun} to a ${noun} table, or save to a new table.` }, { status: 400 });
  }
  const rows = selectFindRows(findKind, (filters || {}) as Record<string, string | string[] | undefined>, { limit, perCompany });
  if (rows.length === 0) {
    return NextResponse.json({ error: "no_rows", message: "No rows match these filters." }, { status: 400 });
  }
  const jobId = await createJob({ workspaceId: wsId, type: findKind === "people" ? "find_people" : "find_company", payload: { filters, replaceTableId: target.id } });
  const newStored = JSON.stringify(
    mergeStoredSetup(target.filters, withSetupLimits((filters || {}) as Record<string, unknown>, limit, perCompany), { dropSyncState: true }),
  );
  const replaced = target.rows.length;
  await prisma.$transaction(async (tx) => {
    await tx.tableRow.deleteMany({ where: { tableId: target.id } });
    await tx.tableRow.createMany({
      data: rows.map((r, i) => ({ tableId: target.id, position: i, data: JSON.stringify(r) })),
    });
    await tx.dataTable.update({ where: { id: target.id }, data: { filters: newStored } });
    await tx.workspace.update({ where: { id: wsId }, data: { searchUsed: { increment: rows.length } } });
  });
  await finishJob(jobId, { status: "done", vendor: "Icypeas", costUsd: findKind === "people" ? 0.0007 * rows.length : 0.0004 * rows.length });
  // LAND-32: the replacement rows are new records — in an Automatic
  // table their action columns run now (Clay's Auto-run), at the
  // manual prices. The replace itself stays free (SP-07); only the
  // column runs charge, and the summary rides the response.
  const newRows = await prisma.tableRow.findMany({
    where: { tableId: target.id },
    select: { id: true },
  });
  const autoRun = await autoRunNewRows(wsId, target.id, newRows.map((r) => r.id)).catch((e) => {
    console.error("auto-run after find replace failed", e);
    return null;
  });
  return NextResponse.json({ tableId: target.id, tableName: target.name, replaced, rows: rows.length, charged: 0, jobId, autoRun });
}
