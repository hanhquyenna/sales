"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToasts } from "./Toasts";

export default function AdminWaterfalls({ configs, allVendors }: {
  configs: Array<{ actionKey: string; vendors: string[] }>;
  allVendors: string[];
}) {
  const router = useRouter();
  const { push } = useToasts();
  const [state, setState] = useState<Record<string, string[]>>(Object.fromEntries(configs.map((c) => [c.actionKey, c.vendors])));

  async function save(actionKey: string, vendors: string[]) {
    setState((s) => ({ ...s, [actionKey]: vendors }));
    const res = await fetch("/api/admin/waterfalls", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actionKey, vendors }),
    });
    if (res.ok) { push("Waterfall saved", `${actionKey}: ${vendors.join(" → ") || "(empty)"}`); router.refresh(); }
    else push("Save failed", "");
  }
  function move(actionKey: string, i: number, dir: -1 | 1) {
    const arr = [...(state[actionKey] ?? [])];
    const j = i + dir;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    save(actionKey, arr);
  }
  return (
    <div className="space-y-4">
      {Object.entries(state).map(([actionKey, vendors]) => (
        <div key={actionKey} className="rounded-[24px] bg-white p-5 ring-1 ring-line">
          <div className="font-bold">{actionKey}</div>
          <div className="mt-3 space-y-2">
            {vendors.map((v, i) => (
              <div key={v} className="flex items-center gap-2 rounded-2xl bg-cream px-4 py-2.5 ring-1 ring-line">
                <span className="text-sm font-semibold text-ink-soft">{i + 1}.</span>
                <span className="flex-1 text-sm font-medium">{v}</span>
                <button onClick={() => move(actionKey, i, -1)} disabled={i === 0} className="rounded-full bg-white px-2.5 py-1 text-xs font-bold ring-1 ring-line disabled:opacity-40">↑</button>
                <button onClick={() => move(actionKey, i, 1)} disabled={i === vendors.length - 1} className="rounded-full bg-white px-2.5 py-1 text-xs font-bold ring-1 ring-line disabled:opacity-40">↓</button>
                <button onClick={() => save(actionKey, vendors.filter((x) => x !== v))} className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-[#b3261e] ring-1 ring-line">✕</button>
              </div>
            ))}
            {vendors.length === 0 && <div className="text-sm text-ink-soft">No vendors - this action falls back to the sample adapter.</div>}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {allVendors.filter((v) => !vendors.includes(v)).map((v) => (
              <button key={v} onClick={() => save(actionKey, [...vendors, v])} className="rounded-full bg-cream-dark px-3 py-1 text-xs font-semibold">+ {v}</button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
