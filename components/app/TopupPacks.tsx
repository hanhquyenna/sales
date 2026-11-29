"use client";
import { useEffect, useState } from "react";
import { TOPUP_PACKS, fmtCredits, fmtUsd } from "@/lib/pricing";
import { useToasts } from "./Toasts";

// Top-up packs (lib/pricing.ts TOPUP_PACKS: 1,000 / 5,000 / 10,000 credits,
// USD derived at 1 credit = $0.10). Payment is real Stripe Checkout:
// the button creates a Checkout Session and credits are granted by the
// Stripe webhook when payment completes - never instantly here. The
// buttons are never disabled into a dead end: when Stripe is not
// configured the checkout API answers "Checkout is not available yet."
// and that message is surfaced to the user on click.
export default function TopupPacks() {
  const { push } = useToasts();
  const [busy, setBusy] = useState<number | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [note, setNote] = useState<string | null>(null);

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
    setNote(null);
    const res = await fetch("/api/stripe/checkout/topup", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credits }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.url) {
      setBusy(null);
      const message = j.message || j.error || "Checkout is not available yet.";
      setNote(message);
      push("Checkout not available", message);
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
            <div className="mt-0.5 text-xs text-ink-soft">{fmtUsd(usd)} one-time · credits never expire</div>
            <button
              onClick={() => buy(credits)}
              disabled={busy !== null}
              className="mt-3 flex h-9 w-full items-center justify-center rounded-md bg-accent text-sm font-medium text-white hover:bg-accent-dark disabled:opacity-50"
            >
              {busy === credits ? "Opening checkout…" : "Add pack"}
            </button>
          </div>
        ))}
      </div>
      {note && (
        <p role="status" className="mt-3 rounded-xl bg-[#fdf3d7] px-4 py-2.5 text-sm ring-1 ring-[#d9a514]">{note}</p>
      )}
      {configured === true && (
        <p className="mt-2 text-xs text-ink-soft">
          Secure checkout. Your credits are added as soon as the payment completes. 1 credit = $0.10.
        </p>
      )}
    </div>
  );
}
