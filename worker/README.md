# Quarry headless router worker

A plain background Node process — no UI, no browser (9Router-style).
It runs the router engine (lib/router) next to the vendor API keys,
while the platform (Vercel) holds the job queue, the credit ledger,
the reservations and the Admin dashboard.

## The one command (on Mac 1)

Run it **as the `kien` user** — the only account that can read
`~/quarry-keys/.env`:

```bash
cd ~/sales && WORKER_TOKEN=<the platform's WORKER_TOKEN> PLATFORM_URL=https://quarry-test.vercel.app npm run worker
```

That compiles the worker + router lib to `.worker-build/` and starts
the process. It stays in the foreground logging one line per job;
stop it with Ctrl-C. (For an always-on setup, wrap the same command in
a launchd plist — the command does not change.)

## How it works

1. On start it reads the key file **in place** — default
   `~/quarry-keys/.env`, override with `QUARRY_KEYS_FILE`. Values are
   loaded into the process env only: never printed, never copied,
   never sent anywhere except to the vendor each key belongs to.
   The platform and the database only ever see env-var NAMES
   (`VendorAccount.apiKeyRef`).
2. It polls `POST /api/worker/claim` (Bearer `WORKER_TOKEN`) and
   claims the oldest queued router job, receiving the job's rows, a
   snapshot of the vendor accounts in the job's chain, tracked prices,
   pre-resolved cache entries and the customer's balance.
3. It runs the router engine locally: per row, cache → free pools →
   cheapest paid → premium, cascading per row only on a miss, with a
   concurrency pool across rows (`ROUTER_CONCURRENCY`, default 8).
   Vendor calls use the keys from step 1.
4. It heartbeats while working and posts one report per job
   (`POST /api/worker/jobs/<id>/report`): per-row results, every
   routing step, per-account spends, customer charges and
   reservations. The platform applies the report transactionally —
   balances drain, the ledger posts, results land in the customer's
   table, and the job completes with coverage (found X of Y) and
   timing (duration, rows/sec).

## Configuration

| Env | Default | Meaning |
| --- | --- | --- |
| `WORKER_TOKEN` | — (required) | Shared token for the platform's `/api/worker/*` endpoints. Must match the platform's env. The worker refuses to start without it. |
| `PLATFORM_URL` | `http://localhost:3000` | Platform base URL. |
| `WORKER_ID` | `mac1-<hostname>` | Label recorded on claimed jobs. |
| `QUARRY_KEYS_FILE` | `~/quarry-keys/.env` | Key file, read in place. |
| `ROUTER_CONCURRENCY` | `8` | Parallel rows per job. |
| `POLL_MS` | `3000` | Idle poll interval. |
| `WORKER_ONCE` | — | `1` = process at most one job, then exit (smoke tests). |
| `ROUTER_TEST_DOUBLES` | — | `1` = simulate all vendors (verification only — never in production). |
| `SESSION_SYNC_MS` | `300000` | How often session accounts (Clay) are health-checked and reported. |
| `CLAY_PROFILE_DIR` | `~/quarry-clay-profile` | The worker's dedicated Clay browser profile (see below). |
| `CLAY_DRIVER_MS` | `60000` | How often the Clay driver looks for packaged jobs to run in Clay. |
| `CLAY_DRIVER` | — | `0` disables the Clay driver entirely. |
| `CLAY_DRIVER_TIMEOUT_MS` | `600000` | Max wait for one Clay column run before the job fails with `run_timeout`. |

## Clay driver — jobs run in Clay and brought back (AUD-253)

When a routed job ends `waiting_external`, the worker posts its
guided-run package to the platform. The driver pass
(`worker/clay-driver.ts`) picks packaged jobs up from
`POST /api/worker/clay-jobs` — at startup, every `CLAY_DRIVER_MS`,
and immediately after a package is posted — and runs each one in
Clay in the SAME dedicated profile the session checker uses:

1. Pre-check the session is alive (never run on an unseen/expired
   session — the job stays waiting and the fresh state is reported).
2. Read the Clay credit balance — used only to measure the job's
   spend afterwards (step 7). There is NO spend guard (owner
   decision 2 Dec 2026): a job runs whatever the balance says,
   and an unreadable balance just leaves the spend unmeasured.
3. Create the ephemeral table `beeblast-job-<job fragment>` from the
   package CSV via Clay's Import data flow, turn auto-run OFF.
4. Add and run the one column for the job's action (Find work email
   waterfall / Enrich person / Enrich company — the Research-ICP
   column is never added: traced at 3.00/cell against a 0.1 quote).
5. Poll to completion, harvest via Tools → Export → Download CSV,
   map rows back by identity (LinkedIn / email / domain+name).
6. DELETE the ephemeral table and verify it is gone (AUD-253: no
   customer data stays in Clay).
7. Read the balance again — the delta is the job's Clay spend — and
   post everything to `POST /api/worker/jobs/<id>/clay-results`,
   which applies it through the normal write-back (results land in
   the customer's table, charges post, the spend decrements the
   session account). Failures fail the job with their reason
   (`clay_driver:<reason>`); partial harvests complete as partial
   with the missing rows marked, never invented.

Jobs run ONE at a time — the profile is a single browser. Supported
actions: `find_email`, `enrich_person`, `enrich_company`; anything
else fails with `action_not_supported` rather than waiting forever.

**Live gate (owner, ~2 minutes):** (1) the worker must be running
current code on Mac 2 — `cd ~/workspace/sales && git pull origin
main && npm install` then `PLATFORM_URL=https://beeblast.co npm run
worker`, window left open; (2) a ONE-TIME human sign-in to Clay
inside the worker's profile (`~/quarry-clay-profile` on Mac 2) —
the code never types passwords. Until both hold, packaged jobs
simply wait; nothing is faked.

## Notes / limits of this build

- Vendor adapters with a documented API shape (Companies House,
  Icypeas, MillionVerifier) call the real APIs. LeadMagic, Reoon,
  People Data Labs and Coresignal have no request/response shape in
  the research files, so in production the router logs them as
  unsupported and cascades past them until their shapes are verified.
- Vendor **balance sync** (pulling a fresh balance from a vendor API)
  is not wired: no balance-endpoint shape is documented for any vendor
  yet. Balances move by local decrement on every call and are recorded
  from the vendor dashboard in Admin → Vendors (which stamps the sync
  time and the quota-bar baseline). Where a vendor documents a balance
  endpoint later, `syncBalance` on its adapter is the plug-in point.
- The keyless Mac 2 route (Clay session) works like this in the
  engine: the in-run adapter reports offline (the real fulfilment is
  asynchronous), so a job only it could serve completes as
  `waiting_external` instead of failing. The worker then assembles
  the job's **guided-run package** (lib/router/clay-package.ts) and
  posts it to the job: whitelisted row fields only (AUD-253), an
  ephemeral Clay table named after the job, and the exact steps —
  create the table in our one Clay workspace, run the action, harvest
  the results back to the platform job, delete the table. Nothing is
  auto-run inside Clay yet; the package is the seam the future
  unattended driver consumes unchanged.

## Session accounts (Clay) — how the check works

Admin → Vendors can register a **session account** (connection type
"Logged-in session"): the Clay workspace signed in on Mac 2. The
worker health-checks it and reports liveness + Clay credits to the
platform (`POST /api/worker/session-accounts` /
`session-status`), at startup, every `SESSION_SYNC_MS`, and once more
immediately before a job whose chain can reach the Clay route.

The mechanism, honestly: the check does **not** reuse Mac 2's
everyday Chrome profile (Chrome locks a running profile; no headless
driver can attach to it). The worker owns a dedicated Playwright
persistent profile (`CLAY_PROFILE_DIR`). One-time setup on the
worker machine:

```bash
npm i playwright && npx playwright install chromium
# then, once, sign in to Clay in that profile with a visible browser
# (an owner action — the worker never sees or types the password),
# e.g. via a small launchPersistentContext script pointed at
# CLAY_PROFILE_DIR, and close it.
```

After that, checks are unattended: the worker opens the profile
headlessly, loads Clay, and classifies — sign-in screen → `expired`,
signed-in shell → `alive` (credits read from the billing menu when
visible), load failure → `unreachable`. If Playwright is not
installed, every check reports `unreachable` with that reason; the
worker never reports a session alive that it did not actually see.
When a check reports `expired`, the fix is a person signing in to
Clay on Mac 2 again — there is deliberately no automated re-login.
- If the worker dies mid-job, the job stays `claimed` with a stale
  heartbeat (visible in Admin → Jobs); automatic requeue is future
  work.
