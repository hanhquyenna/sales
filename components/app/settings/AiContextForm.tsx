"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CLAY_BLUE, inputCls } from "./controls";
import { useToasts } from "../Toasts";

// Settings > AI context (Clay's Knowledge Hub surface, adapted): the
// workspace website plus free-text business context, persisted on the
// workspace and used by the platform's AI features.
export default function AiContextForm({ website, context }: { website: string; context: string }) {
  const router = useRouter();
  const { push } = useToasts();
  const [site, setSite] = useState(website);
  const [text, setText] = useState(context);
  const [saving, setSaving] = useState(false);
  const dirty = site.trim() !== website || text.trim() !== context;

  async function save() {
    setSaving(true);
    const res = await fetch("/api/settings/workspace", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aiWebsite: site, aiContext: text }),
    });
    const j = await res.json().catch(() => ({}));
    setSaving(false);
    if (res.ok) { push("Saved", "AI context updated."); router.refresh(); }
    else push("Save failed", j.error || "");
  }

  return (
    <div className="mx-auto max-w-[520px] pt-6 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eef4ea] text-[#0a7a44] dark:bg-[#1d2b1d]">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3L12 3z" /><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" /></svg>
      </div>
      <h1 className="mt-4 text-[22px] font-semibold tracking-tight">BeeBlast works better when it knows your business</h1>
      <p className="mx-auto mt-2 max-w-[440px] text-sm text-[#73726c] dark:text-[#a3a29b]">
        Add a website and a few details about your strategy, customers, and products.
      </p>
      <div className="mt-6 text-left">
        <label className="block">
          <span className="text-sm font-medium">Company website</span>
          <input value={site} onChange={(e) => setSite(e.target.value)} placeholder="https://company.com" className={`${inputCls} mt-1.5 max-w-none`} />
        </label>
        <label className="mt-5 block">
          <span className="text-sm font-medium">About your business</span>
          <textarea
            value={text} onChange={(e) => setText(e.target.value)} rows={6}
            placeholder="What you sell, who you sell to, and what a good lead looks like."
            className="mt-1.5 w-full rounded-lg border border-[#d9d9d6] bg-white px-3 py-2 text-sm outline-none placeholder:text-[#a3a29b] focus:border-[#0a7a44] focus:ring-2 focus:ring-[#0a7a44]/20 dark:border-[#3a3a38] dark:bg-[#1a1a19]"
          />
        </label>
        <button
          type="button" onClick={save} disabled={!dirty || saving}
          className={`mt-5 w-full rounded-lg px-4 py-2.5 text-sm font-medium text-white ${CLAY_BLUE} disabled:cursor-not-allowed disabled:bg-[#e7e5de] disabled:text-[#55534c] disabled:hover:bg-[#e7e5de] dark:disabled:bg-[#2c3a33] dark:disabled:text-[#c9c8c2]`}
        >
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}
