"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AppPageHeader from "@/components/ui/AppPageHeader";
import { AppButton } from "@/components/ui/buttons";
import { useToasts } from "@/components/app/Toasts";
import {
  TASK_TABS, TASK_TYPES, associatedWith, dateInputValue, dueFromDateInput, dueLabel, startHref, tabOf,
  type TaskTab,
} from "@/lib/tasks";
import { Chevron } from "@/components/app/calls/ui";
import { useIsClient } from "@/components/app/meetings/ui";

export interface TaskRow {
  id: string;
  title: string;
  type: string;
  personName: string;
  companyName: string;
  tableId: string | null;
  rowId: string | null;
  dueAt: string;
  assignedTo: string;
  completedAt: string | null;
}

// Inline cells look like plain text until hovered or focused.
const cellInput =
  "h-8 w-full rounded-md border border-transparent bg-transparent px-2 text-[13px] outline-none hover:border-[#d9d9d6] focus:border-[#d9d9d6] focus:bg-white dark:hover:border-[#3a3a38] dark:focus:border-[#3a3a38] dark:focus:bg-[#1a1a19]";

export default function TasksClient({ initialTasks }: { initialTasks: TaskRow[] }) {
  const router = useRouter();
  const { push } = useToasts();
  const [tab, setTab] = useState<TaskTab>("due_today");
  const [tasks, setTasks] = useState<TaskRow[]>(initialTasks);
  const [dueToday, setDueToday] = useState<TaskRow[]>(initialTasks);
  const [loading, setLoading] = useState(false);
  const [editingDue, setEditingDue] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (tab === "due_today" && tasks === dueToday) return;
    setLoading(true);
    fetch(`/api/tasks?tab=${tab}`)
      .then((r) => r.json())
      .then((j) => {
        if (!alive) return;
        const list = Array.isArray(j.tasks) ? (j.tasks as TaskRow[]) : [];
        setTasks(list);
        if (tab === "due_today") setDueToday(list);
      })
      .catch(() => push("Couldn't load tasks"))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const patch = async (id: string, body: Record<string, unknown>): Promise<TaskRow | null> => {
    const res = await fetch(`/api/tasks/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    if (!res || !res.ok) { push("Task not saved"); return null; }
    const j = await res.json().catch(() => ({}));
    return (j.task as TaskRow) ?? null;
  };

  // Apply a saved task: keep it on this tab only if it still belongs here.
  const applySaved = (saved: TaskRow) => {
    const norm: TaskRow = {
      ...saved,
      dueAt: new Date(saved.dueAt).toISOString(),
      completedAt: saved.completedAt ? new Date(saved.completedAt).toISOString() : null,
    };
    const stays = tabOf(norm, new Date()) === tab;
    setTasks((list) => (stays ? list.map((t) => (t.id === norm.id ? norm : t)) : list.filter((t) => t.id !== norm.id)));
    setDueToday((list) => {
      const inToday = tabOf(norm, new Date()) === "due_today";
      const has = list.some((t) => t.id === norm.id);
      if (inToday) return has ? list.map((t) => (t.id === norm.id ? norm : t)) : [...list, norm];
      return list.filter((t) => t.id !== norm.id);
    });
  };

  const toggleDone = async (t: TaskRow) => {
    const done = !t.completedAt;
    const saved = await patch(t.id, { completed: done });
    if (saved) {
      applySaved(saved);
      if (done) push(`Completed · ${t.title}`);
    }
  };

  const saveField = async (t: TaskRow, field: "title" | "type" | "assignedTo" | "dueAt", value: string) => {
    if (field === "dueAt") {
      const d = dueFromDateInput(value);
      if (!d) return;
      const old = new Date(t.dueAt);
      d.setHours(old.getHours(), old.getMinutes(), 0, 0);
      if (d.getTime() === old.getTime()) return;
      const saved = await patch(t.id, { dueAt: d.toISOString() });
      if (saved) applySaved(saved);
      return;
    }
    if ((t[field] ?? "") === value) return;
    if (field === "title" && !value.trim()) return;
    const saved = await patch(t.id, { [field]: value });
    if (saved) applySaved(saved);
  };

  const n = dueToday.length;
  const now = new Date();
  const client = useIsClient();

  return (
    <div>
      <AppPageHeader
        title="Tasks"
        actions={
          <AppButton primary disabled={n === 0} onClick={() => router.push(startHref(dueToday))} className="h-9 px-4 text-sm font-semibold">
            {n === 1 ? "Start 1 task" : `Start ${n} tasks`}
          </AppButton>
        }
      />

      <div role="tablist" className="mt-4 flex gap-6 border-b border-line dark:border-[#2c2c2b]">
        {TASK_TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`-mb-px border-b-2 px-0.5 pb-2.5 text-sm font-medium ${tab === t.key ? "border-ink text-ink dark:border-white dark:text-white" : "border-transparent hover:border-line"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[760px] text-[13px]">
          <thead>
            <tr className="border-b border-line text-left font-semibold dark:border-[#2c2c2b]">
              <th className="w-10 px-3 py-2.5"><span className="sr-only">Done</span></th>
              <th className="px-2 py-2.5 font-semibold">Title</th>
              <th className="w-32 px-2 py-2.5 font-semibold">Type</th>
              <th className="px-2 py-2.5 font-semibold">Associated with</th>
              <th className="w-40 px-2 py-2.5 font-semibold">Due date</th>
              <th className="w-44 px-2 py-2.5 font-semibold">Assigned to</th>
            </tr>
          </thead>
          <tbody className={loading ? "opacity-60" : ""}>
            {tasks.length === 0 && !loading && (
              <tr><td colSpan={6} className="px-3 py-10 text-center text-sm font-semibold">No tasks</td></tr>
            )}
            {tasks.map((t) => (
              <tr key={t.id} className="border-b border-line/70 hover:bg-cream/50 dark:border-[#2c2c2b] dark:hover:bg-[#1f1f1e]">
                <td className="px-3 py-1.5">
                  <input
                    type="checkbox"
                    aria-label={t.completedAt ? `Reopen ${t.title}` : `Complete ${t.title}`}
                    checked={!!t.completedAt}
                    onChange={() => toggleDone(t)}
                    className="h-4 w-4 cursor-pointer accent-[#0a7a44]"
                  />
                </td>
                <td className="px-0.5 py-1">
                  <input
                    aria-label="Title"
                    defaultValue={t.title}
                    onBlur={(e) => saveField(t, "title", e.target.value.trim())}
                    onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                    className={`${cellInput} font-semibold ${t.completedAt ? "line-through" : ""}`}
                  />
                </td>
                <td className="px-0.5 py-1">
                  <div className="group relative">
                    <select
                      aria-label="Type"
                      value={t.type}
                      onChange={(e) => saveField(t, "type", e.target.value)}
                      className={`${cellInput} cursor-pointer appearance-none pr-7`}
                    >
                      {TASK_TYPES.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
                    </select>
                    <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"><Chevron /></span>
                  </div>
                </td>
                <td className="px-2 py-1">{associatedWith(t)}</td>
                <td className="px-0.5 py-1">
                  {editingDue === t.id ? (
                    <input
                      type="date"
                      autoFocus
                      aria-label="Due date"
                      defaultValue={dateInputValue(t.dueAt)}
                      onBlur={(e) => { setEditingDue(null); saveField(t, "dueAt", e.target.value); }}
                      onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setEditingDue(null); }}
                      className={`${cellInput} border-[#d9d9d6]`}
                    />
                  ) : (
                    <button type="button" onClick={() => setEditingDue(t.id)} className={`${cellInput} text-left`}>
                      {client ? dueLabel(t.dueAt, now) : ""}
                    </button>
                  )}
                </td>
                <td className="px-0.5 py-1">
                  <input
                    aria-label="Assigned to"
                    defaultValue={t.assignedTo}
                    onBlur={(e) => saveField(t, "assignedTo", e.target.value.trim())}
                    onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                    className={cellInput}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
