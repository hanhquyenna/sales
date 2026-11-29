import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { ACTIONS, type ActionKey } from "@/lib/pricing";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const { actionKey } = await req.json().catch(() => ({}));
  const def = ACTIONS[actionKey as ActionKey];
  if (!def) return NextResponse.json({ error: "unknown action" }, { status: 400 });
  if (!def.sellable) return NextResponse.json({ error: "This action is not available yet" }, { status: 400 });
  const table = await prisma.dataTable.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });
  const column = await prisma.tableColumn.create({
    data: { tableId: id, actionKey: def.key, label: def.label },
  });
  return NextResponse.json({ column });
}
