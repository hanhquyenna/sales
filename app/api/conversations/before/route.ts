import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { beforeYouCall } from "@/lib/conversations";

export const dynamic = "force-dynamic";

// GET ?person=&company= -> { lines, count, lastId }: what to remember
// before the next call with this person.
export async function GET(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const r = await beforeYouCall(ctx.workspace.id, url.searchParams.get("person") ?? "", url.searchParams.get("company") ?? "", url.searchParams.get("row") ?? "");
  return NextResponse.json(r);
}
