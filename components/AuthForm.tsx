"use client";
import Image from "next/image";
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

export default function AuthForm({
  mode,
  googleEnabled = false,
  refCode,
  authError,
}: {
  mode: "login" | "signup";
  googleEnabled?: boolean;
  refCode?: string;
  authError?: string;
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
    router.push("/app");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4">
      <div className="w-full max-w-sm rounded-[24px] bg-white p-8 ring-1 ring-line">
        <div className="mb-6 flex justify-center">
          <Image src="/brand/quarry-logo.webp" alt="Quarry" width={300} height={80} className="h-10 w-auto" />
        </div>
        <h1 className="text-center text-xl font-bold">{mode === "signup" ? "Create your workspace" : "Welcome back"}</h1>
        <p className="mt-1 text-center text-sm text-ink-soft">
          {mode === "signup" ? `Start free. ${fmtCredits(SIGNUP_GRANT)} credits included.` : "Log in to your Quarry workspace."}
        </p>
        {googleEnabled && (
          <div className="mt-6">
            <a
              href={`/api/auth/google${refCode ? `?ref=${encodeURIComponent(refCode)}` : ""}`}
              className="btn-site btn-site-secondary w-full"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/google-g.svg" alt="" width={18} height={18} />
              Continue with Google
            </a>
            <div className="mt-4 flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-line" />
              <span className="text-xs text-ink-soft">or</span>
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
          {error && <div className="rounded-xl bg-[#fbe7e4] px-3.5 py-2.5 text-sm text-[#b3261e]">{error}</div>}
          <button disabled={busy} className="btn-site btn-site-primary w-full disabled:opacity-60">
            {busy ? "Please wait…" : mode === "signup" ? "Start free trial" : "Log in"}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-ink-soft">
          {mode === "signup" ? (
            <>Already have an account? <Link href="/login" className="font-semibold text-accent">Log in</Link></>
          ) : (
            <>New to Quarry? <Link href="/signup" className="font-semibold text-accent">Start free trial</Link></>
          )}
        </p>
      </div>
    </div>
  );
}
