"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, Pill, btnSm } from "../kit";
import { useToasts } from "../Toasts";

type Settings = {
  recordCalls: boolean; pullMeetings: boolean; meetingBots: boolean; announce: boolean; announceText: string;
  autoNotes: boolean; autoSend: boolean; keepDays: number; listen: { owner: boolean; managers: boolean; team: "audio" | "notes" | "none" };
};

function Switch({ on, onChange, disabled }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button" role="switch" aria-checked={on} disabled={disabled}
      onClick={() => onChange(!on)}
      className={`relative h-[18px] w-8 shrink-0 rounded-full transition disabled:opacity-50 ${on ? "bg-[#0f6b3a]" : "bg-[#cfcdc7]"}`}
    >
      <span className={`absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white transition-all ${on ? "left-[16px]" : "left-[2px]"}`} />
    </button>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex items-center gap-3 border-b border-[#f2f1ee] py-3 text-sm last:border-b-0 dark:border-[#262625]"><span className="flex-1">{label}</span>{children}</div>;
}

export default function RecordingSettingsClient() {
  const { push } = useToasts();
  const [s, setS] = useState<Settings | null>(null);
  const [callingReady, setCallingReady] = useState(false);
  const [text, setText] = useState("");

  useEffect(() => {
    fetch("/api/conversations/settings").then((r) => r.json()).then((j) => { setS(j.settings); setText(j.settings.announceText); setCallingReady(!!j.callingReady); }).catch(() => {});
  }, []);

  async function save(patch: Partial<Settings>) {
    if (!s) return;
    setS({ ...s, ...patch, listen: { ...s.listen, ...(patch.listen ?? {}) } });
    const res = await fetch("/api/conversations/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
    if (res.ok) { const j = await res.json(); setS(j.settings); } else push("Couldn't save", "Try again.");
  }

  if (!s) return <div className="mx-auto max-w-[960px] px-6 pt-10 text-sm">Loading…</div>;

  return (
    <div className="mx-auto max-w-[960px] space-y-4 px-6 pt-6 pb-12">
      <div className="flex items-center gap-3">
        <Link href="/app/conversations" className={btnSm}>← Conversations</Link>
      </div>
      <h1 className="text-[22px] font-semibold tracking-tight">Recording settings</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="What gets recorded">
          <Row label="Record calls made in BeeBlast">
            {callingReady ? <Switch on={s.recordCalls} onChange={(v) => save({ recordCalls: v })} /> : <Pill tone="amber">Calling not set up</Pill>}
          </Row>
          <Row label="Pull in meeting transcripts after Google Meet calls"><Switch on={s.pullMeetings} onChange={(v) => save({ pullMeetings: v })} /></Row>
          <Row label="Send a note-taker to Zoom and Teams"><Pill tone="grey">Coming later</Pill></Row>
          <Row label="Tell the other person they're recorded"><Switch on={s.announce} onChange={(v) => save({ announce: v })} /></Row>
          <Row label="Write AI notes automatically"><Switch on={s.autoNotes} onChange={(v) => save({ autoNotes: v })} /></Row>
          <Row label="Send to table without checking"><Switch on={s.autoSend} onChange={(v) => save({ autoSend: v })} /></Row>
        </Card>
        <div className="space-y-4">
          <Card title="Keep recordings for">
            <select value={s.keepDays} onChange={(e) => save({ keepDays: Number(e.target.value) })} className="h-9 rounded-lg border border-line bg-white px-3 text-sm dark:border-[#3a3a38] dark:bg-[#1f1f1e]">
              <option value={30}>1 month</option><option value={90}>3 months</option><option value={180}>6 months</option><option value={365}>1 year</option>
            </select>
            <p className="mt-2 text-sm">Audio is deleted after this. Transcripts, notes and table values stay.</p>
          </Card>
          <Card title="Who can listen">
            <Row label="Owner of the person"><Switch on={s.listen.owner} onChange={(v) => save({ listen: { ...s.listen, owner: v } })} /></Row>
            <Row label="Managers"><Switch on={s.listen.managers} onChange={(v) => save({ listen: { ...s.listen, managers: v } })} /></Row>
            <Row label="Everyone on the team">
              <select value={s.listen.team} onChange={(e) => save({ listen: { ...s.listen, team: e.target.value as Settings["listen"]["team"] } })} className="h-8 rounded-lg border border-line bg-white px-2 text-sm dark:border-[#3a3a38] dark:bg-[#1f1f1e]">
                <option value="audio">Audio and notes</option><option value="notes">Notes only</option><option value="none">Nothing</option>
              </select>
            </Row>
          </Card>
          <Card title="Recording message">
            <textarea value={text} onChange={(e) => setText(e.target.value)} onBlur={() => text.trim() && text !== s.announceText && save({ announceText: text })} rows={2} className="w-full rounded-lg border border-line px-3 py-2 text-sm dark:border-[#3a3a38] dark:bg-[#1f1f1e]" />
            <p className="mt-2 text-sm">Played or shown at the start of every recorded call. Many places require it.</p>
          </Card>
        </div>
      </div>
      {!callingReady && (
        <Card title="Calls inside BeeBlast">
          <p className="text-sm">Recording phone calls needs calls to run through BeeBlast instead of your phone app. That uses a calling service billed per minute. Until it&apos;s set up, record on your phone and upload the file, and it goes through the same steps.</p>
        </Card>
      )}
    </div>
  );
}
