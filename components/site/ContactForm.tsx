"use client";
import { useState } from "react";

export default function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/contact", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) setSent(true);
    else setError("Something went wrong - please check the fields and try again.");
  }
  if (sent) {
    return (
      <div className="rounded-[24px] bg-white p-8 text-center ring-1 ring-line">
        <div className="text-xl font-bold">Message received</div>
        <p className="mt-2 text-sm text-ink-soft">Thanks - we read every message and reply from a human.</p>
      </div>
    );
  }
  const cls = "w-full rounded-xl border border-line bg-cream px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-accent/40";
  return (
    <form onSubmit={submit} className="space-y-4 rounded-[24px] bg-white p-6 ring-1 ring-line">
      <label className="block"><span className="text-sm font-semibold">Name</span>
        <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`mt-1.5 ${cls}`} /></label>
      <label className="block"><span className="text-sm font-semibold">Email</span>
        <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={`mt-1.5 ${cls}`} /></label>
      <label className="block"><span className="text-sm font-semibold">Message</span>
        <textarea required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className={`mt-1.5 ${cls}`} /></label>
      {error && <p className="text-sm font-medium text-[#b3261e]">{error}</p>}
      <button className="w-full rounded-full bg-ink py-3 text-sm font-semibold text-white">Send message</button>
    </form>
  );
}
