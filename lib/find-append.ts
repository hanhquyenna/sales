import { prisma } from "@/lib/prisma";
import { getBalance } from "@/lib/credits";
import { selectFindRows } from "@/lib/demo";
import { dedupeRecords, recordsIdentityKeys, type EntityKind } from "@/lib/dedupe";
import { resolveTableKind, tableKindForFind } from "@/lib/table-kind";

// SP-07: saving search results is FREE (owner decision 1 Dec 2026).
export const SAVE_PER_ROW_CREDITS = 0;

// AUD-266 SP-06: the exact append outcome, computed WITHOUT writing or
// charging — the Find save dialog shows it before the user commits.
// Shared by POST /api/find/append (which then performs the same plan)
// and POST /api/find/append-preview (which only reports it), so the
// dialog's numbers and the charge can never drift apart: one function
// decides what is added, what is skipped and what it costs.
export type AppendPlan =
  | { ok: false; error: "no_rows" | "table_not_found" | "wrong_kind"; tableKind?: string; findKind?: string }
  | {
      ok: true;
      tableId: string;
      tableName: string;
      tableRows: number;
      total: number;
      added: number;
      skipped: number;
      perRow: number;
      charged: number;
      balance: number;
      // The kept rows themselves, for the append route to insert. The
      // preview route drops this field before responding.
      kept: Array<Record<string, any>>;
    };

export async function computeAppendPlan(
  wsId: string,
  kind: "companies" | "people",
  tableId: string,
  filters: Record<string, string | string[] | undefined>,
  // AUD-317: a re-run of a table's own setup passes the setup's result
  // limits, so the append takes the same selection a fresh save of that
  // setup would. Absent opts keep the original AUD-218 behaviour exactly
  // (selectFindRows with no opts = the preview-capped selection).
  opts?: { limit?: number; perCompany?: number },
): Promise<AppendPlan> {
  // AUD-136 (same as /api/find): the appended rows are the SAME filtered
  // subset the Find preview shows — never the unfiltered demo rotation.
  const rows = selectFindRows(kind, filters, opts);
  if (rows.length === 0) return { ok: false, error: "no_rows" };
  const target = await prisma.dataTable.findFirst({
    where: { id: String(tableId || ""), workspaceId: wsId },
    include: { rows: { orderBy: { position: "asc" } } },
  });
  if (!target) return { ok: false, error: "table_not_found" };
  const existingRecords = target.rows.map((r) => {
    try {
      return JSON.parse(r.data) as Record<string, any>;
    } catch {
      return {};
    }
  });
  // AUD-258 (owner decision 1 Dec 2026): append destinations are
  // same-kind tables — Clay keeps object types in their own tables. A
  // cross-kind append is refused here (the picker also filters, this is
  // the backstop for direct calls and stale picker state). An
  // unknown-kind table (empty, or an import whose rows say nothing) is
  // allowed: nothing in it can conflict, and the first append sets its
  // content kind. The dedupe identity is kind-aware, so the same company
  // keys the same way whether its row came from Find People, Find
  // Companies, a CSV, or the sample table.
  const findKind: EntityKind = tableKindForFind(kind);
  const tableKind = resolveTableKind(target.sourceType, existingRecords);
  if (tableKind !== "unknown" && tableKind !== findKind) {
    return { ok: false, error: "wrong_kind", tableKind, findKind };
  }
  const { kept, skipped } = dedupeRecords(rows, recordsIdentityKeys(existingRecords, findKind), findKind);
  // SP-07 (owner decision, 1 Dec 2026): saving search results is FREE.
  // The save price is its OWN constant — it is NOT the router action
  // price (ACTIONS.find_people / find_company stay 0.1: running a Find
  // column inside a table still charges 0.1/row). The dialog and this
  // route both read the plan, so both quote Free.
  const perRow = SAVE_PER_ROW_CREDITS;
  const charged = perRow * kept.length;
  const balance = await getBalance(wsId);
  return {
    ok: true,
    tableId: target.id,
    tableName: target.name,
    tableRows: target.rows.length,
    total: rows.length,
    added: kept.length,
    skipped,
    perRow,
    charged,
    balance,
    kept,
  };
}
