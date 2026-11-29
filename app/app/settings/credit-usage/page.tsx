import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { getBalance } from "@/lib/credits";
import { PLANS, type PlanKey } from "@/lib/pricing";
import UsageClient, { type JobRow, type LedgerRow } from "@/components/app/UsageClient";

export const dynamic = "force-dynamic";

// Settings > Usage - Clay parity: 9 tabs over the real credit ledger and
// job history. Products Quarry does not have show Clay's empty state.
export default async function CreditUsagePage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const wsId = ctx.workspace.id;
  const sub = ctx.workspace.subscription;
  const planName = (sub?.planName ?? "Free") as PlanKey;
  const plan = PLANS[planName] ?? PLANS.Free;

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [balance, ledger, jobs, jobsThisMonth, tables, columns] = await Promise.all([
    getBalance(wsId),
    prisma.creditLedger.findMany({
      where: { workspaceId: wsId },
      orderBy: { createdAt: "desc" },
      take: 1000,
    }),
    prisma.job.findMany({
      where: { workspaceId: wsId },
      orderBy: { createdAt: "desc" },
      take: 1000,
    }),
    // Charged actions this month (AUD-096): a job only counts when it
    // completed with a billable result - status "done" after the AUD-093
    // lifecycle fix (no-result/refused runs are "failed"), and never for
    // sandbox runs (never charged). Counting every job row inflated Used
    // and made this panel contradict the ledger balance on the same screen.
    prisma.job.findMany({
      where: { workspaceId: wsId, createdAt: { gte: monthStart }, status: "done" },
      select: { payload: true },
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

  const chargedActionsThisMonth = jobsThisMonth.filter((j) => {
    try { return (JSON.parse(j.payload) as { sandbox?: boolean }).sandbox !== true; }
    catch { return true; }
  }).length;

  return (
    <UsageClient
      balance={balance}
      ledger={ledgerRows}
      jobs={jobRows}
      workbooks={tables}
      ownerName={ctx.user.name || ctx.user.email}
      planName={planName}
      monthlyActions={plan.monthlyActions}
      actionsUsed={chargedActionsThisMonth}
    />
  );
}
