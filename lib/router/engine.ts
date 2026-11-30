import { ACTIONS, type ActionKey } from "../pricing";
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
  keyResolver?: KeyResolver;
  concurrency?: number; // parallel rows (default 8)
  timeoutMs?: number;
  lowConfidenceThreshold?: number;
  backoffBaseMs?: number;
  staleMs?: number; // balance older than this is "stale" (default 24h)
  largeJobRows?: number; // stale balances are not trusted at/above this size
  sleep?: (ms: number) => Promise<void>;
  now?: () => number; // ms clock for timing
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
  const chain = CHAINS[action];
  if (!chain || chain.length === 0) {
    throw new Error(`action_not_sellable: ${action} has no routing chain`);
  }
  const def = ACTIONS[action as ActionKey];

  const lock = new Mutex();
  const write = <T,>(fn: () => Promise<T>): Promise<T> => lock.run(fn);

  // Reservations this job holds, keyed accountId|pool (mutated only
  // inside the lock).
  const reservations = new Map<string, { id: string; amount: number; consumed: number }>();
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
    if (cached) {
      const price = job.isSample ? 0 : (def.cachedCredits ?? def.credits);
      if (await tryCharge(row, price, `${def.label} (cache) - row ${row.position + 1}`)) {
        await log(0, "Cache", null, 0, "hit", "", 0);
        await write(() => store.saveRowResult(job.id, row, {
          status: "cached",
          result: { status: "found", value: cached.value, payload: cached.payload, supplier: cached.supplier, demo: false, costUsd: 0, cached: true },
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
            const price = job.isSample ? 0 : def.credits;
            if (await tryCharge(row, price, `${def.label} - row ${row.position + 1}`)) {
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
              const own = reservations.get(`${account.id}|${pool}`);
              const ownRemaining = own ? Math.max(0, own.amount - own.consumed) : 0;
              const available = balance - (heldTotal - ownRemaining);
              if (available < unitCostNative) return { ok: false, reason: "insufficient_balance" };
              if (!own && rowsRemaining > 0) {
                const amount = unitCostNative * rowsRemaining;
                const id = await store.reserve(job.id, account, action, pool, amount);
                reservations.set(`${account.id}|${pool}`, { id, amount, consumed: 0 });
              }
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

          if (outcome.chargedNative > 0) {
            await write(async () => {
              await store.decrementBalance(account.id, pool, outcome.chargedNative);
              const reservation = reservations.get(`${account.id}|${pool}`);
              if (reservation) {
                reservation.consumed += outcome.chargedNative;
                await store.consumeReservation(reservation.id, outcome.chargedNative);
              }
            });
            if (account.nativeToUsd) rowCostUsd += outcome.chargedNative * account.nativeToUsd;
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
            const price = job.isSample ? 0 : def.credits;
            if (!(await tryCharge(row, price, `${def.label} - row ${row.position + 1}`))) {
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
