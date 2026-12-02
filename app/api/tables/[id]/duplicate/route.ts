import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";

// AUD-189: row menu → Duplicate. Copies the table with its columns and
// rows; the copy is a fresh table ("Copy of <name>"), never favorited.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const src = await prisma.dataTable.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
    include: { rows: { orderBy: { position: "asc" } }, columns: true },
  });
  if (!src) return NextResponse.json({ error: "not found" }, { status: 404 });
  const copy = await prisma.dataTable.create({
    data: {
      workspaceId: ctx.workspace.id,
      name: `Copy of ${src.name}`,
      sourceType: src.sourceType,
      filters: src.filters,
      columnState: src.columnState,
      // LAND-32: a duplicate is a copy — it keeps the source's
      // run mode and Keep existing results setting.
      runMode: src.runMode,
      keepExistingResults: src.keepExistingResults,
      favorite: false,
      description: src.description,
      tags: src.tags,
      folderId: src.folderId,
      columns: { create: src.columns.map((c) => ({ actionKey: c.actionKey, label: c.label })) },
      rows: { create: src.rows.map((r) => ({ position: r.position, data: r.data })) },
    },
  });
  return NextResponse.json({ table: copy });
}
