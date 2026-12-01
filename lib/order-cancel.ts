// Upgrade-order cancellation window (AUD-290; owner decision 1 Dec 2026
// ~15:17, superseding the no-cancellation rule from ~15:04 the same day):
// a placed upgrade order CAN be cancelled within 20 minutes of placement.
// The Cancel control shows a live countdown; after 20 minutes the order
// locks - no cancellation, no list changes - because the booking team has
// started work. The placement flow must state the window plainly BEFORE
// placing (see the upgrade intake dialog in TableView). No import surface
// here on purpose, so the server route and the client countdown button can
// share the one number without pulling server-only modules into the client.
export const ORDER_CANCEL_WINDOW_MS = 20 * 60 * 1000;

export function cancelWindowEndsAt(createdAt: Date | string): Date {
  return new Date(new Date(createdAt).getTime() + ORDER_CANCEL_WINDOW_MS);
}

export function cancelWindowSecondsLeft(createdAt: Date | string, now = new Date()): number {
  return Math.max(0, Math.floor((cancelWindowEndsAt(createdAt).getTime() - now.getTime()) / 1000));
}

export function formatCancelCountdown(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
