import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { applyCredits } from "@/lib/credits";
import { appendHistory } from "@/lib/monitor";

// Customer resolution of a no-show order: the customer chooses
// "replace" (supplier re-books - order returns to in_progress with a fresh
// SLA) or "refund" (order is closed out). Per type (SP-15 decided rule): a
// booked CALL was already charged at Booked, so closing it refunds the full
// order price; a MEETING was never charged (charge only at Held), so closing
// it moves no credits. refundedAt is the guard - a refund can only happen
// once, and only when a charge was actually taken (chargedAt set).
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { orderId, choice } = await req.json().catch(() => ({}));
  if (choice !== "replace" && choice !== "refund") {
    return NextResponse.json({ error: "choice must be replace or refund" }, { status: 400 });
  }
  const order = await prisma.upgradeOrder.findFirst({
    where: { id: orderId, workspaceId: ctx.workspace.id },
  });
  if (!order) return NextResponse.json({ error: "order not found" }, { status: 404 });
  if (order.status !== "no_show") {
    return NextResponse.json({ error: `Only a no-show order can be resolved (current status: ${order.status}).` }, { status: 400 });
  }
  const now = new Date();
  const refundAmount =
    choice === "refund" && order.type === "call" && order.chargedAt != null && order.refundedAt == null
      ? order.credits
      : 0;
  const updated = await prisma.$transaction(async (tx) => {
    const o = await tx.upgradeOrder.update({
      where: { id: order.id },
      data: {
        status: choice === "replace" ? "in_progress" : "refunded",
        resolution: choice,
        refundedAt: choice === "refund" ? now : order.refundedAt,
        slaDueAt: choice === "replace" ? new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000) : order.slaDueAt,
        lastUpdateAt: now,
        statusHistory: appendHistory(order.statusHistory, {
          status: choice === "replace" ? "in_progress" : "refunded",
          at: now.toISOString(),
          note: choice === "replace"
            ? "Customer chose REPLACEMENT booking after no-show - we will re-book."
            : refundAmount > 0
              ? `Customer chose to CLOSE the order after no-show - the call was charged at Booked, so the full ${order.credits} credits were refunded.`
              : "Customer chose to CLOSE the order after no-show - nothing was charged for it, so nothing to refund.",
          actor: ctx.user.name,
        }),
      },
    });
    if (refundAmount > 0) {
      await applyCredits(tx, order.workspaceId, refundAmount,
        `Book discovery call - refunded after no-show (${order.personName})`);
    }
    return o;
  });
  return NextResponse.json({ order: updated, refunded: refundAmount });
}
