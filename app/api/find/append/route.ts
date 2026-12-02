import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { createJob, finishJob } from "@/lib/vendors";
import { computeAppendPlan } from "@/lib/find-append";
import { mergeStoredSetup, withSetupLimits } from "@/lib/find-setup";
import { autoRunNewRows } from "@/lib/auto-run";

// AUD-218: Find "Save to existing table" — appends the current find's
// preview rows to a table the workspace already has, instead of creating
// a new one. Clay's People Continue offers this alongside "Save to new
// table"; ours shares the same destination menu for both kinds.
// Dedupe reuses the decided import rule (lib/dedupe.ts): a row is a
// duplicate when it matches a row already in the DESTINATION table on
// email, on LinkedIn URL, or on domain + name. Duplicates are skipped and
// never charged.
// AUD-266 SP-06: what is appended and what it costs is decided by
// computeAppendPlan (lib/find-append.ts) — the same function the
// pre-charge preview endpoint reports — so the confirm dialog and the
// charge can never disagree.
// SP-07 (owner decision, 1 Dec 2026): saving search results is FREE —
// the old 0.1 credit/row save charge is gone: no balance check, no
// ledger entry, charged: 0 in every response.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { kind, tableId, filters, limit, perCompany, rerun } = await req.json().catch(() => ({}));
  const wsId = ctx.workspace.id;
  // AUD-317: a re-run of a table's own setup (rerun: true) selects with
  // the setup's result limits and writes the (possibly edited) setup
  // back onto the table afterwards. A plain AUD-218 append from a fresh
  // find behaves exactly as before and never touches the destination
  // table's stored setup.
  const isRerun = rerun === true;
  const plan = await computeAppendPlan(
    wsId,
    kind === "people" ? "people" : "companies",
    String(tableId || ""),
    (filters || {}) as Record<string, string | string[] | undefined>,
    isRerun ? { limit, perCompany } : undefined,
  );
  if (!plan.ok) {
    if (plan.error === "no_rows") {
      return NextResponse.json({ error: "no_rows", message: "No rows match these filters." }, { status: 400 });
    }
    if (plan.error === "wrong_kind") {
      // AUD-258: same-kind tables only — the picker filters, this is the
      // backstop. Plain words: the table holds the other kind of records.
      const noun = plan.findKind === "person" ? "people" : "companies";
      const tableNoun = plan.tableKind === "person" ? "people" : "companies";
      return NextResponse.json({ error: "wrong_kind", message: `That table holds ${tableNoun}, not ${noun}. Save ${noun} to a ${noun} table, or save to a new table.` }, { status: 400 });
    }
    return NextResponse.json({ error: "table_not_found" }, { status: 404 });
  }
  const { kept, skipped, tableId: targetId, tableName } = plan;
  const storedSetup = async (existingRaw: string) =>
    JSON.stringify(mergeStoredSetup(existingRaw, withSetupLimits((filters || {}) as Record<string, unknown>, limit, perCompany), { dropSyncState: false }));
  // Every preview row is already in the table: nothing to insert, nothing
  // to charge — a re-append is a no-op, not a second charge. A re-run
  // still records the latest setup on the table.
  if (kept.length === 0) {
    if (isRerun) {
      const t = await prisma.dataTable.findFirst({ where: { id: targetId, workspaceId: wsId }, select: { filters: true } });
      if (t) await prisma.dataTable.update({ where: { id: targetId }, data: { filters: await storedSetup(t.filters) } });
    }
    return NextResponse.json({ tableId: targetId, tableName, added: 0, skipped, charged: 0 });
  }
  const target = await prisma.dataTable.findFirst({
    where: { id: targetId, workspaceId: wsId },
    include: { rows: { orderBy: { position: "asc" } } },
  });
  if (!target) return NextResponse.json({ error: "table_not_found" }, { status: 404 });
  const jobId = await createJob({ workspaceId: wsId, type: kind === "people" ? "find_people" : "find_company", payload: { filters, appendToTableId: target.id } });
  const maxPos = target.rows.length > 0 ? Math.max(...target.rows.map((r) => r.position)) : -1;
  const newStored = isRerun ? await storedSetup(target.filters) : null;
  await prisma.$transaction(async (tx) => {
    await tx.tableRow.createMany({
      data: kept.map((r, i) => ({ tableId: target.id, position: maxPos + 1 + i, data: JSON.stringify(r) })),
    });
    if (newStored) await tx.dataTable.update({ where: { id: target.id }, data: { filters: newStored } });
    await tx.workspace.update({ where: { id: wsId }, data: { searchUsed: { increment: kept.length } } });
  });
  await finishJob(jobId, { status: "done", vendor: "Icypeas", costUsd: kind === "people" ? 0.0007 * kept.length : 0.0004 * kept.length });
  // LAND-32: appended records are new records — in an Automatic table
  // their action columns run now (Clay's Auto-run), at the manual
  // prices. The save itself stays free (SP-07); only the column runs
  // charge, and the summary rides the response so the client can say
  // exactly what ran and what it cost.
  const newRows = await prisma.tableRow.findMany({
    where: { tableId: target.id, position: { gt: maxPos } },
    select: { id: true },
  });
  const autoRun = await autoRunNewRows(wsId, target.id, newRows.map((r) => r.id)).catch((e) => {
    console.error("auto-run after find append failed", e);
    return null;
  });
  return NextResponse.json({ tableId: target.id, tableName: target.name, added: kept.length, skipped, charged: 0, jobId, autoRun });
}
