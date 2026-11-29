import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { applyCredits } from "@/lib/credits";
import { appendHistory } from "@/lib/monitor";
import {
  REPORT_TRANSITIONS, missingBookingEvidence, parseDefinition, validateEvidence,
  type BookingEvidence,
} from "@/lib/guarantee";

// Structured "report result" endpoint - the ONLY way an upgrade order's
// status moves (customer-facing status is derived from these verified
// reports, never from the initial dispatch). ADMIN/OPERATOR-ONLY: the
// workspace owner must never report on their own order (they could mark it
// "failed" and self-refund, or self-report booked/held). Owners can only
// create orders and POST /api/upgrades/resolve for a no-show.
// Enforces the guarantee state machine in lib/guarantee.ts:
//   received → in_progress → booked (evidence validated vs row + definition)
//   booked → held (time passed + attendance confirmed; charge becomes final)
//   booked → no_show (customer then chooses replace / refund)
//   open → failed (reason required; nothing was charged, so nothing is refunded)
//   booked → held is also the moment credits are deducted (placement
//   deducted nothing - see app/api/upgrades/route.ts).
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const { orderId, status, note, assignedTo, evidence } = body as {
    orderId?: string; status?: string; note?: string; assignedTo?: string; evidence?: BookingEvidence;
  };
  if (!orderId) return NextResponse.json({ error: "orderId required" }, { status: 400 });
  const order = await prisma.upgradeOrder.findUnique({ where: { id: orderId } });
  if (!order) return NextResponse.json({ error: "order not found" }, { status: 404 });
  // Operator reporting is admin/operator-only - workspace owners get 403
  // even on their own orders (no self-report, no self-refund).
  if (user.role !== "admin" && user.role !== "operator") {
    return NextResponse.json({ error: "forbidden - operator reports are admin/operator only" }, { status: 403 });
  }

  const nextStatus = status ?? order.status;
  const mergedEvidence: BookingEvidence = { ...JSON.parse(order.evidence || "{}"), ...(evidence ?? {}) };
  const now = new Date();

  // ---- Transition guard ----
  if (nextStatus !== order.status) {
    const allowed = REPORT_TRANSITIONS[order.status] ?? [];
    if (!allowed.includes(nextStatus)) {
      return NextResponse.json(
        { error: `Invalid transition: ${order.status} → ${nextStatus}. Allowed: ${allowed.join(", ") || "none (terminal / customer-resolved)"}.` },
        { status: 400 },
      );
    }
  }

  let bookedAt = order.bookedAt;
  let heldAt = order.heldAt;
  let deliveredAt = order.deliveredAt;
  let refundNow = false;

  if (nextStatus === "booked" && order.status !== "booked") {
    const missing = missingBookingEvidence(mergedEvidence);
    if (missing.length > 0) {
      return NextResponse.json({ error: `Cannot mark booked - missing evidence: ${missing.join(", ")}` }, { status: 400 });
    }
    // Validate evidence against the source row AND the stored definition.
    const row = await prisma.tableRow.findUnique({ where: { id: order.rowId } });
    const rowData = row ? (JSON.parse(row.data) as Record<string, any>) : null;
    const errors = validateEvidence(parseDefinition(order.definition), rowData, mergedEvidence);
    if (errors.length > 0) {
      return NextResponse.json(
        { error: `Evidence does not match the order definition / source row: ${errors.join(" · ")}` },
        { status: 400 },
      );
    }
    bookedAt = now;
  }

  if (nextStatus === "held") {
    if (mergedEvidence.attendanceConfirmed !== true) {
      return NextResponse.json({ error: "Cannot mark held - attendance must be confirmed (attendanceConfirmed: true)." }, { status: 400 });
    }
    const sched = mergedEvidence.scheduledAt ? new Date(mergedEvidence.scheduledAt) : null;
    if (!sched || sched.getTime() > now.getTime()) {
      return NextResponse.json({ error: "Cannot mark held - the scheduled meeting time has not passed yet." }, { status: 400 });
    }
    heldAt = now;
    deliveredAt = now; // dispute window (7 days) runs from the HELD timestamp
  }

  if (nextStatus === "no_show") {
    const sched = mergedEvidence.scheduledAt ? new Date(mergedEvidence.scheduledAt) : null;
    if (!sched || sched.getTime() > now.getTime()) {
      return NextResponse.json({ error: "Cannot mark no-show - the scheduled meeting time has not passed yet." }, { status: 400 });
    }
    if (!note) {
      return NextResponse.json({ error: "No-show requires a note (what happened / supplier report)." }, { status: 400 });
    }
  }

  if (nextStatus === "failed") {
    if (!note) return NextResponse.json({ error: "Marking failed requires a reason." }, { status: 400 });
    // Nothing was charged at placement, so a failed order refunds nothing.
    refundNow = false;
  }

  // The ONLY deduction in the upgrade lifecycle: the transition INTO held.
  // Placement charged nothing, so this is where credits actually move. If
  // the workspace no longer has the credits, the charge (and with it the
  // held transition) fails cleanly instead of overdrawing the wallet.
  const chargeNow = nextStatus === "held" && order.status !== "held" ? order.credits : 0;

  let updated;
  try {
    updated = await prisma.$transaction(async (tx) => {
      const o = await tx.upgradeOrder.update({
        where: { id: order.id },
        data: {
          status: nextStatus,
          assignedTo: assignedTo ?? order.assignedTo,
          evidence: JSON.stringify(mergedEvidence),
          lastUpdateAt: now,
          bookedAt,
          heldAt,
          deliveredAt,
          refundedAt: refundNow ? now : order.refundedAt,
          statusHistory: appendHistory(order.statusHistory, {
            status: nextStatus,
            at: now.toISOString(),
            note: note ?? (nextStatus === "held" ? "Held confirmed - credits charged now, as agreed. 7-day dispute window starts now." : ""),
            actor: user.name,
          }),
        },
      });
      if (chargeNow > 0) {
        await applyCredits(tx, order.workspaceId, -chargeNow,
          `${order.type === "call" ? "Book discovery call" : "Book held meeting"} - held (${order.personName})`);
      }
      return o;
    });
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("insufficient_credits")) {
      return NextResponse.json(
        { error: "insufficient_credits: the workspace no longer has the credits this order requires, so it cannot be marked held yet." },
        { status: 402 },
      );
    }
    throw e;
  }
  return NextResponse.json({ order: updated, refunded: 0, charged: chargeNow });
}
