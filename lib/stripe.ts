import Stripe from "stripe";
import { prisma } from "./prisma";
import type { PlanKey } from "./pricing";

// Stripe payments - real integration, test mode first, everything behind
// env config. With no STRIPE_SECRET_KEY the product is UNCONFIGURED: the
// checkout routes answer 501, the UI shows an honest "Payments are not
// configured yet" state, and no code path grants paid credits without a
// signature-verified Stripe webhook event (lib/stripe-events.ts).
//
// Money source of truth stays lib/pricing.ts: top-up packs are
// TOPUP_PACKS (USD derived from credits x CREDIT_USD) and plans are PLANS
// (Launch $149/mo, Growth $399/mo, annual -10%). scripts/stripe-setup.mjs
// creates the matching Stripe products/prices under the lookup keys below.

export const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);

let client: Stripe | null = null;

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("stripe_not_configured");
  if (!client) client = new Stripe(key);
  return client;
}

// Lookup keys - the seed script creates prices with exactly these keys.
export const LOOKUP_KEYS = {
  topup: (credits: number) => `quarry_topup_${credits}`,
  plan: (plan: "Launch" | "Growth", period: "monthly" | "annual") =>
    `quarry_${plan.toLowerCase()}_${period}`,
} as const;

export async function findPriceIdByLookupKey(lookupKey: string): Promise<string> {
  const stripe = getStripe();
  const res = await stripe.prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 });
  const price = res.data[0];
  if (!price) {
    throw new Error(`stripe_price_missing:${lookupKey} - run scripts/stripe-setup.mjs first`);
  }
  return price.id;
}

// One Stripe customer per workspace, created lazily on first checkout and
// reused after (the id is stored on the workspace row).
export async function ensureStripeCustomer(workspaceId: string): Promise<string> {
  const ws = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: { owner: true },
  });
  if (!ws) throw new Error("workspace_not_found");
  if (ws.stripeCustomerId) return ws.stripeCustomerId;
  const stripe = getStripe();
  const customer = await stripe.customers.create({
    name: ws.name,
    email: ws.billingEmail ?? ws.owner.email,
    metadata: { workspaceId: ws.id },
  });
  await prisma.workspace.update({
    where: { id: ws.id },
    data: { stripeCustomerId: customer.id },
  });
  return customer.id;
}

// ---- Billing seam for the Settings > Plan & billing UI ----
// The billing page (components/app/BillingClient.tsx, PlanSelectorClient)
// currently switches plans via POST /api/settings/billing/plan, which flips
// the plan in the DB without payment. Once keys land, the paid-plan buttons
// should instead POST /api/stripe/checkout/subscription and render state
// from this helper; the webhook then becomes the only writer of paid plan
// state. Kept DB-backed (the webhook keeps these columns in sync) so the
// UI never has to call Stripe on render.
export interface StripeBillingState {
  configured: boolean;
  customerId: string | null;
  planName: PlanKey;
  billingPeriod: "monthly" | "annual";
  stripeSubscriptionId: string | null;
  stripeStatus: string | null; // active | trialing | past_due | canceled | null (no subscription)
  currentPeriodEnd: string | null; // ISO date
  cancelAtPeriodEnd: boolean;
}

export async function getStripeBillingState(workspaceId: string): Promise<StripeBillingState> {
  const ws = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: { subscription: true },
  });
  const sub = ws?.subscription;
  return {
    configured: stripeConfigured,
    customerId: ws?.stripeCustomerId ?? null,
    planName: (sub?.planName ?? "Free") as PlanKey,
    billingPeriod: sub?.billingPeriod === "annual" ? "annual" : "monthly",
    stripeSubscriptionId: sub?.stripeSubscriptionId ?? null,
    stripeStatus: sub?.stripeStatus ?? null,
    currentPeriodEnd: sub?.currentPeriodEnd ? sub.currentPeriodEnd.toISOString() : null,
    cancelAtPeriodEnd: sub?.cancelAtPeriodEnd ?? false,
  };
}

// ---- Webhook shape helpers ----
// Stripe moved fields across API versions (current_period_end now lives on
// subscription items; invoice.subscription became
// invoice.parent.subscription_details.subscription). Read both shapes so
// the webhook keeps working across the pinned API version.
export function subscriptionPeriodEnd(sub: Stripe.Subscription): Date | null {
  const s = sub as unknown as {
    current_period_end?: number;
    items?: { data?: Array<{ current_period_end?: number }> };
  };
  const ts = s.current_period_end ?? s.items?.data?.[0]?.current_period_end;
  return ts ? new Date(ts * 1000) : null;
}

export function invoiceSubscriptionId(invoice: Stripe.Invoice): string | null {
  const inv = invoice as unknown as {
    subscription?: string | { id: string } | null;
    parent?: { subscription_details?: { subscription?: string } } | null;
  };
  const sub = inv.subscription ?? inv.parent?.subscription_details?.subscription ?? null;
  if (!sub) return null;
  return typeof sub === "string" ? sub : sub.id;
}
