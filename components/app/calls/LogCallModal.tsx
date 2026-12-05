"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { fieldCls } from "@/components/ui/fields";
import { AppButton, IconButton } from "@/components/ui/buttons";
import { fmtDuration, planTableCall } from "@/lib/calls";
import { callResult, OUTCOMES, planAfterCall } from "@/lib/call-outcome";
import type { Rules } from "@/lib/follow-ups";

type SavedCall = { moveTo?: string; next?: { title: string; dueAt: string }; stopped?: string; nothingScheduled?: true };

type OutcomeModalProps = {
  open: boolean;
  onClose(): void;
  onSaved(result: SavedCall): void;
  person: { name: string; company: string; phone: string; email: string; recordId?: string; tableId?: string; rowId?: string; stage?: string };
  findOut: Record<string, string>;
  durationSec: number;
  stages: { key: string; name: string; color: string }[];
};

const OUTCOME_DOTS = {
  "Meeting booked": "#558467",
  Interested: "#a87935",
  "Call back": "#4a72a3",
  "Not now": "#a86259",
  "No answer": "#9b9890",
  "Wrong person": "#a86259",
};

export default function LogCallModal(props: OutcomeModalProps) {
  return props.open ? (
    <OutcomeForm key={props.person.recordId ?? props.person.rowId ?? props.person.name} {...props} />
  ) : null;
}

type PreviewContext = { rules?: Rules; stage?: string; lastStepId?: string; previousCalls?: number };

function OutcomeForm({ person, findOut, durationSec, stages, onClose, onSaved }: OutcomeModalProps) {
  const [context, setContext] = useState<PreviewContext>();
  const { recordId, tableId, rowId } = person;

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (recordId) params.set("recordId", recordId);
    if (tableId) params.set("tableId", tableId);
    if (rowId) params.set("rowId", rowId);
    void fetch(`/api/calls?${params}`, { signal: controller.signal })
      .then(async (response) => {
        if (response.ok && !controller.signal.aborted) setContext(await response.json() as PreviewContext);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [recordId, tableId, rowId]);

  const [outcome, setOutcome] = useState<(typeof OUTCOMES)[number]>();
  const [dateTime, setDateTime] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && !busy.current) onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const callback = outcome === "Call back";
  const tableMeeting = outcome === "Meeting booked" && !person.recordId;
  const date = new Date(dateTime);
  const validDate = Number.isFinite(date.getTime());
  const canSave = Boolean(outcome) && (!(callback || tableMeeting) || validDate);
  const rules = context?.rules;
  const callBackAt = callback && validDate ? date : undefined;
  const now = new Date();
  const preview = outcome && canSave && context
    ? rules
      ? callResult(planAfterCall(rules, context.stage, outcome, now, { callBackAt, lastStepId: context.lastStepId }))
      : callResult({ next: planTableCall({ outcome, callBackAt, personName: person.name, followUp: false }, context.previousCalls ?? 0, now) ?? undefined })
    : undefined;
  const next = preview?.next;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || !canSave) return;
    busy.current = true;
    setSaving(true);
    setError("");
    let result: SavedCall;
    try {
      const response = await fetch("/api/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recordId: person.recordId,
          tableId: person.tableId,
          rowId: person.rowId,
          personName: person.name,
          companyName: person.company,
          personEmail: person.email,
          phone: person.phone,
          findOut,
          durationSec,
          outcome,
          notes,
          callBackAt: callback ? date.toISOString() : undefined,
          meeting: tableMeeting ? { startAt: date.toISOString() } : undefined,
        }),
      });
      if (!response.ok) throw new Error("save_failed");
      result = await response.json() as SavedCall;
    } catch {
      setError("Could not save the call. Try again.");
      return;
    } finally {
      busy.current = false;
      setSaving(false);
    }
    onSaved(result);
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/35 px-4 py-16"
      onMouseDown={(event) => { if (event.target === event.currentTarget && !busy.current) onClose(); }}>
      <form role="dialog" aria-modal="true" aria-label="Log call" onSubmit={save}
        className="w-full max-w-[740px] rounded-xl bg-white text-ink shadow-2xl dark:bg-[#1f1f1e] dark:text-[#f2f1ec]">
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5 dark:border-[#2c2c2b]">
          <h2 className="truncate text-base font-bold">Log call, {person.name}</h2>
          <div className="flex items-center gap-2">
            <span className="text-sm tabular-nums">{fmtDuration(durationSec)}</span>
            <IconButton type="button" aria-label="Close" disabled={saving} onClick={onClose}>
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </IconButton>
          </div>
        </header>

        <div className="space-y-4 px-5 py-4">
          <fieldset disabled={saving}>
            <legend className="mb-1.5 text-[13px] font-semibold">Outcome</legend>
            <div className="flex gap-2 overflow-x-auto p-0.5">
              {OUTCOMES.map((option) => {
                const stageColor = stages.find(({ name }) => name === option)?.color;
                return (
                  <button key={option} type="button" aria-pressed={outcome === option}
                    onClick={() => { if (outcome !== option) setDateTime(""); setOutcome(option); }}
                    className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 text-[13px] hover:bg-cream dark:hover:bg-[#292928] ${outcome === option ? "border-ink bg-cream font-semibold dark:border-[#f2f1ec] dark:bg-[#292928]" : "border-line dark:border-[#3a3a38]"}`}>
                    <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ backgroundColor: stageColor || OUTCOME_DOTS[option] }} />
                    {option}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {(callback || tableMeeting) && (
            <label className="block text-[13px] font-semibold">
              {callback ? "Call back date and time" : "Meeting date and time"}
              <input type="datetime-local" value={dateTime} onChange={(event) => setDateTime(event.target.value)}
                required disabled={saving} className={`${fieldCls} mt-1.5 block w-full`} />
            </label>
          )}

          <label className="block text-[13px] font-semibold">
            Notes
            <textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)}
              maxLength={10000} disabled={saving} className={`${fieldCls} mt-1.5 block w-full resize-y`} />
          </label>
          {next && (
            <p className="text-sm" aria-live="polite">
              Next: {next.title}, {new Intl.DateTimeFormat("en-GB", {
                weekday: "long", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                timeZone: callback ? undefined : rules?.timeZone,
              }).format(next.dueAt)}
            </p>
          )}
          {preview?.stopped && <p className="text-sm" aria-live="polite">Next: {preview.stopped}</p>}
          {preview?.nothingScheduled && <p className="text-sm" aria-live="polite">Next: nothing scheduled</p>}
          {error && <p role="alert" className="text-sm">{error}</p>}
        </div>

        <footer className="flex justify-end border-t border-line px-5 py-3.5 dark:border-[#2c2c2b]">
          <AppButton type="submit" primary disabled={saving || !canSave}>{saving ? "Saving…" : "Save"}</AppButton>
        </footer>
      </form>
    </div>
  );
}
