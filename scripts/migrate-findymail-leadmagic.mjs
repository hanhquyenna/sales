// One-time data migration for AUD-168 (30 Nov 2026): the find_email
// waterfall shipped as ["Icypeas", "Findymail"], but Findymail's standard
// terms ban resale ("internal business purposes"), so it must not be routed
// for customer fulfilment. The shipped default is now
// ["Icypeas", "LeadMagic"] (lib/vendors.ts) — LeadMagic §7.3 expressly
// allows reselling outputs on self-serve plans, $0.0071 per valid email
// (vendor-tracking.ts, sourced 28 Nov 2026).
//
// ensureVendorDefaults() only seeds MISSING rows (update: {}), so changing
// the default alone never moves an existing database. This script rewrites
// the STORED waterfallConfig row — but ONLY when it still equals the old
// shipped default. A config an admin deliberately edited to anything else
// is left untouched and reported, so this can never override a human
// decision (e.g. an admin who re-added Findymail after signing the API Use
// Agreement). It also upserts the LeadMagic VendorAccount row so the admin
// UI lists it. Idempotent: guarded by the AppMeta marker
// "waterfall-findymail-leadmagic-20261130"; a second run is a no-op.
//
// Runs at deploy time, AFTER `prisma db push` and BEFORE the new build
// serves traffic — same slot as scripts/migrate-div10.mjs. Uses Prisma
// Client model APIs (no raw SQL), so it runs on SQLite (local dev) and
// Postgres (production) alike.
//
// Invoke with DATABASE_URL exported (Postgres URL in production; an
// absolute file: URL for local SQLite). NOTE: Prisma resolves a relative
// file: URL against the schema directory, NOT the shell cwd, so a
// repo-root-relative value like file:./prisma/dev.db would silently point
// at prisma/prisma/dev.db — the normalisation below rewrites relative
// file: URLs against the cwd so either form works.
//
//   DATABASE_URL=<redacted>
import path from "node:path";
import { PrismaClient } from "@prisma/client";

if (process.env.DATABASE_URL?.startsWith("file:")) {
  const p = process.env.DATABASE_URL.slice("file:".length);
  if (p && !path.isAbsolute(p)) {
    process.env.DATABASE_URL = "file:" + path.resolve(process.cwd(), p);
  }
}

const MARKER = "waterfall-findymail-leadmagic-20261130";
const OLD_DEFAULT = ["Icypeas", "Findymail"];
const NEW_DEFAULT = ["Icypeas", "LeadMagic"];
const prisma = new PrismaClient();

async function main() {
  const marker = await prisma.appMeta.findUnique({ where: { key: MARKER } });
  if (marker) {
    console.log(`[migrate-findymail-leadmagic] marker ${MARKER} already present - skipping.`);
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
      if (Array.isArray(stored) && JSON.stringify(stored) === JSON.stringify(OLD_DEFAULT)) {
        await tx.waterfallConfig.update({
          where: { actionKey: "find_email" },
          data: { vendors: JSON.stringify(NEW_DEFAULT) },
        });
        action = `rewrote stored config ${JSON.stringify(OLD_DEFAULT)} -> ${JSON.stringify(NEW_DEFAULT)}`;
      } else {
        action = `left stored config untouched (admin-edited or unexpected): ${cfg.vendors}`;
      }
    }
    // AUD-284 (1 Dec 2026): the original upsert keyed on `vendor`, which
    // is NOT unique — Prisma rejects it (PrismaClientValidationError) and
    // the whole transaction rolled back, so this migration NEVER ran
    // anywhere: the stored find_email waterfall stayed on Findymail.
    // Key on the unique accountKey instead ("leadmagic-main", the seed
    // key in lib/vendors.ts DEFAULT_VENDORS).
    await tx.vendorAccount.upsert({
      where: { accountKey: "leadmagic-main" },
      create: { accountKey: "leadmagic-main", vendor: "LeadMagic", label: "LeadMagic - email find (resale allowed)", apiKeyRef: "LEADMAGIC_API_KEY", balanceUnit: "credits", nativeToUsd: 0.0071, enabled: true },
      update: {},
    });
    await tx.appMeta.upsert({
      where: { key: MARKER },
      create: { key: MARKER, value: "applied" },
      update: { value: "applied" },
    });
    return action;
  });
  console.log(`[migrate-findymail-leadmagic] applied ${MARKER}: ${result}.`);
}

main()
  .catch((e) => {
    console.error("[migrate-findymail-leadmagic] FAILED:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
