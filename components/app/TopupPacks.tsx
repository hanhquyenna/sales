"use client";
import { useEffect, useState } from "react";
import { TOPUP_PACKS, fmtCredits, fmtUsd } from "@/lib/pricing";
import { useToasts } from "./Toasts";

// Top-up packs (lib/pricing.ts TOPUP_PACKS: 1,000 / 5,000 / 10,000 credits,
// USD derived at 1 credit = $0.10). Payment is real Stripe Checkout:
// the button creates a Checkout Session and credits are granted by the
// Stripe webhook when payment completes - never instantly here. When
// Stripe is not configured the packs render disabled with an honest
// notice instead of any credit-granting button.
export default function TopupPacks() {
  const { push } = useToasts();
  const [busy, setBusy] = useState<number | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/stripe/status")
      .then((r) => r.json())
      .then((j) => { if (live) setConfigured(Boolean(j.configured)); })
      .catch(() => { if (live) setConfigured(false); });
    return () => { live = false; };
  }, []);

  async function buy(credits: number) {
    setBusy(credits);
    const res = await fetch("/api/stripe/checkout/topup", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credits }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.url) {
      setBusy(null);
      push("Checkout failed", j.message || j.error || "Payments are not configured yet.");
      return;
    }
    window.location.href = j.url as string;
  }

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        {TOPUP_PACKS.map(({ credits, usd }) => (
          <div key={credits} className="rounded-2xl bg-cream p-4 ring-1 ring-line">
            <div className="font-bold">{fmtCredits(credits)} credits</div>
            <div className="mt-0.5 text-xs text-ink-soft">Top-up pack - {fmtUsd(usd)} at 1 credit = $0.10 · top-up credits do not expire</div>
            <button
              onClick={() => buy(credits)}
              disabled={busy !== null || configured !== true}
              className="mt-3 w-full rounded-full bg-ink py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy === credits ? "Opening checkout…" : "Add pack"}
            </button>
          </div>
        ))}
      </div>
      {configured === false ? (
        <p className="mt-2 text-xs font-medium text-[#9a6a00]">
          Payments are not configured yet - checkout is disabled until Stripe keys are added. No payment can be taken and no credits are sold in this state.
        </p>
      ) : (
        <p className="mt-2 text-xs text-ink-soft">
          Secure checkout by Stripe. Credits are added when payment completes and written to your credit list. 1 credit = $0.10.
        </p>
      )}
    </div>
  );
}
