# BeeBlast — Every source. One table.

A Clay-like, self-serve leads platform. Users sign up, pay a subscription, build
tables with Find Companies / Find People filter forms, add find/verify/enrich
columns that run as waterfalls across supplier APIs, and upgrade selected rows
to booked discovery calls or held qualified meetings — **everything paid from
one credit balance** (1 credit = $0.01).

Built by cloning Clay's captured UX spec first (features, layout, components,
labels, states) and rebranding to BeeBlast second. Where BeeBlast deliberately
extends Clay — two-way job monitoring and the meeting guarantee state machine —
Clay's surface logic stays identical and the extension lives underneath it.

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind CSS 4
- Prisma 6 + SQLite for dev (schema kept Postgres-portable: no enums, JSON as String)
- Hand-rolled session auth (bcryptjs, httpOnly `quarry_session` cookie)
- No paid external services. Supplier APIs are called only when env keys exist;
  otherwise a clearly-marked DemoAdapter returns simulated results.

## Run it

```bash
npm install
npx prisma generate        # see "Prisma engines" note below if downloads fail
npx prisma db push         # creates prisma/dev.db
npm run dev                # http://localhost:3000
```

Sign up → your workspace is seeded with a **50,000-credit demo grant**
(ledger reason: "Demo grant — subscription tháng này (demo)") and a demo table
"UK Engineering Employers" with fictional rows.

### Prisma engines (this VM)

Node downloads of Prisma engines can fail through the proxy. If
`prisma generate` / `db push` fail with ECONNRESET, download the engines for
commit `c2990dca591cba766e3b7ef5d9e8a84796e47ab7` (debian-openssl-3.0.x) from
binaries.prisma.sh into `node_modules/@prisma/engines/` and run with:

```bash
PRISMA_QUERY_ENGINE_LIBRARY=$PWD/node_modules/@prisma/engines/libquery_engine-debian-openssl-3.0.x.so.node \
PRISMA_SCHEMA_ENGINE_BINARY=$PWD/node_modules/@prisma/engines/schema-engine-debian-openssl-3.0.x \
npx prisma db push
```

## Environment variables

| Var | Purpose |
|---|---|
| `DATABASE_URL` | Prisma datasource (`file:./dev.db` for dev) |
| `ADMIN_EMAIL` | Signup with this email creates a user with role `admin` (gets /admin) |
| `ICYPEAS_API_KEY` | Enables the live Icypeas adapter (find email / search) |
| `MILLIONVERIFIER_API_KEY` | Enables the live MillionVerifier adapter (verify) |
| `STRIPE_SECRET_KEY` | Enables real Stripe payments (see Payments below). Unset = payments unconfigured: checkout routes answer 501 and the UI says so |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (client-side id only; checkout itself is server-created) |
| `STRIPE_WEBHOOK_SECRET` | Verifies webhook deliveries at `/api/stripe/webhook` |

Supplier keys are referenced by env var **name** only (VendorAccount.apiKeyRef) —
never stored in the DB, never displayed, never committed.

## Payments (Stripe)

Real Stripe integration (test mode first), all behind env config:

- `lib/stripe.ts` — server client, `stripeConfigured` flag, price lookup by
  lookup key, one Stripe customer per workspace, and `getStripeBillingState`
  for the billing UI.
- Checkout: `POST /api/stripe/checkout/topup` (one-time packs from
  `TOPUP_PACKS` in `lib/pricing.ts`) and `POST /api/stripe/checkout/subscription`
  (Launch/Growth, monthly or annual). Both create Checkout Sessions with the
  workspace id in metadata and return to `/app/settings/billing?checkout=…`.
- Webhook: `POST /api/stripe/webhook` verifies the signature, then
  `lib/stripe-events.ts` applies effects exactly once (a `StripeEvent` row is
  written in the same transaction): a completed top-up session credits the
  ledger; `invoice.paid` posts the plan's monthly grant; subscription
  updates/deletes and payment failures sync the plan state (delete =
  downgrade to Free when the subscription ends).
- Credits are granted ONLY by the webhook. With no keys set, checkout
  answers 501 and the top-up card shows "Payments are not configured yet".

Setup:

1. Put the test keys in `.env` (see `.env.example`).
2. Create products/prices once per Stripe account:
   `node scripts/stripe-setup.mjs` (idempotent; lookup keys
   `quarry_topup_1000/5000/10000`, `quarry_launch_monthly/annual`,
   `quarry_growth_monthly/annual`).
3. Local webhooks: `stripe listen --forward-to localhost:3000/api/stripe/webhook`
   and put the printed `whsec_…` in `.env` as `STRIPE_WEBHOOK_SECRET`.
   Deployed: create a dashboard endpoint for `/api/stripe/webhook` with the
   events `checkout.session.completed`, `invoice.paid`,
   `invoice.payment_failed`, `customer.subscription.updated`,
   `customer.subscription.deleted`.
4. Test with card `4242 4242 4242 4242`, any future date, any CVC.

## Pricing — single source of truth

`lib/pricing.ts` mirrors the credit price book
(`credit-price-book.csv` in the platform plan). Do not change a number in code
without changing the price book first. Highlights: find company/people
1 credit/row · find work email 10 (cache 5) · verify 1 · enrich person 50 ·
enrich company 25 · **find mobile is NOT sellable** (ships disabled,
"CHƯA MỞ BÁN") · booked discovery call 22,500 · held meeting 39,900.
The subscription price is deliberately **not set** ("chưa chốt") — the pricing
page shows the Clay-shaped composing selectors disabled rather than inventing
a price.

Clay-logic parity (the reference behaviours): credits are charged **only when
a result is found**; the wallet separates the subscription grant from top-ups
and explains both; waterfall order semantics = cache → providers in configured
order, stop at first hit; find pages show preview counts before any spend;
column runs show per-cell progress and a footer "% of table completed".

## Architecture

- `app/` — marketing site (`/`, `/pricing`, `/waterfall-enrichment`,
  `/audiences`, `/use-cases/tam-sourcing`, `/agent-plugin`, `/integrations`,
  `/blog`, `/about`, `/contact`, `/faq`, `/privacy`, `/terms`), the platform
  (`/app/*`), and `/admin/*`.
- `lib/pricing.ts` — credit price book in code.
- `lib/suppliers/` — adapter interface; Icypeas + MillionVerifier live
  adapters (env-gated), Findymail stub, DemoAdapter. Every result writes
  `LookupCache`; cache hits are charged the cached price and tagged CACHE.
- `lib/vendors.ts` — admin-managed VendorAccount + WaterfallConfig. The
  supplier layer reads waterfall order ∩ enabled flags from the DB.
- `lib/monitor.ts` — two-way monitoring primitives: append-only statusHistory,
  heartbeat (`lastUpdateAt`), SLA, stale flags, dispute window.
- `lib/guarantee.ts` — the upgrade-order guarantee state machine (below).
- Jobs: every run action creates a `Job` (queued → running → done/failed,
  vendor, cost). v1 processes in-process; the same queue is designed to be
  picked up later by external agents (API workers or a browser agent for
  vendors with no API), reporting back through `/api/jobs/report` and
  `/api/upgrades/report`.

## Upgrade guarantee state machine

Statuses on `UpgradeOrder.status`:

```
received ──report──▶ in_progress ──report + booking evidence──▶ booked
booked ──report: scheduled time passed + attendance confirmed──▶ held (terminal; charge FINAL; 7-day dispute window starts)
booked ──report: time passed + attendee absent + note──▶ no_show
no_show ──customer choice "replace"──▶ in_progress (fresh SLA, supplier re-books)
no_show ──customer choice "refund"──▶ refunded (terminal; credits returned)
received | in_progress | booked ──report "failed" + reason──▶ failed (terminal; credits auto-refunded)
```

Guards enforced server-side (`lib/guarantee.ts` + API routes):

- Every order stores the customer's **acceptance definition** from intake
  (titles, seniority, company size, industry, geography, exclusion list,
  calendar link).
- **Booked** requires full invite evidence (scheduled time, attendee name +
  work email + title + company, meeting link/invite ref, supplier,
  invite-accepted) **validated against the source-table row and the
  definition** — a mismatch is rejected with the reasons listed.
- **Held** additionally requires the scheduled time to have passed and
  attendance confirmed. Booked ≠ held.
- **Exclusion list** is enforced at order creation; excluded contacts are
  rejected with a reason and never charged.
- **Duplicate protection**: no second open order for the same contact + type
  in a workspace; a contact already delivered as a held meeting to the
  workspace cannot be sold another held meeting.
- Customer-facing status is derived **only** from verified reports appended
  to `statusHistory` — never from the initial dispatch.

## Admin

Users whose signup email equals `ADMIN_EMAIL` get role `admin` and `/admin`:
vendor accounts (enable/disable, monthly balance, env key refs), waterfall
ordering per action (up/down), all Jobs and UpgradeOrders across workspaces
with stale highlighting ("Quá hạn chưa báo cáo"), per-agent tallies, the
structured report forms, and a users/workspaces list.

## Migration note (repo home)

This repo (`hanhquyenna/sales`) is the **interim** home. The finished platform
moves to **beeblastco/lunch-pass** (to be renamed `quarry`) once v1 passes
benchmark round 1. Stack decision: **stay on Next.js** — do not re-platform.
The lunch-pass deploy plumbing will be replaced to fit Next.js as part of
that move; nothing in this codebase needs to change for it.

## Roadmap

- Connect Findymail + People Data Labs live keys; Prospeo waterfall step.
- Postgres in production; external-agent job pickup API (the Job queue and
  report endpoints are already shaped for it).
- Screenshot reconciliation for the five Clay screens captured only in prose
  (Settings, plan selector, usage page, waterfall builder, ⌘K).
