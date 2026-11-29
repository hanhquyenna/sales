"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { fmtCredits } from "@/lib/pricing";
import { useToasts } from "./Toasts";

// Top-up packs from the pricing page (10,000 / 50,000 / 100,000 credits at
// 1 credit = $0.01), wired to the real demo top-up flow: POST
// /api/workspace/topup writes a ledger entry with a reason. Clearly marked
// demo — no real payment is taken until Stripe lands.
const PACKS: Array<[number, string]> = [
  [10000, "$100"],
  [50000, "$500"],
  [100000, "$1,000"],
];

export default function TopupPacks() {
  const router = useRouter();
  const { push } = useToasts();
  const [busy, setBusy] = useState<number | null>(null);

  async function topup(amount: number) {
    setBusy(amount);
    const res = await fetch("/api/workspace/topup", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) { push("Nạp credits thất bại", j.error || ""); return; }
    push("Đã nạp credits (demo)", `+${fmtCredits(amount)} credits — không trừ tiền thật. Số dư mới: ${fmtCredits(j.balance)}.`);
    router.refresh();
  }

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        {PACKS.map(([credits, price]) => (
          <div key={credits} className="rounded-2xl bg-cream p-4 ring-1 ring-line">
            <div className="font-bold">{fmtCredits(credits)} credits</div>
            <div className="mt-0.5 text-xs text-ink-soft">Top-up pack — {price} at 1 credit = $0.01 · top-up credits do not expire in v1</div>
            <button
              onClick={() => topup(credits)}
              disabled={busy !== null}
              className="mt-3 w-full rounded-full bg-ink py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy === credits ? "Adding…" : "Add pack (demo)"}
            </button>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-ink-soft">Demo top-up: credits are added instantly and written to the ledger — no real payment is taken until Stripe lands.</p>
    </div>
  );
}
