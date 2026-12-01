import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { getBalance } from "@/lib/credits";
import { PLANS, planMonthlyPrice, type PlanKey } from "@/lib/pricing";
import {
  LOOKUP_KEYS,
  ensureStripeCustomer,
  findPriceIdByLookupKey,
  getStripe,
  stripeConfigured,
} from "@/lib/stripe";
import { originFromHeaders } from "@/lib/origin";

// Plan switch (plan selector "Review changes" -> confirm).
//
// Money rule: this route NEVER posts credits and NEVER moves a workspace
// onto a paid plan by itself. Moving to a paid plan goes through Stripe
// Checkout; the webhook links the subscription when checkout completes
// and invoice.paid posts the monthly credit grant - so an unpaid upgrade
// leaves the plan exactly as it was. While payments are not configured,
// paid upgrades refuse (501) instead of granting anything.
//
// The only changes applied directly here are ones that involve no
// payment: switching down to Free, and a billing-period change on the
// plan the workspace is already on.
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

  // Upgrade to a paid plan: payment first, plan change in the webhook.
  if (planName !== "Free" && planName !== currentName) {
    if (!stripeConfigured) {
      return NextResponse.json(
        { error: "payments_not_configured", message: "Checkout is not available yet." },
        { status: 501 },
      );
    }
    try {
      const customer = await ensureStripeCustomer(wsId);
      const priceId = await findPriceIdByLookupKey(LOOKUP_KEYS.plan(planName, period));
      const origin = originFromHeaders(req.headers, new URL(req.url).origin);
      const meta = { workspaceId: wsId, kind: "subscription", plan: planName, period };
      const session = await getStripe().checkout.sessions.create({
        mode: "subscription",
        customer,
        line_items: [{ price: priceId, quantity: 1 }],
        metadata: meta,
        subscription_data: { metadata: meta },
        success_url: `${origin}/app/settings/billing?checkout=success`,
        cancel_url: `${origin}/app/settings/billing?checkout=cancelled`,
      });
      return NextResponse.json({ checkout: true, url: session.url, planName, period });
    } catch (e) {
      console.error("plan checkout failed", e);
      return NextResponse.json(
        { error: "checkout_failed", message: e instanceof Error ? e.message : "Stripe error" },
        { status: 502 },
      );
    }
  }

  // No-payment changes: down to Free, or a new billing period on the
  // current plan. Neither posts credits.
  await prisma.$transaction(async (tx) => {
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
  });

  return NextResponse.json({
    ok: true,
    planName,
    period,
    balance: await getBalance(wsId),
    paymentMethodOnFile,
    charged: false,
  });
}
