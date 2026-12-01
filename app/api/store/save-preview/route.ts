import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { filterPreviewRows } from "@/lib/demo";
import { computeStoreSavePlan } from "@/lib/store";
import { storeKindForFind } from "@/lib/store-shared";

// AUD-287 Slice 1: the Find destination menu asks this BEFORE anything
// is saved — how many of the preview rows are new to the store, how
// many are already there. Read-only: nothing is written, and saving is
// FREE so no credits can move. The counts come from
// computeStoreSavePlan — the same function POST /api/store/save
// performs — so the menu's numbers and the save can never drift apart
// (the SP-06 pattern, lib/find-append.ts).
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { kind, filters } = await req.json().catch(() => ({}));
  const findKind = kind === "people" ? "people" : "companies";
  // The saved set is the SAME filtered preview subset the Find screen
  // shows and a created table starts with (AUD-136).
  const rows = filterPreviewRows(findKind, (filters || {}) as Record<string, string | string[] | undefined>);
  if (rows.length === 0) {
    return NextResponse.json({ error: "no_rows", message: "No rows match these filters." }, { status: 400 });
  }
  const plan = await computeStoreSavePlan(ctx.workspace.id, storeKindForFind(findKind), rows);
  const { inserts: _inserts, refreshes: _refreshes, ...rest } = plan;
  return NextResponse.json(rest);
}
