"use client";
import { useState } from "react";
import Link from "next/link";
import { fieldCls } from "@/components/ui/fields";

// SP-21(a): in-app support form. Signed-in users must never be dumped
// onto the public /contact "Get a demo" page — this form lives inside
// Settings and reuses the same contact API (POST /api/contact).
export default function SupportForm({ name: initialName, email: initialEmail }: { name: string; email: string }) {
  const [form, setForm] = useState({ name: initialName, email: initialEmail, message: "" });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) setSent(true);
      else setError("Something went wrong - please check the fields and try again.");
    } catch {
      setError("Something went wrong - please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  if (sent) {
    return (
      <div className="rounded-2xl bg-white p-6 text-center ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]">
        <div className="text-lg font-bold">Message received</div>
        <p className="mt-2 text-sm text-ink-soft dark:text-[#a3a29b]">
          Thanks - we read every message and reply from a human, usually within one working day.
        </p>
        <Link href="/app" className="mt-4 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dark">
          Back to the app
        </Link>
      </div>
    );
  }
  const cls = `w-full ${fieldCls}`;
  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-6 ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]">
      <label className="block">
        <span className="text-sm font-semibold">Name</span>
        <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`mt-1.5 ${cls}`} />
      </label>
      <label className="block">
        <span className="text-sm font-semibold">Email</span>
        <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={`mt-1.5 ${cls}`} />
      </label>
      <label className="block">
        <span className="text-sm font-semibold">What do you need help with?</span>
        <textarea required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className={`mt-1.5 ${cls}`} />
      </label>
      {error && <p className="text-sm font-medium text-[#b3261e]">{error}</p>}
      <button disabled={busy} className="w-full rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dark disabled:opacity-50">
        {busy ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
