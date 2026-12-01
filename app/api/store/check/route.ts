import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { checkStoreOwnership } from "@/lib/store";
import { storeKindForFind } from "@/lib/store-shared";

// AUD-287 Slice 1: the already-owned check behind the Find preview
// (brief §4.1 — information before commitment). The client posts the
// preview rows' canonical identity keys (lib/store-shared.ts
// canonicalRecord + lib/dedupe.ts identityKeys — the same computation
// the save performs server-side); the answer says which rows are
// already in the store, so the screen can tag them and state the owned
// count BEFORE any save or spend. Read-only.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { kind, keySets } = await req.json().catch(() => ({}));
  if (!Array.isArray(keySets) || keySets.length > 50) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const clean: string[][] = keySets.map((ks) =>
    Array.isArray(ks) ? ks.filter((k): k is string => typeof k === "string").slice(0, 8) : [],
  );
  const result = await checkStoreOwnership(
    ctx.workspace.id,
    storeKindForFind(kind === "people" ? "people" : "companies"),
    clean,
  );
  return NextResponse.json(result);
}
