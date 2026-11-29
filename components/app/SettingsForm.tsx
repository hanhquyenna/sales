"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
    if (res.ok) { push("Đã lưu", "Tên workspace đã được cập nhật."); router.refresh(); }
    else push("Lưu thất bại", "");
  }
  return (
    <div className="space-y-4">
      <div className="rounded-[24px] bg-white p-6 ring-1 ring-line">
        <div className="font-bold">Workspace</div>
        <label className="mt-3 block">
          <span className="text-sm font-semibold">Workspace name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 w-full max-w-md rounded-xl border border-line bg-cream px-3.5 py-2.5 text-sm outline-none" />
        </label>
        <button onClick={save} disabled={saving} className="mt-4 rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
      <div className="rounded-[24px] bg-white p-6 ring-1 ring-line">
        <div className="font-bold">Plan</div>
        <dl className="mt-2 space-y-1.5 text-sm">
          <div><dt className="inline font-semibold">Current plan: </dt><dd className="inline">{planName}</dd></div>
          <div><dt className="inline font-semibold">Monthly credit grant: </dt><dd className="inline">{monthlyGrant.toLocaleString("en-US")} credits</dd></div>
          <div><dt className="inline font-semibold">Subscription price: </dt><dd className="inline">{priceSet ? "" : "chưa chốt — see View plan options on the pricing page"}</dd></div>
        </dl>
      </div>
    </div>
  );
}
