import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseIcpConfig, scoreSubject, subjectFromRow } from "@/lib/icp";

// GET /api/icp/score?tableId=&rowId= — the ICP score for one table row,
// with the rules that matched (the "why 92" list).
export async function GET(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const tableId = url.searchParams.get("tableId") ?? "";
  const rowId = url.searchParams.get("rowId") ?? "";
  if (!tableId || !rowId) return NextResponse.json({ error: "tableId and rowId are required" }, { status: 400 });
  const row = await prisma.tableRow.findFirst({
    where: { id: rowId, tableId, table: { workspaceId: ctx.workspace.id } },
    select: { data: true },
  });
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
  let data: Record<string, unknown> = {};
  try { data = JSON.parse(row.data || "{}"); } catch { /* empty row */ }
  let targeting = {};
  try { targeting = JSON.parse(ctx.workspace.aiIcpFields ?? "{}"); } catch { /* none */ }
  const cfg = parseIcpConfig(ctx.workspace.icpConfig, targeting);
  return NextResponse.json(scoreSubject(cfg, subjectFromRow(data)));
}
