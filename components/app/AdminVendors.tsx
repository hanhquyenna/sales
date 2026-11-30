"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToasts } from "./Toasts";

export interface VendorRow { vendor: string; label: string; enabled: boolean; apiKeyRef: string | null; monthlyCreditsBalance: number | null }

export default function AdminVendors({ vendors }: { vendors: VendorRow[] }) {
  const router = useRouter();
  const { push } = useToasts();
  const [balances, setBalances] = useState<Record<string, string>>(
    Object.fromEntries(vendors.map((v) => [v.vendor, v.monthlyCreditsBalance?.toString() ?? ""])),
  );
  async function patch(vendor: string, body: Record<string, unknown>, okMsg: string) {
    const res = await fetch("/api/admin/vendors", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vendor, ...body }),
    });
    if (res.ok) { push("Vendor updated", okMsg); router.refresh(); }
    else push("Update failed", "");
  }
  return (
    <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-line text-left text-xs font-medium text-ink-soft">
          <th className="px-5 py-3">Vendor</th><th className="px-5 py-3">Label</th><th className="px-5 py-3">API key (env ref)</th>
          <th className="px-5 py-3">Monthly balance</th><th className="px-5 py-3">Enabled</th>
        </tr></thead>
        <tbody>
          {vendors.map((v) => (
            <tr key={v.vendor} className="border-b border-line/60">
              <td className="px-5 py-3 font-semibold">{v.vendor}</td>
              <td className="px-5 py-3">{v.label}</td>
              <td className="px-5 py-3"><code className="rounded bg-cream px-2 py-0.5 text-xs ring-1 ring-line">{v.apiKeyRef ?? "-"}</code></td>
              <td className="px-5 py-3">
                <span className="flex items-center gap-2">
                  <input value={balances[v.vendor]} onChange={(e) => setBalances({ ...balances, [v.vendor]: e.target.value })}
                    inputMode="numeric" placeholder="unknown" className="h-7 w-24 rounded-md border border-line bg-white px-2 text-sm outline-none focus:border-[#b9b7b0]" />
                  <button onClick={() => patch(v.vendor, { monthlyCreditsBalance: balances[v.vendor] === "" ? null : Number(balances[v.vendor]) }, `${v.vendor} balance saved`)}
                    className="rounded-full bg-cream-dark px-3 py-1 text-xs font-semibold">Save</button>
                </span>
              </td>
              <td className="px-5 py-3">
                <button role="switch" aria-checked={v.enabled} aria-label={`${v.vendor} enabled`} onClick={() => patch(v.vendor, { enabled: !v.enabled }, `${v.vendor} ${!v.enabled ? "enabled" : "disabled"}`)}
                  className={`relative h-6 w-11 rounded-full transition ${v.enabled ? "bg-accent" : "bg-cream-dark"}`} title={v.enabled ? "Enabled - click to disable" : "Disabled - click to enable"}>
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${v.enabled ? "right-0.5" : "left-0.5"}`} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="px-5 py-3 text-xs text-ink-soft">API keys are referenced by environment variable name only - never stored or displayed in full. Disabled vendors are skipped by the supplier layer (the waterfall runs over enabled vendors only).</p>
    </div>
  );
}
