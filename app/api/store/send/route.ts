import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { computeStoreSendPlan, sendRecordsToTable } from "@/lib/store";
import type { StoreKind } from "@/lib/store-shared";

// AUD-287 Slice 2: send saved records to a table (Flow C3 step 3).
// POST /api/store/send { kind, recordIds, mode: "new" | "existing",
// tableId? } — a new table is created (auto-named from the records'
// shared origin) and the caller lands in it; an existing table must be
// the SAME kind (people → people tables only) and the send dedupes
// against it. With { preview: true } the route returns the plan
// (total / added / skipped / tableName) WITHOUT writing — the confirm
// quotes the plan, the perform runs it, so the numbers can never drift
// (SP-06). Sending is FREE: charged 0 in every response.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { kind, recordIds, mode, tableId, preview } = await req.json().catch(() => ({}));
  const storeKind = (kind === "company" ? "company" : "person") as StoreKind;
  if (!Array.isArray(recordIds) || recordIds.length === 0) {
    return NextResponse.json({ error: "no_records", message: "Select records to send." }, { status: 400 });
  }
  const targetId = mode === "existing" ? String(tableId || "") : null;
  if (mode === "existing" && !targetId) {
    return NextResponse.json({ error: "no_table", message: "Choose a table to send to." }, { status: 400 });
  }
  const plan = await computeStoreSendPlan(ctx.workspace.id, storeKind, recordIds, targetId);
  if (!plan.ok) {
    const status = plan.error === "wrong_kind" ? 400 : 404;
    const message =
      plan.error === "wrong_kind"
        ? "Records can only go to a table of the same kind."
        : plan.error === "records_not_found"
          ? "Some selected records are no longer in the store."
          : "That table no longer exists.";
    return NextResponse.json({ error: plan.error, message }, { status });
  }
  if (preview) {
    return NextResponse.json({ ...plan, preview: true });
  }
  const result = await sendRecordsToTable(ctx.workspace.id, storeKind, recordIds, targetId);
  return NextResponse.json({ ...result, mode: plan.mode });
}
