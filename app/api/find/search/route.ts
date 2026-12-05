import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { enqueueAndWait, isSearchKind, SearchLaneError } from "@/lib/search/lane";

export const maxDuration = 20;

export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!isSearchKind(body?.kind) || (body.phase !== "count" && body.phase !== "page" && body.phase !== "preview")
    || !body.filters || typeof body.filters !== "object" || Array.isArray(body.filters)
    || (body.offset !== undefined && (!Number.isSafeInteger(body.offset) || body.offset < 0 || body.offset > 2_147_483_647))) {
    return NextResponse.json({ error: "Invalid search" }, { status: 400 });
  }

  try {
    const { total, records, sample, searchId } = await enqueueAndWait(
      ctx.workspace.id, ctx.user.name, { kind: body.kind, filters: body.filters }, body.phase, body.offset ?? 0,
      { signal: req.signal },
    );
    return NextResponse.json({ total, records, sample, searchId });
  } catch (error) {
    if (error instanceof SearchLaneError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
