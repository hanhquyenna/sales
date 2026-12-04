"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, Pill, Tabs, btn, btnGreen, btnSm, fmtDuration } from "../kit";
import { When } from "../meetings/ui";
import { useToasts } from "../Toasts";
import { SourceLabel } from "./ConversationsClient";

type Line = { t: number; speaker: string; text: string };
type Notes = {
  summary: string; needs: string[]; objections: string[]; whoDecides: string[]; nextStep: string[]; promises: string[];
  facts: { label: string; value: string }[]; followUp?: { title: string; dueAt: string | null };
};
type Conv = {
  id: string; source: string; title: string; personName: string; companyName: string; tableId: string | null; rowId: string | null;
  occurredAt: string; durationSec: number; status: string; error: string; speakers: Record<string, string>;
  raw: Line[]; clean: Line[]; notes: Notes; notesEdited: boolean; sentAt: string | null; hasAudio: boolean; audioDeleted: boolean;
};
type Tab = "notes" | "transcript" | "recording";

const LISTS: { key: keyof Notes; label: string }[] = [
  { key: "needs", label: "What they need" },
  { key: "objections", label: "Objections" },
  { key: "whoDecides", label: "Who decides" },
  { key: "nextStep", label: "Next step" },
  { key: "promises", label: "What we promised" },
];

function fmt(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function Steps({ c }: { c: Conv }) {
  const saved = c.raw.length > 0 || c.hasAudio;
  const cleaned = c.clean.length > 0;
  const notes = c.status === "notes_ready";
  const sent = !!c.sentAt;
  const steps = [
    { label: "Recording saved", done: saved },
    { label: "Transcript cleaned", done: cleaned },
    { label: "Notes written", done: notes },
    { label: "Sent to table", done: sent },
  ];
  const working = c.status === "saved" || c.status === "cleaning";
  return (
    <div className="flex overflow-hidden rounded-xl border border-line dark:border-[#2c2c2a]">
      {steps.map((s, i) => {
        const current = !s.done && (i === 0 || steps[i - 1].done);
        return (
          <div key={s.label} className="flex flex-1 items-center gap-2 border-r border-line px-3 py-2 text-sm last:border-r-0 dark:border-[#2c2c2a]">
            {s.done ? (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#eaf3ec] text-[11px] font-bold text-[#24543a] dark:bg-[#1c2a20] dark:text-[#b9dcc4]">✓</span>
            ) : current && working && i < 3 ? (
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-[#2e2d29]" aria-label="Working" />
            ) : (
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-line text-[11px] font-semibold">{i + 1}</span>
            )}
            <span className={s.done ? "font-medium" : ""}>{s.label}</span>
          </div>
        );
      })}
    </div>
  );
}

function ListBlock({ label, items, onChange }: { label: string; items: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="group">
      <h4 className="mt-5 mb-1.5 text-sm font-semibold">{label}</h4>
      <ul className="space-y-1">
        {items.map((it, i) => (
          <li key={i} className="flex items-start gap-2">
            <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ink dark:bg-white" />
            <textarea
              value={it}
              rows={1}
              onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); onChange([...items.slice(0, i + 1), "", ...items.slice(i + 1)]); }
                if (e.key === "Backspace" && !it) { e.preventDefault(); onChange(items.filter((_, j) => j !== i)); }
              }}
              className="min-h-[26px] w-full resize-none overflow-hidden rounded px-1 py-0.5 text-sm leading-6 outline-none hover:bg-cream focus:bg-cream dark:hover:bg-[#1f1f1e] dark:focus:bg-[#1f1f1e]"
              style={{ height: `${Math.max(1, Math.ceil(it.length / 90)) * 26}px` }}
            />
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => onChange([...items, ""])} className="ml-3 mt-1 text-xs font-medium opacity-0 transition group-hover:opacity-100 focus:opacity-100">+ Add a line</button>
    </div>
  );
}

export default function ConversationView({ id }: { id: string }) {
  const router = useRouter();
  const { push } = useToasts();
  const [c, setC] = useState<Conv | null>(null);
  const [missing, setMissing] = useState(false);
  const [tab, setTab] = useState<Tab>("notes");
  const [notes, setNotes] = useState<Notes | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [withTask, setWithTask] = useState(true);
  const [sending, setSending] = useState(false);
  const [view, setView] = useState<"clean" | "raw">("clean");
  const [renaming, setRenaming] = useState(false);
  const [names, setNames] = useState<Record<string, string>>({});
  const [now, setNow] = useState(0);
  const [retrying, setRetrying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/conversations/${id}`);
    if (res.status === 404) { setMissing(true); return; }
    const j = await res.json().catch(() => null);
    if (!j?.conversation) return;
    const conv = j.conversation as Conv;
    setC(conv);
    setNotes((prev) => (prev && dirty ? prev : conv.notes));
    setPicked((prev) => (prev.length ? prev : conv.notes.facts.map((f) => f.label)));
    setNames(conv.speakers);
  }, [id, dirty]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!c || (c.status !== "saved" && c.status !== "cleaning")) return;
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [c, load]);

  const lines = useMemo(() => (c ? (view === "clean" && c.clean.length ? c.clean : c.raw) : []), [c, view]);
  const rawSpeakers = useMemo(() => Array.from(new Set((c?.raw ?? []).map((l) => l.speaker))), [c]);
  const activeIdx = useMemo(() => {
    let idx = -1;
    lines.forEach((l, i) => { if (l.t <= now) idx = i; });
    return idx;
  }, [lines, now]);

  if (missing) return <div className="mx-auto max-w-[1180px] px-6 pt-10 text-sm">This conversation was deleted. <Link href="/app/conversations" className="underline">Back to Conversations</Link></div>;
  if (!c || !notes) return <div className="mx-auto max-w-[1180px] px-6 pt-10 text-sm">Loading…</div>;

  const setN = (patch: Partial<Notes>) => { setNotes({ ...notes, ...patch }); setDirty(true); };

  async function saveNotes() {
    setSaving(true);
    const res = await fetch(`/api/conversations/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ notes: { ...notes, needs: notes!.needs.filter(Boolean), objections: notes!.objections.filter(Boolean), whoDecides: notes!.whoDecides.filter(Boolean), nextStep: notes!.nextStep.filter(Boolean), promises: notes!.promises.filter(Boolean) } }) });
    setSaving(false);
    if (res.ok) { setDirty(false); push("Notes saved", ""); load(); } else push("Couldn't save", "Try again.");
  }

  async function send() {
    if (dirty) await saveNotes();
    setSending(true);
    const res = await fetch(`/api/conversations/${id}/send`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ labels: picked, withTask }) });
    const j = await res.json().catch(() => ({}));
    setSending(false);
    if (!res.ok) { push("Couldn't send", j.error || "Try again."); return; }
    const parts = [j.written?.length ? `${j.written.length} value${j.written.length === 1 ? "" : "s"} added to the table` : "", j.taskId ? "follow-up added to Tasks" : ""].filter(Boolean);
    push("Sent", parts.join(", ") || "Marked as done.");
    load();
  }

  async function retry() {
    setRetrying(true);
    await fetch(`/api/conversations/${id}/process`, { method: "POST" }).catch(() => {});
    setRetrying(false);
    setDirty(false);
    setNotes(null);
    load();
  }

  async function saveNames() {
    const res = await fetch(`/api/conversations/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ speakers: names }) });
    if (res.ok) { setRenaming(false); load(); push("Speakers renamed", ""); }
  }

  async function remove() {
    if (!confirm("Delete this conversation, its recording and its notes? This can't be undone.")) return;
    const res = await fetch(`/api/conversations/${id}`, { method: "DELETE" });
    if (res.ok) router.push("/app/conversations");
  }

  function jump(t: number) {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = t;
    a.play().catch(() => {});
  }

  const working = c.status === "saved" || c.status === "cleaning";
  const canSend = !!c.rowId || !!notes.followUp;

  return (
    <div className="mx-auto max-w-[1180px] space-y-4 px-6 pt-6 pb-12">
      <div className="flex items-center gap-3">
        <Link href="/app/conversations" className={btnSm}>← Conversations</Link>
        <span className="flex-1" />
        <SourceLabel source={c.source} />
        <button type="button" onClick={remove} className={btnSm}>Delete</button>
      </div>
      <div className="flex flex-wrap items-end gap-x-8 gap-y-2">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">{c.personName ? `Conversation with ${c.personName}` : c.title}</h1>
        </div>
        <div className="flex gap-8">
          {c.companyName && <div><div className="text-xs font-semibold">Company</div><div className="text-sm">{c.companyName}</div></div>}
          <div><div className="text-xs font-semibold">When</div><div className="text-sm"><When iso={c.occurredAt} full /></div></div>
          {c.durationSec > 0 && <div><div className="text-xs font-semibold">Length</div><div className="text-sm">{fmtDuration(c.durationSec)}</div></div>}
        </div>
      </div>
      <Steps c={c} />
      {c.status === "failed" && (
        <div className="flex items-center gap-3 rounded-lg bg-[#fbebe9] px-4 py-3 text-sm text-[#7a2a22]">
          <span className="flex-1">{c.error || "Something went wrong."} The recording is saved, so nothing is lost.</span>
          <button type="button" onClick={retry} disabled={retrying} className={btnSm}>{retrying ? "Trying…" : "Try again"}</button>
        </div>
      )}
      <Tabs<Tab> value={tab} onChange={setTab} items={[{ key: "notes", label: "Notes" }, { key: "transcript", label: "Transcript" }, { key: "recording", label: "Recording" }]} />

      {tab === "notes" && (
        working && !c.clean.length ? (
          <div className="rounded-xl border border-line px-6 py-12 text-center text-sm dark:border-[#2c2c2a]">Listening and writing the notes. This takes about a minute for a 10 minute call.</div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div>
              <h4 className="mb-1.5 text-sm font-semibold">Summary</h4>
              <textarea value={notes.summary} onChange={(e) => setN({ summary: e.target.value })} rows={3} className="w-full resize-y rounded-lg px-1 py-1 text-[15px] leading-6 outline-none hover:bg-cream focus:bg-cream dark:hover:bg-[#1f1f1e] dark:focus:bg-[#1f1f1e]" />
              {LISTS.map((l) => (
                <ListBlock key={l.key} label={l.label} items={notes[l.key] as string[]} onChange={(v) => setN({ [l.key]: v } as Partial<Notes>)} />
              ))}
              <div className="mt-6 flex gap-2">
                <button type="button" onClick={saveNotes} disabled={!dirty || saving} className={btn}>{saving ? "Saving…" : dirty ? "Save notes" : "Notes saved"}</button>
                <button type="button" onClick={retry} disabled={retrying} className={btn}>{retrying ? "Writing…" : "✦ Write notes again"}</button>
              </div>
            </div>
            <div className="space-y-4">
              <Card title="Goes into your table">
                {!c.rowId && <p className="mb-3 text-sm">This conversation isn&apos;t linked to a table row, so values stay here. Start calls from a table to link them.</p>}
                {notes.facts.length === 0 ? (
                  <p className="text-sm">No facts found in this conversation.</p>
                ) : (
                  <div className="divide-y divide-[#f2f1ee] dark:divide-[#262625]">
                    {notes.facts.map((f, i) => (
                      <label key={i} className="flex items-center gap-3 py-2 text-sm">
                        <input type="checkbox" checked={picked.includes(f.label)} disabled={!c.rowId} onChange={(e) => setPicked(e.target.checked ? [...picked, f.label] : picked.filter((x) => x !== f.label))} />
                        <span className="flex-1">{f.label}</span>
                        <input value={f.value} onChange={(e) => setN({ facts: notes.facts.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })} className="h-7 w-[120px] rounded-md border border-line px-2 text-right text-sm font-semibold dark:border-[#3a3a38] dark:bg-[#1f1f1e]" />
                      </label>
                    ))}
                  </div>
                )}
              </Card>
              <Card title="Follow-up">
                {notes.followUp ? (
                  <>
                    <input value={notes.followUp.title} onChange={(e) => setN({ followUp: { ...notes.followUp!, title: e.target.value } })} className="h-9 w-full rounded-lg border border-line px-3 text-sm dark:border-[#3a3a38] dark:bg-[#1f1f1e]" />
                    <div className="mt-2 text-sm">{notes.followUp.dueAt ? <When iso={notes.followUp.dueAt} full /> : "In 2 days"}</div>
                    <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={withTask} onChange={(e) => setWithTask(e.target.checked)} />Add to Tasks</label>
                  </>
                ) : (
                  <button type="button" onClick={() => setN({ followUp: { title: c.personName ? `Call ${c.personName} again` : "Follow up", dueAt: null } })} className={btnSm}>+ Add a follow-up</button>
                )}
              </Card>
              <button type="button" onClick={send} disabled={sending || !canSend || c.status !== "notes_ready"} className={`${btnGreen} w-full`}>
                {sending ? "Sending…" : c.sentAt ? "Send again" : "Send to table"}
              </button>
              {c.sentAt && <Pill tone="green">Sent</Pill>}
            </div>
          </div>
        )
      )}

      {tab === "transcript" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex overflow-hidden rounded-lg border border-line text-sm font-medium dark:border-[#3a3a38]">
              <button type="button" onClick={() => setView("clean")} className={`px-3 py-1.5 ${view === "clean" ? "bg-ink text-white dark:bg-white dark:text-ink" : ""}`}>Clean</button>
              <button type="button" onClick={() => setView("raw")} className={`px-3 py-1.5 ${view === "raw" ? "bg-ink text-white dark:bg-white dark:text-ink" : ""}`}>Word for word</button>
            </div>
            <span className="flex-1" />
            <button type="button" onClick={() => setRenaming((v) => !v)} className={btnSm}>Rename speakers</button>
          </div>
          {renaming && (
            <Card title="Who is who">
              <div className="grid gap-3 sm:grid-cols-2">
                {rawSpeakers.map((s) => (
                  <label key={s} className="block text-sm"><span className="font-medium">{s}</span>
                    <input value={names[s] ?? ""} onChange={(e) => setNames({ ...names, [s]: e.target.value })} placeholder="Name" className="mt-1 h-9 w-full rounded-lg border border-line px-3 dark:border-[#3a3a38] dark:bg-[#1f1f1e]" />
                  </label>
                ))}
              </div>
              <div className="mt-3 flex justify-end"><button type="button" onClick={saveNames} className={btnGreen}>Save names</button></div>
            </Card>
          )}
          {c.hasAudio && <audio ref={audioRef} src={`/api/conversations/${id}/audio`} controls preload="metadata" onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)} className="w-full" />}
          {lines.length === 0 ? (
            <p className="py-8 text-center text-sm">{working ? "Writing the transcript…" : "No transcript yet."}</p>
          ) : (
            <div className="rounded-xl border border-line dark:border-[#2c2c2a]">
              {lines.map((l, i) => (
                <div key={i} className={`grid grid-cols-[64px_150px_1fr] gap-3 border-b border-[#f2f1ee] px-4 py-2.5 text-sm leading-6 last:border-b-0 dark:border-[#262625] ${i === activeIdx ? "bg-[#eef4ea] dark:bg-[#16301f]" : ""}`}>
                  <button type="button" onClick={() => jump(l.t)} disabled={!c.hasAudio} className="text-left font-medium tabular-nums text-[#1d4ed8] disabled:text-ink dark:text-[#93b4ff]">{fmt(l.t)}</button>
                  <span className="font-semibold">{view === "raw" ? (names[l.speaker] || l.speaker) : l.speaker}</span>
                  <span>{l.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "recording" && (
        <Card>
          {c.hasAudio ? (
            <div className="space-y-3">
              <audio src={`/api/conversations/${id}/audio`} controls preload="metadata" className="w-full" />
              <a href={`/api/conversations/${id}/audio`} download className={btn}>Download recording</a>
            </div>
          ) : c.audioDeleted ? (
            <p className="text-sm">The audio was deleted after your keep-for period. The transcript and notes are still here.</p>
          ) : (
            <p className="text-sm">This conversation came in as a transcript, so there&apos;s no audio.</p>
          )}
        </Card>
      )}
    </div>
  );
}
