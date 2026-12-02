import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { computeStoreSavePlan, saveTableRowsToStore } from "@/lib/store";
import { resolveTableKind } from "@/lib/table-kind";

// AUD-287 Slice 3: save a table into the store (brief §3.2 + §2.6).
// POST /api/tables/[id]/save-to-store { rowIds?, preview? } — no
// rowIds (or an empty list) means the whole table; a list means the
// selected rows. The kind comes from the table's origin, else its rows
// (AUD-258 resolveTableKind); a mixed or unshaped import resolves
// "unknown" and is refused rather than guessed. With { preview: true }
// the route returns the plan (total / added / already-owned / unkeyed)
// WITHOUT writing — the confirm quotes the plan, the perform runs it,
// so the numbers can never drift (SP-06). Saving is FREE and refreshes
// already-owned records with the table's newer results; the save also
// writes the new record ids back onto the source rows (_storeRecordId),
// linking table and store from that moment.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id: tableId } = await params;
  const body = await req.json().catch(() => ({}));
  const { rowIds, preview } = body as { rowIds?: string[]; preview?: boolean };
  const wsId = ctx.workspace.id;

  const table = await prisma.dataTable.findFirst({
    where: { id: tableId, workspaceId: wsId },
    include: { rows: { orderBy: { position: "asc" } } },
  });
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });
  const rows =
    Array.isArray(rowIds) && rowIds.length > 0 ? table.rows.filter((r) => rowIds.includes(r.id)) : table.rows;
  if (rows.length === 0) return NextResponse.json({ error: "no_rows", message: "Nothing to save." }, { status: 400 });
  const rowData = rows.map((r) => {
    try {
      return JSON.parse(r.data) as Record<string, any>;
    } catch {
      return {};
    }
  });
  const kind = resolveTableKind(table.sourceType, rowData);
  if (kind === "unknown") {
    return NextResponse.json(
      { error: "unknown_kind", message: "This table mixes people and companies, so it can't be saved to one shelf." },
      { status: 400 },
    );
  }
  const noun = kind === "person" ? "People" : "Companies";
  if (preview) {
    const plan = await computeStoreSavePlan(wsId, kind, rowData);
    const { inserts: _inserts, refreshes: _refreshes, ...counts } = plan;
    return NextResponse.json({ ...counts, kind, noun, preview: true });
  }
  const result = await saveTableRowsToStore(wsId, tableId, rowIds);
  if (!result.ok) {
    const message =
      result.error === "unknown_kind"
        ? "This table mixes people and companies, so it can't be saved to one shelf."
        : result.error === "no_rows"
          ? "Nothing to save."
          : "That table no longer exists.";
    return NextResponse.json({ error: result.error, message }, { status: 400 });
  }
  return NextResponse.json({ ...result, kind, noun });
}
