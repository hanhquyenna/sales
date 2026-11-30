import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";

export async function GET() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const tables = await prisma.dataTable.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { rows: true } } },
  });
  return NextResponse.json({ tables });
}

export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { name, sourceType, folderId } = await req.json().catch(() => ({}));
  const table = await prisma.dataTable.create({
    data: {
      workspaceId: ctx.workspace.id,
      name: String(name || "Untitled table"),
      sourceType: String(sourceType || "import"),
      filters: "{}",
      // AUD-188: "+ New → Folder" can hold a workbook created inside it.
      ...(typeof folderId === "string" && folderId.trim() ? { folderId: folderId.trim() } : {}),
    },
  });
  return NextResponse.json({ table });
}
