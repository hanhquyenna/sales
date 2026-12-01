import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { PLANS } from "@/lib/pricing";
import {
  LOOKUP_KEYS,
  ensureStripeCustomer,
  findPriceIdByLookupKey,
  getStripe,
  stripeConfigured,
} from "@/lib/stripe";
import { originFromHeaders } from "@/lib/origin";

// Creates a Stripe Checkout Session for a Launch/Growth subscription.
// The plan switch itself happens in the webhook (checkout.session.completed
// links the subscription; invoice.paid posts the monthly credit grant) -
// this route only starts the payment.
export async function POST(req: Request) {
  if (!stripeConfigured) {
    return NextResponse.json(
      { error: "payments_not_configured", message: "Checkout is not available yet." },
      { status: 501 },
    );
  }
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const plan = String(body.plan ?? "");
  const period = body.period === "annual" ? "annual" : "monthly";
  if (plan !== "Launch" && plan !== "Growth") {
    return NextResponse.json(
      { error: "plan_not_sold_here", message: `${PLANS.Free.key} needs no checkout; Enterprise is custom.` },
      { status: 400 },
    );
  }

  try {
    const customer = await ensureStripeCustomer(ctx.workspace.id);
    const price = await findPriceIdByLookupKey(LOOKUP_KEYS.plan(plan, period));
    const origin = originFromHeaders(req.headers, new URL(req.url).origin);
    const meta = { workspaceId: ctx.workspace.id, kind: "subscription", plan, period };
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      customer,
      line_items: [{ price, quantity: 1 }],
      metadata: meta,
      subscription_data: { metadata: meta },
      success_url: `${origin}/app/settings/billing?checkout=success`,
      cancel_url: `${origin}/app/settings/billing?checkout=cancelled`,
    });
    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("stripe subscription checkout failed", e);
    return NextResponse.json(
      { error: "checkout_failed", message: e instanceof Error ? e.message : "Stripe error" },
      { status: 502 },
    );
  }
}
