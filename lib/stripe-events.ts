import type Stripe from "stripe";
import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { applyCredits } from "./credits";
import { PLANS, SIGNUP_GRANT, PLAN_GRANT_REASON, REFERRAL_REWARD, REFERRAL_REWARD_REASON, planMonthlyPrice, topupPack, type PlanKey } from "./pricing";
import {
  getStripe,
  invoiceSubscriptionId,
  subscriptionPeriodEnd,
} from "./stripe";

// Stripe webhook event processing. Signature verification lives in the
// route (app/api/stripe/webhook/route.ts) and happens BEFORE anything
// here runs; this module only ever sees verified events.
//
// Exactly-once: every handled event writes a StripeEvent row in the same
// transaction as its effects (credit grant / plan change). Stripe retries
// reuse the same event id, and the row's unique `ref` (checkout session id
// / invoice id) stops a second event type for the same paid object from
// crediting again. If processing throws, the transaction rolls back -
// including the StripeEvent row - so Stripe's retry can succeed later.

export interface ProcessResult {
  handled: boolean;
  duplicate?: boolean;
}

function isUniqueViolation(e: unknown): boolean {
  return (
    typeof e === "object" &&
    e !== null &&
    (e as { code?: string }).code === "P2002"
  );
}

async function workspaceIdForSubscription(sub: Stripe.Subscription): Promise<string | null> {
  const fromMeta = sub.metadata?.workspaceId;
  if (fromMeta) return fromMeta;
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer?.id;
  if (!customerId) return null;
  const ws = await prisma.workspace.findFirst({
    where: { stripeCustomerId: customerId },
    select: { id: true },
  });
  return ws?.id ?? null;
}

async function upsertSubscriptionRow(
  tx: Prisma.TransactionClient,
  workspaceId: string,
  data: {
    planName: PlanKey;
    billingPeriod: "monthly" | "annual";
    stripeSubscriptionId: string;
    stripeStatus: string;
    currentPeriodEnd: Date | null;
    cancelAtPeriodEnd: boolean;
  },
): Promise<void> {
  const plan = PLANS[data.planName];
  const shared = {
    planName: data.planName,
    monthlyGrant: plan.monthlyCredits,
    priceUsdPerMonth: planMonthlyPrice(plan, data.billingPeriod) ?? 0,
    billingPeriod: data.billingPeriod,
    stripeSubscriptionId: data.stripeSubscriptionId,
    stripeStatus: data.stripeStatus,
    currentPeriodEnd: data.currentPeriodEnd,
    cancelAtPeriodEnd: data.cancelAtPeriodEnd,
  };
  const existing = await tx.subscription.findUnique({ where: { workspaceId } });
  if (existing) {
    await tx.subscription.update({ where: { workspaceId }, data: shared });
  } else {
    await tx.subscription.create({ data: { workspaceId, ...shared, planStartedAt: new Date() } });
  }
}

// Referral reward: when a workspace that signed up through a referral
// link pays for its FIRST subscription, the referring workspace gets
// REFERRAL_REWARD credits. Runs inside the invoice.paid transaction,
// right after the plan grant - so "first" means this grant is the
// workspace's only plan-grant ledger row (renewals have earlier ones,
// and a rolled-back attempt leaves none). Exactly once per referred
// workspace; self-referral and unknown codes pay nothing.
async function maybeReferralReward(
  tx: Prisma.TransactionClient,
  referredWorkspaceId: string,
): Promise<void> {
  const grants = await tx.creditLedger.count({
    where: { workspaceId: referredWorkspaceId, reason: PLAN_GRANT_REASON },
  });
  if (grants !== 1) return;
  const referred = await tx.workspace.findUnique({
    where: { id: referredWorkspaceId },
    select: { referredByCode: true },
  });
  if (!referred?.referredByCode) return;
  const referrer = await tx.workspace.findUnique({
    where: { referralCode: referred.referredByCode },
    select: { id: true },
  });
  if (!referrer || referrer.id === referredWorkspaceId) return;
  await applyCredits(tx, referrer.id, REFERRAL_REWARD, REFERRAL_REWARD_REASON);
}

export async function processStripeEvent(event: Stripe.Event): Promise<ProcessResult> {  // Fast-path duplicate check (the in-transaction create below is the
  // race-safe guard).
  const seen = await prisma.stripeEvent.findUnique({ where: { id: event.id } });
  if (seen) return { handled: true, duplicate: true };

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const workspaceId = session.metadata?.workspaceId;
      if (!workspaceId) return { handled: false };

      if (session.mode === "payment" && session.metadata?.kind === "topup") {
        const credits = Number(session.metadata.credits);
        const pack = topupPack(credits);
        if (!pack) return { handled: false };
        if (session.payment_status !== "paid") return { handled: false };
        const dupRef = await prisma.stripeEvent.findUnique({ where: { ref: session.id } });
        if (dupRef) return { handled: true, duplicate: true };
        try {
          await prisma.$transaction(async (tx) => {
            await tx.stripeEvent.create({
              data: { id: event.id, type: event.type, ref: session.id, workspaceId },
            });
            await applyCredits(tx, workspaceId, pack.credits, "Top-up");
          });
        } catch (e) {
          if (isUniqueViolation(e)) return { handled: true, duplicate: true };
          throw e;
        }
        return { handled: true };
      }

      if (session.mode === "subscription" && session.metadata?.kind === "subscription") {
        const planName = session.metadata.plan as PlanKey;
        const period = session.metadata.period === "annual" ? "annual" : "monthly";
        if (!PLANS[planName] || planName === "Free" || planName === "Enterprise") {
          return { handled: false };
        }
        const subId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id;
        if (!subId) return { handled: false };
        // Link the subscription now; the monthly credit grant lands on
        // invoice.paid (the money event, first cycle included) so the two
        // events can never double-grant.
        const sub = await getStripe().subscriptions.retrieve(subId);
        try {
          await prisma.$transaction(async (tx) => {
            await tx.stripeEvent.create({
              data: { id: event.id, type: event.type, ref: session.id, workspaceId },
            });
            await upsertSubscriptionRow(tx, workspaceId, {
              planName,
              billingPeriod: period,
              stripeSubscriptionId: sub.id,
              stripeStatus: sub.status,
              currentPeriodEnd: subscriptionPeriodEnd(sub),
              cancelAtPeriodEnd: sub.cancel_at_period_end,
            });
          });
        } catch (e) {
          if (isUniqueViolation(e)) return { handled: true, duplicate: true };
          throw e;
        }
        return { handled: true };
      }
      return { handled: false };
    }

    case "invoice.paid": {
      const invoice = event.data.object as Stripe.Invoice;
      const subId = invoiceSubscriptionId(invoice);
      if (!subId) return { handled: false };
      const row = await prisma.subscription.findFirst({
        where: { stripeSubscriptionId: subId },
      });
      if (!row) return { handled: false };
      const planName = row.planName as PlanKey;
      const plan = PLANS[planName];
      if (!plan || plan.monthlyCredits <= 0) return { handled: false };
      const dupRef = await prisma.stripeEvent.findUnique({ where: { ref: invoice.id } });
      if (dupRef) return { handled: true, duplicate: true };
      const sub = await getStripe().subscriptions.retrieve(subId);
      try {
        await prisma.$transaction(async (tx) => {
          await tx.stripeEvent.create({
            data: { id: event.id, type: event.type, ref: invoice.id, workspaceId: row.workspaceId },
          });
          await applyCredits(tx, row.workspaceId, plan.monthlyCredits, PLAN_GRANT_REASON);
          await maybeReferralReward(tx, row.workspaceId);
          await tx.subscription.update({
            where: { workspaceId: row.workspaceId },
            data: {
              stripeStatus: sub.status,
              currentPeriodEnd: subscriptionPeriodEnd(sub),
              cancelAtPeriodEnd: sub.cancel_at_period_end,
            },
          });
        });
      } catch (e) {
        if (isUniqueViolation(e)) return { handled: true, duplicate: true };
        throw e;
      }
      return { handled: true };
    }

    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      const workspaceId = await workspaceIdForSubscription(sub);
      if (!workspaceId) return { handled: false };
      const planName = (sub.metadata?.plan ?? undefined) as PlanKey | undefined;
      try {
        await prisma.$transaction(async (tx) => {
          await tx.stripeEvent.create({
            data: { id: event.id, type: event.type, workspaceId },
          });
          const existing = await tx.subscription.findUnique({ where: { workspaceId } });
          if (existing) {
            await tx.subscription.update({
              where: { workspaceId },
              data: {
                stripeSubscriptionId: sub.id,
                stripeStatus: sub.status,
                currentPeriodEnd: subscriptionPeriodEnd(sub),
                cancelAtPeriodEnd: sub.cancel_at_period_end,
                ...(planName && PLANS[planName]
                  ? {
                      planName,
                      monthlyGrant: PLANS[planName].monthlyCredits,
                      billingPeriod:
                        sub.metadata?.period === "annual" ? "annual" : existing.billingPeriod,
                    }
                  : {}),
              },
            });
          }
        });
      } catch (e) {
        if (isUniqueViolation(e)) return { handled: true, duplicate: true };
        throw e;
      }
      return { handled: true };
    }

    case "customer.subscription.deleted": {
      // Fires when the subscription actually ends (at period end when the
      // customer cancelled with cancel_at_period_end, immediately
      // otherwise) - so downgrading to Free here is the period-end
      // downgrade, recorded on the row.
      const sub = event.data.object as Stripe.Subscription;
      const workspaceId = await workspaceIdForSubscription(sub);
      if (!workspaceId) return { handled: false };
      try {
        await prisma.$transaction(async (tx) => {
          await tx.stripeEvent.create({
            data: { id: event.id, type: event.type, workspaceId },
          });
          const existing = await tx.subscription.findUnique({ where: { workspaceId } });
          if (existing) {
            await tx.subscription.update({
              where: { workspaceId },
              data: {
                planName: "Free",
                // AUD-181: on cancel the workspace returns to the Free
                // plan's monthly allowance — not the signup grant.
                monthlyGrant: PLANS.Free.monthlyCredits,
                priceUsdPerMonth: 0,
                stripeStatus: "canceled",
                cancelAtPeriodEnd: false,
                currentPeriodEnd: subscriptionPeriodEnd(sub),
              },
            });
          }
        });
      } catch (e) {
        if (isUniqueViolation(e)) return { handled: true, duplicate: true };
        throw e;
      }
      return { handled: true };
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const subId = invoiceSubscriptionId(invoice);
      if (!subId) return { handled: false };
      const row = await prisma.subscription.findFirst({
        where: { stripeSubscriptionId: subId },
      });
      if (!row) return { handled: false };
      try {
        await prisma.$transaction(async (tx) => {
          await tx.stripeEvent.create({
            data: { id: event.id, type: event.type, ref: invoice.id, workspaceId: row.workspaceId },
          });
          await tx.subscription.update({
            where: { workspaceId: row.workspaceId },
            data: { stripeStatus: "past_due" },
          });
        });
      } catch (e) {
        if (isUniqueViolation(e)) return { handled: true, duplicate: true };
        throw e;
      }
      return { handled: true };
    }

    default:
      return { handled: false };
  }
}
