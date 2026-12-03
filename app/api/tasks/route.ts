import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { isTaskTab, parseTaskCreate, tabOrder, tabWhere } from "@/lib/tasks";

export const dynamic = "force-dynamic";

// GET /api/tasks?tab=due_today|overdue|upcoming|completed
export async function GET(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const tabParam = new URL(req.url).searchParams.get("tab");
  const tab = isTaskTab(tabParam) ? tabParam : "due_today";
  const tasks = await prisma.task.findMany({
    where: { workspaceId: ctx.workspace.id, ...tabWhere(tab, new Date()) },
    orderBy: tabOrder(tab),
    take: 500,
  });
  return NextResponse.json({ tab, tasks });
}

export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = parseTaskCreate(body, { assignedTo: ctx.user.name, now: new Date() });
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const input = parsed.input;
  if (input.tableId) {
    const t = await prisma.dataTable.findFirst({ where: { id: input.tableId, workspaceId: ctx.workspace.id }, select: { id: true } });
    if (!t) return NextResponse.json({ error: "table_not_found" }, { status: 404 });
  }
  const task = await prisma.task.create({ data: { workspaceId: ctx.workspace.id, ...input } });
  return NextResponse.json({ task });
}
