#!/usr/bin/env node
// Creates the Stripe products/prices BeeBlast sells, idempotently.
//
// Prices are addressed in code by LOOKUP KEY (lib/stripe.ts LOOKUP_KEYS),
// never by price id, so this script can run in any Stripe account (test
// or live) and the app picks the prices up unchanged.
//
// Amounts mirror lib/pricing.ts - the source of truth:
//   top-up packs: 1,000 / 5,000 / 10,000 credits at CREDIT_USD $0.10
//                 => $100 / $500 / $1,000 one-time
//   Launch $149/mo, Growth $399/mo; annual = monthly x 12 x (1 - 10%)
// If a number changes in lib/pricing.ts, change it here too and re-run:
// existing prices are immutable in Stripe, so the script creates a NEW
// price with the same lookup key and transfers the key to it.
//
// Usage:  STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-setup.mjs
// (or put the key in .env - the script reads it if the env var is unset.)

import { readFileSync, existsSync } from "node:fs";
import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY && existsSync(".env")) {
  for (const line of readFileSync(".env", "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
  }
}
const key = process.env.STRIPE_SECRET_KEY;
if (!key) {
  console.error("STRIPE_SECRET_KEY is not set (env or .env). Aborting.");
  process.exit(1);
}
const stripe = new Stripe(key);
const mode = key.startsWith("sk_live_") ? "LIVE" : "test";
console.log(`Setting up Stripe (${mode} mode)…`);

const CREDIT_USD = 0.1;
const TOPUP_CREDITS = [1000, 5000, 10000];
const PLANS = [
  { key: "Launch", monthlyUsd: 149 },
  { key: "Growth", monthlyUsd: 399 },
];
const ANNUAL_DISCOUNT = 0.1;

async function ensureProduct(quarryKey, name, description) {
  const list = await stripe.products.list({ limit: 100 });
  const found = list.data.find((p) => p.metadata?.quarry_key === quarryKey);
  if (found) {
    console.log(`product exists  ${quarryKey}  (${found.id})`);
    return found;
  }
  const created = await stripe.products.create({
    name,
    description,
    metadata: { quarry_key: quarryKey },
  });
  console.log(`product created ${quarryKey}  (${created.id})`);
  return created;
}

async function ensurePrice({ lookupKey, productId, unitAmount, recurring }) {
  const res = await stripe.prices.list({ lookup_keys: [lookupKey], limit: 1 });
  const existing = res.data[0];
  if (
    existing &&
    existing.active &&
    existing.unit_amount === unitAmount &&
    existing.product === productId &&
    (existing.recurring?.interval ?? null) === (recurring?.interval ?? null)
  ) {
    console.log(`price exists    ${lookupKey}  (${existing.id})`);
    return existing;
  }
  const created = await stripe.prices.create({
    product: productId,
    currency: "usd",
    unit_amount: unitAmount,
    ...(recurring ? { recurring } : {}),
    lookup_key: lookupKey,
    // Moves the lookup key off the old price when the amount changed.
    transfer_lookup_key: true,
  });
  console.log(`price created   ${lookupKey}  (${created.id})  $${(unitAmount / 100).toFixed(2)}`);
  return created;
}

const topupProduct = await ensureProduct(
  "topup",
  "BeeBlast credit top-up",
  "One-time BeeBlast credit packs. Credits are granted by webhook when payment completes.",
);
for (const credits of TOPUP_CREDITS) {
  await ensurePrice({
    lookupKey: `quarry_topup_${credits}`,
    productId: topupProduct.id,
    unitAmount: Math.round(credits * CREDIT_USD * 100),
  });
}

for (const plan of PLANS) {
  const product = await ensureProduct(
    plan.key.toLowerCase(),
    `BeeBlast ${plan.key}`,
    `BeeBlast ${plan.key} subscription.`,
  );
  await ensurePrice({
    lookupKey: `quarry_${plan.key.toLowerCase()}_monthly`,
    productId: product.id,
    unitAmount: plan.monthlyUsd * 100,
    recurring: { interval: "month" },
  });
  await ensurePrice({
    lookupKey: `quarry_${plan.key.toLowerCase()}_annual`,
    productId: product.id,
    unitAmount: Math.round(plan.monthlyUsd * 12 * (1 - ANNUAL_DISCOUNT) * 100),
    recurring: { interval: "year" },
  });
}

console.log("\nDone. Next steps:");
console.log("1. Webhooks (local dev):  stripe listen --forward-to localhost:3000/api/stripe/webhook");
console.log("   Put the printed whsec_... in .env as STRIPE_WEBHOOK_SECRET.");
console.log("2. Webhooks (deployed):   create an endpoint for /api/stripe/webhook in the");
console.log("   Stripe dashboard with events: checkout.session.completed, invoice.paid,");
console.log("   invoice.payment_failed, customer.subscription.updated, customer.subscription.deleted.");
console.log("3. Test card: 4242 4242 4242 4242, any future date, any CVC.");
