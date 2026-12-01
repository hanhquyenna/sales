import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { filterPreviewRows } from "@/lib/demo";
import { saveToStore } from "@/lib/store";
import { storeKindForFind } from "@/lib/store-shared";

// AUD-287 Slice 1: Find "Save to People" / "Save to Companies" — the
// preview rows land in the workspace's saved store (Clay's way),
// deduped on the AUD-258 identity (email OR LinkedIn URL OR company
// domain + name, on the canonical shape) by lib/store.ts saveToStore —
// the one door every store save runs through, performing the same plan
// POST /api/store/save-preview quotes.
// SP-07 (owner decision, 1 Dec 2026): saving is FREE — no balance
// check, no ledger entry; charged: 0 in every response. Records
// already in the store are refreshed, never duplicated; the response
// counts them out loud.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { kind, filters } = await req.json().catch(() => ({}));
  const findKind = kind === "people" ? "people" : "companies";
  const rows = filterPreviewRows(findKind, (filters || {}) as Record<string, string | string[] | undefined>);
  if (rows.length === 0) {
    return NextResponse.json({ error: "no_rows", message: "No rows match these filters." }, { status: 400 });
  }
  const result = await saveToStore(
    ctx.workspace.id,
    storeKindForFind(findKind),
    rows,
    "find",
    findKind === "people" ? "Find People" : "Find Companies",
  );
  return NextResponse.json({ ...result, charged: 0 });
}
