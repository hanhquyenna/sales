"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToasts } from "./Toasts";

// Customer choice after a no-show: replacement booking, or close the
// order. Per type (SP-15 decided rule): a booked CALL was already charged
// at Booked, so closing it refunds the full order price; a MEETING was
// never charged (charge only at Held), so closing it costs nothing.
export default function ResolveButtons({ orderId, credits, type }: { orderId: string; credits: number; type: "call" | "meeting" }) {
  const router = useRouter();
  const { push } = useToasts();
  const [busy, setBusy] = useState(false);
  async function choose(choice: "replace" | "refund") {
    setBusy(true);
    const res = await fetch("/api/upgrades/resolve", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, choice }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { push("Could not process that", j.error || ""); return; }
    push(
      choice === "replace" ? "Replacement requested" : "Order closed",
      choice === "replace"
        ? "We will rebook for you - the order goes back to in progress."
        : type === "call"
          ? `The call was charged at Booked, so the full ${credits} credits were refunded.`
          : "Nothing was charged for this order, so there is nothing to refund.",
    );
    router.refresh();
  }
  return (
    <div className="flex flex-wrap gap-2">
      <button onClick={() => choose("replace")} disabled={busy} className="inline-flex h-8 items-center rounded-md bg-accent px-4 text-sm font-medium text-white disabled:opacity-50">
        Book a replacement
      </button>
      <button onClick={() => choose("refund")} disabled={busy} className="rounded-full bg-white px-5 py-2 text-sm font-semibold ring-1 ring-line disabled:opacity-50">
        {type === "call" ? "Close order - full credit refund" : "Close order - nothing was charged"}
      </button>
    </div>
  );
}
