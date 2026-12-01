import { KEYLESS_VENDOR } from "./chains";
import { makeDouble } from "./doubles";
import { splitPersonName } from "../names";
import type { AdapterOutcome, RouterActionKey, RowInput, VendorAdapter } from "./types";

// Vendor adapters behind one interface. An adapter may only call its
// vendor in production when the request/response SHAPE is documented in
// the research files on disk:
//
//   DOCUMENTED shapes:
//   - Companies House — api-mcp-sweep-20261128 (part3): official API at
//     api.company-information.service.gov.uk, HTTP Basic auth with the
//     API key as username, free, 600 req / 5 min. Endpoints per the
//     developer docs linked in lib/vendor-tracking.ts (search/companies,
//     company/{number}).
//   - Icypeas — shape already wired in production code
//     (lib/suppliers/index.ts): POST app.icypeas.com/api/email-search,
//     Bearer key, body {firstname, lastname, domainOrCompany}; response
//     items[0].emails[0].address. Charges 1 credit per FOUND email,
//     misses free (tracked price book).
//   - MillionVerifier — shape already wired in production code
//     (lib/suppliers/index.ts): GET api.millionverifier.com/api/v3/
//     ?api=<key>&email=<email>; result "ok" / resultcode 1 = verified.
//     Charges per verification call.
//
//   UNVERIFIED shapes (no request/response shape in the research files):
//   LeadMagic, Reoon, People Data Labs, Coresignal. Their adapters are
//   gated: in production they return an "unsupported" error (the router
//   logs the skip and cascades); they only produce results as test
//   doubles when the engine is built with testDoubles on. No API shape
//   was guessed into a production code path.
//
// Keys arrive by env-var NAME reference only (account.apiKeyRef); the
// engine resolves the value from the process env and passes it in. Key
// values are never logged or stored.

function httpError(status: number): AdapterOutcome {
  const errorKind =
    status === 401 || status === 403 ? "key_invalid"
    : status === 429 ? "rate_limited"
    : status === 402 ? "insufficient_balance"
    : "error";
  return { kind: "error", errorKind, payload: { error: `http ${status}` }, chargedNative: 0 };
}

async function fetchJson(url: string, init?: RequestInit): Promise<{ res: Response; json: any }> {
  const res = await fetch(url, init);
  const json = await res.json().catch(() => ({}));
  return { res, json };
}

// ---------------- Companies House (documented) ----------------
export const CompaniesHouseAdapter: VendorAdapter = {
  vendor: "Companies House",
  shape: "documented",
  requiresKey: true,
  supports: (a) => a === "find_company" || a === "enrich_company",
  async run(action, input, key) {
    const auth = "Basic " + Buffer.from(`${key ?? ""}:`).toString("base64");
    try {
      if (action === "enrich_company" && input.companyNumber) {
        const { res, json } = await fetchJson(
          `https://api.company-information.service.gov.uk/company/${encodeURIComponent(input.companyNumber)}`,
          { headers: { Authorization: auth } },
        );
        if (res.status === 404) return { kind: "miss", payload: json, chargedNative: 0 };
        if (!res.ok) return httpError(res.status);
        return { kind: "hit", value: json.company_number, payload: json, chargedNative: 0 };
      }
      const q = input.query || input.company || input.domain || "";
      if (!q) return { kind: "miss", payload: {}, chargedNative: 0 };
      const { res, json } = await fetchJson(
        `https://api.company-information.service.gov.uk/search/companies?q=${encodeURIComponent(q)}`,
        { headers: { Authorization: auth } },
      );
      if (!res.ok) return httpError(res.status);
      const items: any[] = json?.items ?? [];
      if (items.length === 0) return { kind: "miss", payload: json, chargedNative: 0 };
      return { kind: "hit", value: items[0]?.company_number, payload: { items }, chargedNative: 0 };
    } catch (e: any) {
      return { kind: "error", errorKind: e?.name === "AbortError" ? "timeout" : "error", payload: { error: "fetch_failed" }, chargedNative: 0 };
    }
  },
};

// ---------------- Icypeas (documented) ----------------
export const IcypeasAdapter: VendorAdapter = {
  vendor: "Icypeas",
  shape: "documented",
  requiresKey: true,
  supports: (a) => a === "find_email",
  async run(_action, input, key) {
    try {
      const { res, json } = await fetchJson("https://app.icypeas.com/api/email-search", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key ?? ""}` },
        body: JSON.stringify({
          // AUD-221: the fallback split also strips post-nominals first.
          firstname: input.firstName ?? splitPersonName(input.fullName || "").firstName,
          lastname: input.lastName ?? splitPersonName(input.fullName || "").lastName,
          domainOrCompany: input.domain ?? input.company ?? "",
        }),
      });
      if (!res.ok) return httpError(res.status);
      const email: string | undefined = json?.items?.[0]?.emails?.[0]?.address || json?.email || undefined;
      if (!email) return { kind: "miss", payload: json, chargedNative: 0 };
      return { kind: "hit", value: email, payload: json, chargedNative: 1 };
    } catch (e: any) {
      return { kind: "error", errorKind: e?.name === "AbortError" ? "timeout" : "error", payload: { error: "fetch_failed" }, chargedNative: 0 };
    }
  },
};

// ---------------- MillionVerifier (documented) ----------------
export const MillionVerifierAdapter: VendorAdapter = {
  vendor: "MillionVerifier",
  shape: "documented",
  requiresKey: true,
  supports: (a) => a === "verify_email",
  async run(_action, input, key) {
    const email = input.email ?? "";
    if (!email) return { kind: "miss", payload: {}, chargedNative: 0 };
    try {
      const { res, json } = await fetchJson(
        `https://api.millionverifier.com/api/v3/?api=${encodeURIComponent(key ?? "")}&email=${encodeURIComponent(email)}`,
      );
      if (!res.ok) return httpError(res.status);
      if (json?.error) return { kind: "error", errorKind: "error", payload: json, chargedNative: 0 };
      // Any conclusive result (ok / invalid / catch-all …) is a delivered
      // verification and is charged per call.
      return { kind: "hit", value: email, payload: json, chargedNative: 1 };
    } catch (e: any) {
      return { kind: "error", errorKind: e?.name === "AbortError" ? "timeout" : "error", payload: { error: "fetch_failed" }, chargedNative: 0 };
    }
  },
};

// ---------------- Unverified-shape adapters (gated) ----------------
function unverifiedAdapter(vendor: string, actions: RouterActionKey[], testDoubles: boolean): VendorAdapter {
  const double = makeDouble(vendor);
  return {
    vendor,
    shape: "unverified",
    requiresKey: true,
    supports: (a) => actions.includes(a),
    async run(action, input, key) {
      if (testDoubles) return double(action, input, key);
      return {
        kind: "error",
        errorKind: "unsupported",
        payload: { note: "API shape unverified in research files — adapter inactive in production" },
        chargedNative: 0,
      };
    },
  };
}

function doubleAdapter(vendor: string, actions: RouterActionKey[]): VendorAdapter {
  const double = makeDouble(vendor);
  return {
    vendor,
    shape: "documented", // test harness only — behaviour simulated by the double
    requiresKey: true,
    supports: (a) => actions.includes(a),
    run: (action, input, key) => double(action, input, key),
  };
}

// ---------------- Keyless (Mac 2) placeholder ----------------
// The Mac 2 browser adapter itself is OUT OF SCOPE for the router core;
// this placeholder marks the chain position (last, async-only). It
// always reports offline, so the engine logs the skip and a job that
// only this route could serve ends as waiting_external (spec §F edge 1).
// The async fulfilment for that state lives in the worker: on
// waiting_external it assembles the Clay guided-run package
// (lib/router/clay-package.ts) and posts it to the job — the seam a
// future unattended Clay driver consumes. Session liveness is a
// separate concern, synced by the worker's session loop (§L), never
// by this adapter.
export const KeylessAdapter: VendorAdapter = {
  vendor: KEYLESS_VENDOR,
  shape: "unverified",
  requiresKey: false,
  supports: () => true,
  async run() {
    return {
      kind: "error",
      errorKind: "offline",
      payload: { note: "Keyless Mac 2 adapter is a placeholder in the router core and reports offline" },
      chargedNative: 0,
    };
  },
};

export function buildAdapters(testDoubles: boolean): Record<string, VendorAdapter> {
  if (testDoubles) {
    // Harness mode: every vendor behaves via its double so cascade,
    // balance and fallback mechanics can be proven without real keys.
    return {
      "Companies House": doubleAdapter("Companies House", ["find_company", "enrich_company"]),
      Icypeas: doubleAdapter("Icypeas", ["find_email"]),
      MillionVerifier: doubleAdapter("MillionVerifier", ["verify_email"]),
      LeadMagic: doubleAdapter("LeadMagic", ["find_email", "verify_email", "find_mobile"]),
      Reoon: doubleAdapter("Reoon", ["verify_email"]),
      "People Data Labs": doubleAdapter("People Data Labs", ["find_email", "find_people", "find_company", "enrich_person", "enrich_company"]),
      Coresignal: doubleAdapter("Coresignal", ["find_people", "find_company", "enrich_person", "enrich_company"]),
      [KEYLESS_VENDOR]: KeylessAdapter,
    };
  }
  return {
    "Companies House": CompaniesHouseAdapter,
    Icypeas: IcypeasAdapter,
    MillionVerifier: MillionVerifierAdapter,
    LeadMagic: unverifiedAdapter("LeadMagic", ["find_email", "verify_email", "find_mobile"], false),
    Reoon: unverifiedAdapter("Reoon", ["verify_email"], false),
    "People Data Labs": unverifiedAdapter("People Data Labs", ["find_email", "find_people", "find_company", "enrich_person", "enrich_company"], false),
    Coresignal: unverifiedAdapter("Coresignal", ["find_people", "find_company", "enrich_person", "enrich_company"], false),
    [KEYLESS_VENDOR]: KeylessAdapter,
  };
}
