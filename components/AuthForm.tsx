"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SIGNUP_GRANT, fmtCredits } from "@/lib/pricing";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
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
    <div className="flex min-h-screen items-center justify-center bg-cream px-4">
      <div className="w-full max-w-sm rounded-[24px] bg-white p-8 shadow ring-1 ring-line">
        <div className="mb-6 flex justify-center">
          <Image src="/brand/quarry-logo.webp" alt="Quarry" width={150} height={40} className="h-10 w-auto" />
        </div>
        <h1 className="text-center text-xl font-bold">{mode === "signup" ? "Create your workspace" : "Welcome back"}</h1>
        <p className="mt-1 text-center text-sm text-ink-soft">
          {mode === "signup" ? `Start free. ${fmtCredits(SIGNUP_GRANT)} credits included.` : "Log in to your Quarry workspace."}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-3">
          {mode === "signup" && (
            <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Full name"
              className="w-full rounded-xl border border-line bg-cream px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-accent" />
          )}
          <input value={email} onChange={(e) => setEmail(e.target.value)} required type="email" placeholder="Work email"
            className="w-full rounded-xl border border-line bg-cream px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-accent" />
          <input value={password} onChange={(e) => setPassword(e.target.value)} required type="password" placeholder="Password (8+ characters)"
            className="w-full rounded-xl border border-line bg-cream px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-accent" />
          {error && <div className="rounded-xl bg-[#fbe7e4] px-3.5 py-2.5 text-sm text-[#b3261e]">{error}</div>}
          <button disabled={busy} className="w-full rounded-full bg-ink py-2.5 text-sm font-semibold text-white disabled:opacity-60">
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
