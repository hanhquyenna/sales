"use client";

import { useState, type ReactNode } from "react";
import { AppButton, IconButton } from "@/components/ui/buttons";
import { fieldCls } from "@/components/ui/fields";
import { CHANNEL_NAMES, DEFAULT_RULES, timingLabel, type Rules, type Stage, type Step } from "@/lib/follow-ups";

const panel = "rounded-xl border border-line bg-white dark:border-[#2c2c2a] dark:bg-[#1a1a19]";
const divider = "border-line dark:border-[#2c2c2a]";
const rowHover = "hover:bg-cream dark:hover:bg-[#222221]";
const actions = "flex items-center @min-[600px]:opacity-0 @min-[600px]:group-hover:opacity-100 @min-[600px]:group-focus-within:opacity-100";
const stepColumns = "@min-[600px]:grid-cols-[minmax(190px,1.15fr)_minmax(115px,.65fr)_minmax(135px,1fr)_96px]";
const everyDay = [1, 2, 3, 4, 5, 6, 7];
const stopLabels = {
  reply: "They reply",
  meetingBooked: "A meeting is booked",
  notNow: "Stage becomes Not now",
} as const;

function Select({ label, value, onChange, children }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="relative min-w-0">
      <select
        aria-label={label}
        className={`${fieldCls} w-full cursor-pointer appearance-none hover:border-ink-soft`}
        style={{ paddingRight: 26 }}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {children}
      </select>
      <svg aria-hidden="true" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" width="12" height="12" viewBox="0 0 16 16" fill="none">
        <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function Action({ label, icon, onClick, disabled }: {
  label: string;
  icon: "edit" | "remove" | "up" | "down";
  onClick: () => void;
  disabled?: boolean;
}) {
  const paths = {
    edit: "m3 13 3-.6 7-7-2.4-2.4-7 7L3 13Z",
    remove: "m4 4 8 8m0-8-8 8",
    up: "M8 13V3m-4 4 4-4 4 4",
    down: "M8 3v10m-4-4 4 4 4-4",
  };
  return (
    <IconButton aria-label={label} title={label} onClick={onClick} disabled={disabled} className="shrink-0 disabled:opacity-30">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d={paths[icon]} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </IconButton>
  );
}

function timingOptions(step: Step, steps: Step[], index: number, stage: Stage) {
  const previous = steps[index - 1];
  const triggers: Step["after"][] = previous ? ["previous_step"] : ["entered_stage"];
  if (!previous || previous.channel === "call") triggers.push("no_answer");
  if (previous?.channel === "email" || previous?.channel === "linkedin") triggers.push("no_reply");
  const options = [{ after: previous ? "previous_step" : "entered_stage", days: 0 }] satisfies Pick<Step, "after" | "days">[];
  const timings: Pick<Step, "after" | "days">[] = [
    ...options,
    ...triggers.flatMap((after) => (stage.key === "not_now" && after === "entered_stage"
      ? [1, 2, 3, 5, 7, 90]
      : [1, 2, 3, 5, 7]).map((days) => ({ after, days }))),
  ];
  if (step.days === 0) timings[0] = { after: step.after, days: 0 };
  if (!timings.some(({ after, days }) => after === step.after && days === step.days)) {
    timings.push({ after: step.after, days: step.days });
  }
  return timings.map(({ after, days }) => ({
    value: `${after}:${days}`,
    label: timingLabel({ ...step, after, days }, steps, stage.name),
  }));
}

function placeSteps(steps: Step[]): Step[] {
  return steps.map((step, index) => {
    const previous = steps[index - 1];
    if (!previous && (step.after === "previous_step" || step.after === "no_reply")) {
      return { ...step, after: "entered_stage" };
    }
    if (previous && (step.after === "entered_stage"
      || (step.after === "no_reply" && previous.channel !== "email" && previous.channel !== "linkedin")
      || (step.after === "no_answer" && previous.channel !== "call"))) {
      return { ...step, after: "previous_step" };
    }
    return step;
  });
}

export default function FollowUpsEditor({ initial }: { initial: Rules }) {
  const [rules, setRules] = useState(initial);
  const [selected, setSelected] = useState(initial.stages.find(({ key }) => key === "called")?.key ?? initial.stages[0].key);
  const [editingStage, setEditingStage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const stage = rules.stages.find(({ key }) => key === selected) ?? rules.stages[0];
  const steps = rules.steps.filter((step) => step.stage === stage.key);
  const workingDays = rules.workingDays.days.length === 7 ? "every" : "working";
  const setDate = rules.setAt
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(rules.setAt))
    : "";

  function update(next: Rules) {
    setRules(next);
    setMessage("");
    setError("");
  }

  function addStage() {
    const key = crypto.randomUUID();
    update({ ...rules, stages: [...rules.stages, { key, name: "", meaning: "", color: "#9b9890" }] });
    setSelected(key);
    setEditingStage(true);
  }

  function removeStage(key: string) {
    const stages = rules.stages.filter((item) => item.key !== key);
    if (!stages.length) return;
    const fallback = stages.find((item) => item.key === "new") ?? stages[0];
    const updatedSteps = stages.flatMap(({ key: stageKey }) => {
      const remaining = rules.steps.filter((step) => step.stage === stageKey);
      const relocated = stageKey === fallback.key ? rules.steps.filter((step) => step.stage === key) : [];
      const next = [...remaining, ...relocated].flatMap((step) => {
        const updated = { ...step, stage: stageKey };
        if (step.moveTo !== key && !(step.stage === key && step.moveTo === stageKey)) return [updated];
        const destination = stages.find((item) => item.key !== stageKey);
        return destination ? [{ ...updated, moveTo: destination.key }] : [];
      });
      return next.length !== remaining.length || relocated.length ? placeSteps(next) : next;
    });
    update({ ...rules, stages, steps: updatedSteps });
    if (stage.key === key) {
      setSelected(fallback.key);
      setEditingStage(false);
    }
  }

  function updateStage(patch: Partial<Stage>) {
    update({ ...rules, stages: rules.stages.map((item) => item.key === stage.key ? { ...item, ...patch } : item) });
  }

  function replaceSteps(next: Step[], alignTimings = false) {
    update({
      ...rules,
      steps: [...rules.steps.filter((step) => step.stage !== stage.key), ...(alignTimings ? placeSteps(next) : next)],
    });
  }

  function updateStep(id: string, patch: Partial<Step>, alignTimings = false) {
    replaceSteps(steps.map((step) => step.id === id ? { ...step, ...patch } : step), alignTimings);
  }

  function moveStep(index: number, direction: -1 | 1) {
    const next = [...steps];
    const [step] = next.splice(index, 1);
    next.splice(index + direction, 0, step);
    replaceSteps(next, true);
  }

  async function save() {
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/follow-ups", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rules),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(typeof result?.error === "string" ? result.error : "Could not save follow-ups.");
        return;
      }
      setRules(result.rules);
      setMessage("Saved");
    } catch {
      setError("Could not save follow-ups.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1080px] py-6 text-sm">
      <h1 className="mb-4 text-[22px] font-semibold tracking-tight">Pipeline and follow-ups</h1>
      <fieldset disabled={saving} className="min-w-0">
        <div className="grid items-start gap-4 lg:grid-cols-[225px_minmax(0,1fr)]">
          <section aria-labelledby="pipeline-stages" className={panel}>
            <h2 id="pipeline-stages" className={`border-b px-3 py-3 font-semibold ${divider}`}>Stages</h2>
            <ul className="p-1.5">
              {rules.stages.map((item) => {
                const count = rules.steps.filter((step) => step.stage === item.key).length;
                const active = item.key === stage.key;
                return (
                  <li key={item.key} className={`group relative rounded-md ${rowHover} ${active ? "bg-cream-dark dark:bg-[#2c2c2a]" : ""}`}>
                    <button
                      type="button"
                      aria-pressed={active}
                      className="flex min-h-10 w-full items-center gap-2 rounded-md px-2 pr-[70px] text-left pointer-fine:pr-2 pointer-fine:group-hover:pr-[70px] pointer-fine:group-focus-within:pr-[70px]"
                      onClick={() => { setSelected(item.key); setEditingStage(false); }}
                    >
                      <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="min-w-0 flex-1 truncate font-medium">{item.name || "Not found"}</span>
                      <span className="shrink-0 text-xs pointer-fine:group-hover:sr-only pointer-fine:group-focus-within:sr-only">{count} {count === 1 ? "step" : "steps"}</span>
                    </button>
                    <div className="absolute inset-y-0 right-1 flex items-center pointer-fine:pointer-events-none pointer-fine:opacity-0 pointer-fine:group-hover:pointer-events-auto pointer-fine:group-hover:opacity-100 pointer-fine:group-focus-within:pointer-events-auto pointer-fine:group-focus-within:opacity-100">
                      <Action icon="edit" label={`Edit ${item.name || "stage"}`} onClick={() => { setSelected(item.key); setEditingStage(true); }} />
                      <Action icon="remove" label={`Remove ${item.name || "stage"}`} disabled={rules.stages.length === 1} onClick={() => removeStage(item.key)} />
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className={`border-t p-3 ${divider}`}>
              <AppButton onClick={addStage}>+ Add stage</AppButton>
            </div>
            {editingStage && (
              <div key={stage.key} className={`grid gap-2 border-t p-3 ${divider}`}>
                <label className="grid gap-1">
                  Stage name
                  <input autoFocus className={`${fieldCls} w-full`} value={stage.name} onChange={(event) => updateStage({ name: event.target.value })} />
                </label>
                <label className="grid gap-1">
                  Meaning
                  <input className={`${fieldCls} w-full`} value={stage.meaning} onChange={(event) => updateStage({ meaning: event.target.value })} />
                </label>
                <label className="flex items-center justify-between gap-2">
                  Colour
                  <input type="color" className={`${fieldCls} w-14`} value={stage.color} onChange={(event) => updateStage({ color: event.target.value })} />
                </label>
                <AppButton className="justify-self-start" onClick={() => setEditingStage(false)}>Done</AppButton>
              </div>
            )}
          </section>

          <section aria-labelledby="stage-follow-ups" className={`@container ${panel}`}>
            <h2 id="stage-follow-ups" className={`border-b px-4 py-3 font-semibold ${divider}`}>When someone is in {stage.name || "Not found"}</h2>
            {steps.length > 0 && (
              <div aria-hidden="true" className={`hidden gap-2 px-4 py-2 text-xs font-semibold @min-[600px]:grid ${stepColumns}`}>
                <span>When</span><span>Channel</span><span>Step</span>
              </div>
            )}
            {steps.map((step, index) => (
              <div key={step.id} className={`group grid items-start gap-2 border-t px-4 py-2 ${stepColumns} ${divider} ${rowHover}`}>
                <Select label="When" value={`${step.after}:${step.days}`} onChange={(value) => {
                  const [after, days] = value.split(":");
                  updateStep(step.id, { after: after as Step["after"], days: Number(days) });
                }}>
                  {timingOptions(step, steps, index, stage).map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </Select>
                <Select label="Channel" value={step.channel} onChange={(value) => {
                  const channel = value as Step["channel"];
                  const destination = rules.stages.find((item) => item.key !== stage.key) ?? stage;
                  updateStep(step.id, { channel, moveTo: channel === "move_stage" ? destination.key : undefined }, true);
                }}>
                  {Object.entries(CHANNEL_NAMES).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
                </Select>
                <div className="grid min-w-0 gap-2">
                  <input aria-label="Step" className={`${fieldCls} min-w-0 w-full`} value={step.text} onChange={(event) => updateStep(step.id, { text: event.target.value })} />
                  {step.channel === "move_stage" && (
                    <Select label="Move to stage" value={step.moveTo ?? ""} onChange={(moveTo) => updateStep(step.id, { moveTo })}>
                      {rules.stages.map((item) => <option key={item.key} value={item.key}>{item.name || "Not found"}</option>)}
                    </Select>
                  )}
                </div>
                <div className={actions}>
                  <Action icon="up" label={`Move step ${index + 1} up`} disabled={index === 0} onClick={() => moveStep(index, -1)} />
                  <Action icon="down" label={`Move step ${index + 1} down`} disabled={index === steps.length - 1} onClick={() => moveStep(index, 1)} />
                  <Action icon="remove" label={`Remove step ${index + 1}`} onClick={() => replaceSteps(steps.filter((item) => item.id !== step.id), true)} />
                </div>
              </div>
            ))}
            <div className={`px-4 py-3 ${steps.length ? `border-t ${divider}` : ""}`}>
              <AppButton onClick={() => replaceSteps([...steps, {
                id: crypto.randomUUID(), stage: stage.key, after: steps.length ? "previous_step" : "entered_stage", days: 0, channel: "call", text: "",
              }])}>+ Add step</AppButton>
            </div>

            <div className={`grid gap-4 border-t px-4 py-4 sm:grid-cols-2 ${divider}`}>
              <fieldset>
                <legend className="mb-2 font-semibold">Stop for a person when</legend>
                <div className="grid gap-2">
                  {(Object.keys(stopLabels) as (keyof Rules["stopOn"])[]).map((key) => (
                    <label className="flex cursor-pointer items-center gap-2" key={key}>
                      <input type="checkbox" className="accent-accent" checked={rules.stopOn[key]} onChange={(event) => update({ ...rules, stopOn: { ...rules.stopOn, [key]: event.target.checked } })} />
                      {stopLabels[key]}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div>
                <p className="mb-2 font-semibold">Only on working days</p>
                <Select label="Only on working days" value={workingDays} onChange={(value) => update({
                  ...rules,
                  workingDays: value === "every"
                    ? { days: everyDay, start: "00:00", end: "23:59" }
                    : DEFAULT_RULES.workingDays,
                })}>
                  <option value="working">Mon to Fri 9:00 to 17:00</option>
                  <option value="every">Every day</option>
                </Select>
              </div>
            </div>
          </section>
        </div>
      </fieldset>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
        {rules.setBy && setDate && <p className="mr-auto">Set by {rules.setBy} on {setDate}.</p>}
        {error && <span role="alert" className="text-red-700 dark:text-red-300">{error}</span>}
        <span role="status">{message}</span>
        <AppButton primary disabled={saving} onClick={() => void save()}>{saving ? "Saving…" : "Save"}</AppButton>
      </div>
    </div>
  );
}
