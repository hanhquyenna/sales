"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useToasts } from "./Toasts";
import { cancelWindowSecondsLeft, formatCancelCountdown } from "@/lib/order-cancel";

// Cancel control for a placed upgrade order (AUD-290; owner decision
// 1 Dec 2026 ~15:17): live countdown of the 20-minute window, then the
// order locks. First click arms ("Click again to cancel"), second click
// posts - the same armed pattern as destructive Hub actions (SP-02), so a
// stray click cannot kill an order. Nothing is charged at placement, so
// cancelling moves no credits.
export default function CancelOrderButton({ orderId, createdAt }: { orderId: string; createdAt: string }) {
  const router = useRouter();
  const { push } = useToasts();
  const [secondsLeft, setSecondsLeft] = useState(() => cancelWindowSecondsLeft(createdAt));
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setSecondsLeft(cancelWindowSecondsLeft(createdAt)), 1000);
    return () => clearInterval(t);
  }, [createdAt]);
  // Disarm when the window closes under the user.
  useEffect(() => { if (secondsLeft <= 0) setArmed(false); }, [secondsLeft]);
  async function cancel() {
    if (!armed) { setArmed(true); return; }
    setBusy(true);
    const res = await fetch("/api/upgrades/cancel", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { push("Could not cancel this order", j.error || ""); setArmed(false); return; }
    push("Order cancelled", "Nothing was charged for this order.");
    router.refresh();
  }
  if (secondsLeft <= 0) return null;
  return (
    <div className="mt-5 rounded-[24px] bg-white p-5 ring-1 ring-line">
      <div className="font-bold">Cancel this order</div>
      <p className="mt-1 text-sm text-ink-soft">
        You can cancel within 20 minutes of placing the order - after that the booking team has
        started work and the order locks. Nothing has been charged yet.
      </p>
      <button
        onClick={cancel}
        disabled={busy}
        className={`mt-3 rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50 ${armed ? "bg-red-700 text-white" : "border border-line bg-white"}`}
      >
        {busy ? "Cancelling…" : armed ? "Click again to cancel" : `Cancel order · ${formatCancelCountdown(secondsLeft)} left`}
      </button>
    </div>
  );
}
