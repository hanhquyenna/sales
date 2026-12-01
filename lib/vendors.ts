import { prisma } from "./prisma";

// Admin-managed vendor configuration. Defaults are seeded lazily so a fresh
// install works before an admin ever opens /admin.
//
// ROUTER CORE (30 Nov 2026): accounts are first-class — a vendor can have
// several accounts (trial + paid, two paid, …), each with its own
// accountKey, key env ref, balance and status. `nativeToUsd` is the USD
// value of one native unit from the tracked price book
// (lib/vendor-tracking.ts); it is what lets the router and the admin
// view convert a native balance into our credits and per-action
// capacity. Balances themselves start null (not tracked) — never seeded.
export interface VendorDefault {
  accountKey: string;
  vendor: string;
  label: string;
  apiKeyRef: string | null;
  balanceUnit: string;
  nativeToUsd: number | null;
}

export const DEFAULT_VENDORS: VendorDefault[] = [
  { accountKey: "icypeas-main", vendor: "Icypeas", label: "Icypeas - email find (resale allowed)", apiKeyRef: "ICYPEAS_API_KEY", balanceUnit: "credits", nativeToUsd: 0.019 },
  { accountKey: "icypeas-trial", vendor: "Icypeas", label: "Icypeas - trial / free pool", apiKeyRef: "ICYPEAS_API_KEY", balanceUnit: "credits", nativeToUsd: 0.019 },
  { accountKey: "millionverifier-main", vendor: "MillionVerifier", label: "MillionVerifier - email verify", apiKeyRef: "MILLIONVERIFIER_API_KEY", balanceUnit: "credits", nativeToUsd: 0.0039 },
  { accountKey: "findymail-main", vendor: "Findymail", label: "Findymail - email find", apiKeyRef: null, balanceUnit: "credits", nativeToUsd: 0.049 },
  // AUD-168 (30 Nov 2026): LeadMagic replaces Findymail as waterfall #2 for
  // find_email. Findymail's standard terms ban resale ("internal business
  // purposes"); LeadMagic §7.3 expressly allows reselling outputs on
  // self-serve plans (licence-gap-closure.md; vendor-tracking.ts, $0.0071
  // per valid email, sourced 28 Nov 2026). No account yet — signup needs a
  // business email + phone (owner action); until a key is set the stub
  // below returns clearly-marked demo results.
  { accountKey: "leadmagic-main", vendor: "LeadMagic", label: "LeadMagic - email find (resale allowed)", apiKeyRef: "LEADMAGIC_API_KEY", balanceUnit: "credits", nativeToUsd: 0.0071 },
  { accountKey: "people-data-labs-main", vendor: "People Data Labs", label: "People Data Labs - enrich (resale-display)", apiKeyRef: "PDL_API_KEY", balanceUnit: "credits", nativeToUsd: 0.28 },
  { accountKey: "companies-house-main", vendor: "Companies House", label: "Companies House - UK register (free)", apiKeyRef: "COMPANIES_HOUSE_API_KEY", balanceUnit: "", nativeToUsd: null },
  { accountKey: "reoon-main", vendor: "Reoon", label: "Reoon - email verify", apiKeyRef: "REOON_API_KEY", balanceUnit: "verifications", nativeToUsd: 0.00119 },
  { accountKey: "coresignal-main", vendor: "Coresignal", label: "Coresignal - search + enrich", apiKeyRef: "CORESIGNAL_API_KEY", balanceUnit: "credits", nativeToUsd: 0.0196 },
];

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

// Vendors the admin "Add account" flow offers — exactly the vendors with
// a router adapter (lib/router/adapters.ts). Findymail is deliberately
// NOT offered: its standard terms ban resale and it sits in no routing
// chain (AUD-168). Defaults come from DEFAULT_VENDORS above so the price
// book stays the single source for units and per-unit USD values; the
// only new copy here is the one-line picker descriptor.
export interface SupportedAccountVendor {
  vendor: string;
  does: string; // one plain-English line for the vendor picker
  defaultLabel: string;
  defaultKeyRef: string | null;
  balanceUnit: string;
  nativeToUsd: number | null; // USD value of 1 native unit (tracked price book)
  // Which of the three connect doors (AUD-249b) this vendor uses.
  // "api_key" vendors register a key NAME; "session" vendors (Clay)
  // register a held browser session instead — no key exists.
  connectionType: "api_key" | "session";
  // The doors the Add-account panel offers for this vendor (AUD-249b).
  // "oauth" is a real door TYPE in the panel + registry, but as of
  // 1 Dec 2026 NO router vendor offers OAuth API access (every routed
  // vendor is API-key; Clay is a held session; HubSpot's sign-in door
  // belongs to the customer Connections surface, not router accounts),
  // so no vendor lists it yet. Attaching it later is one registry
  // line plus the vendor's OAuth endpoints — the flow is never faked.
  doors: Array<"api_key" | "oauth" | "session">;
  // Whether the worker can pull this vendor's balance itself
  // (adapter syncBalance with a documented endpoint). False for every
  // vendor today: no routed vendor documents a balance endpoint in
  // the research files, so balances arrive by dashboard recording
  // while the worker's sync proves the key. The flag drives whether
  // Admin offers "Record balance" for the vendor's accounts.
  balanceSync: boolean;
  // Whether the vendor's terms allow more than one account
  // (backend plan §J registry flag). "not_tracked" = the research
  // files state nothing either way — stacking stays available and
  // the UI shows no claim. "banned" disables Add account with the
  // reason shown. No vendor is sourced as banned today.
  multiAccountTerms: "allowed" | "banned" | "not_tracked";
  multiAccountNote: string;
  // Attach redesign (1 Dec 2026): where the "Sign in at <Vendor>"
  // button in the attach panel sends the owner — the vendor's own
  // login / app / API-keys surface. SOURCED ONLY (see
  // VENDOR_SIGNIN_URLS below): a vendor with no sourced dashboard or
  // keys URL links to its tracked website root; a vendor with no
  // sourced URL at all gets null and the panel shows no button.
  signinUrl: string | null;
}

// Sign-in destinations for the attach panel, one per supported
// account vendor, each with its source. NEVER invent a deep link:
// where research names an app/dashboard host we use it; everywhere
// else the tracked website root (lib/vendor-tracking.ts) is the
// destination, exactly as the brief prescribes.
const VENDOR_SIGNIN_URLS: Record<string, string | null> = {
  // The vendor's app host — the API base in lib/router/adapters.ts
  // (https://app.icypeas.com/api/...), built from the vendor's API
  // docs; the app root is where its login lives.
  Icypeas: "https://app.icypeas.com",
  // The vendor's app host — its sign-up page is sourced at
  // app.leadmagic.io/sign-up (vendor-input-verification-20261129,
  // accessed 2026-11-29); the app root is the sign-in surface.
  LeadMagic: "https://app.leadmagic.io",
  // No sourced dashboard/keys URL — tracked website root.
  MillionVerifier: "https://millionverifier.com",
  // The tracked website root IS the verifier app itself.
  Reoon: "https://emailverifier.reoon.com",
  // No sourced dashboard/keys URL — tracked website root.
  "People Data Labs": "https://peopledatalabs.com",
  // No sourced dashboard/keys URL — tracked website root.
  Coresignal: "https://coresignal.com",
  // The tracked developer hub (docsUrl in lib/vendor-tracking.ts) —
  // the surface where Companies House API keys are created/managed.
  // Its tracked websiteUrl is the public register search, which has
  // no keys, so the developer hub is the sourced destination.
  "Companies House": "https://developer.company-information.service.gov.uk",
  // The held session's app — worker/clay-session.ts drives exactly
  // this host (app.clay.com) in the Mac 2 browser profile.
  Clay: "https://app.clay.com",
};

const VENDOR_PICKER_LINES: Record<string, string> = {
  "Companies House": "UK company register — free, no per-call charge",
  Icypeas: "Email finder — charges per email found",
  LeadMagic: "Email finder — charges per valid email",
  MillionVerifier: "Email verification — charges per check",
  Reoon: "Email verification — free pool, then paid",
  "People Data Labs": "People and company enrichment",
  Coresignal: "People and company search + enrichment",
};

export const SUPPORTED_ACCOUNT_VENDORS: SupportedAccountVendor[] = [
  "Companies House",
  "Icypeas",
  "LeadMagic",
  "MillionVerifier",
  "Reoon",
  "People Data Labs",
  "Coresignal",
].map((vendor) => {
  const d = DEFAULT_VENDORS.find((v) => v.vendor === vendor);
  if (!d) throw new Error(`supported vendor ${vendor} has no DEFAULT_VENDORS entry`);
  return {
    vendor,
    does: VENDOR_PICKER_LINES[vendor] ?? "",
    defaultLabel: d.label,
    defaultKeyRef: d.apiKeyRef,
    balanceUnit: d.balanceUnit,
    nativeToUsd: d.nativeToUsd,
    connectionType: "api_key" as const,
    doors: ["api_key" as const],
    balanceSync: false,
    multiAccountTerms: "not_tracked" as const,
    multiAccountNote: "",
    signinUrl: VENDOR_SIGNIN_URLS[vendor] ?? null,
  };
});

// Connection type 3 — LOGGED-IN SESSION (§L, owner decision 1 Dec
// 2026): Clay, signed in on Mac 2. There is deliberately NO
// DEFAULT_VENDORS entry and NO auto-seed for Clay: a session account
// exists only when an admin registers it (the registration names the
// Clay workspace), and its balance/status arrive only from worker
// session reports — seeding one would put a permanently-unchecked
// card in Admin, which is dead text by another name (AUD-249).
// nativeToUsd: Clay data credits cost $0.05 each at the small tier
// (Launch $125 / 2,500 credits; clay.com pricing, checked Nov 2026).
export const CLAY_VENDOR = "Clay";
export const SESSION_ACCOUNT_VENDORS: SupportedAccountVendor[] = [
  {
    vendor: CLAY_VENDOR,
    does: "Logged-in session on Mac 2 — supplementary route behind the API vendors",
    defaultLabel: "Clay — Mac 2 session",
    defaultKeyRef: null,
    balanceUnit: "credits",
    nativeToUsd: 0.05,
    connectionType: "session",
    doors: ["session" as const],
    balanceSync: false,
    multiAccountTerms: "not_tracked" as const,
    multiAccountNote: "",
    signinUrl: VENDOR_SIGNIN_URLS[CLAY_VENDOR] ?? null,
  },
];
SUPPORTED_ACCOUNT_VENDORS.push(...SESSION_ACCOUNT_VENDORS);

export const DEFAULT_WATERFALLS: Record<string, string[]> = {
  // AUD-168 (30 Nov 2026): was ["Icypeas", "Findymail"]. Findymail's
  // standard terms ban resale, so it is no longer routed for customer
  // fulfilment. LeadMagic is the documented resale-allowed fallback
  // (§7.3, self-serve plans; $0.0071/valid email, sourced — see
  // vendor-tracking.ts). Stored configs in existing databases are migrated
  // by scripts/migrate-findymail-leadmagic.mjs; ensureVendorDefaults only
  // seeds missing rows, so the script (or an admin re-save in
  // /admin/waterfalls) is what moves an existing DB off Findymail.
  find_email: ["Icypeas", "LeadMagic"],
  verify_email: ["MillionVerifier"],
  enrich_person: ["People Data Labs"],
  enrich_company: ["People Data Labs"],
  find_company: ["Icypeas"],
  find_people: ["Icypeas"],
};

export async function ensureVendorDefaults(): Promise<void> {
  // Backfill accountKey on legacy rows first (router core, 30 Nov 2026):
  // rows seeded before accounts existed carry a null key, and the router
  // cannot reference an account without one.
  const existing = await prisma.vendorAccount.findMany({ orderBy: { createdAt: "asc" } });
  const usedKeys = new Set(existing.map((a) => a.accountKey).filter(Boolean) as string[]);
  for (const a of existing) {
    if (a.accountKey) continue;
    let key = `${slugify(a.vendor)}-main`;
    let n = 2;
    while (usedKeys.has(key)) key = `${slugify(a.vendor)}-main-${n++}`;
    usedKeys.add(key);
    await prisma.vendorAccount.update({ where: { id: a.id }, data: { accountKey: key } });
  }
  for (const v of DEFAULT_VENDORS) {
    const found = await prisma.vendorAccount.findUnique({ where: { accountKey: v.accountKey } });
    if (found) {
      // AUD-263 (1 Dec 2026): rows created before nativeToUsd existed on the
      // seed keep a NULL price and render as "Free service" with no
      // Record-balance button. Backfill from the tracked price book when the
      // row has none and the seed has one; never overwrite an existing value
      // (a NULL seed, e.g. Companies House, stays NULL = genuinely free).
      if (found.nativeToUsd == null && v.nativeToUsd != null) {
        await prisma.vendorAccount.update({
          where: { accountKey: v.accountKey },
          data: { nativeToUsd: v.nativeToUsd },
        });
      }
      continue;
    }
    await prisma.vendorAccount.create({
      data: {
        accountKey: v.accountKey,
        vendor: v.vendor,
        label: v.label,
        apiKeyRef: v.apiKeyRef,
        balanceUnit: v.balanceUnit,
        nativeToUsd: v.nativeToUsd,
        enabled: true,
        status: "not_configured",
      },
    });
  }
  for (const [actionKey, vendors] of Object.entries(DEFAULT_WATERFALLS)) {
    await prisma.waterfallConfig.upsert({
      where: { actionKey },
      create: { actionKey, vendors: JSON.stringify(vendors) },
      update: {},
    });
  }
}

export async function getWaterfall(actionKey: string): Promise<string[]> {
  await ensureVendorDefaults();
  const cfg = await prisma.waterfallConfig.findUnique({ where: { actionKey } });
  const order: string[] = cfg ? JSON.parse(cfg.vendors) : (DEFAULT_WATERFALLS[actionKey] ?? []);
  const accounts = await prisma.vendorAccount.findMany();
  const enabled = new Set(accounts.filter((a) => a.enabled).map((a) => a.vendor));
  return order.filter((v) => enabled.has(v));
}

// Column-run job types — one Job per row a column action runs on
// (find/verify/enrich). Other Job rows are NOT column runs: upgrade orders
// (upgrade_call / upgrade_meeting) and imports also create Jobs, but they
// must never be counted as runs in Usage (AUD-172: an upgrade order placed
// at 09:17 showed up as a third run with LAST RUN = the order time).
// Every "runs" counter in the app must filter to these types.
export const COLUMN_RUN_TYPES = [
  "find_company",
  "find_people",
  "find_email",
  "verify_email",
  "enrich_person",
  "enrich_company",
] as const;

export function isColumnRunType(type: string): boolean {
  return (COLUMN_RUN_TYPES as readonly string[]).includes(type);
}

export async function createJob(data: {
  workspaceId: string;
  type: string;
  payload?: Record<string, unknown>;
}): Promise<string> {
  const job = await prisma.job.create({
    data: { workspaceId: data.workspaceId, type: data.type, payload: JSON.stringify(data.payload ?? {}), status: "queued" },
  });
  return job.id;
}

export async function finishJob(id: string, patch: { status: "done" | "failed"; vendor?: string; costUsd?: number; error?: string }): Promise<void> {
  await prisma.job.update({
    where: { id },
    data: { status: patch.status, vendor: patch.vendor, costUsd: patch.costUsd, error: patch.error },
  });
}
