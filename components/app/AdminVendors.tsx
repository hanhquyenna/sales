"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToasts } from "./Toasts";

// Live configuration — ACCOUNT level (router core, 30 Nov 2026).
// Routing treats every vendor account as a first-class route stop, so
// this view lists accounts grouped under their vendor, each with:
//  - status (connected / not configured / disabled / stale),
//  - the balance in OUR credits (native × tracked nativeToUsd ÷ $0.10),
//  - a 9Router-style quota bar: remaining vs the balance at last sync.
//    The router decrements the remaining side locally on every call,
//    so the bar drains immediately — the baseline only moves on a real
//    sync or a dashboard recording below,
//  - per-action capacity (how many runs the balance buys, free vs paid),
//  - last-synced time + source.
// Honest states only: an untracked balance renders "Not tracked",
// never an invented number.

export interface AccountCapacity {
  actionKey: string;
  label: string;
  paid: number | null; // runs the paid balance buys (null = balance untracked)
  free: number | null;
  unlimited: boolean; // free vendor (price 0)
}

export interface VendorAccountView {
  accountKey: string;
  vendor: string;
  label: string;
  enabled: boolean;
  apiKeyRef: string | null;
  status: string; // connected | not_configured | disabled | stale
  statusReason: string;
  balanceUnit: string;
  balanceNative: number | null;
  freeBalanceNative: number | null;
  paidOurCredits: number | null;
  freeOurCredits: number | null;
  paidBaselineOurCredits: number | null; // balance at last sync, in our credits (the bar's total)
  freeBaselineOurCredits: number | null;
  paidBarPct: number | null; // remaining vs last-sync baseline, 0..100
  freeBarPct: number | null;
  lastSyncedLabel: string | null;
  syncSource: string;
  stale: boolean;
  badResults: number;
  capacities: AccountCapacity[];
}

function fmt(n: number): string {
  return n.toLocaleString("en-GB", { maximumFractionDigits: 2 });
}

function fmtInt(n: number): string {
  return Math.floor(n).toLocaleString("en-GB");
}

function statusChip(status: string, stale: boolean): { text: string; cls: string } {
  if (status === "disabled") return { text: "Disabled", cls: "bg-red-100 text-red-800 ring-red-200" };
  if (status === "not_configured") return { text: "Not configured", cls: "bg-cream-dark text-ink-soft ring-line" };
  if (status === "stale" || stale) return { text: "Stale", cls: "bg-amber-100 text-amber-800 ring-amber-200" };
  return { text: "Connected", cls: "bg-emerald-100 text-emerald-800 ring-emerald-200" };
}

function QuotaBar({ pct, label, remaining, total }: { pct: number | null; label: string; remaining: string; total: string }) {
  if (pct == null) {
    return (
      <div>
        <div className="flex justify-between text-[11px] text-ink-soft"><span>{label}</span><span>Not tracked</span></div>
        <div className="mt-1 h-2 rounded-full bg-cream-dark" />
      </div>
    );
  }
  const color = pct > 50 ? "bg-emerald-500" : pct > 20 ? "bg-amber-500" : "bg-red-500";
  return (
    <div>
      <div className="flex justify-between text-[11px] text-ink-soft">
        <span>{label}</span>
        <span>{remaining} of {total} credits</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-cream-dark">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
      </div>
    </div>
  );
}

export default function AdminVendors({ accounts }: { accounts: VendorAccountView[] }) {
  const router = useRouter();
  const { push } = useToasts();
  const [drafts, setDrafts] = useState<Record<string, { paid: string; free: string }>>(
    Object.fromEntries(accounts.map((a) => [a.accountKey, { paid: "", free: "" }])),
  );

  async function patch(accountKey: string, body: Record<string, unknown>, okMsg: string) {
    const res = await fetch("/api/admin/vendors", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountKey, ...body }),
    });
    if (res.ok) { push("Vendor updated", okMsg); router.refresh(); }
    else push("Update failed", "");
  }

  const vendors: Array<{ vendor: string; accounts: VendorAccountView[] }> = [];
  for (const a of accounts) {
    const group = vendors.find((g) => g.vendor === a.vendor);
    if (group) group.accounts.push(a);
    else vendors.push({ vendor: a.vendor, accounts: [a] });
  }

  return (
    <div className="space-y-6">
      {vendors.map((group) => (
        <div key={group.vendor} className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
          <div className="border-b border-line px-5 py-3">
            <span className="text-sm font-semibold">{group.vendor}</span>
            <span className="ml-2 text-xs text-ink-soft">{group.accounts.length} account{group.accounts.length === 1 ? "" : "s"}</span>
          </div>
          <div className="divide-y divide-line/60">
            {group.accounts.map((a) => {
              const chip = statusChip(a.status, a.stale);
              const draft = drafts[a.accountKey] ?? { paid: "", free: "" };
              return (
                <div key={a.accountKey} className="px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{a.label}</span>
                    <code className="rounded bg-cream px-2 py-0.5 text-xs ring-1 ring-line">{a.accountKey}</code>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${chip.cls}`}>{chip.text}</span>
                    {a.status === "disabled" && a.statusReason ? <span className="text-xs text-red-700">{a.statusReason}</span> : null}
                    <span className="ml-auto flex items-center gap-2">
                      <span className="text-xs text-ink-soft">API key (env ref)</span>
                      <code className="rounded bg-cream px-2 py-0.5 text-xs ring-1 ring-line">{a.apiKeyRef ?? "-"}</code>
                      <button role="switch" aria-checked={a.enabled} aria-label={`${a.accountKey} enabled`}
                        onClick={() => patch(a.accountKey, { enabled: !a.enabled }, `${a.accountKey} ${!a.enabled ? "enabled" : "disabled"}`)}
                        className={`relative h-6 w-11 rounded-full transition ${a.enabled ? "bg-accent" : "bg-cream-dark"}`}
                        title={a.enabled ? "Enabled - click to disable" : "Disabled - click to enable"}>
                        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${a.enabled ? "right-0.5" : "left-0.5"}`} />
                      </button>
                    </span>
                  </div>

                  <div className="mt-3 grid gap-4 md:grid-cols-2">
                    <QuotaBar
                      pct={a.paidBarPct}
                      label={`Paid balance${a.paidOurCredits != null ? ` — ${fmt(a.paidOurCredits)} of our credits` : ""}${a.balanceNative != null ? ` (${fmt(a.balanceNative)} ${a.balanceUnit || "native"})` : ""}`}
                      remaining={a.paidOurCredits != null ? fmt(a.paidOurCredits) : "-"}
                      total={a.paidBaselineOurCredits != null ? fmt(a.paidBaselineOurCredits) : "-"}
                    />
                    <QuotaBar
                      pct={a.freeBarPct}
                      label={`Free / trial pool${a.freeOurCredits != null ? ` — ${fmt(a.freeOurCredits)} of our credits` : ""}${a.freeBalanceNative != null ? ` (${fmt(a.freeBalanceNative)} ${a.balanceUnit || "native"})` : ""}`}
                      remaining={a.freeOurCredits != null ? fmt(a.freeOurCredits) : "-"}
                      total={a.freeBaselineOurCredits != null ? fmt(a.freeBaselineOurCredits) : "-"}
                    />
                  </div>

                  {a.capacities.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {a.capacities.map((c) => (
                        <span key={c.actionKey} className="rounded-full bg-cream px-2.5 py-1 text-xs ring-1 ring-line" title={`${c.label} runs this account can still fund`}>
                          {c.label}:{" "}
                          {c.unlimited
                            ? "unlimited (free)"
                            : c.paid == null && c.free == null
                              ? "not tracked"
                              : `≈${fmtInt((c.free ?? 0) + (c.paid ?? 0))} runs${c.free != null && c.free > 0 ? ` (free ${fmtInt(c.free)} · paid ${fmtInt(c.paid ?? 0)})` : ""}`}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-soft">
                    <span>
                      {a.lastSyncedLabel
                        ? <>Last synced {a.lastSyncedLabel}{a.syncSource ? ` via ${a.syncSource}` : ""}{a.stale ? " — stale, re-check before a large run" : ""}</>
                        : "Never synced"}
                    </span>
                    {a.badResults > 0 && <span className="text-amber-700">{a.badResults} bad result{a.badResults === 1 ? "" : "s"} returned</span>}
                    <span className="flex items-center gap-1.5">
                      <span>Record balance (native{a.balanceUnit ? ` ${a.balanceUnit}` : ""}):</span>
                      <input value={draft.paid} onChange={(e) => setDrafts({ ...drafts, [a.accountKey]: { ...draft, paid: e.target.value } })}
                        inputMode="decimal" placeholder="paid" className="h-7 w-20 rounded-md border border-line bg-white px-2 text-xs outline-none focus:border-[#b9b7b0]" />
                      <input value={draft.free} onChange={(e) => setDrafts({ ...drafts, [a.accountKey]: { ...draft, free: e.target.value } })}
                        inputMode="decimal" placeholder="free" className="h-7 w-20 rounded-md border border-line bg-white px-2 text-xs outline-none focus:border-[#b9b7b0]" />
                      <button
                        onClick={() => {
                          const body: Record<string, unknown> = {};
                          if (draft.paid !== "") body.balanceNative = Number(draft.paid);
                          if (draft.free !== "") body.freeBalanceNative = Number(draft.free);
                          if (Object.keys(body).length === 0) { push("Nothing to record", "Enter a paid or free balance first"); return; }
                          patch(a.accountKey, body, `${a.accountKey} balance recorded`);
                        }}
                        className="rounded-full bg-cream-dark px-3 py-1 text-xs font-semibold">Record</button>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <p className="text-xs text-ink-soft">
        Balances are stored in the vendor&apos;s native units and converted with the tracked per-unit price. The router
        decrements the remaining side on every call, so the bars drain immediately; the baseline (the bar&apos;s total)
        moves only when a balance is recorded here or synced from the vendor. API keys are referenced by environment
        variable name only — never stored or displayed in full.
      </p>
    </div>
  );
}
