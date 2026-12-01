"use client";
import { fieldCls } from "@/components/ui/fields";
import Link from "next/link";
import { useState } from "react";

/* The /forgot-password form column (the split-side shell lives in
   components/AuthLayout.tsx, shared with /login and /signup). One
   honest end state per outcome: a generic "check your inbox" when the
   email went out, and a plain "email isn't switched on" notice when
   the platform has no mail provider configured — never a promise of
   an email that cannot arrive. */
export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<null | "sent" | "devMode">(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error || "Something went wrong.");
      return;
    }
    setDone(json.devMode ? "devMode" : "sent");
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Reset your password</h1>
      <p className="mt-1.5 text-sm text-ink-soft">
        Enter the email you signed up with and we&apos;ll send you a link to set a new password.
      </p>
      {done === "sent" ? (
        <div className="mt-6 rounded-xl bg-[#e6f4ea] px-3.5 py-2.5 text-sm text-[#137333]">
          If an account exists for that email, we&apos;ve sent a password reset link. It expires in 1 hour.
        </div>
      ) : done === "devMode" ? (
        <div className="mt-6 rounded-xl bg-[#fdf3d7] px-3.5 py-2.5 text-sm text-[#7a5b00]">
          Email sending isn&apos;t switched on for BeeBlast yet, so no reset email was sent. If you&apos;re
          locked out, <Link href="/contact" className="font-semibold underline">contact us</Link> and
          we&apos;ll help you get back into your account.
        </div>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-3">
          <label className="block">
            <span className="mb-1 block text-[13px] font-medium">Work email</span>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              type="email"
              placeholder="Work email"
              aria-label="Work email"
              className={`w-full ${fieldCls}`}
            />
          </label>
          {error && <div className="rounded-xl bg-[#fbe7e4] px-3.5 py-2.5 text-sm text-[#b3261e]">{error}</div>}
          <button disabled={busy} className="btn-site btn-site-primary w-full disabled:opacity-60">
            {busy ? "Please wait…" : "Send reset link"}
          </button>
        </form>
      )}
      <p className="mt-5 text-sm text-ink-soft">
        Remembered it?{" "}
        <Link href="/login" className="font-semibold text-accent">
          Log in
        </Link>
      </p>
    </div>
  );
}
