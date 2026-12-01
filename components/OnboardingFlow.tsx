"use client";
import { fieldCls } from "@/components/ui/fields";
import { useRouter } from "next/navigation";
import { useState } from "react";

/* Signup onboarding, steps 1–2 of Clay's flow (AUD-126), in the shared
   split-side auth shell. Step 1 uses Clay's own wording verbatim —
   "Let's Build! Choose a name for your workspace". Step 2 asks BeeBlast's
   segmentation questions in BeeBlast's own words: Clay's question text was
   never captured (the auth README records only that the questions exist),
   so nothing here pretends to be Clay's wording. When mail is configured,
   a verification step runs first (step 0): the user clicks the link in
   their inbox, then continues. Google sign-ins skip it — Google already
   verified the address. */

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
    label: "What should BeeBlast do first?",
    options: ["Find leads", "Find and verify work emails", "Enrich my lists", "Book discovery calls and meetings"],
  },
  {
    key: "markets",
    label: "Where are your customers?",
    options: ["United Kingdom", "United States", "UK and US", "Somewhere else"],
  },
] as const;

type Answers = Record<string, string>;

export default function OnboardingFlow({
  initialName,
  initialStep = 1,
  email,
  requireVerification = false,
}: {
  initialName: string;
  initialStep?: 1 | 2;
  email?: string;
  requireVerification?: boolean;
}) {
  const router = useRouter();
  const [step, setStep] = useState<0 | 1 | 2>(requireVerification ? 0 : initialStep);
  const [workspaceName, setWorkspaceName] = useState(initialName);
  const [answers, setAnswers] = useState<Answers>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [verifyNote, setVerifyNote] = useState("");
  const [resendBusy, setResendBusy] = useState(false);

  // Verification step (AUD-126): the link was sent at signup. "I've
  // verified" polls the server so the step advances the moment the
  // inbox link is clicked; Resend issues a fresh link (1/minute).
  async function checkVerified() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/verification-status");
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (json.verified) {
      setStep(1);
      router.refresh();
      return;
    }
    setError("We haven't seen the verification yet — click the link in your inbox, then try again.");
  }

  async function resendVerification() {
    setResendBusy(true);
    setVerifyNote("");
    setError("");
    const res = await fetch("/api/auth/resend-verification", { method: "POST" });
    const json = await res.json().catch(() => ({}));
    setResendBusy(false);
    if (!res.ok) {
      setError(json.error || "Something went wrong.");
      return;
    }
    setVerifyNote(json.alreadyVerified ? "Your email is already verified." : "A new verification email is on its way.");
    if (json.alreadyVerified) setStep(1);
  }

  async function skipOnboarding() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skip: true }),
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
  const totalSteps = requireVerification ? 3 : 2;
  const stepLabel = requireVerification ? step + 1 : step;

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Step {stepLabel} of {totalSteps}</p>
      {step === 0 ? (
        <>
          <h1 className="mt-2 text-2xl font-bold">Check your inbox</h1>
          <p className="mt-1.5 text-sm text-ink-soft">
            We sent a verification link to <span className="font-medium text-ink">{email}</span>. Click it, then continue below.
          </p>
          <div className="mt-6 space-y-3">
            {error && <div className="rounded-xl bg-[#fbe7e4] px-3.5 py-2.5 text-sm text-[#b3261e]">{error}</div>}
            {verifyNote && <div className="rounded-xl bg-[#e6f4ea] px-3.5 py-2.5 text-sm text-[#137333]">{verifyNote}</div>}
            <button onClick={checkVerified} disabled={busy} className="btn-site btn-site-primary w-full disabled:opacity-60">
              {busy ? "Checking…" : "I've verified my email — continue"}
            </button>
            <button onClick={resendVerification} disabled={resendBusy} className="w-full text-center text-sm font-medium text-ink-soft hover:text-ink disabled:opacity-60">
              {resendBusy ? "Sending…" : "Resend the verification email"}
            </button>
          </div>
        </>
      ) : step === 1 ? (
        <>
          <h1 className="mt-2 text-2xl font-bold">Let&rsquo;s Build!</h1>
          <p className="mt-1.5 text-sm text-ink-soft">Choose a name for your workspace</p>
          {/* BF-04: translate the 150-credit grant into what it buys, on
              the first screen — "150 free credits" alone means nothing to
              a new user. Decided prices: find email 1/row, verify 0.1/row,
              enrich person 5/row. */}
          <p className="mt-3 rounded-lg border border-line bg-[#f9f8f6] px-3 py-2.5 text-sm text-ink">
            Your <span className="font-semibold">150 free credits</span> buy 150 work emails, or 1,500 verifications, or 30 enriched people — mix and match. Anything not found costs nothing.
          </p>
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
            <button type="button" onClick={() => void skipOnboarding()} disabled={busy} className="w-full text-center text-sm font-medium text-ink-soft hover:text-ink disabled:opacity-60">
              Skip for now
            </button>
          </form>
        </>
      ) : (
        <>
          <h1 className="mt-2 text-2xl font-bold">Tell us about your team</h1>
          <p className="mt-1.5 text-sm text-ink-soft">A few quick questions so BeeBlast starts with the right leads.</p>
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
              {busy ? "Please wait…" : "Start using BeeBlast"}
            </button>
            {!busy && !allAnswered && (
              <p className="mt-2 text-center text-sm text-ink-soft">Answer all four questions to continue.</p>
            )}
            <button type="button" onClick={() => void skipOnboarding()} disabled={busy} className="w-full text-center text-sm font-medium text-ink-soft hover:text-ink disabled:opacity-60">
              Skip for now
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
