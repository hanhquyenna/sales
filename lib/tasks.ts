// Tasks (/app/tasks): HubSpot-style task list — call | email | todo.
// Made by hand or by a logged call (lib/calls.ts autoCallTask).
//
// Pure module: no prisma import — the tab filters are plain `where`
// objects the route passes to prisma, so they are testable here.

export const TASK_TYPES = [
  { key: "call", label: "Call" },
  { key: "email", label: "Email" },
  { key: "todo", label: "To-do" },
] as const;
export type TaskType = (typeof TASK_TYPES)[number]["key"];

export function isTaskType(v: unknown): v is TaskType {
  return TASK_TYPES.some((t) => t.key === v);
}

export function taskTypeLabel(v: string): string {
  return TASK_TYPES.find((t) => t.key === v)?.label ?? "To-do";
}

export const TASK_TABS = [
  { key: "due_today", label: "Due today" },
  { key: "overdue", label: "Overdue" },
  { key: "upcoming", label: "Upcoming" },
  { key: "completed", label: "Completed" },
] as const;
export type TaskTab = (typeof TASK_TABS)[number]["key"];

export function isTaskTab(v: unknown): v is TaskTab {
  return TASK_TABS.some((t) => t.key === v);
}

export function startOfDay(d: Date): Date {
  const x = new Date(d.getTime());
  x.setHours(0, 0, 0, 0);
  return x;
}

export function endOfDay(d: Date): Date {
  const x = new Date(d.getTime());
  x.setHours(23, 59, 59, 999);
  return x;
}

export function addDays(d: Date, days: number): Date {
  const x = new Date(d.getTime());
  x.setDate(x.getDate() + days);
  return x;
}

/** The prisma `where` (minus workspaceId) for a tab. */
export function tabWhere(tab: TaskTab, now: Date): Record<string, unknown> {
  const s = startOfDay(now);
  const e = endOfDay(now);
  switch (tab) {
    case "due_today": return { completedAt: null, dueAt: { gte: s, lte: e } };
    case "overdue": return { completedAt: null, dueAt: { lt: s } };
    case "upcoming": return { completedAt: null, dueAt: { gt: e } };
    case "completed": return { completedAt: { not: null } };
  }
}

export function tabOrder(tab: TaskTab): Record<string, "asc" | "desc"> {
  return tab === "completed" ? { completedAt: "desc" } : { dueAt: "asc" };
}

export interface TaskLike {
  dueAt: Date | string;
  completedAt?: Date | string | null;
}

/** Which tab a task falls in. */
export function tabOf(t: TaskLike, now: Date): TaskTab {
  if (t.completedAt) return "completed";
  const due = new Date(t.dueAt).getTime();
  if (due < startOfDay(now).getTime()) return "overdue";
  if (due > endOfDay(now).getTime()) return "upcoming";
  return "due_today";
}

/** "Today", "Tomorrow", "Yesterday", else "Wed 10 Dec" (year added when not this year). */
export function dueLabel(dueAt: Date | string, now: Date): string {
  const d = new Date(dueAt);
  if (Number.isNaN(d.getTime())) return "";
  const days = Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  const opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" };
  if (d.getFullYear() !== now.getFullYear()) opts.year = "numeric";
  return d.toLocaleDateString("en-GB", opts).replace(",", "");
}

/** "Ruth Ahmed · Summit Plant Hire" — empty parts left out. */
export function associatedWith(t: { personName?: string; companyName?: string }): string {
  return [t.personName, t.companyName].map((x) => (x ?? "").trim()).filter(Boolean).join(" · ");
}

/** yyyy-mm-dd in local time, for <input type="date">. */
export function dateInputValue(d: Date | string): string {
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
}

/** A yyyy-mm-dd date input -> a due time at 09:00 local. */
export function dueFromDateInput(v: string): Date | null {
  const m = String(v ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 9, 0, 0, 0);
  return Number.isNaN(d.getTime()) ? null : d;
}

const str = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

export interface TaskCreateInput {
  title: string;
  type: TaskType;
  personName: string;
  companyName: string;
  tableId: string | null;
  rowId: string | null;
  dueAt: Date;
  assignedTo: string;
  attempt: number;
}

export function parseTaskCreate(body: unknown, defaults: { assignedTo: string; now: Date }):
  { ok: true; input: TaskCreateInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "invalid_body" };
  const b = body as Record<string, unknown>;
  const title = str(b.title, 300);
  if (!title) return { ok: false, error: "title_required" };
  const due = b.dueAt ? new Date(String(b.dueAt)) : addDays(defaults.now, 1);
  if (Number.isNaN(due.getTime())) return { ok: false, error: "invalid_due" };
  return {
    ok: true,
    input: {
      title,
      type: isTaskType(b.type) ? b.type : "todo",
      personName: str(b.personName, 200),
      companyName: str(b.companyName, 200),
      tableId: str(b.tableId, 60) || null,
      rowId: str(b.rowId, 60) || null,
      dueAt: due,
      assignedTo: str(b.assignedTo, 120) || defaults.assignedTo,
      attempt: Math.max(1, Math.min(99, Math.round(Number(b.attempt) || 1))),
    },
  };
}

export interface TaskPatch {
  title?: string;
  type?: TaskType;
  dueAt?: Date;
  assignedTo?: string;
  completedAt?: Date | null;
}

/** PATCH body -> prisma update data. `completed: true|false` toggles completion. */
export function parseTaskPatch(body: unknown, now: Date): { ok: true; patch: TaskPatch } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "invalid_body" };
  const b = body as Record<string, unknown>;
  const patch: TaskPatch = {};
  if ("title" in b) {
    const t = str(b.title, 300);
    if (!t) return { ok: false, error: "title_required" };
    patch.title = t;
  }
  if ("type" in b) {
    if (!isTaskType(b.type)) return { ok: false, error: "invalid_type" };
    patch.type = b.type;
  }
  if ("dueAt" in b) {
    const d = new Date(String(b.dueAt ?? ""));
    if (Number.isNaN(d.getTime())) return { ok: false, error: "invalid_due" };
    patch.dueAt = d;
  }
  if ("assignedTo" in b) patch.assignedTo = str(b.assignedTo, 120);
  if ("completed" in b) patch.completedAt = b.completed === true ? now : null;
  if (Object.keys(patch).length === 0) return { ok: false, error: "nothing_to_change" };
  return { ok: true, patch };
}

/** Where "Start N tasks" goes: the first call task's person on the call screen. */
export function startHref(tasks: Array<{ type: string; tableId: string | null; rowId: string | null }>): string {
  const call = tasks.find((t) => t.type === "call" && t.rowId) ?? tasks.find((t) => t.rowId);
  if (!call || !call.rowId) return "/app/calls";
  const q = new URLSearchParams();
  if (call.tableId) q.set("table", call.tableId);
  q.set("row", call.rowId);
  return `/app/calls?${q.toString()}`;
}
