"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AppButton, IconButton } from "@/components/ui/buttons";
import { fieldCls } from "@/components/ui/fields";
import { usePopoverDismiss } from "@/components/app/usePopoverDismiss";
import { FILL_INS, fillText, fillValuesFor, type CallGuide, type CallType, type FindOutField, type PartKey } from "@/lib/call-guide";
import type { Stage } from "@/lib/follow-ups";

const panel = "rounded-xl border border-line bg-white dark:border-[#2c2c2a] dark:bg-[#1a1a19]";
const divider = "border-line dark:border-[#2c2c2a]";
const field = `${fieldCls} w-full hover:border-ink-soft`;
const row = `grid items-end gap-2 border-t py-3 hover:bg-cream/40 dark:hover:bg-[#222221] ${divider}`;
const samplePerson = {
  person: "Owen Barker",
  lastCall: "after your budget review",
  lastCallNote: "the budget review would be done by the end of next week",
  whoElse: "Jane, your site lead",
  meetingDate: "7 Dec",
  meetingNextStep: "see the numbers with Jane",
};
const sampleCompany = {
  company: "Kestrel Fabrication",
  signal: "Kestrel is hiring 2 operations roles and opened a second site in Rotherham",
};

function Chevron({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} width="12" height="12" viewBox="0 0 16 16" fill="none">
      <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Select<T extends string>({ label, value, onChange, children }: {
  label: string; value: T; onChange: (value: T) => void; children: ReactNode;
}) {
  return (
    <label className="grid min-w-0 gap-1">
      <span className="font-medium">{label}</span>
      <span className="relative">
        <select
          className={`${field} cursor-pointer appearance-none`}
          style={{ paddingRight: 26 }}
          value={value}
          onChange={(event) => onChange(event.target.value as T)}
        >
          {children}
        </select>
        <Chevron className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
      </span>
    </label>
  );
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="grid min-w-0 gap-1 font-medium">
      {label}
      <input className={field} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function Remove({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <IconButton title={label} aria-label={label} className="h-8 w-8 shrink-0" onClick={onClick}>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="m4 4 8 8m0-8-8 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    </IconButton>
  );
}

function EditorSection({ title, disabled, addLabel, onAdd, children }: {
  title: string; disabled: boolean; addLabel: string; onAdd: () => void; children: ReactNode;
}) {
  return (
    <section className={`border-t px-4 py-3 ${divider}`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        <AppButton aria-label={addLabel} disabled={disabled} onClick={onAdd}>+ Add</AppButton>
      </div>
      {children}
    </section>
  );
}

export default function CallGuideEditor({ initial, stages, userName }: {
  initial: CallGuide; stages: Stage[]; userName: string;
}) {
  const [guide, setGuide] = useState(initial);
  const [selected, setSelected] = useState(initial.types[0].key);
  const [menu, setMenu] = useState<"stages" | PartKey | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const textareas = useRef<Partial<Record<PartKey, HTMLTextAreaElement | null>>>({});
  const type = guide.types.find(({ key }) => key === selected) ?? guide.types[0];
  const sampleValues = fillValuesFor(samplePerson, sampleCompany, userName);
  const displayedStages = stages.filter(({ key }) => type.usedWhen.includes(key)).map(({ name }) => name).join(", ");
  const setDate = guide.setAt
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(guide.setAt))
    : "";
  usePopoverDismiss(menu !== null, () => setMenu(null), "call-guide");

  useEffect(() => {
    if (!saved) return;
    const timeout = window.setTimeout(() => setSaved(false), 2500);
    return () => window.clearTimeout(timeout);
  }, [saved]);

  function update(change: Partial<CallGuide>) {
    setSaved(false);
    setError("");
    setGuide({ ...guide, ...change });
  }

  function updateType(change: Partial<CallType>) {
    update({ types: guide.types.map((item) => item.key === type.key ? { ...item, ...change } : item) });
  }

  function updatePart(key: PartKey, text: string) {
    updateType({ parts: type.parts.map((part) => part.key === key ? { ...part, text } : part) });
  }

  function insertFillIn(key: PartKey, fill: string) {
    const textarea = textareas.current[key];
    if (!textarea) return;
    const { selectionStart, selectionEnd, value } = textarea;
    const text = value.slice(0, selectionStart) + fill + value.slice(selectionEnd);
    setMenu(null);
    if (text.length > 2000) {
      setError("Each part can have up to 2,000 characters.");
      textarea.focus();
      return;
    }
    updatePart(key, text);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(selectionStart + fill.length, selectionStart + fill.length);
    });
  }

  async function save() {
    setSaving(true);
    setSaved(false);
    setError("");
    setMenu(null);
    try {
      const response = await fetch("/api/call-guide", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...guide,
          findOut: guide.findOut.map((item) => ({ ...item, options: item.options.map((option) => option.trim()).filter(Boolean) })),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Could not save the call guide.");
        return;
      }
      setGuide(result.guide);
      setSaved(true);
    } catch {
      setError("Could not save the call guide.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1080px] space-y-4 py-5 text-ink dark:text-[#f2f1ec]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Call guide</h1>
          {guide.setBy && setDate && <p className="mt-1 text-[13px]">Set by {guide.setBy} on {setDate}.</p>}
        </div>
        <fieldset disabled={saving} className="text-[13px]">
          <Select label="Who can edit" value={guide.editors} onChange={(editors) => update({ editors })}>
            <option value="admins">Admins only</option>
            <option value="everyone">Everyone</option>
          </Select>
        </fieldset>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <fieldset disabled={saving} className={`${panel} min-w-0 text-[13px]`}>
          <div className={`flex flex-wrap items-end justify-between gap-3 border-b px-4 py-3 ${divider}`}>
            <div className="flex flex-wrap gap-1" role="tablist" aria-label="Call type">
              {guide.types.map((item, index) => (
                <AppButton
                  key={item.key}
                  id={`guide-tab-${item.key}`}
                  role="tab"
                  aria-selected={type.key === item.key}
                  aria-controls={`guide-panel-${item.key}`}
                  tabIndex={type.key === item.key ? 0 : -1}
                  primary={type.key === item.key}
                  onClick={() => { setSelected(item.key); setMenu(null); }}
                  onKeyDown={(event) => {
                    const count = guide.types.length;
                    const positions: Record<string, number> = {
                      ArrowLeft: (index + count - 1) % count,
                      ArrowRight: (index + 1) % count,
                      Home: 0,
                      End: count - 1,
                    };
                    const next = Object.hasOwn(positions, event.key) ? guide.types[positions[event.key]] : undefined;
                    if (!next) return;
                    event.preventDefault();
                    setSelected(next.key);
                    setMenu(null);
                    document.getElementById(`guide-tab-${next.key}`)?.focus();
                  }}
                >
                  {item.name}
                </AppButton>
              ))}
            </div>
            <div className="relative min-w-0" data-popover="call-guide">
              <span className="mb-1 block font-medium">Used when</span>
              <AppButton aria-label={`Used when: ${displayedStages || "Choose stages"}`} aria-expanded={menu === "stages"} onClick={() => setMenu(menu === "stages" ? null : "stages")} className="max-w-full">
                <span className="truncate">{displayedStages || "Choose stages"}</span><Chevron />
              </AppButton>
              {menu === "stages" && (
                <div className="menu-panel absolute right-0 z-10 mt-1 max-h-60 w-52 max-w-[80vw] overflow-auto">
                  {stages.map(({ key, name, color }) => (
                    <label key={key} className="menu-item flex cursor-pointer items-center gap-2 px-2 py-1.5">
                      <input
                        type="checkbox"
                        checked={type.usedWhen.includes(key)}
                        onChange={(event) => updateType({
                          usedWhen: event.target.checked ? [...type.usedWhen, key] : type.usedWhen.filter((stage) => stage !== key),
                        })}
                      />
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                      {name}
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div
            id={`guide-panel-${type.key}`}
            role="tabpanel"
            aria-labelledby={`guide-tab-${type.key}`}
            className="divide-y divide-line px-4 dark:divide-[#2c2c2a]"
          >
            {type.parts.map((part, index) => (
              <div key={part.key} className="grid gap-2 py-3 sm:grid-cols-[140px_minmax(0,1fr)]">
                <div>
                  <label htmlFor={`guide-${part.key}`} className="block font-semibold">{index + 1}. {part.name}</label>
                  <div className="relative mt-2 w-fit" data-popover="call-guide">
                    <AppButton aria-label={`Insert fill-in for ${part.name}`} aria-expanded={menu === part.key} onClick={() => setMenu(menu === part.key ? null : part.key)}>
                      Insert fill-in <Chevron />
                    </AppButton>
                    {menu === part.key && (
                      <div className="menu-panel absolute left-0 z-10 mt-1 max-h-60 w-44 overflow-auto">
                        {FILL_INS.map(({ key }) => (
                          <button key={key} type="button" className="menu-item block w-full px-2 py-1.5 text-left" onClick={() => insertFillIn(part.key, key)}>
                            {key}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <textarea
                  id={`guide-${part.key}`}
                  ref={(element) => { textareas.current[part.key] = element; }}
                  className={`${field} min-h-16 resize-y`}
                  rows={2}
                  maxLength={2000}
                  value={part.text}
                  onChange={(event) => updatePart(part.key, event.target.value)}
                />
              </div>
            ))}
          </div>

          <EditorSection title="Find out on every call" addLabel="Add find-out field" disabled={guide.findOut.length >= 20} onAdd={() => update({
            findOut: [...guide.findOut, { key: crypto.randomUUID(), label: "", question: "", kind: "text", options: [] }],
          })}>
            {guide.findOut.map((item, index) => {
              const change = (patch: Partial<FindOutField>) => update({
                findOut: guide.findOut.map((entry) => entry.key === item.key ? { ...entry, ...patch } : entry),
              });
              return (
                <div key={item.key} className={`${row} sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(90px,1fr)_32px]`}>
                  <TextField label="Field" value={item.label} onChange={(label) => change({ label })} />
                  <TextField label="Question" value={item.question} onChange={(question) => change({ question })} />
                  <Select label="Type" value={item.kind} onChange={(kind) => change({ kind })}>
                    <option value="text">Text</option>
                    <option value="choice">Pick from list</option>
                    <option value="date">Date</option>
                  </Select>
                  <Remove label={`Remove field ${index + 1}`} onClick={() => update({ findOut: guide.findOut.filter(({ key }) => key !== item.key) })} />
                  {item.kind === "choice" && (
                    <label className="grid gap-1 font-medium sm:col-span-3">
                      Options (one per line)
                      <textarea className={field} rows={2} value={item.options.join("\n")} onChange={(event) => change({ options: event.target.value.split("\n") })} />
                    </label>
                  )}
                </div>
              );
            })}
          </EditorSection>

          <EditorSection title="Objections" addLabel="Add objection" disabled={guide.objections.length >= 30} onAdd={() => update({
            objections: [...guide.objections, { id: crypto.randomUUID(), objection: "", answer: "", proof: "" }],
          })}>
            {guide.objections.map((item, index) => (
              <div key={item.id} className={`${row} sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)_32px]`}>
                {(["objection", "answer", "proof"] as const).map((key) => (
                  <label key={key} className="grid min-w-0 gap-1 self-start font-medium">
                    <span className="capitalize">{key}</span>
                    <textarea
                      className={`${field} min-h-16 resize-y`}
                      rows={2}
                      value={item[key]}
                      onChange={(event) => update({
                        objections: guide.objections.map((entry) => entry.id === item.id ? { ...entry, [key]: event.target.value } : entry),
                      })}
                    />
                  </label>
                ))}
                <Remove label={`Remove objection ${index + 1}`} onClick={() => update({ objections: guide.objections.filter(({ id }) => id !== item.id) })} />
              </div>
            ))}
          </EditorSection>
        </fieldset>

        <aside className={`${panel} min-w-0 p-4 lg:sticky lg:top-3`} aria-label="Preview">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <h2 className="font-semibold">Preview</h2>
            <span>{samplePerson.person}</span>
          </div>
          {type.parts.map((part, index) => (
            <div key={part.key} className={`mt-3 border-t pt-2 ${divider}`}>
              <h3 className="text-[13px] font-semibold">{index + 1}. {part.name}</h3>
              <p className="mt-1 whitespace-pre-wrap break-words text-[13px] leading-5">
                {part.text.trim() ? fillText(part.text, sampleValues).map((segment, i) => "text" in segment ? segment.text : (
                  <span key={i} className="font-semibold underline underline-offset-2">{segment.value ?? "Not found"}</span>
                )) : "Not found"}
              </p>
            </div>
          ))}
        </aside>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {error && <span role="alert" className="text-[13px] text-red-700 dark:text-red-300">{error}</span>}
        {saved && <span role="status" className="text-[13px]">Saved</span>}
        <AppButton primary disabled={saving} onClick={save}>{saving ? "Saving…" : "Save"}</AppButton>
      </div>
    </div>
  );
}
