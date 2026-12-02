// Two-way monitoring helpers: status history (append-only), evidence rules,
// dispute window, stale/SLA flags. Customer-facing status is derived ONLY
// from verified reports appended here - never from the initial dispatch.

export interface HistoryEntry {
  status: string;
  at: string; // ISO timestamp
  note: string;
  actor: string;
}

export function parseHistory(json: string): HistoryEntry[] {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function appendHistory(json: string, entry: HistoryEntry): string {
  const h = parseHistory(json);
  h.push(entry);
  return JSON.stringify(h);
}

export interface DeliveryEvidence {
  scheduledAt?: string;
  attendeeName?: string;
  attendeeEmail?: string;
  meetingLink?: string; // meeting link OR calendar-invite reference
  supplier?: string;
}

// An order may only move to "delivered" when all required evidence exists.
export function missingEvidence(ev: DeliveryEvidence): string[] {
  const missing: string[] = [];
  if (!ev.scheduledAt) missing.push("scheduled date-time");
  if (!ev.attendeeName) missing.push("attendee name");
  if (!ev.attendeeEmail) missing.push("attendee email");
  if (!ev.meetingLink) missing.push("meeting link or calendar-invite reference");
  if (!ev.supplier) missing.push("supplier used");
  return missing;
}

// The Admin Orders filter set: every status the order lifecycle
// (lib/guarantee.ts + the customer cancel route) can put on an order,
// plus the two computed views ("all", "stale"). It lives in this
// server-safe module — NOT in the AdminOrders client component —
// because the orders page (a server component) validates the
// ?filter= deep-link against it; a const exported from a
// "use client" file does not cross the boundary as a usable value.
// "cancelled" was missing until Batch D: cancelled orders existed
// but had no chip, reachable only under "all".
export const ORDER_FILTERS = ["all", "received", "in_progress", "booked", "held", "no_show", "refunded", "failed", "cancelled", "stale"] as const;
export type OrderFilter = (typeof ORDER_FILTERS)[number];

export const DISPUTE_WINDOW_DAYS = 7;
export const ORDER_SLA_DAYS = 5; // v1 default SLA for upgrade orders
export const STALE_MS = 24 * 60 * 60 * 1000; // no report for 24h = stale

export function disputeEndsAt(deliveredAt: Date | string): Date {
  const d = new Date(deliveredAt);
  return new Date(d.getTime() + DISPUTE_WINDOW_DAYS * 24 * 60 * 60 * 1000);
}

export function isStale(lastUpdateAt: Date | string, status: string, slaDueAt?: Date | string | null): boolean {
  // Terminal statuses never go stale — including "cancelled" (Batch D:
  // a customer-cancelled order sat in the stale count forever, flagged
  // "Overdue - no report", although nothing can ever be reported on it).
  if (["delivered", "held", "refunded", "done", "failed", "cancelled"].includes(status)) return false;
  const now = Date.now();
  if (slaDueAt && new Date(slaDueAt).getTime() < now) return true;
  return now - new Date(lastUpdateAt).getTime() > STALE_MS;
}

// Customer pipeline stage for an upgrade order (AUD-205): the guarantee
// machine's outcomes in Clay-short words, for the Meetings list + order
// header. "Replaced" is a derived stage, not a status: a no-show the
// customer resolved with "replace" returns the order to in_progress with
// resolution = "replace" recorded on it (app/api/upgrades/resolve).
export function upgradeStage(status: string, resolution?: string | null): { label: string; pill: string } {
  switch (status) {
    case "received": return { label: "Waiting", pill: "pill-grey" };
    case "in_progress":
      return resolution === "replace"
        ? { label: "Replaced", pill: "pill-yellow" }
        : { label: "Outreach in progress", pill: "pill-yellow" };
    case "booked": return { label: "Booked", pill: "pill-yellow" };
    case "held": return { label: "Held", pill: "pill-green" };
    case "no_show": return { label: "No-show", pill: "pill-red" };
    case "refunded": return { label: "Refunded", pill: "pill-grey" };
    case "cancelled": return { label: "Cancelled", pill: "pill-grey" };
    case "failed": return { label: "Failed", pill: "pill-red" };
    default: return { label: status, pill: "pill-grey" };
  }
}

export function statusLabel(status: string): string {
  switch (status) {
    case "received": return "Order received";
    case "queued": return "Queued";
    case "running": return "Running";
    case "in_progress": return "In progress";
    case "booked": return "Booked - waiting for the meeting";
    case "held": return "Held";
    case "no_show": return "No-show - choose a replacement or close the order";
    case "refunded": return "Closed - nothing was charged";
    case "cancelled": return "Cancelled within 20 minutes - nothing was charged";
    case "delivered": return "Delivered";
    case "done": return "Done";
    case "failed": return "Failed";
    default: return status;
  }
}
