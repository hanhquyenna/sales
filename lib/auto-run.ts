import { prisma } from "@/lib/prisma";
import { ACTIONS, type ActionKey } from "@/lib/pricing";
import { getBalance } from "@/lib/credits";
import { parseAiWriteConfig } from "@/lib/ai-write";
import { parseHttpApiConfig } from "@/lib/http-api-config";
import { executeCellRun } from "@/lib/run-cell";
import { createRoutedJobFromTable } from "@/lib/router/jobs";
import { startAiWriteJob } from "@/lib/router/ai-write-runner";
import type { DataTable, TableColumn, TableRow } from "@prisma/client";

// LAND-32 — Auto-run (owner correction 2 Dec 2026: the governing rule
// is MATCH CLAY; Clay has a working Automatic mode). Clay's surface,
// from the live traces (clay-hubspot-trace-20261201.md Step 10,
// clay-find-people-save-walk-20261201.md Step 7): a per-table toggle —
// "Automatically run cells in this table when their dependencies
// change or when new records are added" — plus "Keep existing
// results": "Only errored, empty, or new cells will run."
//
// What fires here, and only here:
//  1. autoRunNewRows — records were added to an existing Automatic
//     table (row add, Find append/replace, store send). Every action
//     column runs on the new rows; their cells are new, so Keep
//     existing results does not filter them.
//  2. autoRunNewColumn — an action column was added to an Automatic
//     table that already has rows. Its cells are new; they run.
//  3. autoRunColumnConfigChange — a Write with AI column that already
//     has results got a new config (its dependencies changed). The
//     re-run's scope is Keep existing results: on = only errored,
//     empty or new cells; off = every cell.
// Every run goes through the SAME door as the manual run: ai_write
// and (LAND-52, AUD-387) every data action run as RouterJobs the
// worker executes — so prices, cache rules, ledger entries and Usage
// totals are the manual ones to the cent. Only http_api still runs
// in-process (platform-side by design, free). Sandbox copies never
// auto-run (their runs are free tests by design), and a table in
// Manual mode is never touched: each entry point re-reads the table
// and no-ops unless runMode is "automatic".
export type AutoRunSummary = {
  ran: number; // cells/jobs the auto-run set in motion
  charged: number; // credits charged synchronously (routed jobs charge on completion — see queued)
  queued?: boolean; // true when routed jobs were created: their charges land as results complete
  stopped?: "insufficient_credits";
};

const round2 = (n: number) => Math.round(n * 100) / 100;

// The grid's own "needs a run" rule (TableView cellNeedsRun): no
// result yet, or the last run found nothing, or it failed. This is
// exactly Clay's "errored, empty, or new" for our cell states.
function cellNeedsRun(data: Record<string, any>, columnId: string): boolean {
  const v = data[`col_${columnId}`];
  return !v || v.status === "not_found" || v.status === "failed";
}

async function automaticTable(wsId: string, tableId: string): Promise<DataTable | null> {
  const table = await prisma.dataTable.findFirst({ where: { id: tableId, workspaceId: wsId } });
  if (!table || table.runMode !== "automatic" || table.sandboxOf) return null;
  return table;
}

async function runColumnsOnRows(
  wsId: string,
  table: DataTable,
  columns: TableColumn[],
  rows: TableRow[],
  onlyNeedsRun: boolean,
): Promise<AutoRunSummary> {
  let ran = 0;
  let charged = 0;
  let queued = false;
  for (const column of columns) {
    const def = ACTIONS[column.actionKey as ActionKey];
    if (!def || !def.sellable) continue;
    // LAND-45: an HTTP API column with no endpoint URL cannot call
    // anything — the manual path sends the user to the setup first,
    // so auto-run skips it silently (the ai_write brief rule below).
    if (column.actionKey === "http_api" && !parseHttpApiConfig(column.config).url.trim()) continue;
    if (column.actionKey === "ai_write") {
      // Same door as the column's Run button: a RouterJob the platform
      // AI runner executes. A column with no brief cannot write — the
      // manual path refuses it too, so auto-run skips it silently.
      if (!parseAiWriteConfig(column.config).brief.trim()) continue;
      const targets = rows.filter(
        (r) => !onlyNeedsRun || cellNeedsRun(JSON.parse(r.data) as Record<string, any>, column.id),
      );
      if (targets.length === 0) continue;
      const jobId = await createRoutedJobFromTable({
        workspaceId: wsId,
        tableId: table.id,
        columnId: column.id,
        rowIds: targets.map((r) => r.id),
      });
      void startAiWriteJob(jobId).catch(() => undefined);
      ran += targets.length;
      continue;
    }
    if (column.actionKey === "http_api") {
      // Platform-side by design (the endpoint is the user's own) and
      // free — the one action that still runs in-process.
      for (const stub of rows) {
        // Re-read the row per cell: a previous column's run in this
        // same sweep wrote its result into the row, and executeCellRun
        // writes the whole data object back — a stale snapshot would
        // erase it.
        const row = await prisma.tableRow.findFirst({ where: { id: stub.id, tableId: table.id } });
        if (!row) continue;
        if (onlyNeedsRun && !cellNeedsRun(JSON.parse(row.data) as Record<string, any>, column.id)) continue;
        const out = await executeCellRun({ wsId, table, column, row, autoRun: true });
        if (!out.ok) {
          if (out.status === 402) return { ran, charged, ...(queued ? { queued } : {}), stopped: "insufficient_credits" };
          continue;
        }
        ran += 1;
        charged = round2(charged + out.charged);
      }
      continue;
    }
    // LAND-52 (AUD-387): data actions run as ONE RouterJob per column
    // — the same door as the column's Run button. The job charges per
    // delivered row when the worker completes it; the summary can
    // only say the cells are queued. The worst-case pre-check is the
    // router-jobs route's own rule, applied before anything queues:
    // a balance that cannot cover the full-price worst case stops
    // the sweep instead of queueing a run that would part-charge.
    const targets = rows.filter(
      (r) => !onlyNeedsRun || cellNeedsRun(JSON.parse(r.data) as Record<string, any>, column.id),
    );
    if (targets.length === 0) continue;
    const worstCase = Math.round(targets.length * def.credits * 100) / 100;
    if ((await getBalance(wsId)) < worstCase) {
      return { ran, charged, ...(queued ? { queued } : {}), stopped: "insufficient_credits" };
    }
    await createRoutedJobFromTable({
      workspaceId: wsId,
      tableId: table.id,
      columnId: column.id,
      rowIds: targets.map((r) => r.id),
    });
    ran += targets.length;
    queued = true;
  }
  return { ran, charged, ...(queued ? { queued } : {}) };
}

export async function autoRunNewRows(
  wsId: string,
  tableId: string,
  rowIds: string[],
): Promise<AutoRunSummary | null> {
  if (rowIds.length === 0) return null;
  const table = await automaticTable(wsId, tableId);
  if (!table) return null;
  const columns = await prisma.tableColumn.findMany({
    where: { tableId },
    orderBy: { createdAt: "asc" },
  });
  if (columns.length === 0) return null;
  const rows = await prisma.tableRow.findMany({ where: { tableId, id: { in: rowIds } } });
  if (rows.length === 0) return null;
  return runColumnsOnRows(wsId, table, columns, rows, false);
}

export async function autoRunNewColumn(
  wsId: string,
  tableId: string,
  columnId: string,
): Promise<AutoRunSummary | null> {
  const table = await automaticTable(wsId, tableId);
  if (!table) return null;
  const column = await prisma.tableColumn.findFirst({ where: { id: columnId, tableId } });
  if (!column) return null;
  const rows = await prisma.tableRow.findMany({
    where: { tableId },
    orderBy: { position: "asc" },
  });
  if (rows.length === 0) return null;
  return runColumnsOnRows(wsId, table, [column], rows, false);
}

export async function autoRunColumnConfigChange(
  wsId: string,
  tableId: string,
  columnId: string,
): Promise<AutoRunSummary | null> {
  const table = await automaticTable(wsId, tableId);
  if (!table) return null;
  const column = await prisma.tableColumn.findFirst({ where: { id: columnId, tableId } });
  if (!column) return null;
  const rows = await prisma.tableRow.findMany({
    where: { tableId },
    orderBy: { position: "asc" },
  });
  // A re-run needs something to re-run: a column that has never
  // produced a result is configured, not re-configured — its first
  // run still belongs to the user (or to the next new row).
  const hasResults = rows.some(
    (r) => (JSON.parse(r.data) as Record<string, any>)[`col_${column.id}`] !== undefined,
  );
  if (!hasResults) return null;
  return runColumnsOnRows(wsId, table, [column], rows, table.keepExistingResults);
}
