import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { getBalance } from "@/lib/credits";
import { COLUMN_RUN_TYPES } from "@/lib/vendors";
import UsageClient, { type JobRow, type LedgerRow } from "@/components/app/UsageClient";

export const dynamic = "force-dynamic";

// Settings > Usage - Clay parity: 9 tabs over the real credit ledger and
// job history. Products Quarry does not have show Clay's empty state.
// AUD-292: this is the ONE Usage home. /app/usage and
// /app/settings/credit-usage both redirect here.
export default async function UsagePage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const wsId = ctx.workspace.id;

  const [balance, ledger, jobs, tables, columns] = await Promise.all([
    getBalance(wsId),
    prisma.creditLedger.findMany({
      where: { workspaceId: wsId },
      orderBy: { createdAt: "desc" },
      take: 1000,
    }),
    // AUD-172: Workbooks "Runs" counts column runs ONLY. Upgrade orders
    // create a Job with the table's tableId and vendor "Supplier (manual
    // fulfilment)", and were counted as a run (inflating Runs, active days
    // and the vendor filter) on this tab too.
    prisma.job.findMany({
      where: { workspaceId: wsId, type: { in: [...COLUMN_RUN_TYPES] } },
      orderBy: { createdAt: "desc" },
      take: 1000,
    }),
    prisma.dataTable.findMany({ where: { workspaceId: wsId }, select: { id: true, name: true } }),
    prisma.tableColumn.findMany({
      where: { table: { workspaceId: wsId } },
      select: { id: true, label: true, actionKey: true },
    }),
  ]);

  const tableName = new Map(tables.map((t) => [t.id, t.name]));
  const columnById = new Map(columns.map((c) => [c.id, c]));

  const ledgerRows: LedgerRow[] = ledger.map((l) => ({
    id: l.id,
    createdAt: l.createdAt.toISOString(),
    amount: l.amount,
    balanceAfter: l.balanceAfter,
    reason: l.reason,
  }));
  const jobRows: JobRow[] = jobs.map((j) => {
    let tableId = "";
    let columnId = "";
    try {
      const payload = JSON.parse(j.payload) as { tableId?: string; columnId?: string };
      tableId = payload.tableId ?? "";
      columnId = payload.columnId ?? "";
    } catch { /* legacy payloads without table references group under their type */ }
    const column = columnById.get(columnId);
    return {
      id: j.id,
      createdAt: j.createdAt.toISOString(),
      tableId: tableId || j.type,
      tableName: tableName.get(tableId) ?? "Other activity",
      columnName: column?.label ?? j.type,
      actionKey: column?.actionKey ?? null,
      vendor: j.vendor ?? null,
    };
  });

  return (
    <UsageClient
      balance={balance}
      ledger={ledgerRows}
      jobs={jobRows}
      workbooks={tables}
      ownerName={ctx.user.name || ctx.user.email}
    />
  );
}
