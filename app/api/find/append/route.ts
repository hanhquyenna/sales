import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { applyCredits } from "@/lib/credits";
import { createJob, finishJob } from "@/lib/vendors";
import { computeAppendPlan } from "@/lib/find-append";

// AUD-218: Find "Save to existing table" — appends the current find's
// preview rows to a table the workspace already has, instead of creating
// a new one. Clay's People Continue offers this alongside "Save to new
// table"; ours shares the same destination menu for both kinds.
// Dedupe reuses the decided import rule (lib/dedupe.ts): a row is a
// duplicate when it matches a row already in the DESTINATION table on
// email, on LinkedIn URL, or on domain + name. Duplicates are skipped and
// never charged; only appended rows are charged, at the decided per-row
// find price (0.1 credits/row), like a new-table create.
// AUD-266 SP-06: what is appended and what it costs is decided by
// computeAppendPlan (lib/find-append.ts) — the same function the
// pre-charge preview endpoint reports — so the confirm dialog and the
// charge can never disagree.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { kind, tableId, filters } = await req.json().catch(() => ({}));
  const wsId = ctx.workspace.id;
  const plan = await computeAppendPlan(
    wsId,
    kind === "people" ? "people" : "companies",
    String(tableId || ""),
    (filters || {}) as Record<string, string | string[] | undefined>,
  );
  if (!plan.ok) {
    if (plan.error === "no_rows") {
      return NextResponse.json({ error: "no_rows", message: "No rows match these filters." }, { status: 400 });
    }
    return NextResponse.json({ error: "table_not_found" }, { status: 404 });
  }
  const { kept, skipped, charged, tableId: targetId, tableName } = plan;
  // Every preview row is already in the table: nothing to insert, nothing
  // to charge — a re-append is a no-op, not a second charge.
  if (kept.length === 0) {
    return NextResponse.json({ tableId: targetId, tableName, added: 0, skipped, charged: 0 });
  }
  if (plan.balance < charged) {
    return NextResponse.json({ error: "insufficient_credits", balance: plan.balance }, { status: 402 });
  }

  const target = await prisma.dataTable.findFirst({
    where: { id: targetId, workspaceId: wsId },
    include: { rows: { orderBy: { position: "asc" } } },
  });
  if (!target) return NextResponse.json({ error: "table_not_found" }, { status: 404 });
  const jobId = await createJob({ workspaceId: wsId, type: kind === "people" ? "find_people" : "find_company", payload: { filters, appendToTableId: target.id } });
  const maxPos = target.rows.length > 0 ? Math.max(...target.rows.map((r) => r.position)) : -1;
  await prisma.$transaction(async (tx) => {
    await tx.tableRow.createMany({
      data: kept.map((r, i) => ({ tableId: target.id, position: maxPos + 1 + i, data: JSON.stringify(r) })),
    });
    await tx.workspace.update({ where: { id: wsId }, data: { searchUsed: { increment: kept.length } } });
    await applyCredits(tx, wsId, -charged, `${kind === "people" ? "Find people" : "Find company"} - ${kept.length} rows`);
  });
  await finishJob(jobId, { status: "done", vendor: "Icypeas", costUsd: kind === "people" ? 0.0007 * kept.length : 0.0004 * kept.length });
  return NextResponse.json({ tableId: target.id, tableName: target.name, added: kept.length, skipped, charged, jobId });
}
