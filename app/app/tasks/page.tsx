import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { tabOrder, tabWhere } from "@/lib/tasks";
import TasksClient, { type TaskRow } from "@/components/app/tasks/TasksClient";

export const dynamic = "force-dynamic";

// Tasks: HubSpot-style task list. Due today first; the other tabs load on click.
export default async function TasksPage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const tasks = await prisma.task.findMany({
    where: { workspaceId: ctx.workspace.id, ...tabWhere("due_today", new Date()) },
    orderBy: tabOrder("due_today"),
    take: 500,
  });
  const rows: TaskRow[] = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    type: t.type,
    personName: t.personName,
    companyName: t.companyName,
    tableId: t.tableId,
    rowId: t.rowId,
    dueAt: t.dueAt.toISOString(),
    assignedTo: t.assignedTo,
    completedAt: t.completedAt ? t.completedAt.toISOString() : null,
  }));
  return <TasksClient initialTasks={rows} />;
}
