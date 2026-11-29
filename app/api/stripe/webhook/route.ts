import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe, stripeConfigured } from "@/lib/stripe";
import { processStripeEvent } from "@/lib/stripe-events";

// Stripe webhook endpoint. Signature verification is deliberately a
// separate step from processing: the raw body is verified against
// STRIPE_WEBHOOK_SECRET first, and only a verified event reaches
// lib/stripe-events.ts. An unverifiable delivery is a 400 and changes
// nothing; a processing failure is a 500 so Stripe retries (processing is
// idempotent - see the StripeEvent table).
function verifyEvent(rawBody: string, signature: string): Stripe.Event {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error("webhook_secret_missing");
  return getStripe().webhooks.constructEvent(rawBody, signature, secret);
}

export async function POST(req: Request) {
  if (!stripeConfigured || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json(
      { error: "payments_not_configured", message: "Payments are not configured yet." },
      { status: 501 },
    );
  }
  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "missing_signature" }, { status: 400 });
  }
  const rawBody = await req.text();
  let event: Stripe.Event;
  try {
    event = verifyEvent(rawBody, signature);
  } catch {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }
  try {
    const result = await processStripeEvent(event);
    return NextResponse.json({ received: true, ...result });
  } catch (e) {
    console.error("stripe webhook processing failed", event.type, e);
    return NextResponse.json({ error: "processing_failed" }, { status: 500 });
  }
}
