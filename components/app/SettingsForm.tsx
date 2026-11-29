"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { fmtCredits } from "@/lib/pricing";
import { useToasts } from "./Toasts";

export default function SettingsForm({ workspaceName, planName, monthlyGrant, priceSet }: {
  workspaceName: string; planName: string; monthlyGrant: number; priceSet: boolean;
}) {
  const router = useRouter();
  const { push } = useToasts();
  const [name, setName] = useState(workspaceName);
  const [saving, setSaving] = useState(false);
  async function save() {
    setSaving(true);
    const res = await fetch("/api/workspace", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    setSaving(false);
    if (res.ok) { push("Saved", "Workspace name updated."); router.refresh(); }
    else push("Save failed", "");
  }
  return (
    <div className="space-y-4">
      <div className="rounded-[24px] bg-white p-6 ring-1 ring-line">
        <div className="font-bold">Workspace</div>
        <label className="mt-3 block">
          <span className="text-sm font-semibold">Workspace name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 h-8 w-full max-w-md rounded-md border border-line bg-white px-2.5 text-sm outline-none focus:border-[#b9b7b0]" />
        </label>
        <button onClick={save} disabled={saving} className="mt-4 inline-flex h-8 items-center rounded-md bg-ink px-4 text-sm font-medium text-white disabled:opacity-50">
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
      <div className="rounded-[24px] bg-white p-6 ring-1 ring-line">
        <div className="font-bold">Plan</div>
        <dl className="mt-2 space-y-1.5 text-sm">
          <div><dt className="inline font-semibold">Current plan: </dt><dd className="inline">{planName}</dd></div>
          <div><dt className="inline font-semibold">Monthly credit grant: </dt><dd className="inline">{fmtCredits(monthlyGrant)} credits</dd></div>
        </dl>
      </div>
    </div>
  );
}
