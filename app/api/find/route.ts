import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { findTableName, type PreviewFilters } from "@/lib/demo";
import { createJob, finishJob } from "@/lib/vendors";
import { withSetupLimits } from "@/lib/find-setup";
import { enqueueAndWait, isSearchKind, SearchLaneError } from "@/lib/search/lane";

export const maxDuration = 20;

function pickedLimit(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 1 ? Math.floor(value) : undefined;
}

// Creates a table from a Find Companies / Find People search.
// SP-07 (owner decision, 1 Dec): saving search results is FREE — the
// old 0.1 credit/row save charge is removed. No balance check, no
// ledger entry; the response reports charged: 0 truthfully.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!isSearchKind(body?.kind)
    || (body.filters != null && (typeof body.filters !== "object" || Array.isArray(body.filters)))) {
    return NextResponse.json({ error: "Invalid search" }, { status: 400 });
  }
  const filters: PreviewFilters = body.filters ?? {};
  const name = body.name;
  const variant = filters.variant;
  const searchKind = body.kind === "companies" && (variant === "lookalikes" || variant === "local" || variant === "jobs")
    ? variant : body.kind;
  const kind = searchKind === "people" ? "people" : "companies";
  const wsId = ctx.workspace.id;
  const limit = pickedLimit(body.limit);
  const perCompany = kind === "people" ? pickedLimit(body.perCompany) : undefined;

  let search: Awaited<ReturnType<typeof enqueueAndWait>>;
  try {
    search = await enqueueAndWait(wsId, ctx.user.name, { kind: searchKind, filters }, "save", 0, { limit, perCompany, signal: req.signal });
  } catch (error) {
    if (error instanceof SearchLaneError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }

  const rows = search.records.map(({ kind: recordKind, data: { name, ...data } }) => recordKind === "person"
    ? { ...data, person: name ?? data.person ?? "" }
    : { ...data, company: name ?? data.company ?? "" });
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
  const derivedName = findTableName(kind, filters);
  const tableName = !name || String(name) === genericName ? derivedName ?? genericName : String(name);

  const jobId = await createJob({ workspaceId: wsId, type: kind === "people" ? "find_people" : "find_company", payload: { filters } });
  const table = await prisma.$transaction(async (tx) => {
    const t = await tx.dataTable.create({
      data: {
        workspaceId: wsId,
        name: tableName,
        sourceType: kind,
        // LAND-32: Clay creates tables with Auto-run ON (workflow
        // trace Step 4) — a find-created table is born Automatic. The
        // save panel's own columns still run through the client's
        // create flow (it suppresses the column-add auto-run and runs
        // them itself, quoting the total first).
        runMode: "automatic",
        // AUD-317: the stored setup carries the result limits too, so
        // reopening this table's Find setup shows the numbers it was
        // created with (Clay reopens Total / People per company).
        filters: JSON.stringify(withSetupLimits(filters, limit === undefined ? undefined : search.limit, perCompany)),
      },
    });
    await tx.tableRow.createMany({
      data: rows.map((r, i) => ({ tableId: t.id, position: i, data: JSON.stringify(r) })),
    });
    await tx.workspace.update({ where: { id: wsId }, data: { searchUsed: { increment: rows.length } } });
    return t;
  });
  await finishJob(jobId, { status: "done", costUsd: search.costUsd ?? 0 });
  return NextResponse.json({
    tableId: table.id, charged: 0, rows: rows.length, jobId,
  });
}
