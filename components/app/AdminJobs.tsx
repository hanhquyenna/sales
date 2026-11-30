"use client";
import { useMemo, useState } from "react";
import { EmptyLine } from "@/components/ui/EmptyState";
import { useRouter } from "next/navigation";
import { useToasts } from "./Toasts";

export interface JobRow {
  id: string; type: string; status: string; vendor: string | null; workspaceName: string;
  assignedTo: string | null; lastUpdateAt: string; slaDueAt: string | null; stale: boolean; createdAt: string;
  error: string | null;
}

const PILL: Record<string, string> = { queued: "pill-grey", running: "pill-yellow", done: "pill-green", failed: "pill-red" };

export default function AdminJobs({ jobs }: { jobs: JobRow[] }) {
  const router = useRouter();
  const { push } = useToasts();
  const [filter, setFilter] = useState("all");
  const [reportId, setReportId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [assignee, setAssignee] = useState("");
  const [status, setStatus] = useState("running");

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: jobs.length };
    jobs.forEach((j) => { c[j.status] = (c[j.status] ?? 0) + 1; });
    c.stale = jobs.filter((j) => j.stale).length;
    return c;
  }, [jobs]);
  const tallies = useMemo(() => {
    const t: Record<string, { done: number; failed: number }> = {};
    jobs.forEach((j) => {
      const a = j.assignedTo || "(unassigned)";
      t[a] = t[a] ?? { done: 0, failed: 0 };
      if (j.status === "done") t[a].done++;
      if (j.status === "failed") t[a].failed++;
    });
    return t;
  }, [jobs]);
  const visible = jobs.filter((j) => filter === "all" ? true : filter === "stale" ? j.stale : j.status === filter);

  async function submitReport() {
    const res = await fetch("/api/jobs/report", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: reportId, status, note, assignedTo: assignee || undefined }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { push("Report failed", j.error || ""); return; }
    push("Report saved", "Status history + heartbeat updated.");
    setReportId(null); setNote("");
    router.refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {["all", "queued", "running", "done", "failed", "stale"].map((s) => (
          <button key={s} onClick={() => setFilter(s)}
            className={`flex h-7 items-center rounded-md px-3 text-[13px] font-medium ${filter === s ? "bg-ink text-white" : "bg-white ring-1 ring-line"} ${s === "stale" && (counts.stale ?? 0) > 0 ? "text-[#b3261e]" : ""}`}>
            {s} ({counts[s] ?? 0})
          </button>
        ))}
      </div>
      {Object.keys(tallies).length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-ink-soft">
          {Object.entries(tallies).map(([a, t]) => (
            <span key={a} className="rounded-md border border-line bg-white px-2.5 py-1">{a}: ✓ {t.done} done · ✕ {t.failed} failed</span>
          ))}
        </div>
      )}
      <div className="mt-4 overflow-hidden rounded-2xl bg-white ring-1 ring-line">
        {visible.length === 0 ? (
          <EmptyLine>No results</EmptyLine>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs tracking-wide text-ink-soft">
              <th className="px-5 py-3">Type</th><th className="px-5 py-3">Workspace</th><th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Vendor</th><th className="px-5 py-3">Error</th><th className="px-5 py-3">Assigned</th><th className="px-5 py-3">Last report</th><th className="px-5 py-3"></th>
            </tr></thead>
            <tbody>
              {visible.map((j) => (
                <tr key={j.id} className={`border-b border-line/60 ${j.stale || j.status === "failed" ? "bg-red-50" : ""}`}>
                  <td className="px-5 py-3 font-medium">{j.type}</td>
                  <td className="px-5 py-3">{j.workspaceName}</td>
                  <td className="px-5 py-3">
                    <span className={`pill ${PILL[j.status] ?? "pill-grey"}`}>{j.status}</span>
                    {j.stale && <span className="pill pill-red ml-1.5">Overdue - no report</span>}
                  </td>
                  <td className="px-5 py-3">{j.vendor ?? "-"}</td>
                  <td className="px-5 py-3">{j.error ? <span className="font-medium text-[#b3261e]">{j.error}</span> : "-"}</td>
                  <td className="px-5 py-3">{j.assignedTo ?? "-"}</td>
                  <td className="px-5 py-3">{new Date(j.lastUpdateAt).toLocaleString("en-GB")}</td>
                  <td className="px-5 py-3">
                    <button onClick={() => { setReportId(reportId === j.id ? null : j.id); setStatus(j.status === "queued" ? "running" : j.status); }} className="rounded-full bg-cream-dark px-3 py-1 text-xs font-semibold">Report</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {reportId && (
        <div className="mt-4 rounded-2xl bg-white p-5 ring-1 ring-line">
          <div className="font-bold">Report result - job {reportId.slice(0, 8)}…</div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-8 rounded-md border border-line bg-white px-2.5 text-sm outline-none focus:border-[#b9b7b0]">
              {["running", "done", "failed"].map((s) => <option key={s}>{s}</option>)}
            </select>
            <input value={assignee} onChange={(e) => setAssignee(e.target.value)} placeholder="Assigned to (agent/operator)" className="h-8 rounded-md border border-line bg-white px-2.5 text-sm outline-none focus:border-[#b9b7b0]" />
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (required for failed)" className="h-8 rounded-md border border-line bg-white px-2.5 text-sm outline-none focus:border-[#b9b7b0]" />
          </div>
          <button onClick={submitReport} className="mt-3 inline-flex h-8 items-center rounded-md bg-accent px-4 text-sm font-medium text-white">Submit report</button>
        </div>
      )}
    </div>
  );
}
