// One-time data migration for the 29 Nov 2026 credit unit change
// (1 credit: $0.01 -> $0.10, all stored amounts divided by 10).
//
// Runs at deploy time, AFTER `prisma db push` and BEFORE the new build
// serves traffic, so every row present is a legacy (old-unit) row.
//
// REWRITTEN (29 Nov 2026) after the double-division incident: the first
// version kept its marker in a "_quarry_migrations" table that is NOT in
// the Prisma schema, so `prisma db push --accept-data-loss` dropped the
// table on the second deploy and the division ran a second time on the
// live database. Markers now live in "AppMeta", which IS in the schema
// (model AppMeta), and the legacy table is schema-mapped too (model
// QuarryMigration), so db push can never drop either again. Phases:
//
//   1. div10  - divides CreditLedger.amount/balanceAfter and
//      Subscription.monthlyGrant by 10, once, guarded by the AppMeta
//      marker "div10-credit-unit-20261129". If the legacy
//      "_quarry_migrations" table still holds that marker, it is copied
//      into AppMeta and the division is skipped.
//   2. repair - undoes the accidental second division from the faulty
//      redeploy: multiplies amount/balanceAfter (CreditLedger) and
//      monthlyGrant (Subscription) by 10 on rows created before
//      2026-11-29T20:00:00Z - exactly the rows the second run divided.
//      Guarded by the AppMeta marker "repair-div10-rerun-20261129";
//      a no-op on any later run.
//   3. normalisation - ledger-reason cleanup (unchanged, below).
//   4. seedfix / seedtitle - sample-data repairs (below, marker-guarded).
//   5. waterfall-findymail-leadmagic (AUD-168, 30 Nov 2026) - rewrites
//      the STORED find_email waterfall ["Icypeas", "Findymail"] ->
//      ["Icypeas", "LeadMagic"] when it still equals the old shipped
//      default, and upserts the LeadMagic VendorAccount row. Folded in
//      here because the saved Vercel Build Command invokes only this
//      script (field caps at 256 chars); the standalone
//      scripts/migrate-findymail-leadmagic.mjs is superseded and must
//      not be run separately. Guarded by the AppMeta marker
//      "waterfall-findymail-leadmagic-20261130".
//   6. router-core (30 Nov 2026) - backfills VendorAccount.accountKey
//      ("<vendor-slug>-main", de-duplicated) for rows that lack one and
//      seeds the router's additional vendor accounts (Companies House,
//      Reoon, Coresignal, the Icypeas trial account). The schema change
//      itself is applied by `prisma db push`; this phase only backfills
//      data and never invents balances (new rows start with null
//      balances, status "not_configured"). Folded in here because the
//      deploy entrypoint invokes only this script; the standalone
//      scripts/migrate-router-core.mjs is superseded and must not be
//      run separately (both share the AppMeta marker
//      "router-core-20261130", so either order is a safe no-op).
//
// Every phase throws on failure, so a broken migration fails the deploy
// build loudly instead of silently serving wrong balances.
//
//   DATABASE_URL=<url> node scripts/migrate-div10.mjs
import { PrismaClient } from "@prisma/client";

const DIV10_MARKER = "div10-credit-unit-20261129";
const REPAIR_MARKER = "repair-div10-rerun-20261129";
const SEEDFIX_MARKER = "seedfix-20261129";
const SEEDTITLE_MARKER = "seedtitle-20261130";
const WATERFALL_FINDYMAIL_LEADMAGIC_MARKER = "waterfall-findymail-leadmagic-20261130";
const ROUTER_CORE_MARKER = "router-core-20261130";
// Prisma stores DateTime as UTC wall-clock in TIMESTAMP columns, so the
// cutoff is passed as a plain timestamp literal: 2026-11-29T20:00:00Z.
const REPAIR_CUTOFF = "2026-11-29 20:00:00";
const prisma = new PrismaClient();

async function ensureAppMeta() {
  await prisma.$executeRawUnsafe(
    `CREATE TABLE IF NOT EXISTS "AppMeta" ("key" TEXT PRIMARY KEY, "value" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP)`
  );
}

async function getMarker(key) {
  const rows = await prisma.$queryRawUnsafe(
    `SELECT "key" FROM "AppMeta" WHERE "key" = $1`,
    key
  );
  return rows.length > 0;
}

async function setMarker(tx, key, value) {
  await tx.$executeRawUnsafe(
    `INSERT INTO "AppMeta" ("key", "value", "updatedAt") VALUES ($1, $2, CURRENT_TIMESTAMP)
     ON CONFLICT ("key") DO UPDATE SET "value" = EXCLUDED."value", "updatedAt" = CURRENT_TIMESTAMP`,
    key,
    value
  );
}

async function legacyMarkerPresent() {
  const tables = await prisma.$queryRawUnsafe(
    `SELECT 1 FROM information_schema.tables WHERE table_schema = current_schema() AND table_name = '_quarry_migrations'`
  );
  if (tables.length === 0) return false;
  const rows = await prisma.$queryRawUnsafe(
    `SELECT "name" FROM "_quarry_migrations" WHERE "name" = $1`,
    DIV10_MARKER
  );
  return rows.length > 0;
}

async function div10() {
  if (await getMarker(DIV10_MARKER)) {
    console.log(`[migrate-div10] marker ${DIV10_MARKER} already present in AppMeta - skipping div10.`);
    return;
  }
  if (await legacyMarkerPresent()) {
    await prisma.$transaction(async (tx) => {
      await setMarker(tx, DIV10_MARKER, "copied from _quarry_migrations");
    });
    console.log(`[migrate-div10] legacy marker found in _quarry_migrations - copied ${DIV10_MARKER} into AppMeta, skipping div10.`);
    return;
  }
  const result = await prisma.$transaction(async (tx) => {
    const ledgerRows = await tx.$queryRawUnsafe(
      `SELECT COUNT(*)::int AS n FROM "CreditLedger"`
    );
    const ledger = await tx.$executeRawUnsafe(
      `UPDATE "CreditLedger" SET "amount" = "amount" / 10.0, "balanceAfter" = "balanceAfter" / 10.0`
    );
    const subs = await tx.$executeRawUnsafe(
      `UPDATE "Subscription" SET "monthlyGrant" = "monthlyGrant" / 10.0`
    );
    await setMarker(tx, DIV10_MARKER, "applied");
    return { ledgerCount: ledgerRows[0]?.n ?? 0, ledger, subs };
  });
  console.log(
    `[migrate-div10] applied ${DIV10_MARKER}: CreditLedger rows present=${result.ledgerCount}, updated=${result.ledger}; Subscription rows updated=${result.subs}.`
  );
}

async function repair() {
  if (await getMarker(REPAIR_MARKER)) {
    console.log(`[migrate-div10] marker ${REPAIR_MARKER} already present in AppMeta - skipping repair.`);
    return;
  }
  const result = await prisma.$transaction(async (tx) => {
    const ledger = await tx.$executeRawUnsafe(
      `UPDATE "CreditLedger" SET "amount" = "amount" * 10.0, "balanceAfter" = "balanceAfter" * 10.0 WHERE "createdAt" < $1::timestamp`,
      REPAIR_CUTOFF
    );
    const subs = await tx.$executeRawUnsafe(
      `UPDATE "Subscription" SET "monthlyGrant" = "monthlyGrant" * 10.0 WHERE "createdAt" < $1::timestamp`,
      REPAIR_CUTOFF
    );
    await setMarker(tx, REPAIR_MARKER, "applied");
    return { ledger, subs };
  });
  console.log(
    `[migrate-div10] applied ${REPAIR_MARKER}: CreditLedger rows updated=${result.ledger}; Subscription rows updated=${result.subs} (createdAt < ${REPAIR_CUTOFF} UTC).`
  );
}

// --- Ledger-reason normalisation (from scripts/normalise-ledger-reasons.mjs) ---
const VIETNAMESE = /[àáâãèéêìíòóôõùúýăđĩũơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;

function needsFix(reason) {
  return /\(demo/i.test(reason) || VIETNAMESE.test(reason);
}

function cleaned(reason) {
  if (/grant/i.test(reason)) return "Sign-up grant";
  const stripped = reason
    .replace(/\([^)]*\)/g, "")
    .replace(/\(demo\)/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return stripped || "Credit adjustment";
}

async function normaliseLedgerReasons() {
  const rows = await prisma.creditLedger.findMany({ select: { id: true, reason: true } });
  const bad = rows.filter((r) => needsFix(r.reason));
  for (const row of bad) {
    await prisma.creditLedger.update({
      where: { id: row.id },
      data: { reason: cleaned(row.reason) },
    });
  }
  console.log(
    `[migrate-div10] ledger-reason normalisation: CreditLedger rows present=${rows.length}, normalised=${bad.length}` +
      (bad.length ? `: ${bad.map((r) => JSON.stringify(r.reason)).join(", ")}` : "")
  );
}

// --- Sample-data repair (seedfix) ---
// Workspaces created before the 29 Nov 2026 seed scrub hold sample-table
// rows carrying the old seed values: "-demo" company domains, placeholder
// LinkedIn slugs (/in/demo-N, /in/demo-xN) and Leeds/Sheffield labelled
// "North West". The pairs below are the exact old -> current values from
// lib/demo.ts (pre-scrub seed vs scrubbed seed, git 27815f3 + 5720087).
// TableRow.data is a JSON string; replacements run on the raw JSON text
// and only rows whose text actually changes are written. LinkedIn
// patterns include the closing quote of the JSON string value, so
// "demo-1" can never match inside "demo-10". Guarded by the AppMeta
// marker "seedfix-20261129"; a no-op when nothing matches.
const SEEDFIX_REPLACEMENTS = [
  ["linkedin.com/in/demo-10\"", "linkedin.com/in/chris-fallon\""],
  ["linkedin.com/in/demo-1\"", "linkedin.com/in/sarah-whitfield\""],
  ["linkedin.com/in/demo-2\"", "linkedin.com/in/james-oconnell\""],
  ["linkedin.com/in/demo-3\"", "linkedin.com/in/priya-kaur\""],
  ["linkedin.com/in/demo-4\"", "linkedin.com/in/tom-ellery\""],
  ["linkedin.com/in/demo-5\"", "linkedin.com/in/laura-baines\""],
  ["linkedin.com/in/demo-6\"", "linkedin.com/in/mark-donnelly\""],
  ["linkedin.com/in/demo-7\"", "linkedin.com/in/emma-sutcliffe\""],
  ["linkedin.com/in/demo-8\"", "linkedin.com/in/david-anwar\""],
  ["linkedin.com/in/demo-9\"", "linkedin.com/in/katie-rowland\""],
  ["linkedin.com/in/demo-x1\"", "linkedin.com/in/nina-calder\""],
  ["linkedin.com/in/demo-x2\"", "linkedin.com/in/owen-pritchard\""],
  ["linkedin.com/in/demo-x3\"", "linkedin.com/in/fiona-mcallister\""],
  ["linkedin.com/in/demo-x4\"", "linkedin.com/in/george-adeyemi\""],
  ["linkedin.com/in/demo-x5\"", "linkedin.com/in/harriet-lowe\""],
  ["linkedin.com/in/demo-x6\"", "linkedin.com/in/callum-briggs\""],
  ["northgate-eng-demo.co.uk", "northgateengineering.co.uk"],
  ["pennine-construction-demo.co.uk", "pennineconstruction.co.uk"],
  ["forgebeam-demo.co.uk", "forgeandbeam.co.uk"],
  ["midland-precision-demo.co.uk", "midlandprecision.co.uk"],
  ["atlas-civils-demo.co.uk", "atlascivils.co.uk"],
  ["ridgeway-mech-demo.co.uk", "ridgewaymechanical.co.uk"],
  ["harbourline-demo.co.uk", "harbourlinebuilding.co.uk"],
  ["vector-fab-demo.co.uk", "vectorfabrication.co.uk"],
  ["summit-plant-demo.co.uk", "summitplanthire.co.uk"],
  ["coregrid-demo.co.uk", "coregridutilities.co.uk"],
  ["calder-wray-demo.co.uk", "calderandwray.co.uk"],
  ["severn-bridge-demo.co.uk", "severnbridgecivils.co.uk"],
  ["kelvin-fab-demo.co.uk", "kelvinfabrications.co.uk"],
  ["trent-valley-demo.co.uk", "trentvalleyplant.co.uk"],
  ["solent-marine-demo.co.uk", "solentmarine.co.uk"],
  ["pennine-rail-demo.co.uk", "penninerail.co.uk"],
  ["Leeds, North West", "Leeds, Yorkshire"],
  ["Sheffield, North West", "Sheffield, Yorkshire"],
];

async function seedfix() {
  if (await getMarker(SEEDFIX_MARKER)) {
    console.log(`[migrate-div10] marker ${SEEDFIX_MARKER} already present in AppMeta - skipping seedfix.`);
    return;
  }
  const rows = await prisma.tableRow.findMany({ select: { id: true, data: true } });
  let updated = 0;
  await prisma.$transaction(async (tx) => {
    for (const row of rows) {
      let data = row.data;
      for (const [from, to] of SEEDFIX_REPLACEMENTS) {
        data = data.split(from).join(to);
      }
      if (data !== row.data) {
        await tx.tableRow.update({ where: { id: row.id }, data: { data } });
        updated++;
      }
    }
    await setMarker(tx, SEEDFIX_MARKER, "applied");
  });
  console.log(
    `[migrate-div10] applied ${SEEDFIX_MARKER}: TableRow rows present=${rows.length}, updated=${updated}.`
  );
}

// --- Sample-table title repair (seedtitle) ---
// The sample table seeded at signup was titled "UK Engineering Employers
// - NW" (an em-dash variant of the same title also appears in older
// records), but its rows span the North West, the West Midlands and
// Yorkshire, so the title now over-promises a region. Rename any table
// whose title matches one of the old forms exactly to the plain
// "UK Engineering Employers" (the name lib/accounts.ts seeds today).
// Guarded by the AppMeta marker "seedtitle-20261130"; a no-op when
// nothing matches.
const SEEDTITLE_OLD = ["UK Engineering Employers - NW", "UK Engineering Employers — NW"];
const SEEDTITLE_NEW = "UK Engineering Employers";

async function seedtitle() {
  if (await getMarker(SEEDTITLE_MARKER)) {
    console.log(`[migrate-div10] marker ${SEEDTITLE_MARKER} already present in AppMeta - skipping seedtitle.`);
    return;
  }
  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.dataTable.updateMany({
      where: { name: { in: SEEDTITLE_OLD } },
      data: { name: SEEDTITLE_NEW },
    });
    await setMarker(tx, SEEDTITLE_MARKER, "applied");
    return updated;
  });
  console.log(
    `[migrate-div10] applied ${SEEDTITLE_MARKER}: DataTable rows renamed=${result.count}.`
  );
}

// --- Findymail -> LeadMagic waterfall migration (AUD-168, folded in
// 30 Nov 2026) ---
// The find_email waterfall shipped as ["Icypeas", "Findymail"], but
// Findymail's standard terms ban resale ("internal business purposes"),
// so it must not be routed for customer fulfilment. The shipped default
// is now ["Icypeas", "LeadMagic"] (lib/vendors.ts) — LeadMagic §7.3
// expressly allows reselling outputs on self-serve plans, $0.0071 per
// valid email (vendor-tracking.ts, sourced 28 Nov 2026).
//
// ensureVendorDefaults() only seeds MISSING rows (update: {}), so changing
// the default alone never moves an existing database. This phase rewrites
// the STORED waterfallConfig row — but ONLY when it still equals the old
// shipped default. A config an admin deliberately edited to anything else
// is left untouched and reported, so this can never override a human
// decision (e.g. an admin who re-added Findymail after signing the API Use
// Agreement). It also upserts the LeadMagic VendorAccount row so the admin
// UI lists it. Idempotent: guarded by the AppMeta marker
// "waterfall-findymail-leadmagic-20261130"; a second run is a no-op.
// Runs in the same deploy slot as every other phase here (after
// `prisma db push`, before the new build serves traffic) because the
// saved Vercel Build Command invokes only this script.
const WATERFALL_OLD_DEFAULT = ["Icypeas", "Findymail"];
const WATERFALL_NEW_DEFAULT = ["Icypeas", "LeadMagic"];

async function waterfallFindymailLeadmagic() {
  if (await getMarker(WATERFALL_FINDYMAIL_LEADMAGIC_MARKER)) {
    console.log(`[migrate-div10] marker ${WATERFALL_FINDYMAIL_LEADMAGIC_MARKER} already present in AppMeta - skipping waterfall-findymail-leadmagic.`);
    return;
  }
  const result = await prisma.$transaction(async (tx) => {
    const cfg = await tx.waterfallConfig.findUnique({ where: { actionKey: "find_email" } });
    let action = "none";
    if (!cfg) {
      // Fresh DB: ensureVendorDefaults seeds the new default on first boot.
      action = "no stored config (fresh DB - default seeds on boot)";
    } else {
      let stored;
      try {
        stored = JSON.parse(cfg.vendors);
      } catch {
        stored = null;
      }
      if (Array.isArray(stored) && JSON.stringify(stored) === JSON.stringify(WATERFALL_OLD_DEFAULT)) {
        await tx.waterfallConfig.update({
          where: { actionKey: "find_email" },
          data: { vendors: JSON.stringify(WATERFALL_NEW_DEFAULT) },
        });
        action = `rewrote stored config ${JSON.stringify(WATERFALL_OLD_DEFAULT)} -> ${JSON.stringify(WATERFALL_NEW_DEFAULT)}`;
      } else {
        action = `left stored config untouched (admin-edited or unexpected): ${cfg.vendors}`;
      }
    }
    // Router-core schema note (merge of branch router-core, 1 Dec 2026):
    // VendorAccount.vendor is no longer @unique - accounts are keyed by
    // accountKey - so the upsert keys on "leadmagic-main" (the
    // DEFAULT_VENDORS key in lib/vendors.ts) instead of vendor.
    await tx.vendorAccount.upsert({
      where: { accountKey: "leadmagic-main" },
      create: { accountKey: "leadmagic-main", vendor: "LeadMagic", label: "LeadMagic - email find (resale allowed)", apiKeyRef: "LEADMAGIC_API_KEY", balanceUnit: "credits", nativeToUsd: 0.0071, enabled: true, status: "not_configured" },
      update: {},
    });
    await setMarker(tx, WATERFALL_FINDYMAIL_LEADMAGIC_MARKER, "applied");
    return action;
  });
  console.log(
    `[migrate-div10] applied ${WATERFALL_FINDYMAIL_LEADMAGIC_MARKER}: ${result}.`
  );
}

// --- Router-core account backfill (folded in from
// scripts/migrate-router-core.mjs) ---
// Routing is ACCOUNT-level: VendorAccount.vendor is no longer unique and
// every account needs a stable `accountKey` (the router's chain
// definitions, reservations and routing log reference accounts, not just
// vendors). This phase backfills accountKey for existing rows and seeds
// the router's additional accounts for databases created before they
// joined DEFAULT_VENDORS — ensureVendorDefaults() also seeds these
// lazily on boot, so this is belt-and-braces for deploy-time
// determinism. Idempotent: guarded by the AppMeta marker
// "router-core-20261130"; a second run is a no-op.
function routerSlug(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

// Mirrors lib/vendors.ts DEFAULT_VENDORS (router accounts only).
const ROUTER_ACCOUNTS = [
  { accountKey: "companies-house-main", vendor: "Companies House", label: "Companies House - UK register (free)", apiKeyRef: "COMPANIES_HOUSE_API_KEY", balanceUnit: "", nativeToUsd: null },
  { accountKey: "icypeas-trial", vendor: "Icypeas", label: "Icypeas - trial / free pool", apiKeyRef: "ICYPEAS_API_KEY", balanceUnit: "credits", nativeToUsd: 0.019 },
  { accountKey: "reoon-main", vendor: "Reoon", label: "Reoon - email verify", apiKeyRef: "REOON_API_KEY", balanceUnit: "verifications", nativeToUsd: 0.00119 },
  { accountKey: "coresignal-main", vendor: "Coresignal", label: "Coresignal - search + enrich", apiKeyRef: "CORESIGNAL_API_KEY", balanceUnit: "credits", nativeToUsd: 0.0196 },
];

async function routerCore() {
  if (await getMarker(ROUTER_CORE_MARKER)) {
    console.log(`[migrate-div10] marker ${ROUTER_CORE_MARKER} already present in AppMeta - skipping router-core.`);
    return;
  }
  const result = await prisma.$transaction(async (tx) => {
    const accounts = await tx.vendorAccount.findMany({ orderBy: { createdAt: "asc" } });
    const used = new Set(accounts.map((a) => a.accountKey).filter(Boolean));
    let backfilled = 0;
    for (const a of accounts) {
      if (a.accountKey) continue;
      let key = `${routerSlug(a.vendor)}-main`;
      let n = 2;
      while (used.has(key)) key = `${routerSlug(a.vendor)}-main-${n++}`;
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
    await setMarker(tx, ROUTER_CORE_MARKER, "applied");
    return { backfilled, seeded, total: accounts.length };
  });
  console.log(
    `[migrate-div10] applied ${ROUTER_CORE_MARKER}: VendorAccount rows present=${result.total}, accountKey backfilled=${result.backfilled}, router accounts seeded=${result.seeded}.`
  );
}

async function main() {
  await ensureAppMeta();
  await div10();
  await repair();
  await normaliseLedgerReasons();
  await seedfix();
  await seedtitle();
  await waterfallFindymailLeadmagic();
  await routerCore();
}

main()
  .catch((e) => {
    console.error("[migrate-div10] FAILED:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
