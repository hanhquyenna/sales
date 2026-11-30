"use client";
import { fieldCls } from "@/components/ui/fields";
import { useRouter } from "next/navigation";
import { useState } from "react";

/* Signup onboarding, steps 1–2 of Clay's flow (AUD-126), in the shared
   split-side auth shell. Step 1 uses Clay's own wording verbatim —
   "Let's Build! Choose a name for your workspace". Step 2 asks Quarry's
   segmentation questions in Quarry's own words: Clay's question text was
   never captured (the auth README records only that the questions exist),
   so nothing here pretends to be Clay's wording. */

const QUESTIONS = [
  {
    key: "role",
    label: "What best describes you?",
    options: ["Recruitment agency", "SaaS or B2B tech company", "Business services", "Agency or consultancy", "Something else"],
  },
  {
    key: "teamSize",
    label: "How big is your team?",
    options: ["Just me", "2–10 people", "11–50 people", "51+ people"],
  },
  {
    key: "firstJob",
    label: "What should Quarry do first?",
    options: ["Find leads", "Find and verify work emails", "Enrich my lists", "Book discovery calls and meetings"],
  },
  {
    key: "markets",
    label: "Where are your customers?",
    options: ["United Kingdom", "United States", "UK and US", "Somewhere else"],
  },
] as const;

type Answers = Record<string, string>;

export default function OnboardingFlow({ initialName }: { initialName: string }) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [workspaceName, setWorkspaceName] = useState(initialName);
  const [answers, setAnswers] = useState<Answers>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function saveStep1(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspaceName }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error || "Something went wrong.");
      return;
    }
    setStep(2);
  }

  async function saveStep2(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error || "Something went wrong.");
      return;
    }
    router.push("/app");
    router.refresh();
  }

  const allAnswered = QUESTIONS.every((q) => answers[q.key]);

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Step {step} of 2</p>
      {step === 1 ? (
        <>
          <h1 className="mt-2 text-2xl font-bold">Let&rsquo;s Build!</h1>
          <p className="mt-1.5 text-sm text-ink-soft">Choose a name for your workspace</p>
          <form onSubmit={saveStep1} className="mt-6 space-y-3">
            <label className="block">
              <span className="mb-1 block text-[13px] font-medium">Workspace name</span>
              <input
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                required
                maxLength={80}
                placeholder="Workspace name"
                aria-label="Workspace name"
                className={`w-full ${fieldCls}`}
              />
            </label>
            {error && <div className="rounded-xl bg-[#fbe7e4] px-3.5 py-2.5 text-sm text-[#b3261e]">{error}</div>}
            <button disabled={busy} className="btn-site btn-site-primary w-full disabled:opacity-60">
              {busy ? "Please wait…" : "Continue"}
            </button>
          </form>
        </>
      ) : (
        <>
          <h1 className="mt-2 text-2xl font-bold">Tell us about your team</h1>
          <p className="mt-1.5 text-sm text-ink-soft">A few quick questions so Quarry starts with the right leads.</p>
          <form onSubmit={saveStep2} className="mt-6 space-y-5">
            {QUESTIONS.map((q) => (
              <fieldset key={q.key}>
                <legend className="mb-2 block text-[13px] font-medium">{q.label}</legend>
                <div className="flex flex-wrap gap-2">
                  {q.options.map((opt) => {
                    const selected = answers[q.key] === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setAnswers((a) => ({ ...a, [q.key]: opt }))}
                        className={`rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                          selected
                            ? "border-accent bg-accent text-white"
                            : "border-line bg-white text-ink hover:border-accent"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
            {error && <div className="rounded-xl bg-[#fbe7e4] px-3.5 py-2.5 text-sm text-[#b3261e]">{error}</div>}
            <button disabled={busy || !allAnswered} className="btn-site btn-site-primary w-full disabled:opacity-60">
              {busy ? "Please wait…" : "Start using Quarry"}
            </button>
            <button type="button" onClick={() => setStep(1)} className="w-full text-center text-sm font-medium text-ink-soft hover:text-ink">
              Back
            </button>
          </form>
        </>
      )}
    </div>
  );
}
