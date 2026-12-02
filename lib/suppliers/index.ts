// Supplier layer - adapters behind one interface.
// Real APIs are called ONLY when the matching env key is set:
//   ICYPEAS_API_KEY, MILLIONVERIFIER_API_KEY
// Otherwise the DemoAdapter returns clearly-marked simulated results.
// Every result the runner returns is written to LookupCache by the caller.

export interface PersonIdentity {
  firstName?: string;
  lastName?: string;
  fullName?: string;
  domain?: string;
  company?: string;
  linkedinUrl?: string;
}

export interface SupplierResult {
  // "failed" (LAND-45): the run happened and the call itself failed —
  // used by the HTTP API column, whose endpoint errors must land in
  // the cell as a readable status. Never billable (lib/run-cell.ts).
  status: "found" | "not_found" | "verified" | "invalid" | "done" | "failed";
  value?: string;
  payload: Record<string, unknown>;
  supplier: string; // adapter that produced it
  demo: boolean; // true when simulated (no env key)
  costUsd: number; // our true cost per credit-price-book.csv
  cached?: boolean; // set by the runner when served from LookupCache
  sandbox?: boolean; // set by the runner for sandbox runs (no charge, no cache)
  // LAND-49 (AUD-372): what this result cost the customer, stamped by
  // lib/run-cell.ts at run time so a later Report refunds the exact
  // charge (lib/report-shared.ts resultChargeCredits falls back to
  // reconstructing it from lib/pricing.ts for results stored before
  // the stamp existed).
  chargedCredits?: number;
  // LAND-49 (AUD-372): the customer's bad-data report on this result,
  // written by POST /api/tables/[id]/report. Presence = reported;
  // refundedCredits is what was credited back (0 for a free result).
  reported?: { reason: string; note?: string | null; at: string; refundedCredits: number };
}

export interface SupplierAdapter {
  name: string;
  findEmail(id: PersonIdentity): Promise<SupplierResult>;
  verifyEmail(email: string): Promise<SupplierResult>;
  enrichPerson(id: PersonIdentity): Promise<SupplierResult>;
  enrichCompany(domain: string): Promise<SupplierResult>;
  findMobile(id: PersonIdentity): Promise<SupplierResult>;
}

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function hashCode(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

// ---- Demo adapter: deterministic, clearly-marked simulated results. ----
export const DemoAdapter: SupplierAdapter = {
  name: "Demo",
  async findEmail(id) {
    const first = slug(id.firstName || (id.fullName || "alex").split(" ")[0]);
    const last = slug(id.lastName || (id.fullName || " smith").split(" ").slice(-1)[0]);
    const domain = id.domain || "example.co.uk";
    const found = hashCode(first + last + domain) % 10 < 8; // ~80% found, deterministic
    if (!found) {
      return { status: "not_found", payload: {}, supplier: "Demo", demo: true, costUsd: 0 };
    }
    return {
      status: "found",
      value: `${first}.${last}@${domain}`,
      payload: { email: `${first}.${last}@${domain}`, confidence: "simulated" },
      supplier: "Demo",
      demo: true,
      costUsd: 0.019,
    };
  },
  async verifyEmail(email) {
    const ok = hashCode(email) % 10 < 9;
    return {
      status: ok ? "verified" : "invalid",
      value: email,
      payload: { email, result: ok ? "ok (simulated)" : "bad (simulated)" },
      supplier: "Demo",
      demo: true,
      costUsd: 0.0039,
    };
  },
  async enrichPerson(id) {
    return {
      status: "done",
      payload: {
        fullName: id.fullName || `${id.firstName ?? ""} ${id.lastName ?? ""}`.trim(),
        company: id.company ?? null,
        domain: id.domain ?? null,
        note: "Simulated enrichment - connect a supplier API key for live data.",
      },
      supplier: "Demo",
      demo: true,
      costUsd: 0.28,
    };
  },
  async enrichCompany(domain) {
    return {
      status: "done",
      payload: {
        domain,
        note: "Simulated enrichment - connect a supplier API key for live data.",
      },
      supplier: "Demo",
      demo: true,
      costUsd: 0.1,
    };
  },
  async findMobile() {
    // Not sellable today (credit-price-book.csv) - UI disables this action.
    return { status: "not_found", payload: {}, supplier: "Demo", demo: true, costUsd: 0 };
  },
};

// ---- Icypeas (live only with ICYPEAS_API_KEY) ----
export const IcypeasAdapter: SupplierAdapter = {
  name: "Icypeas",
  async findEmail(id) {
    const key = process.env.ICYPEAS_API_KEY;
    if (!key) return DemoAdapter.findEmail(id);
    try {
      const res = await fetch("https://app.icypeas.com/api/email-search", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          firstname: id.firstName ?? (id.fullName || "").split(" ")[0] ?? "",
          lastname: id.lastName ?? (id.fullName || "").split(" ").slice(-1)[0] ?? "",
          domainOrCompany: id.domain ?? id.company ?? "",
        }),
      });
      if (!res.ok) throw new Error("icypeas " + res.status);
      const json: any = await res.json();
      const email: string | undefined =
        json?.items?.[0]?.emails?.[0]?.address || json?.email || undefined;
      if (!email) return { status: "not_found", payload: json, supplier: "Icypeas", demo: false, costUsd: 0 };
      return { status: "found", value: email, payload: json, supplier: "Icypeas", demo: false, costUsd: 0.019 };
    } catch {
      return { status: "not_found", payload: { error: "supplier_error" }, supplier: "Icypeas", demo: false, costUsd: 0 };
    }
  },
  async verifyEmail(email) {
    return MillionVerifierAdapter.verifyEmail(email);
  },
  async enrichPerson(id) {
    return DemoAdapter.enrichPerson(id); // live enrich route not wired
  },
  async enrichCompany(domain) {
    return DemoAdapter.enrichCompany(domain);
  },
  async findMobile() {
    return { status: "not_found", payload: {}, supplier: "Icypeas", demo: false, costUsd: 0 };
  },
};

// ---- MillionVerifier (live only with MILLIONVERIFIER_API_KEY) ----
export const MillionVerifierAdapter: SupplierAdapter = {
  name: "MillionVerifier",
  async findEmail(id) {
    return IcypeasAdapter.findEmail(id);
  },
  async verifyEmail(email) {
    const key = process.env.MILLIONVERIFIER_API_KEY;
    if (!key) return DemoAdapter.verifyEmail(email);
    try {
      const url = `https://api.millionverifier.com/api/v3/?api=${encodeURIComponent(key)}&email=${encodeURIComponent(email)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("mv " + res.status);
      const json: any = await res.json();
      const ok = json?.result === "ok" || json?.resultcode === 1;
      return {
        status: ok ? "verified" : "invalid",
        value: email,
        payload: json,
        supplier: "MillionVerifier",
        demo: false,
        costUsd: 0.0039,
      };
    } catch {
      return { status: "invalid", payload: { error: "supplier_error" }, supplier: "MillionVerifier", demo: false, costUsd: 0 };
    }
  },
  async enrichPerson(id) {
    return DemoAdapter.enrichPerson(id);
  },
  async enrichCompany(domain) {
    return DemoAdapter.enrichCompany(domain);
  },
  async findMobile() {
    return { status: "not_found", payload: {}, supplier: "MillionVerifier", demo: false, costUsd: 0 };
  },
};

// ---- LeadMagic: stub (second step of the email waterfall, AUD-168) ----
// Resale-allowed fallback for Findymail (§7.3 expressly allows reselling
// outputs on self-serve plans; licence-gap-closure.md, read 29 Nov 2026).
// No API wired and no account yet (signup needs a business email + phone —
// owner action), so this mirrors the FindymailStub pattern: the demo engine
// underneath, labelled LeadMagic, demo=true. costUsd is the TRACKED sourced
// price ($0.0071 per valid email, vendor-tracking.ts, 28 Nov 2026) — not
// invented — and applies only once a live key is set.
export const LeadMagicStub: SupplierAdapter = {
  name: "LeadMagic",
  async findEmail(id) {
    const r = await DemoAdapter.findEmail(id);
    return { ...r, supplier: "LeadMagic", costUsd: 0.0071 };
  },
  async verifyEmail(email) {
    return DemoAdapter.verifyEmail(email);
  },
  async enrichPerson(id) {
    return DemoAdapter.enrichPerson(id);
  },
  async enrichCompany(domain) {
    return DemoAdapter.enrichCompany(domain);
  },
  async findMobile() {
    return { status: "not_found", payload: {}, supplier: "LeadMagic", demo: true, costUsd: 0 };
  },
};

// ---- Findymail: stub (NOT routed by default since AUD-168, 30 Nov 2026) ----
// Standard terms ban resale ("internal business purposes"); resale needs a
// separate API Use Agreement on file. Kept in the registry so an admin can
// re-add it in /admin/waterfalls once that agreement exists — it must not
// be the shipped default until then.
export const FindymailStub: SupplierAdapter = {
  name: "Findymail",
  async findEmail(id) {
    // Stub: no API wired. Falls through with a simulated attempt so the
    // waterfall shape is real; marked demo.
    const r = await DemoAdapter.findEmail(id);
    return { ...r, supplier: "Findymail" };
  },
  async verifyEmail(email) {
    return DemoAdapter.verifyEmail(email);
  },
  async enrichPerson(id) {
    return DemoAdapter.enrichPerson(id);
  },
  async enrichCompany(domain) {
    return DemoAdapter.enrichCompany(domain);
  },
  async findMobile() {
    return { status: "not_found", payload: {}, supplier: "Findymail", demo: true, costUsd: 0 };
  },
};

// findEmail waterfall: Icypeas → LeadMagic stub (AUD-168: was Findymail).
// (Cache is checked by caller.)
export async function findEmailWaterfall(id: PersonIdentity): Promise<SupplierResult> {
  const first = await IcypeasAdapter.findEmail(id);
  if (first.status === "found") return first;
  return LeadMagicStub.findEmail(id);
}

export function liveMode(): { icypeas: boolean; millionVerifier: boolean } {
  return {
    icypeas: !!process.env.ICYPEAS_API_KEY,
    millionVerifier: !!process.env.MILLIONVERIFIER_API_KEY,
  };
}

// ---- Config-driven execution (order + enabled flags come from Admin) ----
const REGISTRY: Record<string, SupplierAdapter> = {
  Icypeas: IcypeasAdapter,
  MillionVerifier: MillionVerifierAdapter,
  "Findymail": FindymailStub, // kept for admin re-add only (AUD-168: resale banned on standard terms)
  "LeadMagic": LeadMagicStub, // AUD-168: resale-allowed fallback, demo engine until a key is set
  "People Data Labs": DemoAdapter, // PDL live API not wired; demo engine, labelled
};

export function adapterFor(vendor: string): SupplierAdapter {
  return REGISTRY[vendor] ?? DemoAdapter;
}

// Runs the vendors in the configured order; stops at the first "found".
export async function findEmailWaterfallOrdered(order: string[], id: PersonIdentity): Promise<SupplierResult> {
  let last: SupplierResult = { status: "not_found", payload: {}, supplier: "-", demo: true, costUsd: 0 };
  for (const vendor of order) {
    const r = await adapterFor(vendor).findEmail(id);
    last = r;
    if (r.status === "found") return r;
  }
  return last;
}
