"use client";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import AppPageHeader from "@/components/ui/AppPageHeader";
import { ATTENDEE_STATUS, MEETING_OUTCOMES, OUTCOME_COLOR, type MeetingOutcome } from "@/lib/meetings";
import MeetingPanel from "./MeetingPanel";
import { Credits, Dot, StatusText, When, fmtCreditsN, primaryBtn, sameDay, useIsClient, whenLabel } from "./ui";
import { firstName, type MeetingDTO } from "./types";

export type View = "list" | "board" | "calendar";
export type Tab = "all" | "needs" | "upcoming" | "past" | "orders";
const VIEWS: { key: View; label: string }[] = [
  { key: "list", label: "List" },
  { key: "board", label: "Board" },
  { key: "calendar", label: "Calendar" },
];
const TABS: { key: Tab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "needs", label: "Needs you" },
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
  { key: "orders", label: "Orders" },
];

function setUrl(params: Record<string, string | null>) {
  const u = new URL(window.location.href);
  for (const [k, v] of Object.entries(params)) {
    if (v == null || v === "") u.searchParams.delete(k);
    else u.searchParams.set(k, v);
  }
  window.history.replaceState(null, "", `${u.pathname}${u.search}`);
}

const startMs = (m: MeetingDTO) => (m.startAt ? new Date(m.startAt).getTime() : null);

/** Right-hand money/action cell: Accept, credits, or Free. */
function MoneyCell({ m, onAccept, busy }: { m: MeetingDTO; onAccept: () => void; busy: boolean }) {
  if (m.needsAccept) {
    return (
      <button type="button" disabled={busy}
        onClick={(e) => { e.stopPropagation(); onAccept(); }}
        className="inline-flex h-7 items-center rounded-lg bg-accent px-3 text-xs font-semibold text-white hover:bg-accent-dark disabled:opacity-50">
        Accept
      </button>
    );
  }
  if (m.outcome === "Completed") return <Credits credits={m.credits} />;
  if (m.outcome === "No show" || m.outcome === "Canceled") {
    return m.charged ? <Credits credits={m.credits} /> : <Credits free />;
  }
  return null;
}

export default function MeetingsView({
  initial, initialView, initialTab, initialId, initialSetup, initialWeek, initialNow, aiAvailable, setup,
}: {
  initialWeek: string | null;
  initialNow: number;
  initial: MeetingDTO[];
  initialView: View;
  initialTab: Tab;
  initialId: string | null;
  initialSetup: boolean;
  aiAvailable: boolean;
  setup: ReactNode;
}) {
  const [meetings, setMeetings] = useState(initial);
  const [view, setView] = useState<View>(initialView);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [openId, setOpenId] = useState<string | null>(initialId);
  const [showSetup, setShowSetup] = useState(initialSetup);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [now, setNow] = useState(initialNow);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);

  const upd = useCallback((m: MeetingDTO) => setMeetings((list) => list.map((x) => (x.id === m.id ? m : x))), []);

  const real = useMemo(() => meetings.filter((m) => m.isMeeting), [meetings]);
  const needsCount = real.filter((m) => m.needsAccept).length;

  const rows = useMemo(() => {
    let list = real;
    if (tab === "needs") list = real.filter((m) => m.needsAccept);
    if (tab === "upcoming") list = real.filter((m) => (startMs(m) ?? 0) >= now - 60 * 60 * 1000 && m.outcome !== "Canceled");
    if (tab === "past") list = real.filter((m) => startMs(m) != null && startMs(m)! < now - 60 * 60 * 1000);
    const rank = (m: MeetingDTO) => (m.needsAccept ? 0 : (startMs(m) ?? 0) >= now ? 1 : 2);
    return list.slice().sort((a, b) => {
      const r = rank(a) - rank(b);
      if (r !== 0) return r;
      const sa = startMs(a) ?? 0, sb = startMs(b) ?? 0;
      return rank(a) === 2 ? sb - sa : sa - sb;
    });
  }, [real, tab, now]);

  const open = openId ? meetings.find((m) => m.id === openId) ?? null : null;

  function chooseView(v: View) { setView(v); setUrl({ view: v === "list" ? null : v }); }
  function chooseTab(t: Tab) { setTab(t); setUrl({ tab: t === "all" ? null : t }); if (t === "orders") openMeeting(null); }
  function openMeeting(id: string | null) { setOpenId(id); setUrl({ id }); }
  function toggleSetup(v?: boolean) {
    const next = v ?? !showSetup;
    setShowSetup(next);
    setUrl({ setup: next ? "1" : null });
  }

  async function accept(m: MeetingDTO) {
    setBusyId(m.id);
    try {
      const res = await fetch(`/api/meetings/${m.id}/accept`, { method: "POST" });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j.meeting) upd(j.meeting as MeetingDTO);
    } finally {
      setBusyId(null);
    }
  }

  const actions = (
    <>
      <div className="flex overflow-hidden rounded-lg ring-1 ring-line dark:ring-[#3a3a38]">
        {VIEWS.map((v) => (
          <button key={v.key} type="button" onClick={() => chooseView(v.key)}
            className={`h-9 px-3.5 text-sm font-medium ${view === v.key ? "bg-ink text-white dark:bg-white dark:text-ink" : "bg-white text-ink hover:bg-cream dark:bg-[#1f1f1e] dark:text-white"}`}>
            {v.label}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => toggleSetup()} className={primaryBtn}>+ Book meetings</button>
    </>
  );

  return (
    <div>
      <AppPageHeader title="Meetings" actions={actions} />
      {showSetup && <div className="mt-5">{setup}</div>}

      {view === "list" && (
        <div className="mt-4 flex gap-6 border-b border-line text-sm dark:border-[#3a3a38]">
          {TABS.map((t) => (
            <button key={t.key} type="button" onClick={() => chooseTab(t.key)}
              className={`-mb-px flex items-center gap-1.5 border-b-2 pb-2 ${tab === t.key ? "border-ink font-semibold dark:border-white" : "border-transparent hover:border-line"}`}>
              {t.label}
              {t.key === "needs" && needsCount > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded bg-ink px-1 text-[10px] font-bold text-white dark:bg-white dark:text-ink">{needsCount}</span>
              )}
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 flex overflow-hidden rounded-[24px] bg-white ring-1 ring-line dark:bg-[#1a1a19] dark:ring-[#3a3a38]">
        <div className="min-w-0 flex-1 overflow-x-auto">
          {view === "list" && tab === "orders" && <OrdersTable orders={meetings} />}
          {view === "list" && tab !== "orders" && (
            rows.length === 0 ? (
              <div className="px-6 py-10 text-center font-bold">No meetings</div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left dark:border-[#3a3a38]">
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Company</th>
                    <th className="px-4 py-3 font-medium">When</th>
                    {!open && <th className="px-4 py-3 font-medium">Attendees</th>}
                    {!open && <th className="px-4 py-3 font-medium">Status</th>}
                    {!open && <th className="px-4 py-3" />}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((m) => (
                    <tr key={m.id} onClick={() => openMeeting(m.id)}
                      className={`cursor-pointer border-b border-line/60 last:border-0 dark:border-[#3a3a38]/60 ${openId === m.id ? "bg-cream/70 dark:bg-[#2c2c2b]" : "hover:bg-cream/50 dark:hover:bg-[#2c2c2b]"}`}>
                      <td className="whitespace-nowrap px-4 py-3 font-medium">{m.personName}</td>
                      <td className="whitespace-nowrap px-4 py-3">{m.companyName}</td>
                      <td className="whitespace-nowrap px-4 py-3"><When iso={m.startAt} /></td>
                      {!open && (
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-x-4 gap-y-1">
                            {m.attendees.map((a, i) => (
                              <StatusText key={i} color={ATTENDEE_STATUS[a.status].color} label={firstName(a.name)} />
                            ))}
                          </div>
                        </td>
                      )}
                      {!open && <td className="px-4 py-3"><StatusText color={OUTCOME_COLOR[m.outcome]} label={m.outcome} /></td>}
                      {!open && (
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <MoneyCell m={m} busy={busyId === m.id} onAccept={() => accept(m)} />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}
          {view === "board" && <Board meetings={real} busyId={busyId} onAccept={accept} onOpen={openMeeting} />}
          {view === "calendar" && <CalendarWeek meetings={real} now={now} onOpen={openMeeting} openId={openId} initialWeek={initialWeek} />}
        </div>
        {open && !(view === "list" && tab === "orders") && (
          <div className="w-[460px] shrink-0">
            <MeetingPanel
              key={open.id}
              meeting={open}
              aiAvailable={aiAvailable}
              onChange={upd}
              onClose={() => openMeeting(null)}
              onBookFollowUp={() => { toggleSetup(true); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------- Orders (the original orders table) ----------------
function OrdersTable({ orders }: { orders: MeetingDTO[] }) {
  if (orders.length === 0) return <div className="px-6 py-10 text-center font-bold">No orders</div>;
  return (
    <table className="w-full text-sm">
      <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
        <th className="px-5 py-3">Contact</th><th className="px-5 py-3">Brief</th>
        <th className="px-5 py-3">Credits</th><th className="px-5 py-3">Stage</th><th className="px-5 py-3">Scheduled</th>
      </tr></thead>
      <tbody>
        {orders.map((o) => (
          <tr key={o.id} className="border-b border-line/60 hover:bg-cream/60">
            <td className="px-5 py-3">
              <Link href={`/app/orders/${o.id}`} className="font-medium hover:underline">{o.personName}</Link>
              <span className="block text-xs text-ink-soft">{o.companyName}</span>
            </td>
            <td className="max-w-[280px] truncate px-5 py-3 text-ink-soft">{o.brief}</td>
            <td className="px-5 py-3">{fmtCreditsN(o.credits)}</td>
            <td className="px-5 py-3"><span className={`pill ${o.stage.pill}`}>{o.stage.label}</span></td>
            <td className="px-5 py-3">{o.startAt ? <When iso={o.startAt} full /> : "-"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ---------------- Board ----------------
const BOARD_ORDER: MeetingOutcome[] = ["Scheduled", "Rescheduled", "Completed", "No show", "Canceled"];

function Board({ meetings, busyId, onAccept, onOpen }: {
  meetings: MeetingDTO[]; busyId: string | null; onAccept: (m: MeetingDTO) => void; onOpen: (id: string) => void;
}) {
  return (
    <div className="grid min-w-[900px] grid-cols-5 gap-3 p-3">
      {BOARD_ORDER.map((o) => {
        const col = meetings
          .filter((m) => m.outcome === o)
          .sort((a, b) => (startMs(a) ?? 0) - (startMs(b) ?? 0));
        return (
          <div key={o} className="min-h-[420px] rounded-xl bg-cream/60 p-2 dark:bg-[#232322]">
            <div className="flex items-center justify-between px-1.5 py-1.5 text-sm">
              <StatusText color={OUTCOME_COLOR[o]} label={o} className="font-medium" />
              <span>{col.length}</span>
            </div>
            <div className="mt-1 space-y-2">
              {col.map((m) => (
                <div key={m.id} role="button" tabIndex={0} onClick={() => onOpen(m.id)}
                  onKeyDown={(e) => e.key === "Enter" && onOpen(m.id)}
                  className="cursor-pointer rounded-lg bg-white p-2.5 text-sm ring-1 ring-line hover:ring-ink/30 dark:bg-[#1a1a19] dark:ring-[#3a3a38]">
                  <div className="font-semibold">{m.personName}</div>
                  <div>{m.companyName}</div>
                  <div><When iso={m.startAt} /></div>
                  <div className="mt-2 space-y-0.5">
                    {m.attendees.map((a, i) => (
                      <div key={i} className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-1.5"><Dot color={ATTENDEE_STATUS[a.status].color} /><span className="truncate">{firstName(a.name)}</span></span>
                        <span className="shrink-0">{ATTENDEE_STATUS[a.status].label}</span>
                      </div>
                    ))}
                  </div>
                  {m.needsAccept ? (
                    <button type="button" disabled={busyId === m.id}
                      onClick={(e) => { e.stopPropagation(); onAccept(m); }}
                      className="mt-2 h-8 w-full rounded-lg bg-accent text-sm font-semibold text-white hover:bg-accent-dark disabled:opacity-50">
                      Accept
                    </button>
                  ) : (m.outcome === "Completed" || m.outcome === "No show" || m.outcome === "Canceled") ? (
                    <div className="mt-2"><MoneyCell m={m} busy={false} onAccept={() => {}} /></div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------------- Calendar ----------------
const HOUR_START = 8;
const HOUR_END = 17;
const HOUR_PX = 52;

function mondayOf(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const wd = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - wd);
  return x;
}

function CalendarWeek({ meetings, now, onOpen, openId, initialWeek }: {
  meetings: MeetingDTO[]; now: number; onOpen: (id: string) => void; openId: string | null; initialWeek: string | null;
}) {
  const [weekStart, setWeekStart] = useState<Date>(() => {
    if (initialWeek) { const d = new Date(`${initialWeek}T00:00:00`); if (!Number.isNaN(d.getTime())) return mondayOf(d); }
    return mondayOf(new Date());
  });
  const client = useIsClient();
  const days = Array.from({ length: 5 }, (_, i) => { const d = new Date(weekStart); d.setDate(d.getDate() + i); return d; });
  const friday = days[4]!;
  const pad = (n: number) => String(n).padStart(2, "0");

  function go(delta: number | null) {
    const next = delta == null ? mondayOf(new Date()) : new Date(weekStart.getTime() + delta * 7 * 86400000);
    const m = mondayOf(next);
    setWeekStart(m);
    setUrl({ week: delta == null ? null : `${m.getFullYear()}-${pad(m.getMonth() + 1)}-${pad(m.getDate())}` });
  }

  const sameMonth = weekStart.getMonth() === friday.getMonth();
  const range = sameMonth
    ? `${weekStart.getDate()} – ${friday.getDate()} ${friday.toLocaleDateString("en-GB", { month: "short" })}`
    : `${weekStart.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – ${friday.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;

  const hours = Array.from({ length: HOUR_END - HOUR_START }, (_, i) => HOUR_START + i);
  const nowD = new Date(now);
  const legend = MEETING_OUTCOMES.filter((o) => meetings.some((m) => m.outcome === o));
  const navBtn = "flex h-9 min-w-9 items-center justify-center rounded-lg px-2.5 text-sm ring-1 ring-line hover:bg-cream dark:ring-[#3a3a38] dark:hover:bg-[#2c2c2b]";

  // Hour positions depend on the viewer's time zone, so draw on the client only.
  if (!client) return <div className="min-h-[480px] min-w-[640px] p-4" />;

  return (
    <div className="min-w-[640px] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-4 text-sm">
          {legend.map((o) => <StatusText key={o} color={OUTCOME_COLOR[o]} label={o} />)}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => go(null)} className={navBtn}>Today</button>
          <button type="button" aria-label="Previous week" onClick={() => go(-1)} className={navBtn}>‹</button>
          <button type="button" aria-label="Next week" onClick={() => go(1)} className={navBtn}>›</button>
          <span className="ml-1 text-sm font-semibold">{range}</span>
        </div>
      </div>
      <div className="grid grid-cols-[52px_repeat(5,minmax(0,1fr))] border-t border-line text-sm dark:border-[#3a3a38]">
        <div />
        {days.map((d) => {
          const today = sameDay(d, nowD);
          return (
            <div key={d.toISOString()} className={`border-l border-line px-2 py-2 font-medium dark:border-[#3a3a38] ${today ? "text-[#2563eb]" : ""}`}>
              {d.toLocaleDateString("en-GB", { weekday: "short" })} {d.getDate()}
            </div>
          );
        })}
        <div className="relative">
          {hours.map((h) => (
            <div key={h} style={{ height: HOUR_PX }} className="border-t border-line pr-2 pt-1 text-right text-xs dark:border-[#3a3a38]">{pad(h)}:00</div>
          ))}
        </div>
        {days.map((d) => {
          const dayMeetings = meetings.filter((m) => m.startAt && sameDay(new Date(m.startAt), d));
          const today = sameDay(d, nowD);
          const nowTop = ((nowD.getHours() + nowD.getMinutes() / 60) - HOUR_START) * HOUR_PX;
          return (
            <div key={d.toISOString()} className="relative border-l border-line dark:border-[#3a3a38]" style={{ height: hours.length * HOUR_PX }}>
              {hours.map((h, i) => (
                <div key={h} className="absolute inset-x-0 border-t border-line dark:border-[#3a3a38]" style={{ top: i * HOUR_PX }} />
              ))}
              {today && nowTop >= 0 && nowTop <= hours.length * HOUR_PX && (
                <div className="absolute inset-x-0 z-10 h-0.5 bg-[#dc2626]" style={{ top: nowTop }} />
              )}
              {dayMeetings.map((m) => {
                const s = new Date(m.startAt!);
                const top = Math.max(0, ((s.getHours() + s.getMinutes() / 60) - HOUR_START) * HOUR_PX);
                const height = Math.max(22, (m.durationMin / 60) * HOUR_PX - 2);
                if (top > hours.length * HOUR_PX) return null;
                const canceled = m.outcome === "Canceled";
                return (
                  <button key={m.id} type="button" onClick={() => onOpen(m.id)}
                    className={`absolute inset-x-1 z-20 overflow-hidden rounded-md border-l-[3px] bg-white px-2 py-1 text-left text-xs shadow-sm ring-1 ring-line hover:ring-ink/30 dark:bg-[#1f1f1e] dark:ring-[#3a3a38] ${openId === m.id ? "ring-ink/40" : ""}`}
                    style={{ top: top + 1, height, borderLeftColor: OUTCOME_COLOR[m.outcome] }}>
                    <div className={`truncate font-semibold ${canceled ? "line-through" : ""}`}>{m.personName}</div>
                    <div className="truncate">{m.companyName}</div>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
