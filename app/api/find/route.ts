import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { applyCredits, getBalance } from "@/lib/credits";
import { ACTIONS } from "@/lib/pricing";
import { filterPreviewRows } from "@/lib/demo";
import { createJob, finishJob } from "@/lib/vendors";

// Creates a table from a Find Companies / Find People search.
// Charges the find price (0.1 credits) per returned row, like Clay charges per row.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { kind, name, filters } = await req.json().catch(() => ({}));
  const wsId = ctx.workspace.id;
  // AUD-136: table creation must use the SAME filtered subset the Find
  // preview shows (filterPreviewRows), not the unfiltered demo rotation —
  // otherwise filters change the preview count but are ignored by the table.
  // A filter set with no matches creates an empty table and charges 0.
  const rows = filterPreviewRows(kind === "people" ? "people" : "companies", (filters || {}) as Record<string, string | string[] | undefined>);
  // AUD-243: a search with no matching rows must persist NOTHING — no
  // empty table, no "+0" credit-history entry, no job. The builder stays
  // client-side / draft-only until a Create press has rows to save.
  if (rows.length === 0) {
    return NextResponse.json({ error: "no_rows", message: "No rows match these filters." }, { status: 400 });
  }
  const perRow = kind === "people" ? ACTIONS.find_people.credits : ACTIONS.find_company.credits;
  const total = perRow * rows.length;
  const balance = await getBalance(wsId);
  if (balance < total) return NextResponse.json({ error: "insufficient_credits", balance }, { status: 402 });

  const jobId = await createJob({ workspaceId: wsId, type: kind === "people" ? "find_people" : "find_company", payload: { filters } });
  const table = await prisma.$transaction(async (tx) => {
    const t = await tx.dataTable.create({
      data: {
        workspaceId: wsId,
        name: String(name || (kind === "people" ? "Find People" : "Find Companies")),
        sourceType: kind === "people" ? "people" : "companies",
        filters: JSON.stringify(filters || {}),
      },
    });
    await tx.tableRow.createMany({
      data: rows.map((r, i) => ({ tableId: t.id, position: i, data: JSON.stringify(r) })),
    });
    await tx.workspace.update({ where: { id: wsId }, data: { searchUsed: { increment: rows.length } } });
    await applyCredits(tx, wsId, -total, `${kind === "people" ? "Find people" : "Find company"} - ${rows.length} rows`);
    return t;
  });
  await finishJob(jobId, { status: "done", vendor: "Icypeas", costUsd: kind === "people" ? 0.0007 * rows.length : 0.0004 * rows.length });
  return NextResponse.json({ tableId: table.id, charged: total, jobId });
}
