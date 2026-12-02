import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { executeCellRun } from "@/lib/run-cell";

// Runs ONE row of ONE action column: cache → waterfall → ledger → row update.
// The client loops rows so progress is progressive, like Clay.
// LAND-32: the engine lives in lib/run-cell.ts (executeCellRun) so the
// Auto-run helper runs the identical path; this route only maps the
// outcome onto the response shapes it has always returned.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id: tableId } = await params;
  const { columnId, rowId, sandbox, force } = await req.json().catch(() => ({}));
  const wsId = ctx.workspace.id;

  const table = await prisma.dataTable.findFirst({ where: { id: tableId, workspaceId: wsId } });
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });
  const column = await prisma.tableColumn.findFirst({ where: { id: columnId, tableId } });
  if (!column) return NextResponse.json({ error: "column not found" }, { status: 404 });
  const row = await prisma.tableRow.findFirst({ where: { id: rowId, tableId } });
  if (!row) return NextResponse.json({ error: "row not found" }, { status: 404 });

  const out = await executeCellRun({ wsId, table, column, row, sandbox: sandbox === true, force: force === true });
  if (!out.ok) {
    if (out.status === 402) {
      return NextResponse.json({ error: "insufficient_credits", balance: out.balance }, { status: 402 });
    }
    return NextResponse.json({ error: out.error }, { status: out.status });
  }
  return NextResponse.json({
    result: out.result,
    charged: out.charged,
    balance: out.balance,
    jobId: out.jobId,
    ...(out.errorNote ? { error: out.errorNote } : {}),
  });
}
