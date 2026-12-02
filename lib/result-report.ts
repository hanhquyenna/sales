// LAND-49 (AUD-372): server side of the customer Report action.
import { createHash } from "node:crypto";

// One report per result INSTANCE: the fingerprint covers exactly the
// fields that make the delivered result what it is, plus HOW it was
// delivered (cached vs fresh, and the stamped charge) — the same
// answer served from cache for 0.5 and later fresh for 1.0 is two
// purchases, each refundable once. The reported mark itself is
// excluded (written after the fact; it must not change the result's
// identity). A re-run that produces a different result carries a
// different fingerprint and can be reported (and refunded) again.
export function resultFingerprint(result: any): string {
  const core = {
    status: result?.status ?? null,
    value: result?.value ?? null,
    supplier: result?.supplier ?? null,
    payload: result?.payload ?? null,
    cached: result?.cached === true,
    chargedCredits: typeof result?.chargedCredits === "number" ? result.chargedCredits : null,
  };
  return createHash("sha256").update(JSON.stringify(core)).digest("hex");
}
