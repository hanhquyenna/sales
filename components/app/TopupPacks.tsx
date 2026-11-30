"use client";
import { useEffect, useState } from "react";
import { TOPUP_PACKS } from "@/lib/pricing";
import { PackCards } from "@/components/billing/PackCard";
import { useToasts } from "./Toasts";

// Top-up packs (lib/pricing.ts TOPUP_PACKS: 1,000 / 5,000 / 10,000 credits,
// USD derived at 1 credit = $0.10), rendered with the SAME shared
// PackCard component as the pricing page (owner rule, 30 Nov 2026:
// money surfaces share one component, never a visual copy). Payment is
// real Stripe Checkout: the card CTA runs the existing buy() handler
// below - it creates a Checkout Session and credits are granted by the
// Stripe webhook when payment completes, never instantly here. The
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
      {/* The app content column is narrower than the marketing page, so
          the shared cards stack on small widths and sit three-across
          only when there is room - the card itself is unchanged. The
          extra top margin clears the cards' overlapping icon tiles. */}
      <PackCards
        packs={TOPUP_PACKS}
        className="grid gap-5 pt-4 sm:grid-cols-2 xl:grid-cols-3"
        onAction={buy}
        disabled={busy !== null}
        actionLabel={undefined}
      />
      {busy !== null && (
        <p role="status" className="mt-3 text-sm text-ink-soft">Opening checkout…</p>
      )}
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
