import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { isFindSetup, parseTableFilters } from "@/lib/find-setup";
import { resolveTableKind } from "@/lib/table-kind";
import { ACTIONS, type ActionKey } from "@/lib/pricing";

// LAND-30: the workbook Overview flow canvas reads ONE payload — every
// table in the workspace with the facts its node and settings panel
// show, plus the lineage the data model actually records. Edges are
// drawn ONLY from these recorded links, never inferred:
//   - a find table's origin is its Find source; when the find's Target
//     companies were loaded from other tables, the stored setup's
//     sourceTableIds names them (recorded by FindForm, LAND-30);
//   - an import table's filters.importedFrom is "csv", "hubspot", or
//     the id of the BeeBlast table its rows were copied from;
//   - a sandbox copy's sandboxOf names the table it copies.
// Duplicates record no origin id, so they stand alone — honestly.

type FlowSource =
  | { type: "find_people" | "find_companies"; label: string; sourceTableIds: string[] }
  | { type: "import_csv"; label: string }
  | { type: "import_hubspot"; label: string; listName: string }
  | { type: "table"; label: string; tableId: string }
  | { type: "demo"; label: string }
  | { type: "blank"; label: string };

export async function GET() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const wsId = ctx.workspace.id;
  const tables = await prisma.dataTable.findMany({
    where: { workspaceId: wsId },
    orderBy: { createdAt: "asc" },
    include: {
      _count: { select: { rows: true } },
      columns: { orderBy: { createdAt: "asc" }, select: { id: true, actionKey: true, label: true } },
    },
  });
  const tableIds = new Set(tables.map((t) => t.id));

  // Row samples per table: kind resolution for imports (AUD-258), the
  // base-field count (Clay's node shows total columns), and the filled
  // % — the same counting the table footer uses (a cell counts when it
  // holds a stored result). Capped like the tables list endpoint.
  const sampleByTable = new Map<string, Array<Record<string, unknown>>>();
  for (const t of tables) {
    const sample = await prisma.tableRow.findMany({
      where: { tableId: t.id },
      select: { data: true },
      take: 200,
    });
    sampleByTable.set(
      t.id,
      sample.map((r) => {
        try { return JSON.parse(r.data) as Record<string, unknown>; } catch { return {}; }
      }),
    );
  }

  const out = tables.map((t) => {
    const filters = parseTableFilters(t.filters);
    const sample = sampleByTable.get(t.id) ?? [];
    const kind = resolveTableKind(t.sourceType, sample);
    const actionColumns = t.columns.map((c) => ({
      id: c.id,
      actionKey: c.actionKey,
      label: c.label,
      credits: ACTIONS[c.actionKey as ActionKey]?.credits ?? 0,
    }));
    // Base fields: row keys that are neither action results (col_*) nor
    // internal bookkeeping (_*) — the same split TableView applies.
    const baseKeys = new Set<string>();
    for (const r of sample) {
      for (const k of Object.keys(r)) {
        if (!k.startsWith("col_") && !k.startsWith("_")) baseKeys.add(k);
      }
    }
    const rowCount = t._count.rows;
    // Filled % over the sampled rows, TableView's definition: a cell
    // counts when it holds a stored result; no action columns → 0.
    let pctFilled = 0;
    if (actionColumns.length > 0 && sample.length > 0) {
      let done = 0;
      for (const r of sample) for (const c of actionColumns) if (r[`col_${c.id}`]) done++;
      pctFilled = Math.round((done / (sample.length * actionColumns.length)) * 100);
    }
    const perRowCredits = actionColumns.reduce((n, c) => n + c.credits, 0);
    // Run mode: LAND-32 owns the stored field, the Automatic engine and
    // the editing control. Until it ships, no table record carries a
    // mode — every table's stored truth is Manual. Read whatever the
    // record carries (a runMode column if the schema grows one, or
    // filters.runMode) and default to "manual"; never invent a mode.
    const rawMode = (t as unknown as Record<string, unknown>).runMode ?? filters.runMode;
    const runMode = typeof rawMode === "string" && rawMode.toLowerCase() === "automatic" ? "automatic" : "manual";

    let source: FlowSource;
    if (t.sandboxOf && tableIds.has(t.sandboxOf)) {
      source = { type: "table", label: "Sandbox copy", tableId: t.sandboxOf };
    } else if (t.sourceType === "people" || t.sourceType === "companies") {
      const recorded = Array.isArray(filters.sourceTableIds)
        ? filters.sourceTableIds.filter((x): x is string => typeof x === "string" && tableIds.has(x) && x !== t.id)
        : [];
      source = {
        type: t.sourceType === "people" ? "find_people" : "find_companies",
        label: t.sourceType === "people" ? "Find people" : "Find companies",
        sourceTableIds: [...new Set(recorded)],
      };
    } else if (t.sourceType === "demo") {
      source = { type: "demo", label: "Sample data" };
    } else {
      const from = typeof filters.importedFrom === "string" ? filters.importedFrom : "";
      if (from === "csv") source = { type: "import_csv", label: "CSV import" };
      else if (from === "hubspot") {
        source = { type: "import_hubspot", label: "HubSpot import", listName: String(filters.hubspotListName ?? "") };
      } else if (from && tableIds.has(from)) {
        source = { type: "table", label: "BeeBlast table", tableId: from };
      } else {
        source = { type: "blank", label: "Blank table" };
      }
    }

    let tags: string[] = [];
    try {
      const parsed = JSON.parse(t.tags || "[]") as unknown;
      if (Array.isArray(parsed)) tags = parsed.filter((x): x is string => typeof x === "string");
    } catch { tags = []; }

    return {
      id: t.id,
      name: t.name,
      kind,
      sourceType: t.sourceType,
      hasFindSetup: (t.sourceType === "people" || t.sourceType === "companies") && isFindSetup(filters),
      rows: rowCount,
      baseColumns: baseKeys.size,
      columns: baseKeys.size + actionColumns.length,
      actionColumns,
      perRowCredits,
      runMode,
      pctFilled,
      description: t.description ?? "",
      tags,
      favorite: t.favorite,
      createdAt: t.createdAt.toISOString(),
      source,
    };
  });

  return NextResponse.json({ workspace: { id: wsId, name: ctx.workspace.name }, tables: out });
}
