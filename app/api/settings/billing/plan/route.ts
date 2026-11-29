import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { applyCredits, getBalance } from "@/lib/credits";
import { PLANS, planMonthlyPrice, type PlanKey } from "@/lib/pricing";

// Plan switch (plan selector "Review changes" -> confirm).
// Switching to a paid plan posts that plan's monthly credit grant to the
// ledger. NO charge is taken: card payments are not processed in the
// product yet, and the response says plainly whether a payment method is
// on file so the UI never pretends a charge happened.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const planName = String(body.plan ?? "") as PlanKey;
  const period = body.period === "annual" ? "annual" : "monthly";
  const plan = PLANS[planName];
  if (!plan || planName === "Enterprise") {
    return NextResponse.json({ error: "That plan cannot be selected here." }, { status: 400 });
  }
  const wsId = ctx.workspace.id;
  const sub = ctx.workspace.subscription;
  const currentName = (sub?.planName ?? "Free") as PlanKey;
  const price = planMonthlyPrice(plan, period) ?? 0;
  const payment = await prisma.billingProfile.findUnique({ where: { workspaceId: wsId } });
  const paymentMethodOnFile = Boolean(payment?.cardLast4);

  const balance = await prisma.$transaction(async (tx) => {
    if (sub) {
      await tx.subscription.update({
        where: { workspaceId: wsId },
        data: {
          planName,
          monthlyGrant: plan.monthlyCredits,
          priceUsdPerMonth: price,
          billingPeriod: period,
          planStartedAt: new Date(),
        },
      });
    } else {
      await tx.subscription.create({
        data: {
          workspaceId: wsId,
          planName,
          monthlyGrant: plan.monthlyCredits,
          priceUsdPerMonth: price,
          billingPeriod: period,
          planStartedAt: new Date(),
        },
      });
    }
    // A plan change grants the new plan's monthly credits. The Free plan's
    // credits are the one-time sign-up grant, so switching down to Free
    // posts nothing.
    if (planName !== currentName && plan.monthlyCredits > 0 && planName !== "Free") {
      return applyCredits(tx, wsId, plan.monthlyCredits, `${planName} plan grant`);
    }
    const last = await tx.creditLedger.findFirst({
      where: { workspaceId: wsId },
      orderBy: { createdAt: "desc" },
    });
    return last?.balanceAfter ?? 0;
  });

  return NextResponse.json({
    ok: true,
    planName,
    period,
    balance: balance ?? (await getBalance(wsId)),
    paymentMethodOnFile,
    charged: false,
  });
}
