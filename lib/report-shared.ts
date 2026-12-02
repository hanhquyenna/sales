// LAND-49 (AUD-372): the customer Report action's shared vocabulary —
// pure and client-safe: TableView renders the same reason labels and
// the same charge figure the server refunds. The server (POST
// /api/tables/[id]/report) stays authoritative for the refund itself.
import { ACTIONS, type ActionKey } from "@/lib/pricing";

// The reason set: tiny and plain, and every entry is a claim that the
// delivered result is bad data. Clay's Leave Feedback offers
// good / inaccurate / missing + a comment
// (clay-bad-data-handling-20261201.md Q4); ours names the concrete
// failures instead, because ours carries a consequence Clay's doesn't
// publish: the result is credited back and the report feeds the
// vendor quality record (ResultReport).
export const REPORT_REASONS = [
  { key: "wrong_person", label: "Wrong person" },
  { key: "email_bounces", label: "Email bounces" },
  { key: "not_at_company", label: "Not at this company" },
  { key: "other", label: "Something else" },
] as const;
export type ReportReasonKey = (typeof REPORT_REASONS)[number]["key"];

export function isReportReasonKey(v: unknown): v is ReportReasonKey {
  return REPORT_REASONS.some((r) => r.key === v);
}

export function reportReasonLabel(key: string): string {
  return REPORT_REASONS.find((r) => r.key === key)?.label ?? "Something else";
}

// A result a customer can report: one that was DELIVERED — the same
// status set lib/run-cell.ts isBillableStatus charges for (LAND-38).
// Not-found / invalid / failed cells delivered nothing, so there is
// nothing to report (and invalid already costs the customer 0).
export function isDeliveredResult(result: any): boolean {
  return (
    !!result &&
    (result.status === "found" || result.status === "verified" || result.status === "done")
  );
}

// What a delivered result cost the customer. The stamp written by
// lib/run-cell.ts at run time wins. Results stored before LAND-49 are
// reconstructed from lib/pricing.ts exactly as run-cell charged them:
// fresh = credits, cache hit = cachedCredits ?? credits, sandbox = 0,
// non-delivered = 0.
export function resultChargeCredits(actionKey: string, result: any): number {
  if (!result || typeof result !== "object") return 0;
  if (typeof result.chargedCredits === "number") return result.chargedCredits;
  if (result.sandbox || result.demo) return 0;
  if (!isDeliveredResult(result)) return 0;
  const def = ACTIONS[actionKey as ActionKey];
  if (!def) return 0;
  return result.cached ? (def.cachedCredits ?? def.credits) : def.credits;
}
