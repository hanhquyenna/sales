"use client";
import { useEffect, useState } from "react";

const STEPS: Array<[string, string]> = [
  ["This is your table", "Each row is a company or a person. The columns on the right are data you buy with credits."],
  ["Credits are the platform's currency", "Your credit balance sits in the left sidebar. Credits come from your monthly subscription and from Buy more credits. Every action shows its price before it runs - there are no hidden charges."],
  ["Click \"+ Add column\" to add data", "Pick an action such as Find work email or Verify email. Results flow into the table row by row and credits are charged only for rows that run. Rows served from cache cost less."],
  ["Status is always labelled", "Each cell shows its result as text: green = found / valid, yellow = running, red = not found / dead email, grey = not run yet."],
];

export function GuideOverlay({ forceOpen, onClose }: { forceOpen: boolean; onClose: () => void }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (forceOpen) { setOpen(true); setStep(0); return; }
    try {
      if (!localStorage.getItem("quarry_guide_seen")) setOpen(true);
    } catch { /* ignore */ }
  }, [forceOpen]);
  if (!open) return null;
  const last = step === STEPS.length - 1;
  function close() {
    try { localStorage.setItem("quarry_guide_seen", "1"); } catch { /* ignore */ }
    setOpen(false);
    onClose();
  }
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/50 p-4">
      <div className="w-full max-w-md rounded-[24px] bg-white p-7 shadow-2xl">
        <div className="text-xs font-bold uppercase tracking-wider text-ink-soft">Guide · {step + 1}/{STEPS.length}</div>
        <h2 className="mt-2 text-xl font-bold">{STEPS[step][0]}</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{STEPS[step][1]}</p>
        <div className="mt-6 flex items-center gap-2">
          <button onClick={close} className="text-sm font-medium text-ink-soft hover:underline">Skip</button>
          <div className="ml-auto flex gap-2">
            {step > 0 && (
              <button onClick={() => setStep(step - 1)} className="rounded-full bg-cream-dark px-4 py-2 text-sm font-semibold">← Back</button>
            )}
            {last ? (
              <button onClick={close} className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">Get started</button>
            ) : (
              <button onClick={() => setStep(step + 1)} className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">Next →</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
