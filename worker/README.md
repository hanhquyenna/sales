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
- The keyless Mac 2 route (Clay session) is a placeholder that reports
  offline; a job only it could serve completes as `waiting_external`
  instead of failing.
- If the worker dies mid-job, the job stays `claimed` with a stale
  heartbeat (visible in Admin → Jobs); automatic requeue is future
  work.
