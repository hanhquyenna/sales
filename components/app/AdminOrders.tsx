"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { EmptyLine } from "@/components/ui/EmptyState";
import { useRouter } from "next/navigation";
import { REPORT_TRANSITIONS } from "@/lib/guarantee";
import { ORDER_FILTERS, type OrderFilter } from "@/lib/monitor";
import { useToasts } from "./Toasts";

export interface OrderRow {
  id: string; personName: string; companyName: string; type: string; credits: number; status: string;
  workspaceName: string; ownerId: string | null; assignedTo: string | null; lastUpdateAt: string; slaDueAt: string | null; stale: boolean;
}

const PILL: Record<string, string> = {
  received: "pill-grey", in_progress: "pill-yellow", booked: "pill-yellow",
  held: "pill-green", no_show: "pill-red", refunded: "pill-grey", failed: "pill-red",
  cancelled: "pill-grey",
};

// The filter set itself (ORDER_FILTERS / OrderFilter) lives in
// lib/monitor.ts — see the note there; it must stay importable from
// the server page that validates the ?filter= deep-link.
const inputCls = "h-8 w-full rounded-md border border-line bg-white px-2.5 text-sm outline-none focus:border-[#b9b7b0]";

export default function AdminOrders({ orders, initialFilter = "all" }: { orders: OrderRow[]; initialFilter?: OrderFilter }) {
  const router = useRouter();
  const { push } = useToasts();
  const [filter, setFilter] = useState<string>(initialFilter);
  const [reportId, setReportId] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [assignee, setAssignee] = useState("");
  const [ev, setEv] = useState({ scheduledAt: "", attendeeName: "", attendeeEmail: "", attendeeTitle: "", attendeeCompany: "", meetingLink: "", supplier: "", inviteAccepted: false, attendanceConfirmed: false });
  const [error, setError] = useState("");

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: orders.length };
    orders.forEach((o) => { c[o.status] = (c[o.status] ?? 0) + 1; });
    c.stale = orders.filter((o) => o.stale).length;
    return c;
  }, [orders]);
  const tallies = useMemo(() => {
    const t: Record<string, { held: number; failed: number; noShow: number }> = {};
    orders.forEach((o) => {
      const a = o.assignedTo || "(unassigned)";
      t[a] = t[a] ?? { held: 0, failed: 0, noShow: 0 };
      if (o.status === "held") t[a].held++;
      if (o.status === "failed") t[a].failed++;
      if (o.status === "no_show") t[a].noShow++;
    });
    return t;
  }, [orders]);
  const visible = orders.filter((o) => filter === "all" ? true : filter === "stale" ? o.stale : o.status === filter);
  const current = orders.find((o) => o.id === reportId);
  const allowed = current ? (REPORT_TRANSITIONS[current.status] ?? []) : [];

  function openReport(o: OrderRow) {
    setReportId(reportId === o.id ? null : o.id);
    setStatus((REPORT_TRANSITIONS[o.status] ?? [])[0] ?? "");
    setEv({ scheduledAt: "", attendeeName: o.personName, attendeeEmail: "", attendeeTitle: "", attendeeCompany: o.companyName, meetingLink: "", supplier: "", inviteAccepted: false, attendanceConfirmed: false });
    setError("");
  }

  async function submitReport() {
    setError("");
    const evidence: Record<string, unknown> = {};
    if (ev.scheduledAt) evidence.scheduledAt = new Date(ev.scheduledAt).toISOString();
    for (const k of ["attendeeName", "attendeeEmail", "attendeeTitle", "attendeeCompany", "meetingLink", "supplier"] as const) {
      if (ev[k]) evidence[k] = ev[k];
    }
    if (ev.inviteAccepted) evidence.inviteAccepted = true;
    if (ev.attendanceConfirmed) evidence.attendanceConfirmed = true;
    const res = await fetch("/api/upgrades/report", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: reportId, status: status || undefined, note, assignedTo: assignee || undefined, evidence }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { setError(j.error || "Report failed"); return; }
    push("Report saved", j.refunded ? `Order failed - refunded ${j.refunded.toLocaleString("en-US")} credits.` : "Status history + heartbeat updated.");
    setReportId(null); setNote("");
    router.refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {ORDER_FILTERS.map((s) => (
          <button key={s} onClick={() => setFilter(s)}
            className={`flex h-7 items-center rounded-md px-3 text-[13px] font-medium ${filter === s ? "bg-ink text-white" : "bg-white ring-1 ring-line"} ${(s === "stale" || s === "no_show") && (counts[s] ?? 0) > 0 ? "text-[#b3261e]" : ""}`}>
            {s} ({counts[s] ?? 0})
          </button>
        ))}
      </div>
      {Object.keys(tallies).length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-ink-soft">
          {Object.entries(tallies).map(([a, t]) => (
            <span key={a} className="rounded-md border border-line bg-white px-2.5 py-1">{a}: ✓ {t.held} held · no-show {t.noShow} · ✕ {t.failed} failed</span>
          ))}
        </div>
      )}
      <div className="mt-4 overflow-hidden rounded-2xl bg-white ring-1 ring-line">
        {visible.length === 0 ? (
          <EmptyLine>No results</EmptyLine>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs tracking-wide text-ink-soft">
              <th className="px-5 py-3">Person</th><th className="px-5 py-3">Workspace</th><th className="px-5 py-3">Type</th>
              <th className="px-5 py-3">Status</th><th className="px-5 py-3">Assigned</th><th className="px-5 py-3">Last report</th><th className="px-5 py-3"></th>
            </tr></thead>
            <tbody>
              {visible.map((o) => (
                <tr key={o.id} className={`border-b border-line/60 ${o.stale || o.status === "failed" || o.status === "no_show" ? "bg-red-50" : ""}`}>
                  <td className="px-5 py-3 font-medium">{o.personName}<span className="block text-xs font-normal text-ink-soft">{o.companyName}</span></td>
                  <td className="px-5 py-3">
                    {o.ownerId ? (
                      <Link href={`/admin/users/${o.ownerId}`} className="hover:underline">{o.workspaceName}</Link>
                    ) : (
                      o.workspaceName
                    )}
                  </td>
                  <td className="px-5 py-3">{o.type === "call" ? "Call" : "Meeting"}</td>
                  <td className="px-5 py-3">
                    <span className={`pill ${PILL[o.status] ?? "pill-grey"}`}>{o.status}</span>
                    {o.stale && <span className="pill pill-red ml-1.5">Overdue - no report</span>}
                  </td>
                  <td className="px-5 py-3">{o.assignedTo ?? "-"}</td>
                  <td className="px-5 py-3">{new Date(o.lastUpdateAt).toLocaleString("en-GB")}</td>
                  <td className="px-5 py-3">
                    <button onClick={() => openReport(o)} className="rounded-full bg-cream-dark px-3 py-1 text-xs font-semibold">Report result</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {current && (
        <div className="mt-4 rounded-2xl bg-white p-5 ring-1 ring-line">
          <div className="font-bold">Report result - {current.personName} ({current.status})</div>
          <p className="mt-1 text-xs text-ink-soft">
            Transitions allowed from “{current.status}”: {allowed.join(", ") || "none - terminal, or a no-show the customer must resolve"}.{" "}
            “Booked” requires full invite evidence validated against the order definition + source row. “Held” requires the meeting time to have passed + attendance confirmed.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
              <option value="">(progress note only)</option>
              {allowed.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input value={assignee} onChange={(e) => setAssignee(e.target.value)} placeholder="Assigned to (supplier/operator)" className={inputCls} />
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (required for failed / no-show)" className={inputCls} />
          </div>
          {(status === "booked" || status === "held" || status === "no_show" || status === "") && (
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <label className="block"><span className="text-xs font-semibold">Scheduled date-time</span>
                <input type="datetime-local" value={ev.scheduledAt} onChange={(e) => setEv({ ...ev, scheduledAt: e.target.value })} className={inputCls} /></label>
              <label className="block"><span className="text-xs font-semibold">Attendee name</span>
                <input value={ev.attendeeName} onChange={(e) => setEv({ ...ev, attendeeName: e.target.value })} className={inputCls} /></label>
              <label className="block"><span className="text-xs font-semibold">Attendee work email</span>
                <input value={ev.attendeeEmail} onChange={(e) => setEv({ ...ev, attendeeEmail: e.target.value })} className={inputCls} /></label>
              <label className="block"><span className="text-xs font-semibold">Attendee title</span>
                <input value={ev.attendeeTitle} onChange={(e) => setEv({ ...ev, attendeeTitle: e.target.value })} className={inputCls} /></label>
              <label className="block"><span className="text-xs font-semibold">Attendee company</span>
                <input value={ev.attendeeCompany} onChange={(e) => setEv({ ...ev, attendeeCompany: e.target.value })} className={inputCls} /></label>
              <label className="block"><span className="text-xs font-semibold">Meeting link / invite ref</span>
                <input value={ev.meetingLink} onChange={(e) => setEv({ ...ev, meetingLink: e.target.value })} className={inputCls} /></label>
              <label className="block"><span className="text-xs font-semibold">Supplier used</span>
                <input value={ev.supplier} onChange={(e) => setEv({ ...ev, supplier: e.target.value })} className={inputCls} /></label>
              <label className="flex items-end gap-2 pb-2 text-sm">
                <input type="checkbox" checked={ev.inviteAccepted} onChange={(e) => setEv({ ...ev, inviteAccepted: e.target.checked })} className="accent-[#0a7a44]" /> Invite accepted
              </label>
              <label className="flex items-end gap-2 pb-2 text-sm">
                <input type="checkbox" checked={ev.attendanceConfirmed} onChange={(e) => setEv({ ...ev, attendanceConfirmed: e.target.checked })} className="accent-[#0a7a44]" /> Attendance confirmed (for Held)
              </label>
            </div>
          )}
          {error && <div className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-[#b3261e] ring-1 ring-red-200">{error}</div>}
          <button onClick={submitReport} className="mt-4 inline-flex h-8 items-center rounded-md bg-accent px-4 text-sm font-medium text-white">Submit report</button>
        </div>
      )}
    </div>
  );
}
