import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { applyCredits, getBalance, rowEntityName, runReasonSuffix } from "@/lib/credits";
import { ACTIONS, type ActionKey } from "@/lib/pricing";
import { isDeliveredResult, isReportReasonKey, resultChargeCredits } from "@/lib/report-shared";
import { resultFingerprint } from "@/lib/result-report";
import { lookupCacheKey } from "@/lib/lookup-cache-key";

// LAND-49 (AUD-372): the customer Report action on a delivered result
// — the decided rule (owner, 2 Dec 2026), deliberately stricter than
// Clay's Leave Feedback, which publishes no consequence at all
// (clay-bad-data-handling-20261201.md Q4 + DESIGN INPUTS). A report:
//   1. marks the cell's result as reported (visible on the cell),
//   2. credits back exactly what that result cost — once per result
//      instance (the ResultReport unique fingerprint is the guard; a
//      result that cost 0 records the report with a 0 refund),
//   3. writes the internal vendor quality record (ResultReport carries
//      the supplier + actionKey; the supplier is never named anywhere
//      in the customer-facing flow — providers stay hidden),
//   4. withdraws the result from the LookupCache, so the next run of
//      the same identity goes fresh instead of re-serving (and
//      re-charging for) data the customer just told us is bad.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id: tableId } = await params;
  const body = await req.json().catch(() => ({}));
  const { columnId, rowId, note } = body ?? {};
  if (!isReportReasonKey(body?.reason)) {
    return NextResponse.json({ error: "Choose what's wrong with the result." }, { status: 400 });
  }
  const reason = body.reason;
  const wsId = ctx.workspace.id;

  const table = await prisma.dataTable.findFirst({ where: { id: tableId, workspaceId: wsId } });
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });
  const column = await prisma.tableColumn.findFirst({ where: { id: columnId, tableId } });
  if (!column) return NextResponse.json({ error: "column not found" }, { status: 404 });
  const row = await prisma.tableRow.findFirst({ where: { id: rowId, tableId } });
  if (!row) return NextResponse.json({ error: "row not found" }, { status: 404 });

  const data = JSON.parse(row.data) as Record<string, any>;
  const result = data[`col_${columnId}`];
  if (!isDeliveredResult(result)) {
    return NextResponse.json({ error: "This cell has no result to report." }, { status: 400 });
  }
  if (result.reported) {
    // Idempotent: a repeat submit (or a double-click that slipped the
    // client guard) answers as already-reported, never a second refund.
    return NextResponse.json({
      ok: true, alreadyReported: true, refunded: 0,
      balance: await getBalance(wsId), result,
    });
  }

  const charge = resultChargeCredits(column.actionKey, result);
  const fingerprint = resultFingerprint(result);
  const cleanNote = typeof note === "string" ? note.trim().slice(0, 500) || null : null;
  const label = ACTIONS[column.actionKey as ActionKey]?.label ?? column.label;
  const marked = {
    ...result,
    reported: { reason, note: cleanNote, at: new Date().toISOString(), refundedCredits: charge },
  };
  const cacheKey = lookupCacheKey(column.actionKey, data, row.id);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.resultReport.create({
        data: {
          workspaceId: wsId, tableId, columnId, rowId,
          actionKey: column.actionKey,
          supplier: String(result.supplier ?? ""),
          reason, note: cleanNote,
          resultFingerprint: fingerprint,
          chargedCredits: charge, refundedCredits: charge,
        },
      });
      if (charge > 0) {
        await applyCredits(
          tx, wsId, charge,
          `Refund - ${label} - row ${row.position + 1}${runReasonSuffix(table.name, rowEntityName(column.actionKey, data))} · Reported as bad data`,
        );
      }
      data[`col_${columnId}`] = marked;
      await tx.tableRow.update({ where: { id: row.id }, data: { data: JSON.stringify(data) } });
      await tx.lookupCache.deleteMany({ where: { workspaceId: wsId, cacheKey } });
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      // A concurrent submit won the race: the result was reported and
      // refunded exactly once. Answer as already-reported with the
      // winning state.
      const fresh = await prisma.tableRow.findFirst({ where: { id: rowId, tableId } });
      const freshResult = fresh
        ? (JSON.parse(fresh.data) as Record<string, any>)[`col_${columnId}`]
        : result;
      return NextResponse.json({
        ok: true, alreadyReported: true, refunded: 0,
        balance: await getBalance(wsId), result: freshResult,
      });
    }
    throw err;
  }
  return NextResponse.json({
    ok: true, refunded: charge, balance: await getBalance(wsId), result: marked,
  });
}
