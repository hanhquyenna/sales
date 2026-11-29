// One-off data cleanup for CreditLedger.reason (audit-2 finding B1).
//
// The first production deploy's seed wrote ledger reasons a customer
// should never see - including a Vietnamese one ("Demo grant -
// subscription tháng này (demo)"). Code no longer writes anything like
// them; this script normalises the rows that already exist in the live
// database. Idempotent: it only touches rows whose reason still carries
// "(demo)" or Vietnamese diacritics, so re-running it is a no-op.
//
// Run once against the production DATABASE_URL (same pattern as
// migrate-div10.mjs):  node scripts/normalise-ledger-reasons.mjs
const { PrismaClient } = require("@prisma/client");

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

async function main() {
  const prisma = new PrismaClient();
  try {
    const rows = await prisma.creditLedger.findMany({ select: { id: true, reason: true } });
    const bad = rows.filter((r) => needsFix(r.reason));
    for (const row of bad) {
      await prisma.creditLedger.update({
        where: { id: row.id },
        data: { reason: cleaned(row.reason) },
      });
    }
    console.log(
      `[normalise-ledger-reasons] CreditLedger rows present=${rows.length}, normalised=${bad.length}` +
        (bad.length ? `: ${bad.map((r) => JSON.stringify(r.reason)).join(", ")}` : ""),
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("[normalise-ledger-reasons] failed", e);
  process.exit(1);
});
