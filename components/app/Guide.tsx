"use client";
import { useEffect, useState } from "react";

const STEPS: Array<[string, string]> = [
  ["This is your table", "Each row is a company or a person. The columns on the right are data you buy with credits."],
  ["Credits are the platform's currency", "Your credit balance sits in the left sidebar. Credits come from your monthly subscription and from Buy more credits. Every action shows its price before it runs - there are no hidden charges."],
  ["Click \"+ Add column\" to add data", "Pick an action such as Find work email or Verify email. Results flow into the table row by row and credits are charged only for rows that run. Rows served from cache cost less."],
  ["Status is always labelled", "Each cell shows its result as text: green = found / valid, yellow = running, red = not found / dead email, grey = not run yet."],
];

// The onboarding guide belongs to the surfaces it teaches (the app home and
// table pages). It auto-opens once per account: dismissal is persisted
// server-side (User.guideDismissedAt, passed in as `dismissed`) so it never
// returns in a fresh browser or profile; localStorage is only a local cache.
// `forceOpen` (the Help buttons) can still open it on demand anywhere.
export function GuideOverlay({
  forceOpen, onClose, dismissed, surfaceAllowed,
}: {
  forceOpen: boolean; onClose: () => void; dismissed: boolean; surfaceAllowed: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (forceOpen) { setOpen(true); setStep(0); return; }
    if (dismissed || !surfaceAllowed) return;
    try {
      if (!localStorage.getItem("quarry_guide_seen")) setOpen(true);
    } catch { /* ignore */ }
  }, [forceOpen, dismissed, surfaceAllowed]);
  // Escape dismisses the guide, same as Skip (declared before the early
  // return so the hook order is stable; it only acts while open).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open ]);
  if (!open) return null;
  const last = step === STEPS.length - 1;
  function close() {
    try { localStorage.setItem("quarry_guide_seen", "1"); } catch { /* ignore */ }
    // Persist per account so the guide stays dismissed in any browser.
    fetch("/api/settings/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guideDismissed: true }),
    }).catch(() => { /* local cache still applies */ });
    setOpen(false);
    onClose();
  }
  // AUD-147: the guide sits BELOW every modal dialog. It used to share
  // z-[80] with the run-confirm dialog, so on a first visit it rendered
  // over the money confirmation (same z, later in the DOM wins). Dialogs
  // start at z-50 (money dialogs z-[80]); the guide at z-[40] stays above
  // page content (sticky bars z-10) but can never cover a confirmation.
  return (
    <div className="fixed inset-0 z-[40] flex items-center justify-center bg-ink/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-[#222221]">
        <div className="text-xs font-bold uppercase tracking-wider text-ink-soft dark:text-[#a3a29b]">Guide · {step + 1}/{STEPS.length}</div>
        <h2 className="mt-2 text-xl font-bold">{STEPS[step][0]}</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft dark:text-[#c9c8c2]">{STEPS[step][1]}</p>
        <div className="mt-6 flex items-center gap-2">
          <button onClick={close} className="text-sm font-medium text-ink-soft hover:underline dark:text-[#a3a29b]">Skip</button>
          <div className="ml-auto flex gap-2">
            {step > 0 && (
              <button onClick={() => setStep(step - 1)} className="rounded-full bg-cream-dark px-4 py-2 text-sm font-semibold dark:bg-[#2c2c2b]">← Back</button>
            )}
            {last ? (
              <button onClick={close} className="inline-flex h-8 items-center rounded-md bg-ink px-4 text-sm font-medium text-white dark:bg-white dark:text-[#16150f]">Get started</button>
            ) : (
              <button onClick={() => setStep(step + 1)} className="inline-flex h-8 items-center rounded-md bg-ink px-4 text-sm font-medium text-white dark:bg-white dark:text-[#16150f]">Next →</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
