import { prisma } from "@/lib/prisma";
import { applyCredits, getBalance, rowEntityName, runReasonSuffix } from "@/lib/credits";
import { ACTIONS, type ActionKey } from "@/lib/pricing";
import {
  DemoAdapter,
  adapterFor,
  findEmailWaterfallOrdered,
  type PersonIdentity,
  type SupplierResult,
} from "@/lib/suppliers";
import { createJob, finishJob, getWaterfall } from "@/lib/vendors";
import { lookupCacheKey, findFirstEmail } from "@/lib/lookup-cache-key";
import { parseHttpApiConfig, runHttpApiCell } from "@/lib/http-api";
import { splitPersonName } from "@/lib/names";
import { writeBackRunResult } from "@/lib/store";
import type { DataTable, TableColumn, TableRow } from "@prisma/client";

// LAND-32: the per-cell run engine, extracted from POST
// /api/tables/[id]/run so the manual route and the Auto-run helper
// (lib/auto-run.ts) execute the IDENTICAL path — cache → waterfall →
// ledger → row update — and an automatic run can never charge
// differently from a manual one. The route maps the outcome onto its
// historical response shapes; nothing about the charging, the cache
// rules or the job lifecycle changed in the extraction.
//
// `autoRun: true` marks the run's traces as automatic: the Job payload
// carries via: "auto-run" (History can name it) and the ledger reason
// gains a trailing " · Auto-run" — appended AFTER the SP-20 suffix, so
// Usage's label grouping (split on " - ") is untouched and the amounts
// are the manual amounts to the cent.
export type CellRunOutcome =
  | {
      ok: true;
      result: SupplierResult & { cached?: boolean; sandbox?: boolean };
      charged: number;
      balance: number;
      jobId: string | null;
      errorNote?: string;
    }
  | { ok: false; status: number; error: string; balance?: number };

// LAND-38: the statuses a customer pays for. "invalid" is NOT here —
// the owner's decided rule (2 Dec 2026) is that an invalid result is
// never charged (same family as not-found = 0). Before this train the
// fresh path below counted "invalid" as billable and charged 0.1 for a
// verify that came back invalid.
export function isBillableStatus(status: string | undefined): boolean {
  return status === "found" || status === "verified" || status === "done";
}

export async function executeCellRun(args: {
  wsId: string;
  table: DataTable;
  column: TableColumn;
  row: TableRow;
  sandbox?: boolean;
  autoRun?: boolean;
  // LAND-38: a force run (the column menu's "Force run all rows")
  // re-runs the cell FRESH — it skips the LookupCache read and is
  // charged the fresh per-row price on a billable outcome. The fresh
  // result still replaces the cache entry, so a later normal run sees
  // the new value. Sandbox already bypasses the cache on its own.
  force?: boolean;
}): Promise<CellRunOutcome> {
  const { wsId, table, column, row } = args;
  const tableId = table.id;
  const columnId = column.id;
  const isSandbox = args.sandbox === true;
  const isForce = args.force === true;
  const autoMark = args.autoRun ? " · Auto-run" : "";

  const def = ACTIONS[column.actionKey as ActionKey];
  // AUD-271: Write with AI columns never run through this per-row
  // path — they run as RouterJobs through the platform's AI runner.
  if (column.actionKey === "ai_write") {
    return {
      ok: false,
      status: 400,
      error: "Write with AI columns run from the column's Run button — they are written in the background, not row by row here.",
    };
  }
  // LAND-52 (AUD-387): data actions no longer execute in-process.
  // This runner's supplier layer falls back to simulated results
  // whenever the platform holds no vendor key (Cloud Run holds
  // none), and it charged full price for them. Data actions now run
  // ONLY as RouterJobs, executed by the worker against the real
  // vendor accounts. Sandbox runs keep the sample path below (free,
  // cache-bypassed, stamped sandbox) exactly as before; http_api
  // keeps its own platform-side path.
  if (
    !isSandbox &&
    (column.actionKey === "find_email" ||
      column.actionKey === "verify_email" ||
      column.actionKey === "enrich_person" ||
      column.actionKey === "enrich_company")
  ) {
    return {
      ok: false,
      status: 400,
      error: "This action runs in the background now — press the column's Run button and the results land in the table when the run completes. Nothing was charged.",
    };
  }
  const data = JSON.parse(row.data) as Record<string, any>;
  // LAND-45: an HTTP API column runs on its own path — no waterfall
  // (the endpoint is the user's own), no LookupCache (the answer
  // depends on the column's config and the live endpoint, neither of
  // which the cache's identity keys cover; at price 0 the cache has
  // no price role either), and no charge in any outcome: the action
  // is free (lib/pricing.ts). Keep-existing / first-N / force all
  // compose unchanged — the callers scope cells by their stored
  // state (cellNeedsRun), and every run here is a fresh call.
  if (column.actionKey === "http_api") {
    const jobId = await createJob({
      workspaceId: wsId,
      type: column.actionKey,
      payload: { tableId, columnId, rowId: row.id, sandbox: isSandbox, ...(args.autoRun ? { via: "auto-run" } : {}), ...(isForce ? { force: true } : {}) },
    });
    await prisma.job.update({ where: { id: jobId }, data: { status: "running" } });
    let result: SupplierResult;
    try {
      result = await runHttpApiCell(parseHttpApiConfig(column.config), data, { sandbox: isSandbox });
    } catch (err) {
      // runHttpApiCell is built never to throw; this is the AUD-281
      // belt — a surprise failure still lands as a readable cell.
      console.error("run-cell: http api call failed", err);
      result = {
        status: "failed",
        value: "Request failed",
        payload: { error: "The request failed unexpectedly — nothing was charged. Please try again." },
        supplier: "HTTP API",
        demo: false,
        costUsd: 0,
      };
    }
    if (isSandbox && !result.sandbox) result = { ...result, sandbox: true };
    if (result.status === "done") {
      await finishJob(jobId, { status: "done", vendor: result.supplier, costUsd: 0 });
    } else {
      await finishJob(jobId, {
        status: "failed",
        vendor: result.supplier,
        costUsd: 0,
        error:
          typeof result.payload?.error === "string"
            ? result.payload.error
            : typeof result.payload?.note === "string"
              ? result.payload.note
              : result.status,
      });
    }
    // LAND-49: stamp the (zero) charge on the stored copy — uniform
    // with the charged paths below (see lib/report-shared.ts).
    const stamped = { ...result, chargedCredits: 0 };
    data[`col_${columnId}`] = stamped;
    await prisma.tableRow.update({ where: { id: row.id }, data: { data: JSON.stringify(data) } });
    const balance = await getBalance(wsId);
    return { ok: true, result: stamped, charged: 0, balance, jobId };
  }
  // AUD-221: split the name with post-nominals stripped first (see the
  // route's history) — the cache key is built by the shared helper
  // (AUD-255) so the preview endpoint quotes exactly what a run charges.
  const split = splitPersonName(data.person || data.name || "");
  const identity: PersonIdentity = {
    fullName: split.fullName,
    firstName: split.firstName,
    lastName: split.lastName,
    domain: data.domain,
    company: data.company,
    linkedinUrl: data.linkedin,
  };
  // For verify_email the cache MUST be keyed on the email being verified.
  const emailToVerify =
    column.actionKey === "verify_email" ? (data.email || findFirstEmail(data)) : undefined;
  const cacheKey = lookupCacheKey(column.actionKey, data, row.id);

  // 1) Cache first - cached rows are charged the cached price and tagged CACHE.
  // Sandbox runs bypass the cache entirely (fresh result, no charge, no write).
  // LAND-38: force runs bypass the cache READ too (fresh result, fresh price).
  const cached = isSandbox || isForce ? null : await prisma.lookupCache.findUnique({
    where: { workspaceId_cacheKey: { workspaceId: wsId, cacheKey } },
  });
  if (cached) {
    const payload = JSON.parse(cached.payload) as SupplierResult;
    // LAND-38: a cached payload whose status is not billable (a legacy
    // "invalid" entry written before invalid stopped being cached)
    // resolves for free — invalid is never charged, cache or not.
    const price = isBillableStatus(payload.status) ? (def.cachedCredits ?? def.credits) : 0;
    const balance = await getBalance(wsId);
    if (price > 0 && balance < price) return { ok: false, status: 402, error: "insufficient_credits", balance };
    const newBalance = await prisma.$transaction(async (tx) => {
      let b = balance;
      if (price > 0) {
        b = await applyCredits(tx, wsId, -price, `${def.label} (cache) - row ${row.position + 1}${runReasonSuffix(table.name, rowEntityName(column.actionKey, data))}${autoMark}`);
      }
      // LAND-49: stamp what this result cost on the stored copy, so a
      // later Report refunds the exact charge (lib/report-shared.ts).
      data[`col_${columnId}`] = { ...payload, cached: true, chargedCredits: price };
      await tx.tableRow.update({ where: { id: row.id }, data: { data: JSON.stringify(data) } });
      return b;
    });
    // AUD-287 Slice 3: a linked row's cached result writes back into
    // its store record too — the store stays the richest copy.
    await writeBackRunResult(wsId, data, column.actionKey, { ...payload, cached: true });
    return { ok: true, result: { ...payload, cached: true, chargedCredits: price }, charged: price, balance: newBalance, jobId: null };
  }

  // 2) Enqueue a Job, then process it in-process (v1 worker). The same Job
  // queue can later be picked up by external agents.
  const jobId = await createJob({
    workspaceId: wsId,
    type: column.actionKey,
    payload: { tableId, columnId, rowId: row.id, sandbox: isSandbox, ...(args.autoRun ? { via: "auto-run" } : {}), ...(isForce ? { force: true } : {}) },
  });
  await prisma.job.update({ where: { id: jobId }, data: { status: "running" } });
  let result: SupplierResult;
  // AUD-281: the vendor call must never escape as an uncaught 500 — that
  // left the job orphaned in "running", the cell stuck on "Not run" and
  // the user with no error. A vendor failure now fails the job with the
  // error and returns a plain 500 at 0 charge.
  try {
    const order = await getWaterfall(column.actionKey);
    // No vendor available (AUD-093): every vendor for this action is disabled
    // in Admin (or the waterfall is empty). The run is refused at 0 charge -
    // and the job must SAY so.
    if (order.length === 0) {
      await finishJob(jobId, { status: "failed", error: "No vendor available" });
      result = { status: "not_found", payload: {}, supplier: "-", demo: false, costUsd: 0 };
      data[`col_${columnId}`] = { ...result, chargedCredits: 0 };
      await prisma.tableRow.update({ where: { id: row.id }, data: { data: JSON.stringify(data) } });
      const balance = await getBalance(wsId);
      return { ok: true, result, charged: 0, balance, jobId, errorNote: "no_vendor_available" };
    }
    switch (column.actionKey) {
      case "find_email":
        result = await findEmailWaterfallOrdered(order, identity);
        break;
      case "verify_email": {
        const email = emailToVerify;
        if (!email) {
          result = { status: "not_found", payload: {}, supplier: "-", demo: false, costUsd: 0 };
          break;
        }
        result = await adapterFor(order[0] ?? "MillionVerifier").verifyEmail(email);
        break;
      }
      case "enrich_person":
        result = await adapterFor(order[0] ?? "People Data Labs").enrichPerson(identity);
        break;
      case "enrich_company":
        result = await adapterFor(order[0] ?? "People Data Labs").enrichCompany(data.domain || data.company || "");
        break;
      default:
        result = await DemoAdapter.enrichPerson(identity);
    }
  } catch (err) {
    console.error("run-cell: vendor call failed", err);
    await finishJob(jobId, { status: "failed", error: err instanceof Error ? err.message : "vendor call failed" });
    return {
      ok: false,
      status: 500,
      error: "The run failed before any vendor answered — nothing was charged. Please try again.",
    };
  }
  // Truthful lifecycle (AUD-093): a run that produced no result is a
  // failed job with an error, never a silent "done".
  if (result.status === "not_found") {
    await finishJob(jobId, {
      status: "failed",
      vendor: result.supplier,
      costUsd: result.costUsd,
      error: "No results",
    });
  } else {
    await finishJob(jobId, {
      status: "done",
      vendor: result.supplier,
      costUsd: result.costUsd,
    });
  }

  // Charge only on a billable outcome (Clay rule: no charge when an
  // enrichment returns no result). Sandbox runs are never charged.
  // LAND-38: "invalid" is no longer billable — a verify that comes back
  // invalid costs the customer nothing (owner rule, 2 Dec 2026), and
  // because the cache upsert below is gated on `billable`, invalid
  // results are never written into the chargeable cache either.
  const billable = isBillableStatus(result.status);
  const price = isSandbox ? 0 : billable ? def.credits : 0;
  if (isSandbox) result = { ...result, sandbox: true };
  const balance = await getBalance(wsId);
  if (price > 0 && balance < price) {
    return { ok: false, status: 402, error: "insufficient_credits", balance };
  }

  // LAND-49: the stored copy carries what this result cost, so a later
  // Report refunds the exact charge (lib/report-shared.ts). The cache
  // upsert and the store write-back keep the raw result — the stamp is
  // per-cell billing state, not part of the shared answer.
  const stampedResult = { ...result, chargedCredits: price };
  const newBalance = await prisma.$transaction(async (tx) => {
    let b = balance;
    if (price > 0) {
      b = await applyCredits(tx, wsId, -price, `${def.label} - row ${row.position + 1}${runReasonSuffix(table.name, rowEntityName(column.actionKey, data))}${autoMark}`);
    }
    data[`col_${columnId}`] = stampedResult;
    await tx.tableRow.update({ where: { id: row.id }, data: { data: JSON.stringify(data) } });
    if (billable && !isSandbox) {
      await tx.lookupCache.upsert({
        where: { workspaceId_cacheKey: { workspaceId: wsId, cacheKey } },
        create: {
          workspaceId: wsId,
          cacheKey,
          payload: JSON.stringify(result),
          supplier: result.supplier,
          costUsd: result.costUsd,
        },
        update: { payload: JSON.stringify(result), supplier: result.supplier, costUsd: result.costUsd },
      });
    }
    if (isForce && !billable && !isSandbox) {
      // LAND-38: a force run whose fresh answer is not billable (not
      // found / invalid) must not leave the OLD cached result behind —
      // the cell now shows the fresh answer, so a stale cache entry
      // would contradict it on the next normal run. Drop the entry.
      await tx.lookupCache.deleteMany({ where: { workspaceId: wsId, cacheKey } });
    }
    return b;
  });

  // AUD-287 Slice 3: a linked row's result writes back into its store
  // record — the store stays the richest copy. Best-effort: the run
  // already charged and wrote the row; a failed write-back never
  // rewinds it. Sandbox runs never write back.
  if (!isSandbox) await writeBackRunResult(wsId, data, column.actionKey, result);

  return { ok: true, result: stampedResult, charged: price, balance: newBalance, jobId };
}
