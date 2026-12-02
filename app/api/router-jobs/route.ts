import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "../../../lib/auth";
import { getBalance } from "../../../lib/credits";
import { ACTIONS, type ActionKey } from "../../../lib/pricing";
import { createRoutedJobFromTable } from "../../../lib/router/jobs";
import { startAiWriteJob } from "../../../lib/router/ai-write-runner";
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
  const { tableId, columnId, rowIds, sample, force } = await req.json().catch(() => ({}));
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
    // LAND-52: force (the column menu's "Force run all rows") — the
    // claim withholds the cache snapshot so every row runs fresh.
    force: force === true,
  });
  // AUD-271: Write with AI jobs run platform-side (Vertex AI via the
  // Cloud Run identity) — kick the internal runner now; the client
  // polls this route's GET for progress. Every other action waits for
  // the external worker as before.
  if (column.actionKey === "ai_write") {
    void startAiWriteJob(jobId).catch(() => undefined);
  }
  return NextResponse.json({ jobId, rows: rowCount });
}

// GET /api/router-jobs?tableId=... — this workspace's routed jobs.
// GET /api/router-jobs?jobId=... — LAND-52: one job with its rows
// (parsed results + per-row charges), so a finished data-action run
// can state its real found / invalid / charged totals and a
// single-cell run can read its own cell's result.
export async function GET(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const jobId = url.searchParams.get("jobId");
  if (jobId) {
    const job = await prisma.routerJob.findFirst({ where: { id: jobId, workspaceId: ctx.workspace.id } });
    if (!job) return NextResponse.json({ error: "job not found" }, { status: 404 });
    const rows = await prisma.routerJobRow.findMany({ where: { jobId: job.id }, orderBy: { position: "asc" } });
    const charged = Math.round(rows.reduce((s, r) => s + (r.customerCharge ?? 0), 0) * 100) / 100;
    return NextResponse.json({
      job: { ...job, charged },
      rows: rows.map((r) => {
        let result: unknown = null;
        try { result = r.result ? JSON.parse(r.result) : null; } catch { result = null; }
        return { rowKey: r.rowKey, status: r.status, result, customerCharge: r.customerCharge ?? 0 };
      }),
    });
  }
  const tableId = url.searchParams.get("tableId");
  const jobs = await prisma.routerJob.findMany({
    where: { workspaceId: ctx.workspace.id, ...(tableId ? { tableId } : {}) },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  // AUD-271: the exact amount each job charged the customer (sum of its
  // rows' charges), so the run toast can state the real total.
  const charged = jobs.length
    ? await prisma.routerJobRow.groupBy({
        by: ["jobId"],
        where: { jobId: { in: jobs.map((j) => j.id) } },
        _sum: { customerCharge: true },
      })
    : [];
  const chargedByJob = new Map(charged.map((c) => [c.jobId, c._sum.customerCharge ?? 0]));
  // LAND-52: rows that have COMPLETED (any terminal row status), so a
  // polling client can show true progress — foundRows alone never
  // moves for not-found rows.
  const completed = jobs.length
    ? await prisma.routerJobRow.groupBy({
        by: ["jobId"],
        where: { jobId: { in: jobs.map((j) => j.id) }, status: { not: "pending" } },
        _count: { _all: true },
      })
    : [];
  const completedByJob = new Map(completed.map((c) => [c.jobId, c._count._all]));
  return NextResponse.json({
    jobs: jobs.map((j) => ({ ...j, charged: Math.round((chargedByJob.get(j.id) ?? 0) * 100) / 100, completed: completedByJob.get(j.id) ?? 0 })),
  });
}
