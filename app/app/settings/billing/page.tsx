import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { PLANS, type PlanKey } from "@/lib/pricing";
import BillingClient from "@/components/app/BillingClient";

export const dynamic = "force-dynamic";

// Settings > Plan & billing - Clay parity: Plan row, Pricing box, Payment
// method box, Transaction history from the real credit ledger.
export default async function BillingPage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const wsId = ctx.workspace.id;
  const sub = ctx.workspace.subscription;
  // AUD-181/182: resolve the plan through the plan table (unknown legacy
  // plan names, e.g. a seeded "Demo" row, fall back to Free) so the billing
  // page agrees with the plan selector, which already does this. The
  // monthly figure is the plan's allowance — a one-time signup grant is
  // ledger credit, never a monthly allowance.
  const planKey = (PLANS[sub?.planName as PlanKey] ? sub?.planName : "Free") as PlanKey;
  const planName = planKey;
  const plan = PLANS[planName] ?? PLANS.Free;
  const period = sub?.billingPeriod === "annual" ? "annual" : "monthly";

  const [profile, ledger] = await Promise.all([
    prisma.billingProfile.findUnique({ where: { workspaceId: wsId } }),
    prisma.creditLedger.findMany({
      where: { workspaceId: wsId },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  // Next payment: the next monthly anniversary of the plan start (for
  // annual billing, the next yearly anniversary), at the stored price.
  const start = sub?.planStartedAt ?? sub?.createdAt ?? new Date();
  const next = new Date(start);
  const now = new Date();
  if (period === "annual") {
    next.setFullYear(next.getFullYear() + 1);
    while (next <= now) next.setFullYear(next.getFullYear() + 1);
  } else {
    next.setMonth(next.getMonth() + 1);
    while (next <= now) next.setMonth(next.getMonth() + 1);
  }
  const monthlyPrice = sub?.priceUsdPerMonth ?? plan.priceUsdPerMonth ?? 0;
  const nextAmount = period === "annual" ? monthlyPrice * 12 : monthlyPrice;

  return (
    <BillingClient
      planName={planName}
      monthlyCredits={plan.monthlyCredits}
      billingEmail={ctx.user.email}
      profile={{
        fullName: profile?.fullName ?? "",
        country: profile?.country ?? "",
        address1: profile?.address1 ?? "",
        address2: profile?.address2 ?? "",
        city: profile?.city ?? "",
        state: profile?.state ?? "",
        zip: profile?.zip ?? "",
        cardBrand: profile?.cardBrand ?? null,
        cardLast4: profile?.cardLast4 ?? null,
        cardExp: profile?.cardExp ?? null,
      }}
      nextPaymentAmount={nextAmount}
      nextPaymentDate={next.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
      transactions={ledger.map((l) => ({
        id: l.id,
        date: l.createdAt.toISOString(),
        reason: l.reason,
        amount: l.amount,
        balanceAfter: l.balanceAfter,
      }))}
    />
  );
}
