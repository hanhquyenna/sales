"use client";
import { fieldCls } from "@/components/ui/fields";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SIGNUP_GRANT, fmtCredits } from "@/lib/pricing";

const GOOGLE_ERRORS: Record<string, string> = {
  google: "Google sign-in didn't work. Please try again, or use your email and password below.",
  google_state: "Google sign-in was interrupted. Please try again.",
  google_unverified: "Google has not verified that email address, so we can't sign you in with Google.",
};

/* The form column of the auth pages. The split-side shell (logo, brand
   panel, Terms/Privacy footer) lives in components/AuthLayout.tsx, shared
   by /login and /signup; this component is only heading + Google + form +
   switch line, with the exact fields, validation and submit flow the
   pages have always had. */
export default function AuthForm({
  mode,
  googleEnabled = false,
  refCode,
  authError,
  notice,
}: {
  mode: "login" | "signup";
  googleEnabled?: boolean;
  refCode?: string;
  authError?: string;
  notice?: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(authError ? (GOOGLE_ERRORS[authError] ?? GOOGLE_ERRORS.google) : "");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        mode === "signup"
          ? { name, email, password, ref: new URLSearchParams(window.location.search).get("ref") ?? undefined }
          : { email, password },
      ),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error || "Something went wrong.");
      return;
    }
    // Signup continues to onboarding (workspace naming + segmentation,
    // AUD-126); login goes straight to the app.
    router.push(mode === "signup" ? "/onboarding" : "/app");
    router.refresh();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">{mode === "signup" ? "Create your account" : "Welcome back!"}</h1>
      <p className="mt-1.5 text-sm text-ink-soft">
        {mode === "signup" ? `Start free. ${fmtCredits(SIGNUP_GRANT)} credits included.` : "Log in to your BeeBlast workspace."}
      </p>
      {notice && (
        <div className="mt-4 rounded-xl bg-[#e6f4ea] px-3.5 py-2.5 text-sm text-[#137333]">{notice}</div>
      )}
      {googleEnabled && (
        <div className="mt-6">
          <a
            href={`/api/auth/google${refCode ? `?ref=${encodeURIComponent(refCode)}` : ""}`}
            className="btn-site btn-site-secondary w-full"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/google-g.svg" alt="" width={18} height={18} />
            Sign in with Google
          </a>
          <div className="mt-4 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-line" />
            <span className="text-xs text-ink-soft">OR</span>
            <span className="h-px flex-1 bg-line" />
          </div>
        </div>
      )}
      <form onSubmit={submit} className={googleEnabled ? "mt-4 space-y-3" : "mt-6 space-y-3"}>
        {mode === "signup" && (
          <label className="block"><span className="mb-1 block text-[13px] font-medium">Full name</span><input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Full name" aria-label="Full name"
            className={`w-full ${fieldCls}`} /></label>
        )}
        <label className="block"><span className="mb-1 block text-[13px] font-medium">Work email</span><input value={email} onChange={(e) => setEmail(e.target.value)} required type="email" placeholder="Work email" aria-label="Work email"
          className={`w-full ${fieldCls}`} /></label>
        <label className="block"><span className="mb-1 block text-[13px] font-medium">Password</span><input value={password} onChange={(e) => setPassword(e.target.value)} required type="password" placeholder="Password (8+ characters)" aria-label="Password"
          className={`w-full ${fieldCls}`} /></label>
        {mode === "login" && (
          <div className="text-right">
            <Link href="/forgot-password" className="text-[13px] font-medium text-accent hover:underline">
              Forgot password?
            </Link>
          </div>
        )}
        {error && <div className="rounded-xl bg-[#fbe7e4] px-3.5 py-2.5 text-sm text-[#b3261e]">{error}</div>}
        <button disabled={busy} className="btn-site btn-site-primary w-full disabled:opacity-60">
          {busy ? "Please wait…" : mode === "signup" ? "Start free trial" : "Log in"}
        </button>
      </form>
      <p className="mt-5 text-sm text-ink-soft">
        {mode === "signup" ? (
          <>Already have an account? <Link href="/login" className="font-semibold text-accent">Log in</Link></>
        ) : (
          <>Don&rsquo;t have an account? <Link href="/signup" className="font-semibold text-accent">Sign up</Link></>
        )}
      </p>
      {mode === "signup" && (
        <p className="mt-4 text-xs leading-relaxed text-ink-soft">
          By creating an account, you agree to our{" "}
          <Link href="/terms" className="underline decoration-line underline-offset-2 transition-colors hover:text-ink">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline decoration-line underline-offset-2 transition-colors hover:text-ink">
            Privacy Policy
          </Link>
          .
        </p>
      )}
    </div>
  );
}
