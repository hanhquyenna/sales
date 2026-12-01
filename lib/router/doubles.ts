import type { AdapterOutcome, RouterActionKey, RowInput } from "./types";

// ---- Test doubles (INTERNAL — verification only). ----
// A double simulates a vendor deterministically from trigger words in
// the row input, so the harness can prove cascade / balance / fallback
// behaviour without real keys. Doubles are only reachable when the
// engine is built with testDoubles on (harness, or a worker started
// with ROUTER_TEST_DOUBLES=1); production routing never uses them.
//
// Trigger conventions (matched against the lowercased name / email /
// company / domain / query of the row, or the API key):
//   key === "REVOKED"  -> error key_invalid (a revoked key)
//   "timeout"          -> error timeout for EVERY vendor
//   "timeoutonly-<slug>" -> error timeout only for that vendor
//   "ratelimit"        -> error rate_limited
//   "garbage"          -> hit with a malformed payload (quality check)
//   "lowconf"          -> hit with confidence 0.2
//   "miss"             -> miss (no result) for EVERY vendor
//   "missonly-<slug>"  -> miss only for that vendor (slug = vendor name
//                         lowercased, non-letters stripped, e.g.
//                         missonly-icypeas, missonly-reoon)
//   "invalid"          -> verify only: hit with result "invalid"
//   anything else      -> hit
//
// Charging follows each vendor's tracked rules (price book):
// find/enrich charge per successful result only; MillionVerifier
// charges per verification call; Reoon charges per call but refunds
// unknowns (a miss costs 0); Companies House is free.

export interface DoubleRules {
  chargedOnHit: number; // native units
  chargedOnMiss: number;
}

export const DOUBLE_RULES: Record<string, DoubleRules> = {
  Icypeas: { chargedOnHit: 1, chargedOnMiss: 0 },
  LeadMagic: { chargedOnHit: 1, chargedOnMiss: 0 },
  "People Data Labs": { chargedOnHit: 1, chargedOnMiss: 0 },
  Coresignal: { chargedOnHit: 20, chargedOnMiss: 0 },
  "Companies House": { chargedOnHit: 0, chargedOnMiss: 0 },
  MillionVerifier: { chargedOnHit: 1, chargedOnMiss: 1 },
  Reoon: { chargedOnHit: 1, chargedOnMiss: 0 },
};

function haystack(input: RowInput): string {
  return [input.fullName, input.firstName, input.lastName, input.email, input.company, input.domain, input.query]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

export function makeDouble(vendor: string): (action: RouterActionKey, input: RowInput, key: string | undefined) => Promise<AdapterOutcome> {
  const rules = DOUBLE_RULES[vendor] ?? { chargedOnHit: 1, chargedOnMiss: 0 };
  // Simulated network latency (harness timing proof): when set, every
  // double call waits this long, so a serial engine would be measurably
  // slow and the concurrency pool is what keeps the job fast. Read per
  // call so a harness can toggle it mid-run.
  return async (action, input, key) => {
    const latencyMs = Number(process.env.ROUTER_DOUBLE_LATENCY_MS ?? 0) || 0;
    if (latencyMs > 0) await new Promise((r) => setTimeout(r, latencyMs));
    if (key === "REVOKED") {
      return { kind: "error", errorKind: "key_invalid", payload: { error: "unauthorized" }, chargedNative: 0, demo: true };
    }
    const hay = haystack(input);
    const timeoutOnly = hay.match(/timeoutonly-([a-z]+)/)?.[1];
    const isTimeout = timeoutOnly ? slug(vendor) === timeoutOnly : hay.includes("timeout");
    if (isTimeout) {
      return { kind: "error", errorKind: "timeout", payload: { error: "simulated timeout" }, chargedNative: 0, demo: true };
    }
    if (hay.includes("ratelimit")) {
      return { kind: "error", errorKind: "rate_limited", payload: { error: "simulated 429" }, chargedNative: 0, demo: true };
    }
    const missOnly = hay.match(/missonly-([a-z]+)/)?.[1];
    const isMiss = missOnly ? slug(vendor) === missOnly : hay.includes("miss");
    if (isMiss) {
      return { kind: "miss", payload: {}, chargedNative: rules.chargedOnMiss, demo: true };
    }
    if (hay.includes("garbage")) {
      // A "hit" whose payload fails the engine's quality validation.
      if (action === "find_email") {
        return { kind: "hit", value: "not-an-email", payload: { email: "not-an-email" }, chargedNative: rules.chargedOnHit, demo: true };
      }
      return { kind: "hit", payload: { broken: true }, chargedNative: rules.chargedOnHit, demo: true };
    }
    const confidence = hay.includes("lowconf") ? 0.2 : 0.95;
    switch (action) {
      case "find_email": {
        const first = slug(input.firstName || (input.fullName || "alex").split(" ")[0] || "alex");
        const last = slug(input.lastName || (input.fullName || " smith").split(" ").slice(-1)[0] || "smith");
        const domain = input.domain || "example.co.uk";
        const email = `${first}.${last}@${domain}`;
        return { kind: "hit", value: email, payload: { email, confidence }, confidence, chargedNative: rules.chargedOnHit, demo: true };
      }
      case "verify_email": {
        const result = hay.includes("invalid") ? "invalid" : "ok";
        return { kind: "hit", value: input.email, payload: { email: input.email, result }, confidence: 1, chargedNative: rules.chargedOnHit, demo: true };
      }
      case "enrich_person":
        return { kind: "hit", payload: { fullName: input.fullName ?? null, company: input.company ?? null, domain: input.domain ?? null, title: "Manager" }, confidence, chargedNative: rules.chargedOnHit, demo: true };
      case "enrich_company":
        return { kind: "hit", payload: { domain: input.domain ?? null, company: input.company ?? null, industry: "Engineering" }, confidence, chargedNative: rules.chargedOnHit, demo: true };
      case "find_company":
        return { kind: "hit", payload: { company: { name: input.query || input.company || "Example Ltd", domain: input.domain || "example.co.uk" } }, confidence, chargedNative: rules.chargedOnHit, demo: true };
      case "find_people":
        return { kind: "hit", payload: { person: { fullName: input.fullName || "Example Person", company: input.company ?? null } }, confidence, chargedNative: rules.chargedOnHit, demo: true };
      default:
        return { kind: "miss", payload: {}, chargedNative: 0, demo: true };
    }
  };
}
