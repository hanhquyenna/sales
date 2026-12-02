import { ACTIONS, type ActionKey } from "../pricing";
import { rowEntityName, runReasonSuffix } from "../credits";
import { CHAINS, tierFor, type ChainStep } from "./chains";
import type {
  AccountState,
  AdapterOutcome,
  KeyResolver,
  RouterActionKey,
  RouterStore,
  RoutedJobInfo,
  RoutedRow,
  VendorAdapter,
} from "./types";
import { envKeyResolver } from "./types";

// The router engine (spec §E/§F). Per action, per row: cache → chain of
// account-level steps, cascading PER ROW and only on a miss. A step
// names a vendor + pool and expands to that vendor's accounts; accounts
// are tried in order (account-to-account fallback inside the vendor)
// before the next vendor. Every attempt, skip and fallback is written
// to the routing log through the store. End of chain = row "not
// found", customer charged 0 for that row. Free samples draw ONLY from
// free pools.
//
// SPEED (hard requirement): rows run through a concurrency pool —
// vendor calls happen in parallel across rows; only the bookkeeping
// (balances, reservations, charges, log) is serialized through a
// mutation lock, so shared state stays exact without serializing the
// network work. Every run measures its wall-clock and rows/sec.

export interface EngineOptions {
  adapters: Record<string, VendorAdapter>;
  store: RouterStore;
  // The chain to run (AUD-249 amendment): the worker passes the
  // claim's chain (read from the ActionChain table by the platform);
  // in-process callers may omit it and get the chains.ts seed.
  chain?: ChainStep[];
  keyResolver?: KeyResolver;
  concurrency?: number; // parallel rows (default 8)
  timeoutMs?: number;
  lowConfidenceThreshold?: number;
  backoffBaseMs?: number;
  staleMs?: number; // balance older than this is "stale" (default 24h)
  largeJobRows?: number; // stale balances are not trusted at/above this size
  sleep?: (ms: number) => Promise<void>;
  now?: () => number; // ms clock for timing
  // LAND-52 (AUD-387): simulated (demo) adapter outcomes may only
  // serve SAMPLE jobs. A non-sample job that receives one — possible
  // only when an engine is built with test doubles outside the
  // harness (e.g. a worker started with ROUTER_TEST_DOUBLES=1) —
  // treats the adapter as not configured: the outcome is skipped with
  // a logged reason, never delivered, never charged, never cached.
  // The harness opts in explicitly; production callers never do.
  allowDemoResults?: boolean;
}

export interface JobRunResult {
  found: number;
  total: number;
  waitingExternal: boolean; // only the offline keyless route could serve it
  durationMs: number;
  rowsPerSec: number;
  totalCostUsd: number;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isGarbage(action: RouterActionKey, outcome: AdapterOutcome): boolean {
  const p = (outcome.payload ?? {}) as Record<string, any>;
  if (p.broken === true) return true;
  switch (action) {
    case "find_email":
      return !(outcome.value && EMAIL_RE.test(outcome.value));
    case "verify_email":
      return !("result" in p || "resultcode" in p);
    case "enrich_company":
      return !(p.domain || p.company || p.company_number || p.company_name);
    case "enrich_person":
      return !(p.fullName || p.name || p.title || p.company);
    case "find_company":
      return !((Array.isArray(p.items) && p.items.length > 0) || p.company);
    case "find_people":
      return !(p.person || (Array.isArray(p.items) && p.items.length > 0));
    default:
      return Object.keys(p).length === 0;
  }
}

function resultStatusFor(action: RouterActionKey, outcome: AdapterOutcome): string {
  if (action === "verify_email") {
    const r = (outcome.payload as any)?.result;
    return r === "invalid" ? "invalid" : "verified";
  }
  if (action === "enrich_person" || action === "enrich_company" || action === "find_company" || action === "find_people") return "done";
  return "found";
}

// Minimal async mutex: serializes bookkeeping writes while network
// calls run in parallel outside it.
class Mutex {
  private tail: Promise<void> = Promise.resolve();
  async run<T>(fn: () => Promise<T>): Promise<T> {
    let release!: () => void;
    const next = new Promise<void>((r) => (release = r));
    const prev = this.tail;
    this.tail = next;
    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  }
}

export async function runRoutedJob(
  job: RoutedJobInfo,
  rows: RoutedRow[],
  opts: EngineOptions,
): Promise<JobRunResult> {
  const startedAt = (opts.now ?? Date.now)();
  const { store } = opts;
  const adapters = opts.adapters;
  const keyResolver = opts.keyResolver ?? envKeyResolver;
  const concurrency = Math.max(1, opts.concurrency ?? 8);
  const timeoutMs = opts.timeoutMs ?? 15000;
  const lowConf = opts.lowConfidenceThreshold ?? 0.5;
  const backoffBase = opts.backoffBaseMs ?? 250;
  const staleMs = opts.staleMs ?? 24 * 60 * 60 * 1000;
  const largeJobRows = opts.largeJobRows ?? 50;
  const sleep = opts.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const clock = opts.now ?? Date.now;

  const action = job.actionKey;
  // Samples and internal platform jobs never charge the customer.
  // Only samples are restricted to free pools; an internal job routes
  // like a normal job and the vendor cost stays with the platform.
  const freeForCustomer = job.isSample || job.isInternal === true;
  const chain = opts.chain ?? CHAINS[action];
  if (!chain || chain.length === 0) {
    throw new Error(`action_not_sellable: ${action} has no routing chain`);
  }
  const def = ACTIONS[action as ActionKey];

  const lock = new Mutex();
  const write = <T,>(fn: () => Promise<T>): Promise<T> => lock.run(fn);

  // Reservations this job holds, keyed accountId|pool (mutated only
  // inside the lock). A bucket can hold several reservations (the
  // first touch sizes one from that row's remaining count; a later
  // row tops up when cover runs short but the pool still has
  // unreserved funds). inFlight tracks gate-passed calls that have
  // not returned yet, so concurrent rows of this job cannot spend
  // the same reserved credit twice.
  const reservations = new Map<string, { entries: Array<{ id: string; amount: number; consumed: number }>; inFlight: number }>();
  let found = 0;
  let totalCostUsd = 0;
  let anyDefinitiveAnswer = false;
  let offlineWasLastResort = false;

  async function attemptAdapter(adapter: VendorAdapter, input: RoutedRow["input"], key: string | undefined): Promise<AdapterOutcome> {
    try {
      return await Promise.race([
        adapter.run(action, input, key),
        new Promise<AdapterOutcome>((_, reject) =>
          setTimeout(() => reject(Object.assign(new Error("timeout"), { name: "AbortError" })), timeoutMs),
        ),
      ]);
    } catch (e: any) {
      return { kind: "error", errorKind: e?.name === "AbortError" ? "timeout" : "error", payload: { error: "adapter_exception" }, chargedNative: 0 };
    }
  }

  // Atomic check-and-charge against the customer's one credit balance.
  async function tryCharge(row: RoutedRow, price: number, reason: string): Promise<boolean> {
    if (price <= 0) return true;
    return write(async () => {
      const bal = await store.customerBalance(job.workspaceId);
      if (bal < price) return false;
      try {
        await store.chargeCustomer(job, row, price, reason);
        return true;
      } catch {
        return false;
      }
    });
  }

  async function processRow(row: RoutedRow, rowIdx: number): Promise<void> {
    const rowsRemaining = rows.length - rowIdx;
    let reachedReason = "";
    let rowCostUsd = 0;
    let delivered = false;
    let rowDefinitive = false;

    // SP-20(a): the charge reason names the table + the row's entity,
    // appended after the existing "<label> - row N" text (see
    // lib/credits.ts runReasonSuffix) so Usage's labelOf() grouping
    // keeps working and old rows render unchanged.
    const chargeReason = (cached: boolean) =>
      `${def.label}${cached ? " (cache)" : ""} - row ${row.position + 1}${runReasonSuffix(job.tableName, rowEntityName(action, row.input as unknown as Record<string, any>))}`;

    const log = (
      step: number,
      vendor: string,
      account: AccountState | null,
      tier: number,
      outcome: "hit" | "miss" | "error" | "skipped" | "not_found",
      fallbackReason: string,
      costNative: number,
    ) => write(() => store.logStep(job.id, action, {
      rowKey: row.rowKey, step, vendor,
      accountId: account?.id ?? null, accountKey: account?.accountKey ?? null,
      tier, outcome, fallbackReason, costNative,
    }));

    // ---- Step 0: prior-result cache ----
    const cached = await store.getCache(job.workspaceId, action, row.input);
    // LAND-52 (AUD-387): a cached SIMULATED result (written by the
    // retired in-process runner's demo fallbacks) is not a real
    // answer. On a non-sample job it is never served, never charged
    // and never presented as real — the row falls through to the
    // chain, whose fresh result replaces the entry. Sample jobs keep
    // the sample behaviour (served free, flagged demo).
    const demoBlockedCache = !!cached && cached.demo === true && !job.isSample && opts.allowDemoResults !== true;
    if (cached && demoBlockedCache) {
      await log(0, "Cache", null, 0, "skipped", "demo_cache_blocked", 0);
      reachedReason = "demo_cache_blocked";
    }
    if (cached && !demoBlockedCache) {
      const cachedStatus = cached.status ?? "found";
      // LAND-38's rule holds on the routed path too: an invalid
      // verify is never charged, cache or fresh.
      const price = freeForCustomer ? 0 : (action === "verify_email" && cachedStatus === "invalid" ? 0 : (def.cachedCredits ?? def.credits));
      if (await tryCharge(row, price, chargeReason(true))) {
        await log(0, "Cache", null, 0, "hit", "", 0);
        await write(() => store.saveRowResult(job.id, row, {
          status: "cached",
          result: { status: cachedStatus, value: cached.value, payload: cached.payload, supplier: cached.supplier, demo: !!cached.demo, costUsd: 0, cached: true },
          vendorUsed: null,
          customerCharge: price,
        }));
        found++;
        delivered = true;
      }
    }

    // ---- Chain steps ----
    for (let stepIdx = 0; stepIdx < chain.length && !delivered; stepIdx++) {
      const step: ChainStep = chain[stepIdx];
      const stepNo = stepIdx + 1;
      const adapter = adapters[step.vendor];

      if (step.asyncOnly) {
        // Keyless source (Mac 2): last adapter, async only. The
        // placeholder reports offline; the skip is logged so the full
        // chain is visible in Admin.
        if (adapter) {
          const out = await attemptAdapter(adapter, row.input, undefined);
          if (out.kind === "hit") {
            const price = freeForCustomer ? 0 : def.credits;
            if (await tryCharge(row, price, chargeReason(false))) {
              await log(stepNo, step.vendor, null, 2, "hit", reachedReason, out.chargedNative);
              await write(() => store.saveRowResult(job.id, row, {
                status: "found",
                result: { status: resultStatusFor(action, out), value: out.value, payload: out.payload, supplier: step.vendor, demo: !!out.demo, costUsd: 0 },
                vendorUsed: null,
                customerCharge: price,
              }));
              found++;
              delivered = true;
            }
            break;
          }
        }
        await log(stepNo, step.vendor, null, 2, "skipped", "offline", 0);
        reachedReason = "offline";
        offlineWasLastResort = true;
        continue;
      }

      if (!adapter) {
        await log(stepNo, step.vendor, null, tierFor(step.vendor, "paid"), "skipped", "not_configured", 0);
        reachedReason = "not_configured";
        continue;
      }
      // §H trial steps: a claimed-only vendor serves sample +
      // internal (trial) traffic only until it is marked confirmed;
      // its results never back a paying customer's row before that.
      if (step.confirmed === false && !job.isSample && job.isInternal !== true) {
        await log(stepNo, step.vendor, null, tierFor(step.vendor, "paid"), "skipped", "unconfirmed_trial_only", 0);
        reachedReason = "unconfirmed_trial_only";
        continue;
      }
      if (job.isSample && step.pool === "paid") {
        await log(stepNo, step.vendor, null, tierFor(step.vendor, "paid"), "skipped", "sample_free_only", 0);
        reachedReason = "sample_free_only";
        continue;
      }

      let accounts = (await store.listAccounts(step.vendor)).filter((a) => a.enabled && a.status !== "disabled");
      if (step.accountKey) accounts = accounts.filter((a) => a.accountKey === step.accountKey);
      if (accounts.length === 0) {
        await log(stepNo, step.vendor, null, tierFor(step.vendor, "paid"), "skipped", "not_configured", 0);
        reachedReason = "not_configured";
        continue;
      }
      if (step.roundRobin && accounts.length > 1) {
        const cursor = await store.getRotationCursor(`router-rr:${action}:${step.vendor}:${step.pool}`);
        const rot = ((cursor % accounts.length) + accounts.length) % accounts.length;
        accounts = [...accounts.slice(rot), ...accounts.slice(0, rot)];
      }

      for (const account of accounts) {
        if (delivered) break;
        // AUD-249a health gates: the worker's sync is the authority.
        // An account whose last sync failed is skipped entirely; an
        // account failing ONE action is skipped for that action only
        // (9Router per-model locks). Health "" (never reported) does
        // NOT skip — unknown is not bad; the job's own outcome still
        // disables a rejected key via disableAccount below.
        if (account.healthState === "unhealthy") {
          await log(stepNo, step.vendor, account, tierFor(step.vendor, "paid"), "skipped", "account_unhealthy", 0);
          reachedReason = "account_unhealthy";
          continue;
        }
        const actionProblem = account.actionHealth?.[action];
        if (actionProblem) {
          await log(stepNo, step.vendor, account, tierFor(step.vendor, "paid"), "skipped", "action_unhealthy", 0);
          reachedReason = "action_unhealthy";
          continue;
        }
        if (!adapter.supports(action)) {
          await log(stepNo, step.vendor, account, tierFor(step.vendor, "paid"), "skipped", "unsupported_shape", 0);
          reachedReason = "unsupported_shape";
          continue;
        }
        const key = keyResolver(account);
        if (adapter.requiresKey && !key) {
          await log(stepNo, step.vendor, account, tierFor(step.vendor, "paid"), "skipped", "not_configured", 0);
          reachedReason = "not_configured";
          continue;
        }
        const priceUsd = await store.priceUsd(step.vendor, action);
        if (priceUsd == null) {
          await log(stepNo, step.vendor, account, tierFor(step.vendor, "paid"), "skipped", "no_tracked_price", 0);
          reachedReason = "no_tracked_price";
          continue;
        }
        const unitCostNative = priceUsd === 0 ? 0 : account.nativeToUsd ? priceUsd / account.nativeToUsd : null;
        if (unitCostNative == null) {
          await log(stepNo, step.vendor, account, tierFor(step.vendor, "paid"), "skipped", "no_tracked_price", 0);
          reachedReason = "no_tracked_price";
          continue;
        }

        const pools: Array<"free" | "paid"> =
          step.pool === "any" ? (job.isSample ? ["free"] : ["free", "paid"]) : [step.pool];

        for (const pool of pools) {
          if (delivered) break;
          const tier = tierFor(step.vendor, pool);
          let earmarked = false;

          if (unitCostNative > 0) {
            // Balance / staleness / availability / reservation — one
            // locked section so parallel rows cannot oversubscribe a
            // pool or double-spend a balance.
            const gate: { ok: true } | { ok: false; reason: string } = await write(async (): Promise<{ ok: true } | { ok: false; reason: string }> => {
              const fresh = (await store.listAccounts(step.vendor)).find((a) => a.id === account.id) ?? account;
              const balance = pool === "free" ? fresh.freeBalanceNative : fresh.balanceNative;
              if (balance == null) return { ok: false, reason: "balance_untracked" };
              const stale = !fresh.lastSyncedAt || clock() - fresh.lastSyncedAt.getTime() > staleMs;
              if (stale) {
                if (rows.length >= largeJobRows) return { ok: false, reason: "stale_balance" };
                await store.markAccountStale(account.id);
              }
              const heldTotal = await store.heldNative(account.id, pool);
              const bucket = reservations.get(`${account.id}|${pool}`);
              const ownRemaining = bucket
                ? bucket.entries.reduce((s, e) => s + Math.max(0, e.amount - e.consumed), 0)
                : 0;
              const othersHeld = heldTotal - ownRemaining;
              const cover = ownRemaining - (bucket?.inFlight ?? 0);
              if (cover >= unitCostNative) {
                // Existing cover funds this call — earmark it so a
                // parallel row cannot spend the same credit.
                bucket!.inFlight += unitCostNative;
                earmarked = true;
                return { ok: true };
              }
              // Top up: reserve more, capped at what the pool can
              // actually fund — the balance minus other jobs' holds
              // minus this job's own outstanding reservations (that
              // cover is already promised; counting it again would
              // oversubscribe the pool).
              const unreserved = balance - othersHeld - ownRemaining;
              if (unreserved + cover < unitCostNative) return { ok: false, reason: "insufficient_balance" };
              const amount = Math.min(unitCostNative * Math.max(1, rowsRemaining), unreserved);
              const id = await store.reserve(job.id, account, action, pool, amount);
              const target = bucket ?? { entries: [], inFlight: 0 };
              target.entries.push({ id, amount, consumed: 0 });
              target.inFlight += unitCostNative;
              reservations.set(`${account.id}|${pool}`, target);
              earmarked = true;
              return { ok: true };
            });
            if (!gate.ok) {
              await log(stepNo, step.vendor, account, tier, "skipped", gate.reason, 0);
              reachedReason = gate.reason;
              continue;
            }
          }

          const outcome = await attemptAdapter(adapter, row.input, key);
          rowDefinitive = true;

          // LAND-52 (AUD-387) demo guard: a simulated outcome on a
          // non-sample job is treated as NOT CONFIGURED — skipped
          // with a logged reason, never delivered, never charged,
          // never cached, and the vendor's (simulated) native charge
          // is never booked. The earmark is released unconsumed so a
          // later row's cover math stays exact. Sample jobs and the
          // harness (allowDemoResults) keep the doubles' behaviour.
          if (outcome.demo === true && !job.isSample && opts.allowDemoResults !== true) {
            if (earmarked) {
              await write(async () => {
                const bucket = reservations.get(`${account.id}|${pool}`);
                if (bucket) bucket.inFlight = Math.max(0, bucket.inFlight - unitCostNative);
              });
            }
            await log(stepNo, step.vendor, account, tier, "skipped", "demo_result_blocked", 0);
            reachedReason = "demo_result_blocked";
            break;
          }

          if (earmarked || outcome.chargedNative > 0) {
            await write(async () => {
              const bucket = reservations.get(`${account.id}|${pool}`);
              if (bucket && earmarked) {
                bucket.inFlight = Math.max(0, bucket.inFlight - unitCostNative);
              }
              if (outcome.chargedNative > 0) {
                await store.decrementBalance(account.id, pool, outcome.chargedNative);
                if (bucket) {
                  const entry = bucket.entries.find((e) => e.amount - e.consumed > 0) ?? bucket.entries[bucket.entries.length - 1];
                  if (entry) {
                    entry.consumed += outcome.chargedNative;
                    await store.consumeReservation(entry.id, outcome.chargedNative);
                  }
                }
              }
            });
            if (outcome.chargedNative > 0 && account.nativeToUsd) rowCostUsd += outcome.chargedNative * account.nativeToUsd;
          }

          if (outcome.kind === "hit") {
            if (isGarbage(action, outcome)) {
              await write(() => store.recordBadResult(account.id));
              await log(stepNo, step.vendor, account, tier, "miss", "garbage_result", outcome.chargedNative);
              reachedReason = "garbage_result";
              continue;
            }
            if (outcome.confidence != null && outcome.confidence < lowConf) {
              await log(stepNo, step.vendor, account, tier, "miss", "low_confidence", outcome.chargedNative);
              reachedReason = "low_confidence";
              continue;
            }
            // LAND-52: the owner's LAND-38 rule holds on the routed
            // path — an invalid verify result is NEVER charged to the
            // customer (the vendor's per-call cost stays ours, booked
            // above exactly as before).
            const price = freeForCustomer ? 0 : (action === "verify_email" && resultStatusFor(action, outcome) === "invalid" ? 0 : def.credits);
            if (!(await tryCharge(row, price, chargeReason(false)))) {
              reachedReason = "insufficient_balance";
              continue;
            }
            await log(stepNo, step.vendor, account, tier, "hit", reachedReason, outcome.chargedNative);
            if (action === "find_email" || action === "enrich_person" || action === "enrich_company" || action === "verify_email") {
              await write(() => store.putCache(job.workspaceId, action, row.input, {
                status: resultStatusFor(action, outcome),
                value: outcome.value,
                payload: outcome.payload,
                supplier: step.vendor,
                demo: !!outcome.demo,
                costUsd: rowCostUsd,
              }, step.vendor, rowCostUsd));
            }
            await write(() => store.saveRowResult(job.id, row, {
              status: "found",
              result: { status: resultStatusFor(action, outcome), value: outcome.value, payload: outcome.payload, supplier: step.vendor, demo: !!outcome.demo, costUsd: rowCostUsd },
              vendorUsed: account.accountKey,
              customerCharge: price,
            }));
            if (step.roundRobin) {
              const all = await store.listAccounts(step.vendor);
              const idx = all.findIndex((a) => a.id === account.id);
              if (idx >= 0) await write(() => store.setRotationCursor(`router-rr:${action}:${step.vendor}:${step.pool}`, idx + 1));
            }
            found++;
            delivered = true;
            break;
          }

          if (outcome.kind === "miss") {
            await log(stepNo, step.vendor, account, tier, "miss", "empty", outcome.chargedNative);
            reachedReason = "empty";
            continue;
          }

          const reason =
            outcome.errorKind === "timeout" ? "timeout"
            : outcome.errorKind === "rate_limited" ? "rate_limited"
            : outcome.errorKind === "key_invalid" ? "key_invalid"
            : outcome.errorKind === "insufficient_balance" ? "insufficient_balance"
            : outcome.errorKind === "offline" ? "offline"
            : outcome.errorKind === "unsupported" ? "unsupported_shape"
            : "error";
          if (outcome.errorKind === "key_invalid") {
            await write(() => store.disableAccount(account.id, "API key rejected by vendor (401/403)"));
          }
          await log(stepNo, step.vendor, account, tier, outcome.errorKind === "unsupported" ? "skipped" : "error", reason, outcome.chargedNative);
          reachedReason = reason;
          if (outcome.errorKind === "rate_limited") {
            await sleep(Math.min(backoffBase * (stepNo + 1), 2000));
          }
        }
      }
    }

    if (!delivered) {
      await write(() => store.logStep(job.id, action, {
        rowKey: row.rowKey, step: chain.length + 1, vendor: "-",
        accountId: null, accountKey: null, tier: 0,
        outcome: "not_found", fallbackReason: reachedReason, costNative: 0,
      }));
      await write(() => store.saveRowResult(job.id, row, {
        status: "not_found",
        result: { status: "not_found", payload: {}, supplier: "-", demo: false, costUsd: rowCostUsd },
        vendorUsed: null,
        customerCharge: 0,
      }));
    }
    if (rowDefinitive) anyDefinitiveAnswer = true;
    totalCostUsd += rowCostUsd;
  }

  // Concurrency pool: rows in parallel, cascade per row only on a miss.
  let nextIdx = 0;
  const workers = Array.from({ length: Math.min(concurrency, Math.max(1, rows.length)) }, async () => {
    while (true) {
      const i = nextIdx++;
      if (i >= rows.length) return;
      await processRow(rows[i], i);
    }
  });
  await Promise.all(workers);

  await write(() => store.settleJobReservations(job.id));
  const durationMs = Math.max(0, Math.round(clock() - startedAt));
  const rowsPerSec = durationMs > 0 ? Math.round((rows.length / (durationMs / 1000)) * 100) / 100 : rows.length;
  const waitingExternal = found === 0 && offlineWasLastResort && !anyDefinitiveAnswer;
  return { found, total: rows.length, waitingExternal, durationMs, rowsPerSec, totalCostUsd };
}
