"use client";
import { fieldCls } from "@/components/ui/fields";
import { useRouter } from "next/navigation";
import { useState } from "react";

/* The /reset-password form column: shown only after the server page has
   peeked the token and found it valid. Submitting consumes the token,
   sets the password, and lands on /login with a success notice. */
export default function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error || "Something went wrong.");
      return;
    }
    router.push("/login?reset=1");
    router.refresh();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Set a new password</h1>
      <p className="mt-1.5 text-sm text-ink-soft">
        Choose a new password for your BeeBlast account. You&apos;ll be signed out on other devices.
      </p>
      <form onSubmit={submit} className="mt-6 space-y-3">
        <label className="block">
          <span className="mb-1 block text-[13px] font-medium">New password</span>
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            type="password"
            placeholder="Password (8+ characters)"
            aria-label="New password"
            className={`w-full ${fieldCls}`}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[13px] font-medium">Repeat new password</span>
          <input
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            type="password"
            placeholder="Repeat new password"
            aria-label="Repeat new password"
            className={`w-full ${fieldCls}`}
          />
        </label>
        {error && <div className="rounded-xl bg-[#fbe7e4] px-3.5 py-2.5 text-sm text-[#b3261e]">{error}</div>}
        <button disabled={busy} className="btn-site btn-site-primary w-full disabled:opacity-60">
          {busy ? "Please wait…" : "Set new password"}
        </button>
      </form>
    </div>
  );
}
