import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { computeAppendPlan } from "@/lib/find-append";

// AUD-266 SP-06: the save-to-existing confirm dialog asks this BEFORE
// anything is charged — how many of the preview rows are new to the
// destination table, how many are already there, and the exact total.
// Read-only: no rows are written, no credits move, no job is created.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { kind, tableId, filters } = await req.json().catch(() => ({}));
  const plan = await computeAppendPlan(
    ctx.workspace.id,
    kind === "people" ? "people" : "companies",
    String(tableId || ""),
    (filters || {}) as Record<string, string | string[] | undefined>,
  );
  if (!plan.ok) {
    if (plan.error === "no_rows") {
      return NextResponse.json({ error: "no_rows", message: "No rows match these filters." }, { status: 400 });
    }
    if (plan.error === "wrong_kind") {
      // AUD-258: same-kind tables only (see the append route).
      const noun = plan.findKind === "person" ? "people" : "companies";
      const tableNoun = plan.tableKind === "person" ? "people" : "companies";
      return NextResponse.json({ error: "wrong_kind", message: `That table holds ${tableNoun}, not ${noun}. Save ${noun} to a ${noun} table, or save to a new table.` }, { status: 400 });
    }
    return NextResponse.json({ error: "table_not_found" }, { status: 404 });
  }
  const { kept: _kept, ...rest } = plan;
  return NextResponse.json(rest);
}
