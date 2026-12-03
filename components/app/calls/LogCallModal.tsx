"use client";
import { useEffect, useMemo, useState } from "react";
import { fieldCls } from "@/components/ui/fields";
import { AppButton, IconButton } from "@/components/ui/buttons";
import { dateInputValue } from "@/lib/tasks";
import {
  CALL_OUTCOMES, MEETING_DURATIONS, MEETING_LOCATIONS, fmtDuration, nextWorkdayAt,
  type CallOutcome, type MeetingLocation,
} from "@/lib/calls";
import { Chip, Select, Switch } from "./ui";

export interface LogCallPayload {
  outcome: CallOutcome;
  calledAt: string;
  notes: string;
  followUp: boolean;
  meeting: null | { title: string; startAt: string; durationMin: number; location: MeetingLocation; attendees: string[] };
}

function localDateTimeValue(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${dateInputValue(d)}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

const TIME_SLOTS: string[] = (() => {
  const out: string[] = [];
  for (let h = 7; h <= 19; h++) for (const m of [0, 15, 30, 45]) out.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  return out;
})();

export default function LogCallModal({
  personName, companyName, userName, workspaceName, durationSec, startedAt, suggestedSlot,
  summarise, saving, onClose, onSubmit,
}: {
  personName: string;
  companyName: string;
  userName: string;
  workspaceName: string;
  durationSec: number;
  startedAt: Date;
  suggestedSlot: Date | null;
  summarise: () => string;
  saving: boolean;
  onClose: () => void;
  onSubmit: (p: LogCallPayload) => void;
}) {
  const slot = useMemo(() => suggestedSlot ?? nextWorkdayAt(new Date()), [suggestedSlot]);
  const [outcome, setOutcome] = useState<CallOutcome>(suggestedSlot ? "Meeting booked" : "Connected");
  const [calledAt, setCalledAt] = useState(localDateTimeValue(startedAt));
  const [notes, setNotes] = useState("");
  const [followUp, setFollowUp] = useState(false);
  const [title, setTitle] = useState([companyName, workspaceName].filter(Boolean).join(" × "));
  const [attendees, setAttendees] = useState<string[]>([personName, userName].filter(Boolean));
  const [adding, setAdding] = useState(false);
  const [newAttendee, setNewAttendee] = useState("");
  const [date, setDate] = useState(dateInputValue(slot));
  const [time, setTime] = useState(`${String(slot.getHours()).padStart(2, "0")}:${String(slot.getMinutes()).padStart(2, "0")}`);
  const [duration, setDuration] = useState(30);
  const [location, setLocation] = useState<MeetingLocation>("google_meet");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const booked = outcome === "Meeting booked";
  const timeOptions = TIME_SLOTS.includes(time) ? TIME_SLOTS : [...TIME_SLOTS, time].sort();

  const addAttendee = () => {
    const n = newAttendee.trim();
    if (n && !attendees.some((a) => a.toLowerCase() === n.toLowerCase())) setAttendees([...attendees, n]);
    setNewAttendee("");
    setAdding(false);
  };

  const submit = () => {
    const at = new Date(calledAt);
    let meeting: LogCallPayload["meeting"] = null;
    if (booked) {
      const [y, mo, d] = date.split("-").map(Number);
      const [h, mi] = time.split(":").map(Number);
      const start = new Date(y, (mo || 1) - 1, d || 1, h || 0, mi || 0, 0, 0);
      meeting = { title: title.trim(), startAt: start.toISOString(), durationMin: duration, location, attendees };
    }
    onSubmit({
      outcome,
      calledAt: Number.isNaN(at.getTime()) ? new Date().toISOString() : at.toISOString(),
      notes,
      followUp,
      meeting,
    });
  };

  const label = "mb-1.5 block text-[13px] font-semibold";

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/35 px-4 py-16" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={`Log call · ${personName}`} className="w-full max-w-[600px] rounded-xl bg-white shadow-2xl dark:bg-[#1f1f1e]">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5 dark:border-[#2c2c2b]">
          <h2 className="truncate text-base font-bold">Log call · {personName}</h2>
          <div className="flex items-center gap-2">
            <span className="text-sm tabular-nums">{fmtDuration(durationSec)}</span>
            <IconButton aria-label="Close" onClick={onClose}>
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </IconButton>
          </div>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="lc-outcome">Call outcome</label>
              <Select id="lc-outcome" value={outcome} onChange={(e) => setOutcome(e.target.value as CallOutcome)}>
                {CALL_OUTCOMES.map((o) => <option key={o} value={o}>{o}</option>)}
              </Select>
            </div>
            <div>
              <label className={label} htmlFor="lc-at">Date and time</label>
              <input id="lc-at" type="datetime-local" value={calledAt} onChange={(e) => setCalledAt(e.target.value)} className={`${fieldCls} w-full`} />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-[13px] font-semibold" htmlFor="lc-notes">Notes</label>
              <Chip onClick={() => setNotes(summarise())}>✦ Summarise call</Chip>
            </div>
            <textarea id="lc-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${fieldCls} w-full resize-y`} />
          </div>

          {booked && (
            <div className="space-y-4 border-t border-line pt-4 dark:border-[#2c2c2b]">
              <div>
                <label className={label} htmlFor="lc-title">Meeting title</label>
                <input id="lc-title" value={title} onChange={(e) => setTitle(e.target.value)} className={`${fieldCls} w-full`} />
              </div>
              <div>
                <span className={label}>Attendees</span>
                <div className="flex flex-wrap items-center gap-2">
                  {attendees.map((a) => (
                    <span key={a} className="inline-flex h-7 items-center gap-1 rounded-md border border-[#d9d9d6] px-2 text-[13px] font-medium dark:border-[#3a3a38]">
                      {a}
                      <button type="button" aria-label={`Remove ${a}`} onClick={() => setAttendees(attendees.filter((x) => x !== a))} className="ml-0.5 rounded hover:bg-[#f4f4f2] dark:hover:bg-[#2c2c2b]">
                        <svg viewBox="0 0 16 16" className="h-3 w-3" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                      </button>
                    </span>
                  ))}
                  {adding ? (
                    <input
                      autoFocus
                      value={newAttendee}
                      onChange={(e) => setNewAttendee(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addAttendee(); } if (e.key === "Escape") { e.stopPropagation(); setAdding(false); } }}
                      onBlur={addAttendee}
                      className={`${fieldCls} h-7 w-40`}
                      aria-label="Attendee name"
                    />
                  ) : (
                    <Chip aria-label="Add attendee" onClick={() => setAdding(true)}>+</Chip>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className={label} htmlFor="lc-date">Date</label>
                  <input id="lc-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${fieldCls} w-full`} />
                </div>
                <div>
                  <label className={label} htmlFor="lc-time">Time</label>
                  <Select id="lc-time" value={time} onChange={(e) => setTime(e.target.value)}>
                    {timeOptions.map((t) => <option key={t} value={t}>{t}</option>)}
                  </Select>
                </div>
                <div>
                  <label className={label} htmlFor="lc-dur">Duration</label>
                  <Select id="lc-dur" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
                    {MEETING_DURATIONS.map((d) => <option key={d} value={d}>{d} min</option>)}
                  </Select>
                </div>
                <div>
                  <label className={label} htmlFor="lc-loc">Location</label>
                  <Select id="lc-loc" value={location} onChange={(e) => setLocation(e.target.value as MeetingLocation)}>
                    {MEETING_LOCATIONS.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}
                  </Select>
                </div>
              </div>
            </div>
          )}

          <Switch checked={followUp} onChange={setFollowUp} label="Follow-up task" />
        </div>

        <div className="flex justify-end border-t border-line px-5 py-3.5 dark:border-[#2c2c2b]">
          <AppButton primary disabled={saving || (booked && (!date || attendees.length === 0))} onClick={submit} className="h-9 px-5 text-sm font-semibold">
            {booked ? "Log call and book" : "Log call"}
          </AppButton>
        </div>
      </div>
    </div>
  );
}
