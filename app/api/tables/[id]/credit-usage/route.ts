import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { ACTIONS, type ActionKey } from "@/lib/pricing";

// AUD-189: row menu → Credit usage. Credits used by runs on this table,
// computed from the table's done column-run jobs at the decided per-action
// prices (lib/pricing). Cached runs are charged the cached price, not the
// list price — the workspace ledger (Usage) is the exact record; this
// dialog says so. Table-creation charges (Find at 0.1 credits/row) are
// recorded in the workspace ledger without a table link and are not
// included here. Upgrade orders on the table deduct 0 credits (billed
// separately) and are listed for completeness.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const table = await prisma.dataTable.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
  if (!table) return NextResponse.json({ error: "not found" }, { status: 404 });

  const jobs = await prisma.job.findMany({
    where: { workspaceId: ctx.workspace.id, status: "done" },
    orderBy: { createdAt: "desc" },
    take: 1000,
  });
  const byAction = new Map<string, { count: number; credits: number }>();
  for (const j of jobs) {
    let tableId = "";
    try {
      tableId = (JSON.parse(j.payload) as { tableId?: string }).tableId ?? "";
    } catch { /* legacy payloads without table references are skipped */ }
    if (tableId !== id) continue;
    const action = ACTIONS[j.type as ActionKey];
    if (!action) continue;
    const cur = byAction.get(j.type) ?? { count: 0, credits: 0 };
    cur.count += 1;
    cur.credits += action.credits;
    byAction.set(j.type, cur);
  }
  const runs = [...byAction.entries()].map(([type, v]) => ({
    type,
    label: ACTIONS[type as ActionKey].label,
    count: v.count,
    creditsPerRun: ACTIONS[type as ActionKey].credits,
    credits: Math.round(v.credits * 10) / 10,
  }));
  const orders = await prisma.upgradeOrder.findMany({
    where: { workspaceId: ctx.workspace.id, tableId: id },
    orderBy: { createdAt: "desc" },
  });
  const totalCredits = Math.round(runs.reduce((s, r) => s + r.credits, 0) * 10) / 10;
  return NextResponse.json({
    table: { id: table.id, name: table.name },
    runs,
    totalCredits,
    orders: orders.map((o) => ({ id: o.id, type: o.type, personName: o.personName, companyName: o.companyName, credits: o.credits, createdAt: o.createdAt.toISOString() })),
  });
}
