import { prisma } from "./prisma";
import { generateApiKey } from "./auth";
import { applyCredits } from "./credits";
import { PLANS, SIGNUP_GRANT, SIGNUP_GRANT_REASON } from "./pricing";
import { demoEmployerRows } from "./demo";

// The one account-creation path, shared by email signup and Google sign-in:
// user + workspace + Free subscription + the sign-up grant + the sample
// table. Referral rules live here too — a code is stored only when it
// belongs to a real workspace, and the stored referredByCode is what the
// referrer-reward hook reads when the first paid subscription starts.
export async function createAccount(input: {
  email: string;
  name: string;
  passwordHash: string | null;
  ref?: string | null;
  // Google sign-in passes true: Google has already verified the address
  // (verifyGoogleIdToken rejects unverified emails). Email signups pass
  // nothing and verify via the Resend link instead (AUD-126).
  emailVerified?: boolean;
}) {
  const email = input.email.toLowerCase();
  const user = await prisma.user.create({
    data: {
      email,
      role: process.env.ADMIN_EMAIL && email === process.env.ADMIN_EMAIL.toLowerCase() ? "admin" : "user",
      name: input.name,
      passwordHash: input.passwordHash,
      emailVerifiedAt: input.emailVerified ? new Date() : null,
    },
  });
  // Referral capture (Settings > Referrals): keep the code only when it
  // belongs to a real workspace, so a typed or stale code records nothing.
  let referredByCode: string | null = null;
  if (input.ref && typeof input.ref === "string") {
    const referrer = await prisma.workspace.findUnique({
      where: { referralCode: input.ref.trim() },
      select: { id: true },
    });
    if (referrer) referredByCode = input.ref.trim();
  }
  const key = generateApiKey();
  const workspace = await prisma.workspace.create({
    data: {
      // Placeholder name only: the signup flow renames it on the
      // "Let's Build!" onboarding step (AUD-126) before the app opens.
      name: `${input.name}'s Workspace`,
      ownerId: user.id,
      apiKeyHash: key.hash,
      apiKeyPrefix: key.prefix,
      referredByCode,
      onboardingRequired: true,
    },
  });
  await prisma.subscription.create({
    // AUD-181: the monthly figure is the plan's allowance (150 for Free),
    // NOT the signup grant — the grant is one-time ledger credit (applied
    // below), never a monthly allowance.
    data: { workspaceId: workspace.id, planName: "Free", monthlyGrant: PLANS.Free.monthlyCredits, priceUsdPerMonth: null },
  });
  await prisma.$transaction(async (tx) => {
    await applyCredits(tx, workspace.id, SIGNUP_GRANT, SIGNUP_GRANT_REASON);
  });
  const table = await prisma.dataTable.create({
    data: {
      workspaceId: workspace.id,
      name: "UK Engineering Employers",
      sourceType: "demo",
      filters: JSON.stringify({ demo: true }),
    },
  });
  const rows = demoEmployerRows();
  await prisma.tableRow.createMany({
    data: rows.map((r, i) => ({ tableId: table.id, position: i, data: JSON.stringify(r) })),
  });
  return user;
}
