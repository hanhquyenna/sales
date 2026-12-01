import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "../../../lib/auth";
import { getBalance } from "../../../lib/credits";
import { ACTIONS, type ActionKey } from "../../../lib/pricing";
import { createRoutedJobFromTable } from "../../../lib/router/jobs";
import { prisma } from "../../../lib/prisma";

// POST /api/router-jobs { tableId, columnId, rowIds?, sample? } —
// enqueue a routed job from a table run. The headless worker claims it,
// runs the router engine and posts results back; rows land in the
// table's action column as they complete. Creation pre-checks the
// customer's balance against the full-price worst case (the router
// itself charges per delivered row only).
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { tableId, columnId, rowIds, sample } = await req.json().catch(() => ({}));
  if (!tableId || !columnId) return NextResponse.json({ error: "tableId and columnId required" }, { status: 400 });
  const column = await prisma.tableColumn.findFirst({ where: { id: columnId, tableId } });
  if (!column) return NextResponse.json({ error: "column not found" }, { status: 404 });
  const def = ACTIONS[column.actionKey as ActionKey];
  if (!def) return NextResponse.json({ error: "unknown action" }, { status: 400 });
  if (!def.sellable) return NextResponse.json({ error: "action_not_sellable" }, { status: 400 });

  const rowCount = await prisma.tableRow.count({
    where: { tableId, ...(Array.isArray(rowIds) && rowIds.length ? { id: { in: rowIds } } : {}) },
  });
  if (rowCount === 0) return NextResponse.json({ error: "no rows" }, { status: 400 });
  const isSample = sample === true;
  if (!isSample) {
    const balance = await getBalance(ctx.workspace.id);
    const worstCase = Math.round(rowCount * def.credits * 100) / 100;
    if (balance < worstCase) {
      return NextResponse.json({ error: "insufficient_credits", balance, required: worstCase }, { status: 402 });
    }
  }
  const jobId = await createRoutedJobFromTable({
    workspaceId: ctx.workspace.id,
    tableId,
    columnId,
    rowIds: Array.isArray(rowIds) ? rowIds : undefined,
    isSample,
  });
  return NextResponse.json({ jobId, rows: rowCount });
}

// GET /api/router-jobs?tableId=... — this workspace's routed jobs.
export async function GET(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const tableId = url.searchParams.get("tableId");
  const jobs = await prisma.routerJob.findMany({
    where: { workspaceId: ctx.workspace.id, ...(tableId ? { tableId } : {}) },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({ jobs });
}
