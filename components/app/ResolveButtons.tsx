"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToasts } from "./Toasts";

// Customer choice after a no-show: replacement booking or credit refund.
export default function ResolveButtons({ orderId, credits }: { orderId: string; credits: number }) {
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
    if (!res.ok) { push("Không xử lý được", j.error || ""); return; }
    push(
      choice === "replace" ? "Đã yêu cầu đặt lại" : "Đã hoàn credits",
      choice === "replace" ? "Supplier sẽ đặt lại lịch — đơn quay về trạng thái đang xử lý." : `${credits.toLocaleString("en-US")} credits đã quay lại ví của bạn.`,
    );
    router.refresh();
  }
  return (
    <div className="flex flex-wrap gap-2">
      <button onClick={() => choose("replace")} disabled={busy} className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
        Đặt lại lịch (replacement)
      </button>
      <button onClick={() => choose("refund")} disabled={busy} className="rounded-full bg-white px-5 py-2 text-sm font-semibold ring-1 ring-line disabled:opacity-50">
        Hoàn {credits.toLocaleString("en-US")} credits
      </button>
    </div>
  );
}
