// One-time data migration for the headless router core (30 Nov 2026,
// spec: backend-automation-plan-20261130 §C–§F).
//
// Routing is ACCOUNT-level now: VendorAccount.vendor is no longer
// unique and every account needs a stable `accountKey` (the router's
// chain definitions, reservations and routing log reference accounts,
// not just vendors). The schema change itself (new columns + new
// RouterJob / RouterJobRow / JobReservation / RoutingLog tables) is
// applied by `prisma db push`; this script only backfills DATA:
//
//   1. accountKey for every existing VendorAccount row that lacks one
//      ("<vendor-slug>-main", de-duplicated with a numeric suffix).
//   2. The router's additional vendor accounts (Companies House, Reoon,
//      Coresignal, the Icypeas trial account) for databases created
//      before they joined DEFAULT_VENDORS — ensureVendorDefaults() also
//      seeds these lazily on boot, so this is belt-and-braces for
//      deploy-time determinism.
//
// Balances are NEVER invented here: new/backfilled accounts start with
// null balances and status "not_configured" until a real sync or a
// dashboard check records them. Idempotent: guarded by the AppMeta
// marker "router-core-20261130"; a second run is a no-op.
//
// Runs at deploy time, AFTER `prisma db push` and BEFORE the new build
// serves traffic — same slot as scripts/migrate-div10.mjs. Uses Prisma
// Client model APIs (no raw SQL), so it runs on SQLite (local dev) and
// Postgres (production) alike. DATABASE_URL handling mirrors
// scripts/migrate-findymail-leadmagic.mjs (relative file: URLs are
// resolved against the cwd).
//
//   DATABASE_URL=<url> node scripts/migrate-router-core.mjs
import path from "node:path";
import { PrismaClient } from "@prisma/client";

if (process.env.DATABASE_URL?.startsWith("file:")) {
  const p = process.env.DATABASE_URL.slice("file:".length).split("?")[0];
  if (p && !path.isAbsolute(p)) {
    process.env.DATABASE_URL = `file:${path.resolve(process.cwd(), p)}`;
  }
}

const MARKER = "router-core-20261130";
const prisma = new PrismaClient();

function slug(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

// Mirrors lib/vendors.ts DEFAULT_VENDORS (router accounts only).
const ROUTER_ACCOUNTS = [
  { accountKey: "companies-house-main", vendor: "Companies House", label: "Companies House - UK register (free)", apiKeyRef: "COMPANIES_HOUSE_API_KEY", balanceUnit: "", nativeToUsd: null },
  { accountKey: "icypeas-trial", vendor: "Icypeas", label: "Icypeas - trial / free pool", apiKeyRef: "ICYPEAS_API_KEY", balanceUnit: "credits", nativeToUsd: 0.019 },
  { accountKey: "reoon-main", vendor: "Reoon", label: "Reoon - email verify", apiKeyRef: "REOON_API_KEY", balanceUnit: "verifications", nativeToUsd: 0.00119 },
  { accountKey: "coresignal-main", vendor: "Coresignal", label: "Coresignal - search + enrich", apiKeyRef: "CORESIGNAL_API_KEY", balanceUnit: "credits", nativeToUsd: 0.0196 },
];

async function main() {
  const marker = await prisma.appMeta.findUnique({ where: { key: MARKER } });
  if (marker) {
    console.log(`[migrate-router-core] marker ${MARKER} already present - skipping.`);
    return;
  }
  const result = await prisma.$transaction(async (tx) => {
    const accounts = await tx.vendorAccount.findMany({ orderBy: { createdAt: "asc" } });
    const used = new Set(accounts.map((a) => a.accountKey).filter(Boolean));
    let backfilled = 0;
    for (const a of accounts) {
      if (a.accountKey) continue;
      let key = `${slug(a.vendor)}-main`;
      let n = 2;
      while (used.has(key)) key = `${slug(a.vendor)}-main-${n++}`;
      used.add(key);
      await tx.vendorAccount.update({ where: { id: a.id }, data: { accountKey: key } });
      backfilled++;
    }
    let seeded = 0;
    for (const def of ROUTER_ACCOUNTS) {
      const existing = await tx.vendorAccount.findUnique({ where: { accountKey: def.accountKey } });
      if (existing) continue;
      await tx.vendorAccount.create({
        data: {
          accountKey: def.accountKey,
          vendor: def.vendor,
          label: def.label,
          apiKeyRef: def.apiKeyRef,
          balanceUnit: def.balanceUnit,
          nativeToUsd: def.nativeToUsd,
          enabled: true,
          status: "not_configured",
        },
      });
      seeded++;
    }
    await tx.appMeta.create({ data: { key: MARKER, value: "applied" } });
    return { backfilled, seeded, total: accounts.length };
  });
  console.log(
    `[migrate-router-core] applied ${MARKER}: VendorAccount rows present=${result.total}, accountKey backfilled=${result.backfilled}, router accounts seeded=${result.seeded}.`
  );
}

main()
  .catch((e) => {
    console.error("[migrate-router-core] FAILED:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
