import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { findTableName, selectFindRows } from "@/lib/demo";
import { createJob, finishJob } from "@/lib/vendors";
import { withSetupLimits } from "@/lib/find-setup";

// Creates a table from a Find Companies / Find People search.
// SP-07 (owner decision, 1 Dec): saving search results is FREE — the
// old 0.1 credit/row save charge is removed. No balance check, no
// ledger entry; the response reports charged: 0 truthfully.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { kind, name, filters, limit, perCompany } = await req.json().catch(() => ({}));
  const wsId = ctx.workspace.id;
  // AUD-136: table creation must use the SAME filtered subset the Find
  // preview shows (filterPreviewRows), not the unfiltered demo rotation —
  // otherwise filters change the preview count but are ignored by the table.
  // A filter set with no matches creates an empty table.
  // AUD-294: the Find save panel's choices arrive as `limit` ("How many
  // results") and, for people, `perCompany` ("People per company") —
  // selectFindRows applies them to the matched set, so the table
  // receives exactly the number the panel quoted.
  const rows = selectFindRows(
    kind === "people" ? "people" : "companies",
    (filters || {}) as Record<string, string | string[] | undefined>,
    {
      limit: typeof limit === "number" && Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : undefined,
      perCompany: kind === "people" && typeof perCompany === "number" && Number.isFinite(perCompany) && perCompany > 0 ? Math.floor(perCompany) : undefined,
    },
  );
  // AUD-243: a search with no matching rows must persist NOTHING — no
  // empty table, no job. The builder stays client-side / draft-only
  // until a Create press has rows to save.
  if (rows.length === 0) {
    return NextResponse.json({ error: "no_rows", message: "No rows match these filters." }, { status: 400 });
  }

  // SW-20: name the table from its filters (shared findTableName rule) —
  // a missing name, or one that is still the generic screen title, is
  // replaced by the filter-derived name whenever the filters distinguish
  // the search, so a user's list never fills with identical names.
  const genericName = kind === "people" ? "Find People" : "Find Companies";
  const derivedName = findTableName(kind === "people" ? "people" : "companies", (filters || {}) as Parameters<typeof findTableName>[1]);
  const tableName = !name || String(name) === genericName ? derivedName ?? genericName : String(name);

  const jobId = await createJob({ workspaceId: wsId, type: kind === "people" ? "find_people" : "find_company", payload: { filters } });
  const table = await prisma.$transaction(async (tx) => {
    const t = await tx.dataTable.create({
      data: {
        workspaceId: wsId,
        name: tableName,
        sourceType: kind === "people" ? "people" : "companies",
        // LAND-32: Clay creates tables with Auto-run ON (workflow
        // trace Step 4) — a find-created table is born Automatic. The
        // save panel's own columns still run through the client's
        // create flow (it suppresses the column-add auto-run and runs
        // them itself, quoting the total first).
        runMode: "automatic",
        // AUD-317: the stored setup carries the result limits too, so
        // reopening this table's Find setup shows the numbers it was
        // created with (Clay reopens Total / People per company).
        filters: JSON.stringify(withSetupLimits(
          (filters || {}) as Record<string, unknown>,
          typeof limit === "number" && Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : undefined,
          kind === "people" && typeof perCompany === "number" && Number.isFinite(perCompany) && perCompany > 0 ? Math.floor(perCompany) : undefined,
        )),
      },
    });
    await tx.tableRow.createMany({
      data: rows.map((r, i) => ({ tableId: t.id, position: i, data: JSON.stringify(r) })),
    });
    await tx.workspace.update({ where: { id: wsId }, data: { searchUsed: { increment: rows.length } } });
    return t;
  });
  await finishJob(jobId, { status: "done", vendor: "Icypeas", costUsd: kind === "people" ? 0.0007 * rows.length : 0.0004 * rows.length });
  return NextResponse.json({ tableId: table.id, charged: 0, rows: rows.length, jobId });
}
