import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";

// AUD-188: Clay's "+ New → Folder" — folders are containers in the file
// list; tables are moved into them from the row menu (Move).
export async function GET() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const folders = await prisma.folder.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { tables: true } } },
  });
  return NextResponse.json({ folders });
}

export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { name } = await req.json().catch(() => ({}));
  if (typeof name !== "string" || !name.trim()) {
    return NextResponse.json({ error: "name_required" }, { status: 400 });
  }
  const folder = await prisma.folder.create({
    data: { workspaceId: ctx.workspace.id, name: name.trim().slice(0, 100) },
  });
  return NextResponse.json({ folder });
}
