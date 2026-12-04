"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AFTER_STATUSES, ATTENDEE_STATUS, BEFORE_STATUSES, MEETING_OUTCOMES, OUTCOME_COLOR, VIDEO_LABEL,
  type Attendee, type AttendeeStatus, type MeetingOutcome,
} from "@/lib/meetings";
import { BAND_COLOR } from "@/lib/icp";
import { useToasts } from "@/components/app/Toasts";
import { Chevron, Chip, Credits, Select, StatusText, inputCls, primaryBtn, useIsClient } from "./ui";
import { firstName, initials, type MeetingDTO, type MeetingPrep, type MeetingRoom } from "./types";

type PanelTab = "overview" | "prep" | "room" | "recording" | "hubspot";
const TABS: { key: PanelTab; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "prep", label: "Prep" },
  { key: "room", label: "Room" },
  { key: "recording", label: "Recording" },
  { key: "hubspot", label: "HubSpot" },
];
const DURATIONS = [15, 30, 45, 60, 90, 120];

const pad = (n: number) => String(n).padStart(2, "0");
const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const timeKey = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export interface PanelProps {
  meeting: MeetingDTO;
  aiAvailable: boolean;
  onChange: (m: MeetingDTO) => void;
  onClose: () => void;
  onBookFollowUp: () => void;
}

export default function MeetingPanel({ meeting: m, aiAvailable, onChange, onClose, onBookFollowUp }: PanelProps) {
  const { push } = useToasts();
  const [tab, setTab] = useState<PanelTab>("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const dateRef = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("click", onDoc);
    return () => document.removeEventListener("click", onDoc);
  }, [menuOpen]);

  async function patch(body: Record<string, unknown>) {
    try {
      const res = await fetch(`/api/meetings/${m.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Couldn't save");
      if (j.meeting) onChange(j.meeting as MeetingDTO);
      return true;
    } catch (e) {
      push(e instanceof Error ? e.message : "Couldn't save");
      return false;
    }
  }

  async function ai<T>(kind: string): Promise<T | null> {
    try {
      const res = await fetch(`/api/meetings/${m.id}/ai`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Couldn't write this right now.");
      return j as T;
    } catch (e) {
      push(e instanceof Error ? e.message : "Couldn't write this right now.");
      return null;
    }
  }

  async function accept() {
    setBusy(true);
    try {
      const res = await fetch(`/api/meetings/${m.id}/accept`, { method: "POST" });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Couldn't accept");
      if (j.meeting) onChange(j.meeting as MeetingDTO);
      push("Accepted");
    } catch (e) {
      push(e instanceof Error ? e.message : "Couldn't accept");
    } finally {
      setBusy(false);
    }
  }

  async function menuAction(kind: "reschedule" | "notfit" | "cancel") {
    setMenuOpen(false);
    if (kind === "reschedule") {
      setTab("overview");
      await patch({ outcome: "Rescheduled" });
      setTimeout(() => dateRef.current?.focus(), 50);
      return;
    }
    if (kind === "notfit") {
      if (!window.confirm(`Mark ${m.personName} as not a fit and cancel the meeting?`)) return;
      await patch({ outcome: "Canceled", notFit: true });
      return;
    }
    if (!window.confirm(`Cancel the meeting with ${m.personName}?`)) return;
    await patch({ outcome: "Canceled" });
  }

  const prospect = m.attendees.find((a) => a.role === "prospect") ?? m.attendees[0];
  const prospectFirst = firstName(prospect?.name || m.personName);
  const startMs = m.startAt ? new Date(m.startAt).getTime() : null;

  return (
    <aside className="flex h-full min-h-[560px] flex-col border-l border-line bg-white dark:border-[#3a3a38] dark:bg-[#1a1a19]">
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <h2 className="truncate text-lg font-bold">{m.personName}</h2>
        <div className="flex shrink-0 items-center gap-2">
          <div className="relative" ref={menuRef}>
            <button
              type="button" aria-label="More" onClick={() => setMenuOpen((v) => !v)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-line hover:bg-cream dark:border-[#3a3a38]"
            >
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden><circle cx="3" cy="8" r="1.3" fill="currentColor" /><circle cx="8" cy="8" r="1.3" fill="currentColor" /><circle cx="13" cy="8" r="1.3" fill="currentColor" /></svg>
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-9 z-30 w-48 overflow-hidden rounded-xl bg-white py-1 shadow-lg ring-1 ring-line dark:bg-[#232322] dark:ring-[#3a3a38]">
                <button type="button" onClick={() => menuAction("reschedule")} className="block w-full px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">Pick another time</button>
                <button type="button" onClick={() => menuAction("notfit")} className="block w-full px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">Not a fit</button>
                <button type="button" onClick={() => menuAction("cancel")} className="block w-full px-3 py-2 text-left text-sm text-[#b3261e] hover:bg-cream dark:hover:bg-[#2c2c2b]">Cancel meeting</button>
              </div>
            )}
          </div>
          <button
            type="button" aria-label="Close" onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line hover:bg-cream dark:border-[#3a3a38]"
          >
            <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
        </div>
      </div>
      <div className="mt-3 flex gap-5 border-b border-line px-5 text-sm dark:border-[#3a3a38]">
        {TABS.map((t) => (
          <button
            key={t.key} type="button" onClick={() => setTab(t.key)}
            className={`-mb-px border-b-2 pb-2 ${tab === t.key ? "border-ink font-semibold text-ink dark:border-white dark:text-white" : "border-transparent text-ink hover:border-line dark:text-white"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {tab === "overview" && <Overview m={m} patch={patch} ai={ai} aiAvailable={aiAvailable} dateRef={dateRef} />}
        {tab === "prep" && <Prep m={m} patch={patch} ai={ai} aiAvailable={aiAvailable} />}
        {tab === "room" && <Room m={m} patch={patch} ai={ai} aiAvailable={aiAvailable} prospectFirst={prospectFirst} />}
        {tab === "recording" && <RecordingTab m={m} />}
        {tab === "hubspot" && <HubSpotTab m={m} />}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 dark:border-[#3a3a38]">
        <div className="min-w-0 text-sm">
          {tab === "overview" && m.outcome === "Completed" && <Credits credits={m.credits} />}
          {tab === "prep" && startMs != null && startMs > Date.now() && startMs - Date.now() < 86400000 && (
            <StatusText color={OUTCOME_COLOR.Scheduled} label={`Starts in ${startsIn(startMs - Date.now())}`} />
          )}
        </div>
        {tab === "overview" && (m.needsAccept ? (
          <button type="button" onClick={accept} disabled={busy} className={primaryBtn}>Accept</button>
        ) : (
          <button type="button" onClick={onBookFollowUp} className={primaryBtn}>Book follow-up</button>
        ))}
        {tab === "prep" && (
          m.videoLink ? (
            <a href={withProtocol(m.videoLink)} target="_blank" rel="noreferrer" className={primaryBtn}>Join meeting</a>
          ) : (
            <button type="button" disabled className={primaryBtn}>Join meeting</button>
          )
        )}
        {tab === "room" && (
          <a href={roomMailto(m, prospect)} className={primaryBtn}>Send to {prospectFirst}</a>
        )}
        {tab === "hubspot" && (
          <Link href="/app/settings/connections" className={primaryBtn}>Edit mapping</Link>
        )}
      </div>
    </aside>
  );
}

function startsIn(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60000));
  if (min < 60) return `${min} min`;
  const h = Math.round(min / 60);
  return `${h} h`;
}

function withProtocol(link: string): string {
  return /^https?:\/\//i.test(link) ? link : `https://${link}`;
}

function roomMailto(m: MeetingDTO, prospect: Attendee | undefined): string {
  const lines: string[] = [];
  if (m.room.agenda) lines.push(`Agenda: ${m.room.agenda}`);
  if (m.room.files.length) {
    lines.push("", "Shared with you:");
    for (const f of m.room.files) lines.push(`${f.label ? `${f.label}: ` : ""}${f.name}`);
  }
  if (m.room.nextSteps) lines.push("", `Next steps: ${m.room.nextSteps}`);
  const to = prospect?.email || m.person.email || "";
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(m.title)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

type Patch = (body: Record<string, unknown>) => Promise<boolean>;
type Ai = <T>(kind: string) => Promise<T | null>;

function SectionHead({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <div className="text-sm font-bold">{title}</div>
      {right}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[84px_1fr] items-center gap-2">
      <div className="text-sm">{label}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

// ---------------- Overview ----------------
function Overview({ m, patch, ai, aiAvailable, dateRef }: { m: MeetingDTO; patch: Patch; ai: Ai; aiAvailable: boolean; dateRef: React.RefObject<HTMLSelectElement | null> }) {
  const [title, setTitle] = useState(m.title);
  const [link, setLink] = useState(m.videoLink);
  const [notes, setNotes] = useState(m.notes);
  const [writing, setWriting] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [cardFor, setCardFor] = useState<number | null>(null);
  const [icpOpen, setIcpOpen] = useState(false);

  useEffect(() => { setTitle(m.title); setLink(m.videoLink); }, [m.title, m.videoLink]);

  const start = m.startAt ? new Date(m.startAt) : null;
  const started = !!start && start.getTime() <= Date.now();
  const curDate = start ? dateKey(start) : "";
  const curTime = start ? timeKey(start) : "";

  const dateOptions = useMemo(() => {
    const out: { key: string; label: string }[] = [];
    const base = new Date();
    base.setHours(12, 0, 0, 0);
    for (let i = -30; i <= 90; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const wd = d.getDay();
      if ((wd === 0 || wd === 6) && dateKey(d) !== curDate) continue;
      out.push({ key: dateKey(d), label: d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) });
    }
    if (curDate && !out.some((o) => o.key === curDate) && start) {
      out.unshift({ key: curDate, label: start.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) });
      out.sort((a, b) => a.key.localeCompare(b.key));
    }
    return out;
  }, [curDate]); // eslint-disable-line react-hooks/exhaustive-deps

  const timeOptions = useMemo(() => {
    const out: string[] = [];
    for (let h = 7; h <= 20; h++) for (let q = 0; q < 60; q += 15) out.push(`${pad(h)}:${pad(q)}`);
    if (curTime && !out.includes(curTime)) { out.push(curTime); out.sort(); }
    return out;
  }, [curTime]);

  function setWhen(date: string, time: string) {
    if (!date) return;
    const d = new Date(`${date}T${time || "10:00"}:00`);
    if (!Number.isNaN(d.getTime())) patch({ startAt: d.toISOString() });
  }

  function setAttendee(i: number, next: Partial<Attendee> | null) {
    const list = m.attendees.slice();
    if (next === null) list.splice(i, 1);
    else list[i] = { ...list[i]!, ...next };
    patch({ attendees: list });
  }

  async function addAttendee() {
    const name = newName.trim();
    if (!name) return;
    const ok = await patch({ attendees: [...m.attendees, { name, email: newEmail.trim(), role: "guest", status: started ? "joined" : "awaiting" }] });
    if (ok) { setNewName(""); setNewEmail(""); setAdding(false); }
  }

  async function summarise() {
    setWriting(true);
    const r = await ai<{ text: string }>("summary");
    setWriting(false);
    if (r?.text) { setNotes(r.text); patch({ notes: r.text }); }
  }

  const calUrl = m.calendarEventId
    ? m.calendarProvider === "microsoft" ? "https://outlook.office.com/calendar/" : "https://calendar.google.com/calendar/"
    : "";

  return (
    <div className="space-y-5">
      <section>
        <SectionHead
          title="Event"
          right={calUrl ? (
            <a href={calUrl} target="_blank" rel="noreferrer" className="text-sm hover:underline">
              {m.calendarProvider === "microsoft" ? "Outlook ↗" : "Google Calendar ↗"}
            </a>
          ) : undefined}
        />
        <div className="space-y-2">
          <Row label="Title">
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)}
              onBlur={() => title !== m.title && patch({ title })} />
          </Row>
          <Row label="When">
            <div className="flex gap-2">
              <Select ref={dateRef as React.Ref<HTMLSelectElement>} className="min-w-0 flex-1" value={curDate} onChange={(e) => setWhen(e.target.value, curTime)}>
                {!curDate && <option value="" />}
                {dateOptions.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
              </Select>
              <Select className="w-[92px]" value={curTime} disabled={!curDate} onChange={(e) => setWhen(curDate, e.target.value)}>
                {!curTime && <option value="" />}
                {timeOptions.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
              <Select className="w-[92px]" value={String(m.durationMin)} onChange={(e) => patch({ durationMin: Number(e.target.value) })}>
                {[...new Set([...DURATIONS, m.durationMin])].sort((a, b) => a - b).map((d) => <option key={d} value={d}>{d} min</option>)}
              </Select>
            </div>
          </Row>
          <Row label="Video">
            <div className="flex gap-2">
              <Select className="w-[150px] shrink-0" value={m.videoProvider} onChange={(e) => patch({ videoProvider: e.target.value })}>
                {!m.videoProvider && <option value="" />}
                {Object.entries(VIDEO_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
              <input className={inputCls} value={link} onChange={(e) => setLink(e.target.value)}
                onBlur={() => link !== m.videoLink && patch({ videoLink: link })} />
            </div>
          </Row>
          <Row label="Outcome">
            <Select dot={OUTCOME_COLOR[m.outcome]} value={m.outcome} onChange={(e) => patch({ outcome: e.target.value as MeetingOutcome })}>
              {MEETING_OUTCOMES.map((o) => <option key={o} value={o}>{o}</option>)}
            </Select>
          </Row>
        </div>
      </section>

      <section>
        <SectionHead title="Attendees" right={<Chip onClick={() => setAdding((v) => !v)}>+ Add</Chip>} />
        <div className="space-y-2">
          {m.attendees.map((a, i) => {
            const opts: AttendeeStatus[] = started ? AFTER_STATUSES : BEFORE_STATUSES;
            const list = opts.includes(a.status) ? opts : [a.status, ...opts];
            return (
              <div key={`${a.name}-${i}`} className="relative flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-white dark:bg-white dark:text-ink">{initials(a.name)}</span>
                <button type="button" onClick={() => setCardFor(cardFor === i ? null : i)} className="min-w-0 flex-1 truncate text-left text-sm hover:underline">{a.name}</button>
                {a.role === "guest" && (
                  <button type="button" aria-label={`Remove ${a.name}`} onClick={() => setAttendee(i, null)} className="px-1 text-sm">✕</button>
                )}
                <Select className="w-[130px] shrink-0" dot={ATTENDEE_STATUS[a.status].color} value={a.status}
                  onChange={(e) => setAttendee(i, { status: e.target.value as AttendeeStatus })}>
                  {list.map((s) => <option key={s} value={s}>{ATTENDEE_STATUS[s].label}</option>)}
                </Select>
                {cardFor === i && <PersonPopover m={m} a={a} onClose={() => setCardFor(null)} />}
              </div>
            );
          })}
          {adding && (
            <div className="flex gap-2">
              <input className={inputCls} placeholder="Name" value={newName} onChange={(e) => setNewName(e.target.value)} autoFocus />
              <input className={inputCls} placeholder="Email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addAttendee()} />
              <button type="button" onClick={addAttendee} className="h-9 shrink-0 rounded-lg bg-ink px-3 text-sm font-semibold text-white dark:bg-white dark:text-ink">Add</button>
            </div>
          )}
        </div>
      </section>

      {m.icp && (
        <section className="rounded-xl border border-line px-4 py-3 dark:border-[#3a3a38]">
          <button type="button" onClick={() => setIcpOpen((v) => !v)} className="flex w-full items-center justify-between gap-2">
            <span className="text-sm font-bold">ICP score</span>
            <span className="flex items-center gap-2">
              <StatusText color={BAND_COLOR[m.icp.band]} label={m.icp.band} className="text-sm" />
              <span className="text-base font-bold">{m.icp.score}</span>
              <Chevron className={`transition-transform ${icpOpen ? "rotate-180" : ""}`} />
            </span>
          </button>
          {icpOpen && (
            <div className="mt-2 space-y-1.5">
              {m.icp.matches.map((x, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <span className={`w-4 shrink-0 text-center ${x.matched ? "text-accent" : "text-[#8a8984]"}`}>{x.matched ? "✓" : "✕"}</span>
                  <span className="min-w-0 flex-1">{x.label}</span>
                  <span className="shrink-0 tabular-nums">{x.points > 0 ? `+${x.points}` : x.points}</span>
                </div>
              ))}
              <div className="flex justify-end pt-1">
                <Link href="/app/knowledge-hub/icp" className="inline-flex h-7 items-center rounded-lg border border-line px-2.5 text-xs font-medium hover:bg-cream dark:border-[#3a3a38]">Edit rules</Link>
              </div>
            </div>
          )}
        </section>
      )}

      <section>
        <SectionHead title="Notes" right={<Chip onClick={summarise} disabled={!aiAvailable || writing}>✦ Summarise call</Chip>} />
        <textarea
          className="min-h-[96px] w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-ink/40 dark:border-[#3a3a38] dark:bg-[#1f1f1e]"
          value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== m.notes && patch({ notes })}
        />
      </section>
    </div>
  );
}

function PersonPopover({ m, a, onClose }: { m: MeetingDTO; a: Attendee; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const t = setTimeout(() => document.addEventListener("click", onDoc), 0);
    return () => { clearTimeout(t); document.removeEventListener("click", onDoc); };
  }, [onClose]);
  const isProspect = a.role === "prospect";
  const rows: [string, string, string?][] = [
    ["Email", a.email || (isProspect ? m.person.email : "")],
    ["Phone", isProspect ? m.person.phone : ""],
    ["Job title", isProspect ? m.person.jobTitle : ""],
    ["Company", isProspect ? m.person.company : ""],
    ["LinkedIn", isProspect ? m.person.linkedin.replace(/^https?:\/\/(www\.)?/i, "") : "", isProspect ? m.person.linkedin : ""],
  ];
  const st = ATTENDEE_STATUS[a.status];
  return (
    <div ref={ref} className="absolute left-0 top-9 z-30 w-[300px] rounded-xl bg-white p-4 shadow-lg ring-1 ring-line dark:bg-[#232322] dark:ring-[#3a3a38]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-white dark:bg-white dark:text-ink">{initials(a.name)}</span>
          <span className="truncate text-sm font-bold">{a.name}</span>
        </div>
        <StatusText color={st.color} label={st.label} className="text-xs" />
      </div>
      <dl className="mt-3 space-y-1.5 text-sm">
        {rows.filter(([, v]) => v).map(([k, v, href]) => (
          <div key={k} className="grid grid-cols-[72px_1fr] gap-2">
            <dt>{k}</dt>
            <dd className="truncate">
              {href ? <a href={/^https?:/i.test(href) ? href : `https://${href}`} target="_blank" rel="noreferrer" className="hover:underline">{v} ↗</a> : v}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex justify-end">
        <Link href={`/app/people?q=${encodeURIComponent(a.name)}`} className={`${primaryBtn} h-9`}>Open in People</Link>
      </div>
    </div>
  );
}

// ---------------- Prep ----------------
function Prep({ m, patch, ai, aiAvailable }: { m: MeetingDTO; patch: Patch; ai: Ai; aiAvailable: boolean }) {
  const [prep, setPrep] = useState<MeetingPrep>(m.prep);
  const [writing, setWriting] = useState<"" | "prep" | "talk">("");
  const save = (next: MeetingPrep) => patch({ prep: next });
  const same = (a: MeetingPrep, b: MeetingPrep) => JSON.stringify(a) === JSON.stringify(b);

  async function writeNotes() {
    setWriting("prep");
    const r = await ai<{ text: string }>("prep");
    setWriting("");
    if (r?.text) { const next = { ...prep, callNotes: r.text }; setPrep(next); save(next); }
  }
  async function writeTalk() {
    setWriting("talk");
    const r = await ai<{ lines: string[] }>("talk");
    setWriting("");
    if (r?.lines?.length) {
      const next = { ...prep, talk: [...prep.talk.filter((t) => t.q.trim()), ...r.lines.map((q) => ({ q, done: false }))] };
      setPrep(next); save(next);
    }
  }

  return (
    <div className="space-y-5">
      <section>
        <SectionHead title="Call notes" right={<Chip onClick={writeNotes} disabled={!aiAvailable || !!writing}>✦ Write with AI</Chip>} />
        <textarea
          className="min-h-[72px] w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-ink/40 dark:border-[#3a3a38] dark:bg-[#1f1f1e]"
          value={prep.callNotes}
          onChange={(e) => setPrep({ ...prep, callNotes: e.target.value })}
          onBlur={() => !same(prep, m.prep) && save(prep)}
        />
      </section>
      <section>
        <SectionHead title="Company" />
        <div className="space-y-2">
          {([["industry", "Industry"], ["employees", "Employees"], ["hiring", "Hiring"]] as const).map(([k, label]) => (
            <Row key={k} label={label}>
              <input className={inputCls} value={prep.company[k]}
                onChange={(e) => setPrep({ ...prep, company: { ...prep.company, [k]: e.target.value } })}
                onBlur={() => !same(prep, m.prep) && save(prep)} />
            </Row>
          ))}
        </div>
      </section>
      <section>
        <SectionHead title="Talk track" right={<Chip onClick={writeTalk} disabled={!aiAvailable || !!writing}>✦ Write with AI</Chip>} />
        <div className="space-y-2">
          {prep.talk.map((t, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="checkbox" checked={t.done} className="h-4 w-4 shrink-0 accent-[#0a7a44]"
                onChange={(e) => {
                  const talk = prep.talk.slice(); talk[i] = { ...t, done: e.target.checked };
                  const next = { ...prep, talk }; setPrep(next); save(next);
                }} />
              <input className={inputCls} value={t.q}
                onChange={(e) => { const talk = prep.talk.slice(); talk[i] = { ...t, q: e.target.value }; setPrep({ ...prep, talk }); }}
                onBlur={() => !same(prep, m.prep) && save(prep)} />
              <button type="button" aria-label="Remove question" className="px-1 text-sm"
                onClick={() => { const next = { ...prep, talk: prep.talk.filter((_, j) => j !== i) }; setPrep(next); save(next); }}>✕</button>
            </div>
          ))}
          <Chip onClick={() => setPrep({ ...prep, talk: [...prep.talk, { q: "", done: false }] })}>+ Question</Chip>
        </div>
      </section>
    </div>
  );
}

// ---------------- Room ----------------
function Room({ m, patch, ai, aiAvailable, prospectFirst }: { m: MeetingDTO; patch: Patch; ai: Ai; aiAvailable: boolean; prospectFirst: string }) {
  const [room, setRoom] = useState<MeetingRoom>(m.room);
  const [writing, setWriting] = useState(false);
  const save = (next: MeetingRoom) => patch({ room: next });
  const dirty = () => JSON.stringify(room) !== JSON.stringify(m.room);

  async function draft() {
    setWriting(true);
    const r = await ai<{ agenda: string; nextSteps: string }>("room");
    setWriting(false);
    if (r) {
      const next = { ...room, agenda: r.agenda || room.agenda, nextSteps: r.nextSteps || room.nextSteps };
      setRoom(next); save(next);
    }
  }

  return (
    <div className="space-y-4">
      <section>
        <SectionHead
          title={`Shared with ${prospectFirst}`}
          right={
            <div className="flex gap-2">
              <Chip onClick={draft} disabled={!aiAvailable || writing}>✦ Draft with AI</Chip>
              <Chip onClick={() => setRoom({ ...room, files: [...room.files, { label: "", name: "" }] })}>+ Add</Chip>
            </div>
          }
        />
        <div className="space-y-2">
          {room.files.map((f, i) => (
            <div key={i} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 dark:border-[#3a3a38]">
              <input
                className="w-[96px] shrink-0 bg-transparent text-sm font-semibold outline-none" placeholder="Deck" value={f.label}
                onChange={(e) => { const files = room.files.slice(); files[i] = { ...f, label: e.target.value }; setRoom({ ...room, files }); }}
                onBlur={() => dirty() && save(room)}
              />
              <input
                className="min-w-0 flex-1 bg-transparent text-sm outline-none" placeholder="File or link" value={f.name}
                onChange={(e) => { const files = room.files.slice(); files[i] = { ...f, name: e.target.value }; setRoom({ ...room, files }); }}
                onBlur={() => dirty() && save(room)}
              />
              <button type="button" aria-label="Remove" className="px-1 text-sm"
                onClick={() => { const next = { ...room, files: room.files.filter((_, j) => j !== i) }; setRoom(next); save(next); }}>✕</button>
            </div>
          ))}
        </div>
      </section>
      <div className="space-y-2">
        <Row label="Agenda">
          <input className={inputCls} value={room.agenda} onChange={(e) => setRoom({ ...room, agenda: e.target.value })} onBlur={() => dirty() && save(room)} />
        </Row>
        <Row label="Next steps">
          <input className={inputCls} value={room.nextSteps} onChange={(e) => setRoom({ ...room, nextSteps: e.target.value })} onBlur={() => dirty() && save(room)} />
        </Row>
      </div>
    </div>
  );
}

// ---------------- Recording (Conversations) ----------------
// After a meeting: open its conversation, pull the Google Meet
// transcript, or upload a recording. Same steps as every conversation.
function RecordingTab({ m }: { m: MeetingDTO }) {
  const [conv, setConv] = useState<{ id: string; status: string } | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    fetch(`/api/meetings/${m.id}/transcript`).then((r) => r.json()).then((j) => setConv(j.conversation ?? null)).catch(() => setConv(null));
  }, [m.id]);
  const ended = m.startAt ? new Date(m.startAt).getTime() + 30 * 60_000 < Date.now() : false;
  const isMeet = /meet\.google\.com/.test(m.videoLink || "");
  async function pull() {
    setBusy(true); setErr("");
    const res = await fetch(`/api/meetings/${m.id}/transcript`, { method: "POST" });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setErr(j.error || "Couldn't get the transcript."); return; }
    setConv({ id: j.conversationId, status: "notes_ready" });
  }
  const uploadHref = `/app/conversations?upload=1&personName=${encodeURIComponent(m.personName)}&companyName=${encodeURIComponent(m.companyName ?? "")}`;
  if (conv === undefined) return <p className="text-sm">Loading…</p>;
  if (conv) {
    return (
      <div className="space-y-3 text-sm">
        <p>This meeting has a recording with notes.</p>
        <a href={`/app/conversations/${conv.id}`} className={primaryBtn}>Open notes and transcript</a>
      </div>
    );
  }
  return (
    <div className="space-y-3 text-sm">
      {!ended ? (
        <p>When the meeting ends, its transcript can be pulled in here.</p>
      ) : isMeet ? (
        <>
          <p>Pull the transcript Google Meet wrote for this meeting. BeeBlast cleans it and writes the notes.</p>
          <button type="button" onClick={pull} disabled={busy} className={primaryBtn}>{busy ? "Getting it…" : "Get the transcript"}</button>
        </>
      ) : (
        <p>Only Google Meet meetings can be pulled in for now.</p>
      )}
      {err && <p className="rounded-lg bg-[#fdf6e3] px-3 py-2 text-[#7a5b00]">{err}</p>}
      <a href={uploadHref} className="inline-block font-medium underline">Upload a recording instead</a>
    </div>
  );
}

// ---------------- HubSpot ----------------
function HubSpotTab({ m }: { m: MeetingDTO }) {
  const client = useIsClient();
  const at = (iso?: string) => iso && client
    ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).replace(",", "")
    : "";
  const rows: [string, { value: string; status: string; at?: string }][] = [
    ["Contact", m.hubspot.contact],
    ["Company", m.hubspot.company],
    ["Call", m.hubspot.call],
    ["Meeting", m.hubspot.meeting],
    ["Lead status", m.hubspot.leadStatus],
    ["Deal", m.hubspot.deal],
  ];
  return (
    <div className="divide-y divide-line dark:divide-[#3a3a38]">
      {rows.map(([label, r]) => (
        <div key={label} className="grid grid-cols-[100px_1fr_110px_auto] items-center gap-2 py-2 text-sm">
          <span>{label}</span>
          <span className="truncate font-medium">{r.value}</span>
          <span className="whitespace-nowrap">{r.value ? at(r.at) : ""}</span>
          {r.status ? <StatusText color="#3f8f5f" label={r.status} /> : <span />}
        </div>
      ))}
    </div>
  );
}

