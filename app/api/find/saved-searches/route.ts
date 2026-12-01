import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";

// Saved Find searches (AUD-138, Clay's "Save and view searches").
// GET lists the workspace's saved searches for a kind (newest first);
// POST saves the current filters under a required name + optional
// description. Filters are stored as JSON and restored verbatim on load.
export async function GET(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const kind = new URL(req.url).searchParams.get("kind") || "people";
  const rows = await prisma.savedSearch.findMany({
    where: { workspaceId: ctx.workspace.id, kind },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, description: true, filters: true, createdAt: true },
  });
  return NextResponse.json({ searches: rows });
}

export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const kind = body.kind === "companies" ? "companies" : "people";
  if (!name || name.length > 80) {
    return NextResponse.json({ error: "Give the search a name of 1–80 characters." }, { status: 400 });
  }
  if (typeof body.filters !== "object" || body.filters === null) {
    return NextResponse.json({ error: "Nothing to save." }, { status: 400 });
  }
  const row = await prisma.savedSearch.create({
    data: {
      workspaceId: ctx.workspace.id,
      kind,
      name,
      description: typeof body.description === "string" && body.description.trim() ? body.description.trim().slice(0, 500) : null,
      filters: JSON.stringify(body.filters),
    },
  });
  return NextResponse.json({ ok: true, id: row.id });
}

// AUD-293 (AUD-266 Slice C part 10, 1 Dec 2026): saved searches had no
// delete affordance anywhere in the UI — a list the user could add to but
// never prune. DELETE removes one of the workspace's own saved searches.
export async function DELETE(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const id = typeof body.id === "string" ? body.id : "";
  if (!id) return NextResponse.json({ error: "Nothing to delete." }, { status: 400 });
  const r = await prisma.savedSearch.deleteMany({ where: { id, workspaceId: ctx.workspace.id } });
  if (r.count === 0) return NextResponse.json({ error: "That search is already gone." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
