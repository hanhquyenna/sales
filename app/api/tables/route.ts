import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { resolveTableKind } from "@/lib/table-kind";

export async function GET() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const tables = await prisma.dataTable.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { rows: true } } },
  });
  // AUD-258: the Find save picker lists same-kind tables only, so each
  // table carries its resolved kind. Import tables resolve from their
  // rows (a sample is enough for the majority-email inference); other
  // origins resolve from sourceType alone and need no row read.
  const importIds = tables.filter((t) => t.sourceType === "import").map((t) => t.id);
  const rowsByTable = new Map<string, Array<Record<string, any>>>();
  for (const tableId of importIds) {
    const sampleRows = await prisma.tableRow.findMany({
      where: { tableId },
      select: { data: true },
      take: 20,
    });
    rowsByTable.set(
      tableId,
      sampleRows.map((r) => {
        try { return JSON.parse(r.data) as Record<string, any>; } catch { return {}; }
      }),
    );
  }
  return NextResponse.json({
    tables: tables.map((t) => ({
      ...t,
      kind: resolveTableKind(t.sourceType, rowsByTable.get(t.id) ?? []),
    })),
  });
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
      // LAND-32: Clay creates tables with Auto-run ON — a new table
      // is born Automatic; the user can turn it off from the run-mode
      // popover (with Clay's confirmation dialog).
      runMode: "automatic",
      // AUD-188: "+ New → Folder" can hold a workbook created inside it.
      ...(typeof folderId === "string" && folderId.trim() ? { folderId: folderId.trim() } : {}),
    },
  });
  return NextResponse.json({ table });
}
