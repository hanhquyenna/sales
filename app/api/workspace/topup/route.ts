import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { applyCredits } from "@/lib/credits";
import { stripeConfigured } from "@/lib/stripe";

// Legacy demo top-up (grants credits with no payment). It stays available
// ONLY while Stripe is unconfigured, for local development; the moment
// STRIPE_SECRET_KEY is set, paid credits come exclusively from the Stripe
// webhook and this route refuses.
export async function POST(req: Request) {
  if (stripeConfigured) {
    return NextResponse.json(
      { error: "demo_topup_disabled", message: "Top-ups go through Stripe checkout." },
      { status: 410 },
    );
  }
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { amount } = await req.json().catch(() => ({}));
  const n = Math.min(Math.max(parseInt(amount, 10) || 0, 0), 1_000_000);
  if (n <= 0) return NextResponse.json({ error: "amount required" }, { status: 400 });
  const balance = await prisma.$transaction(async (tx) =>
    applyCredits(tx, ctx.workspace.id, n, "Top-up credits"),
  );
  return NextResponse.json({ balance });
}
