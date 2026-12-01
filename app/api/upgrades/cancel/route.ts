import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { appendHistory } from "@/lib/monitor";
import { cancelWindowEndsAt } from "@/lib/order-cancel";

// Customer cancellation of an upgrade order (AUD-290; owner decision
// 1 Dec 2026 ~15:17): allowed ONLY within 20 minutes of placement, while
// the order is still "received" (the booking team has not started work)
// and nothing has been charged (chargedAt is null - a received order can
// never have moved credits, since calls charge at Booked and meetings at
// Held). Cancelling therefore moves no credits; it just closes the order.
// After the window, or once work has started, the order locks.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { orderId } = await req.json().catch(() => ({}));
  if (typeof orderId !== "string" || orderId.length === 0) {
    return NextResponse.json({ error: "orderId is required" }, { status: 400 });
  }
  const order = await prisma.upgradeOrder.findFirst({
    where: { id: orderId, workspaceId: ctx.workspace.id },
  });
  if (!order) return NextResponse.json({ error: "order not found" }, { status: 404 });
  if (order.status !== "received") {
    return NextResponse.json(
      { error: `Only an order that has not started can be cancelled (current status: ${order.status}).` },
      { status: 400 },
    );
  }
  if (order.chargedAt != null) {
    return NextResponse.json(
      { error: "This order has already been charged and can no longer be cancelled." },
      { status: 400 },
    );
  }
  const now = new Date();
  if (now.getTime() > cancelWindowEndsAt(order.createdAt).getTime()) {
    return NextResponse.json(
      { error: "The 20-minute cancellation window has ended - the booking team has started work." },
      { status: 400 },
    );
  }
  const updated = await prisma.upgradeOrder.update({
    where: { id: order.id },
    data: {
      status: "cancelled",
      lastUpdateAt: now,
      statusHistory: appendHistory(order.statusHistory, {
        status: "cancelled",
        at: now.toISOString(),
        note: "Cancelled by the customer within the 20-minute window - nothing was charged.",
        actor: ctx.user.name,
      }),
    },
  });
  return NextResponse.json({ order: updated });
}
