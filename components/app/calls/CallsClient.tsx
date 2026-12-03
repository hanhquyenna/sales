"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppButton } from "@/components/ui/buttons";
import { fieldCls } from "@/components/ui/fields";
import { useToasts } from "@/components/app/Toasts";
import { usePopoverDismiss } from "@/components/app/usePopoverDismiss";
import { BAND_COLOR } from "@/lib/icp";
import {
  answersForLog, firstNameOf, fmtDuration, isFinalOutcome, newStepId, renderQuestion, slotFromAnswer,
  summariseCall, telHref, type ScriptStep, type StepAnswer,
} from "@/lib/calls";
import LogCallModal, { type LogCallPayload } from "./LogCallModal";
import { Chevron, Chip, Dot, Select } from "./ui";

export interface QueuePerson {
  rowId: string;
  name: string;
  company: string;
  title: string;
  email: string;
  phone: string;
  score: number;
  band: "High" | "Medium" | "Low";
  matches: Array<{ label: string; matched: boolean; points: number }>;
}

interface CallState {
  rowId: string;
  startedAt: number;
  endedAt: number | null;
}

export default function CallsClient({
  tables, tableId, queue: initialQueue, focusRowId, initialScript, userName, workspaceName,
}: {
  tables: Array<{ id: string; name: string }>;
  tableId: string;
  queue: QueuePerson[];
  focusRowId: string | null;
  initialScript: ScriptStep[];
  userName: string;
  workspaceName: string;
}) {
  const router = useRouter();
  const { push } = useToasts();
  const [queue, setQueue] = useState(initialQueue);
  const [selectedId, setSelectedId] = useState<string | null>(focusRowId ?? initialQueue[0]?.rowId ?? null);
  const [script, setScript] = useState<ScriptStep[]>(initialScript);
  const [answers, setAnswers] = useState<Record<string, StepAnswer>>({});
  const [call, setCall] = useState<CallState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [muted, setMuted] = useState(false);
  const [keypad, setKeypad] = useState(false);
  const [keys, setKeys] = useState("");
  const [logOpen, setLogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [icpOpen, setIcpOpen] = useState(false);
  const [editingStep, setEditingStep] = useState<string | null>(null);
  const [addingAnswer, setAddingAnswer] = useState<string | null>(null);
  const [answerDraft, setAnswerDraft] = useState("");
  usePopoverDismiss(icpOpen, () => setIcpOpen(false), "icp");
  usePopoverDismiss(keypad, () => setKeypad(false), "keypad");

  const person = useMemo(() => queue.find((p) => p.rowId === selectedId) ?? null, [queue, selectedId]);
  const callPerson = useMemo(() => (call ? queue.find((p) => p.rowId === call.rowId) ?? null : null), [queue, call]);

  // Timer while the call runs.
  useEffect(() => {
    if (!call || call.endedAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [call]);

  const elapsed = call ? Math.max(0, Math.round(((call.endedAt ?? now) - call.startedAt) / 1000)) : 0;

  const render = useCallback(
    (q: string, p: QueuePerson | null = person) => renderQuestion(q, { first: firstNameOf(p?.name ?? ""), me: firstNameOf(userName), us: workspaceName }),
    [person, userName, workspaceName],
  );

  // ---- Script persistence ----
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveScript = useCallback((next: ScriptStep[]) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      const clean = next.filter((s) => s.question.trim());
      if (clean.length === 0) return;
      const res = await fetch("/api/calls/script", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ script: clean }) }).catch(() => null);
      if (!res || !res.ok) push("Script not saved");
    }, 600);
  }, [push]);

  const updateScript = (next: ScriptStep[]) => { setScript(next); saveScript(next); };

  const addQuestion = () => {
    const id = newStepId();
    updateScript([...script, { id, question: "", answers: [] }]);
    setEditingStep(id);
  };

  const writeWithAi = async () => {
    setDrafting(true);
    try {
      const res = await fetch("/api/calls/script/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId, rowId: person?.rowId }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(j.script) && j.script.length) {
        updateScript(j.script as ScriptStep[]);
        setAnswers({});
      } else push("Couldn't write the script");
    } finally {
      setDrafting(false);
    }
  };

  // ---- Calls ----
  const startCall = (p: QueuePerson) => {
    if (call && !call.endedAt) { push(`End the call with ${callPerson?.name ?? "this person"} first`); return; }
    if (call?.endedAt) { setLogOpen(true); return; }
    setSelectedId(p.rowId);
    setAnswers({});
    setMuted(false);
    setKeys("");
    const t = Date.now();
    setNow(t);
    setCall({ rowId: p.rowId, startedAt: t, endedAt: null });
    window.location.href = telHref(p.phone);
  };

  const nextCall = () => {
    if (queue.length === 0) return;
    const idx = person ? queue.findIndex((p) => p.rowId === person.rowId) : -1;
    // The selected person first when no call has started with them yet.
    const target = !call && person ? person : queue[(idx + 1) % queue.length];
    if (target) startCall(target);
  };

  const endCall = () => {
    if (!call) return;
    setCall({ ...call, endedAt: Date.now() });
    setKeypad(false);
    setLogOpen(true);
  };

  const suggestedSlot = useMemo(() => {
    for (let i = script.length - 1; i >= 0; i--) {
      const a = answers[script[i].id]?.answer;
      if (a) {
        const s = slotFromAnswer(a, new Date());
        if (s) return s;
      }
    }
    return null;
  }, [script, answers]);

  const logCall = async (p: LogCallPayload) => {
    if (!call || !callPerson) return;
    setSaving(true);
    try {
      const res = await fetch("/api/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableId,
          rowId: callPerson.rowId,
          personName: callPerson.name,
          companyName: callPerson.company,
          personEmail: callPerson.email,
          phone: callPerson.phone,
          durationSec: elapsed,
          answers: answersForLog(script, answers, (q) => render(q, callPerson)),
          ...p,
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { push("Call not logged", typeof j.error === "string" ? j.error.replace(/_/g, " ") : undefined); return; }
      push(p.outcome === "Meeting booked" ? `Meeting booked with ${callPerson.name}` : `Call logged · ${p.outcome}`);
      const doneId = callPerson.rowId;
      const idx = queue.findIndex((x) => x.rowId === doneId);
      const nextQueue = isFinalOutcome(p.outcome) ? queue.filter((x) => x.rowId !== doneId) : queue;
      const following = isFinalOutcome(p.outcome) ? nextQueue[idx] ?? nextQueue[0] : queue[(idx + 1) % queue.length];
      setQueue(nextQueue);
      setSelectedId(following?.rowId ?? null);
      setCall(null);
      setAnswers({});
      setLogOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const setAnswer = (id: string, patch: Partial<StepAnswer>) =>
    setAnswers((a) => ({ ...a, [id]: { answer: a[id]?.answer ?? "", note: a[id]?.note ?? "", ...patch } }));

  const commitAnswer = (stepId: string) => {
    const v = answerDraft.trim();
    if (v) updateScript(script.map((s) => (s.id === stepId && !s.answers.includes(v) ? { ...s, answers: [...s.answers, v] } : s)));
    setAnswerDraft("");
    setAddingAnswer(null);
  };

  const onTableChange = (id: string) => {
    if (call && !call.endedAt) { push("End the call first"); return; }
    router.push(`/app/calls?table=${encodeURIComponent(id)}`);
  };

  return (
    <div className="flex h-[calc(100vh-88px)] min-h-[520px] flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">Calls</h1>
          {tables.length > 0 && (
            <Select aria-label="Call list" value={tableId} onChange={(e) => onTableChange(e.target.value)} className="min-w-[200px]">
              {tables.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          )}
        </div>
        <AppButton primary onClick={nextCall} disabled={queue.length === 0 || (!!call && !call.endedAt)} className="h-9 px-4 text-sm font-semibold">
          Next call
        </AppButton>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl bg-white ring-1 ring-line dark:bg-[#1a1a19] dark:ring-[#2c2c2b]">
        <div className="flex min-h-0 flex-1">
          {/* Queue */}
          <ul className="w-[250px] shrink-0 overflow-y-auto border-r border-line dark:border-[#2c2c2b]" aria-label="Call queue">
            {queue.length === 0 && <li className="px-4 py-6 text-sm">{tables.length === 0 ? "No people tables yet" : "No one left to call"}</li>}
            {queue.map((p) => {
              const active = p.rowId === selectedId;
              const live = call?.rowId === p.rowId && !call.endedAt;
              return (
                <li key={p.rowId}>
                  <button
                    type="button"
                    onClick={() => startCall(p)}
                    className={`flex w-full items-center justify-between gap-2 border-b border-l-2 border-b-line/70 px-3.5 py-2.5 text-left hover:bg-cream/60 dark:border-b-[#2c2c2b] dark:hover:bg-[#222221] ${active ? "border-l-pop-blue bg-tint-blue/60 dark:bg-[#1f2a3d]" : "border-l-transparent"}`}
                  >
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 truncate text-[13px] font-semibold">
                        {live && <Dot color="#16a34a" />}
                        <span className="truncate">{p.name}</span>
                      </span>
                      <span className="block truncate text-[13px]">{p.company}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 text-[13px] font-semibold tabular-nums">
                      <Dot color={BAND_COLOR[p.band]} />
                      {p.score}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Person + script */}
          <div className="min-w-0 flex-1 overflow-y-auto px-5 py-4">
            {person ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 className="text-lg font-bold">{person.name}</h2>
                    {(person.title || person.company) && (
                      <span className="text-[13px]">{[person.title, person.company].filter(Boolean).join(" · ")}</span>
                    )}
                  </div>
                  <div className="relative" data-popover="icp">
                    <button
                      type="button"
                      onClick={() => setIcpOpen((o) => !o)}
                      aria-expanded={icpOpen}
                      className="inline-flex h-8 items-center gap-2 rounded-md border border-[#d9d9d6] bg-white px-2.5 text-[13px] font-medium hover:bg-[#f4f4f2] dark:border-[#3a3a38] dark:bg-[#1a1a19] dark:hover:bg-[#222221]"
                    >
                      ICP score <span className="font-bold tabular-nums">{person.score}</span>
                      <span className="inline-flex items-center gap-1.5"><Dot color={BAND_COLOR[person.band]} />{person.band}</span>
                      <Chevron />
                    </button>
                    {icpOpen && (
                      <div className="absolute right-0 top-9 z-30 w-80 rounded-lg bg-white p-3 shadow-xl ring-1 ring-line dark:bg-[#1f1f1e] dark:ring-[#2c2c2b]">
                        <ul className="space-y-1.5">
                          {person.matches.length === 0 && <li className="text-[13px]">No rules yet</li>}
                          {person.matches.map((m, i) => (
                            <li key={i} className="flex items-start justify-between gap-3 text-[13px]">
                              <span className="flex min-w-0 items-start gap-2">
                                <span className={`w-3 shrink-0 font-bold ${m.matched ? "text-[#16a34a]" : "text-[#dc2626]"}`} aria-label={m.matched ? "Matched" : "Not matched"}>{m.matched ? "✓" : "✕"}</span>
                                <span className={m.matched ? "" : "line-through decoration-1"}>{m.label}</span>
                              </span>
                              <span className="shrink-0 font-semibold tabular-nums">{m.points > 0 ? `+${m.points}` : m.points}</span>
                            </li>
                          ))}
                        </ul>
                        <div className="mt-3 border-t border-line pt-2 dark:border-[#2c2c2b]">
                          <Link href="/app/knowledge-hub/icp" className="text-[13px] font-semibold text-accent hover:underline">Edit rules</Link>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <h3 className="text-sm font-bold">Script</h3>
                  <div className="flex items-center gap-2">
                    <Chip onClick={addQuestion}>+ Question</Chip>
                    <Chip onClick={writeWithAi} disabled={drafting}>✦ Write with AI</Chip>
                  </div>
                </div>

                <ol className="mt-3 space-y-4">
                  {script.map((s, i) => {
                    const a = answers[s.id];
                    const editing = editingStep === s.id;
                    return (
                      <li key={s.id} className="group flex gap-4 border-b border-line/70 pb-4 last:border-b-0 dark:border-[#2c2c2b]">
                        <span className="w-4 pt-1.5 text-[13px] font-semibold tabular-nums">{i + 1}</span>
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <input
                              aria-label={`Question ${i + 1}`}
                              value={editing ? s.question : render(s.question)}
                              onFocus={() => setEditingStep(s.id)}
                              onBlur={() => setEditingStep(null)}
                              onChange={(e) => updateScript(script.map((x) => (x.id === s.id ? { ...x, question: e.target.value } : x)))}
                              className={`${fieldCls} h-9 w-full`}
                            />
                            <button
                              type="button"
                              aria-label={`Remove question ${i + 1}`}
                              onClick={() => updateScript(script.filter((x) => x.id !== s.id))}
                              className="btn-icon opacity-0 group-hover:opacity-100 focus:opacity-100"
                            >
                              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {s.answers.map((ans) => {
                              const on = a?.answer === ans;
                              return (
                                <button
                                  key={ans}
                                  type="button"
                                  aria-pressed={on}
                                  onClick={() => setAnswer(s.id, { answer: on ? "" : ans })}
                                  className={`h-8 rounded-md border px-3 text-[13px] font-medium ${on ? "border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-ink" : "border-[#d9d9d6] bg-white hover:bg-[#f4f4f2] dark:border-[#3a3a38] dark:bg-[#1a1a19] dark:hover:bg-[#222221]"}`}
                                >
                                  {ans}
                                </button>
                              );
                            })}
                            {addingAnswer === s.id ? (
                              <input
                                autoFocus
                                aria-label="New answer"
                                value={answerDraft}
                                onChange={(e) => setAnswerDraft(e.target.value)}
                                onKeyDown={(e) => { if (e.key === "Enter") commitAnswer(s.id); if (e.key === "Escape") { setAnswerDraft(""); setAddingAnswer(null); } }}
                                onBlur={() => commitAnswer(s.id)}
                                className={`${fieldCls} h-8 w-32`}
                              />
                            ) : (
                              <button
                                type="button"
                                aria-label="Add answer"
                                onClick={() => { setAddingAnswer(s.id); setAnswerDraft(""); }}
                                className="h-8 rounded-md px-2 text-[13px] font-medium opacity-0 hover:bg-[#f4f4f2] group-hover:opacity-100 focus:opacity-100 dark:hover:bg-[#222221]"
                              >
                                + Answer
                              </button>
                            )}
                          </div>
                          <input
                              aria-label={`Notes for question ${i + 1}`}
                              value={a?.note ?? ""}
                              onChange={(e) => setAnswer(s.id, { note: e.target.value })}
                              className={`${fieldCls} h-9 w-full`}
                            />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </>
            ) : (
              <div className="py-10 text-center text-sm font-semibold">{queue.length ? "Pick someone to call" : ""}</div>
            )}
          </div>
        </div>

        {/* Call bar */}
        {call && callPerson && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1b1d21] px-4 py-2.5 text-[13px] text-white">
            <div className="flex min-w-0 items-center gap-3">
              <Dot color={call.endedAt ? "#dc2626" : "#16a34a"} />
              <span className="truncate font-semibold">{callPerson.name}</span>
              <span className="tabular-nums">{callPerson.phone}</span>
              <span className="tabular-nums">{fmtDuration(elapsed)}</span>
            </div>
            <div className="flex items-center gap-2">
              {!call.endedAt && (
                <>
                  <button type="button" aria-pressed={muted} onClick={() => setMuted((m) => !m)} className="rounded px-2 py-1 font-medium hover:bg-white/10">
                    {muted ? "Unmute" : "Mute"}
                  </button>
                  <div className="relative" data-popover="keypad">
                    <button type="button" aria-expanded={keypad} onClick={() => setKeypad((k) => !k)} className="rounded px-2 py-1 font-medium hover:bg-white/10">Keypad</button>
                    {keypad && (
                      <div className="absolute bottom-10 right-0 z-30 w-48 rounded-lg bg-[#24262b] p-3 shadow-xl">
                        <div className="mb-2 h-6 truncate text-center font-semibold tabular-nums">{keys}</div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((k) => (
                            <button key={k} type="button" onClick={() => setKeys((s) => (s + k).slice(-20))} className="h-9 rounded-md bg-white/10 font-semibold hover:bg-white/20">{k}</button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
              {call.endedAt ? (
                <button type="button" onClick={() => setLogOpen(true)} className="h-8 rounded-md bg-accent px-3 font-semibold hover:bg-accent-dark">Log call</button>
              ) : (
                <button type="button" onClick={endCall} className="h-8 rounded-md bg-[#dc2626] px-3 font-semibold hover:bg-[#b91c1c]">End call</button>
              )}
            </div>
          </div>
        )}
      </div>

      {logOpen && call && callPerson && (
        <LogCallModal
          personName={callPerson.name}
          companyName={callPerson.company}
          userName={userName}
          workspaceName={workspaceName}
          durationSec={elapsed}
          startedAt={new Date(call.startedAt)}
          suggestedSlot={suggestedSlot}
          summarise={() => summariseCall(script, answers, (q) => render(q, callPerson))}
          saving={saving}
          onClose={() => setLogOpen(false)}
          onSubmit={logCall}
        />
      )}
    </div>
  );
}
