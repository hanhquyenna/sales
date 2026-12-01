import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { topupPack } from "@/lib/pricing";
import {
  LOOKUP_KEYS,
  ensureStripeCustomer,
  findPriceIdByLookupKey,
  getStripe,
  stripeConfigured,
} from "@/lib/stripe";
import { originFromHeaders } from "@/lib/origin";

// Creates a Stripe Checkout Session for a one-time credit top-up pack.
// Credits are granted ONLY by the webhook on checkout.session.completed -
// never here - so an abandoned or failed checkout grants nothing.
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
  const pack = topupPack(Number(body.credits));
  if (!pack) {
    return NextResponse.json({ error: "unknown_pack" }, { status: 400 });
  }

  try {
    const customer = await ensureStripeCustomer(ctx.workspace.id);
    const price = await findPriceIdByLookupKey(LOOKUP_KEYS.topup(pack.credits));
    const origin = originFromHeaders(req.headers, new URL(req.url).origin);
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      customer,
      line_items: [{ price, quantity: 1 }],
      metadata: {
        workspaceId: ctx.workspace.id,
        kind: "topup",
        credits: String(pack.credits),
      },
      success_url: `${origin}/app/settings/billing?checkout=success`,
      cancel_url: `${origin}/app/settings/billing?checkout=cancelled`,
    });
    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("stripe topup checkout failed", e);
    return NextResponse.json(
      { error: "checkout_failed", message: e instanceof Error ? e.message : "Stripe error" },
      { status: 502 },
    );
  }
}
