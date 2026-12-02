import { prisma } from "../prisma";
import { getChainSteps } from "./chain-store";
import type { ChainStep } from "./chains";
import { cacheKeyFor } from "./cache-key";
import { splitPersonName } from "../names";
import { assembleAiContext, aiWriteDigest, extractLeadFields, parseAiWriteConfig } from "../ai-write";
import type { RouterActionKey, RoutedRow, RowInput } from "./types";

// Router job lifecycle on the platform side: creation (from a table
// run), worker claim (oldest first, with heartbeat), completion with a
// coverage summary. The worker-facing HTTP routes live in
// app/api/worker/*; these helpers are the shared implementation.

export async function createRoutedJob(data: {
  workspaceId: string;
  tableId?: string | null;
  columnId?: string | null;
  actionKey: RouterActionKey;
  isSample?: boolean;
  isInternal?: boolean;
  payload?: string | null;
  rows: Array<{ rowKey: string; input: RowInput }>;
}): Promise<string> {
  const job = await prisma.routerJob.create({
    data: {
      workspaceId: data.workspaceId,
      tableId: data.tableId ?? null,
      columnId: data.columnId ?? null,
      actionKey: data.actionKey,
      isSample: data.isSample ?? false,
      isInternal: data.isInternal ?? false,
      payload: data.payload ?? null,
      status: "queued",
      totalRows: data.rows.length,
    },
  });
  for (let i = 0; i < data.rows.length; i++) {
    await prisma.routerJobRow.create({
      data: {
        jobId: job.id,
        rowKey: data.rows[i].rowKey,
        position: i,
        input: JSON.stringify(data.rows[i].input),
        status: "pending",
      },
    });
  }
  return job.id;
}

function findFirstEmail(data: Record<string, any>): string | undefined {
  for (const v of Object.values(data)) {
    if (typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return v;
    if (v && typeof v === "object" && typeof (v as any).value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((v as any).value)) return (v as any).value;
  }
  return undefined;
}

// Build a routed job from a table + action column, mirroring the
// identity extraction of the in-process runner
// (app/api/tables/[id]/run).
export async function createRoutedJobFromTable(data: {
  workspaceId: string;
  tableId: string;
  columnId: string;
  rowIds?: string[];
  isSample?: boolean;
  // LAND-52 (AUD-387): a force run (the column menu's "Force run all
  // rows") re-runs FRESH — the claim withholds the cache snapshot, so
  // the engine's step 0 misses and the chain runs; the fresh result
  // still writes the cache, exactly like the retired in-process
  // runner's force semantics (lib/run-cell.ts LAND-38).
  force?: boolean;
}): Promise<string> {
  const table = await prisma.dataTable.findFirst({ where: { id: data.tableId, workspaceId: data.workspaceId } });
  if (!table) throw new Error("table_not_found");
  const column = await prisma.tableColumn.findFirst({ where: { id: data.columnId, tableId: data.tableId } });
  if (!column) throw new Error("column_not_found");
  const rows = await prisma.tableRow.findMany({
    where: { tableId: data.tableId, ...(data.rowIds ? { id: { in: data.rowIds } } : {}) },
    orderBy: { position: "asc" },
  });

  // AUD-271: Write with AI jobs snapshot the column config + the
  // assembled Knowledge Hub context onto the job, and each row input
  // carries only the lead fields the writing needs plus the cache
  // digest over (brief + context + lead) — AUD-253 discipline.
  if (column.actionKey === "ai_write") {
    const config = parseAiWriteConfig(column.config);
    const workspace = await prisma.workspace.findUnique({ where: { id: data.workspaceId } });
    const context = assembleAiContext(workspace ?? {}, config);
    const inputs = rows.map((row) => {
      const d = JSON.parse(row.data) as Record<string, any>;
      const lead = extractLeadFields(d, column.id);
      const input: RowInput = {
        fullName: lead.fullName || undefined,
        firstName: lead.firstName || undefined,
        lastName: lead.lastName || undefined,
        email: lead.email || undefined,
        domain: lead.domain || undefined,
        company: lead.company || undefined,
        linkedinUrl: lead.linkedinUrl || undefined,
        title: lead.title || undefined,
        fields: lead,
        aiCacheKey: aiWriteDigest(config, context.text, lead),
      };
      return { rowKey: row.id, input };
    });
    return createRoutedJob({
      workspaceId: data.workspaceId,
      tableId: data.tableId,
      columnId: data.columnId,
      actionKey: "ai_write",
      isSample: data.isSample,
      payload: JSON.stringify({ config, contextText: context.text, contextHash: context.hash, usedParts: context.usedParts }),
      rows: inputs,
    });
  }

  const inputs = rows.map((row) => {
    const d = JSON.parse(row.data) as Record<string, any>;
    // AUD-221: post-nominals stripped before the split (see lib/names.ts).
    const split = splitPersonName(d.person || d.name || "");
    const input: RowInput = {
      fullName: split.fullName,
      firstName: split.firstName || undefined,
      lastName: split.lastName || undefined,
      domain: d.domain,
      company: d.company,
      linkedinUrl: d.linkedin,
      email: column.actionKey === "verify_email" ? (d.email || findFirstEmail(d)) : d.email,
      query: d.company || d.person || undefined,
    };
    return { rowKey: row.id, input };
  });
  return createRoutedJob({
    workspaceId: data.workspaceId,
    tableId: data.tableId,
    columnId: data.columnId,
    actionKey: column.actionKey as RouterActionKey,
    isSample: data.isSample,
    payload: data.force ? JSON.stringify({ force: true }) : null,
    rows: inputs,
  });
}

export interface ClaimedJob {
  job: {
    id: string;
    workspaceId: string;
    tableId: string | null;
    tableName: string | null; // SP-20(a): ledger reasons name the table
    columnId: string | null;
    actionKey: RouterActionKey;
    isSample: boolean;
    isInternal: boolean;
  };
  rows: RoutedRow[];
  chain: ChainStep[]; // the stored ActionChain for this job's action (single source of truth — the worker runs THIS order)
  accounts: any[]; // VendorAccount rows for every vendor in the chain (snapshot)
  prices: Array<{ vendor: string; actionKey: string; priceUsd: number }>;
  cache: Record<string, { payload: Record<string, unknown>; value?: string; supplier: string; status?: string; demo?: boolean }>;
  heldByOthers: Record<string, number>; // `${accountId}|${pool}` -> native held by other jobs
  customerBalance: number;
}

// Claim the oldest queued job. The status flip is a conditional update
// so two workers racing get exactly one winner. ai_write jobs are
// never handed out: they run platform-side (AUD-271 — Vertex AI via
// the Cloud Run runtime identity, lib/router/ai-write-runner.ts).
export async function claimNextJob(workerId: string): Promise<ClaimedJob | null> {
  const candidate = await prisma.routerJob.findFirst({ where: { status: "queued", actionKey: { not: "ai_write" } }, orderBy: { createdAt: "asc" } });
  if (!candidate) return null;
  const chain = await getChainSteps(candidate.actionKey as RouterActionKey);
  const chainVendors = [...new Set(chain.map((s) => s.vendor))];
  const now = new Date();
  const flipped = await prisma.routerJob.updateMany({
    where: { id: candidate.id, status: "queued" },
    data: { status: "claimed", workerId, claimedAt: now, heartbeatAt: now },
  });
  if (flipped.count === 0) return null; // lost the race; caller retries

  const [rows, accounts, prices, held, balanceRow, tableRow] = await Promise.all([
    prisma.routerJobRow.findMany({ where: { jobId: candidate.id }, orderBy: { position: "asc" } }),
    prisma.vendorAccount.findMany({ where: { vendor: { in: chainVendors } }, orderBy: [{ priority: "asc" }, { createdAt: "asc" }] }),
    prisma.vendorPrice.findMany({ where: { price: { not: null } }, select: { vendor: true, actionKey: true, price: true, currency: true } }),
    prisma.jobReservation.findMany({ where: { state: "held" } }),
    prisma.creditLedger.findFirst({ where: { workspaceId: candidate.workspaceId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
    // SP-20(a): the table name travels with the claim so the worker's
    // run charges can name the table in the ledger reason.
    candidate.tableId
      ? prisma.dataTable.findUnique({ where: { id: candidate.tableId }, select: { name: true } })
      : Promise.resolve(null),
  ]);

  // Pre-resolve the cache for this job's rows (the worker's MemoryStore
  // serves step 0 from this snapshot; the platform owns the cache).
  // LAND-52: a forced job gets NO snapshot — every row runs fresh.
  // The snapshot carries the stored result's status + demo flag so
  // the engine can refuse simulated entries on non-sample jobs and
  // stamp cached verify results with their real status.
  // LAND-52 (live-leg hardening): a DEMO entry is WITHHELD from the
  // snapshot entirely on non-sample jobs — the platform never hands
  // a simulated answer to any worker, so no worker build (including
  // one that predates the engine guard) can serve or charge it as
  // real. Demo detection: the stored demo flag, or the producing
  // supplier being the platform DemoAdapter ("Demo") in either the
  // payload or the row's supplier column (legacy run-cell entries).
  const forced = (() => {
    try { return (JSON.parse(candidate.payload ?? "{}") as { force?: unknown }).force === true; } catch { return false; }
  })();
  const cache: ClaimedJob["cache"] = {};
  if (!forced) for (const r of rows) {
    const input = JSON.parse(r.input) as RowInput;
    const cacheKey = cacheKeyFor(candidate.actionKey as RouterActionKey, input);
    const hit = await prisma.lookupCache.findUnique({
      where: { workspaceId_cacheKey: { workspaceId: candidate.workspaceId, cacheKey } },
    });
    if (hit) {
      try {
        const parsed = JSON.parse(hit.payload);
        const entryDemo = parsed?.demo === true || parsed?.supplier === "Demo" || hit.supplier === "Demo";
        if (entryDemo && !candidate.isSample) continue;
        cache[cacheKey] = { payload: parsed?.payload ?? parsed, value: parsed?.value, supplier: hit.supplier, status: typeof parsed?.status === "string" ? parsed.status : undefined, demo: entryDemo };
      } catch { /* unreadable cache entry: ignore */ }
    }
  }

  const heldByOthers: Record<string, number> = {};
  for (const h of held) {
    const k = `${h.vendorAccountId}|${h.pool}`;
    heldByOthers[k] = (heldByOthers[k] ?? 0) + Math.max(0, h.amountNative - h.consumedNative);
  }

  return {
    job: {
      id: candidate.id,
      workspaceId: candidate.workspaceId,
      tableId: candidate.tableId,
      tableName: tableRow?.name ?? null,
      columnId: candidate.columnId,
      actionKey: candidate.actionKey as RouterActionKey,
      isSample: candidate.isSample,
      isInternal: candidate.isInternal,
    },
    chain,
    rows: rows.map((r) => ({ rowKey: r.rowKey, position: r.position, input: JSON.parse(r.input) as RowInput })),
    accounts: accounts.map((a) => ({
      ...a,
      lastSyncedAt: a.lastSyncedAt?.toISOString() ?? null,
      healthCheckedAt: a.healthCheckedAt?.toISOString() ?? null,
      sessionCheckedAt: a.sessionCheckedAt?.toISOString() ?? null,
      createdAt: a.createdAt?.toISOString() ?? null,
      updatedAt: a.updatedAt?.toISOString() ?? null,
      freeResetsAt: a.freeResetsAt?.toISOString() ?? null,
    })),
    prices: prices.filter((p) => p.currency === "USD" && p.price != null).map((p) => ({ vendor: p.vendor, actionKey: p.actionKey, priceUsd: p.price as number })),
    cache,
    heldByOthers,
    customerBalance: balanceRow?.balanceAfter ?? 0,
  };
}

export async function heartbeatJob(jobId: string, workerId: string): Promise<boolean> {
  const res = await prisma.routerJob.updateMany({
    where: { id: jobId, workerId, status: { in: ["claimed", "running"] } },
    data: { heartbeatAt: new Date(), status: "running" },
  });
  return res.count > 0;
}

export async function completeJob(
  jobId: string,
  result: { found: number; total: number; waitingExternal: boolean; durationMs?: number; rowsPerSec?: number },
): Promise<void> {
  await prisma.routerJob.update({
    where: { id: jobId },
    data: {
      status: result.waitingExternal ? "waiting_external" : "done",
      foundRows: result.found,
      totalRows: result.total,
      ...(result.durationMs != null ? { durationMs: result.durationMs } : {}),
      ...(result.rowsPerSec != null ? { rowsPerSec: result.rowsPerSec } : {}),
      heartbeatAt: new Date(),
    },
  });
}

// Job-level summary row in the routing log: total vendor cost of the
// run in our credits (timing itself lives on the RouterJob row). Used
// by in-process (DbStore) runs; the worker path writes its summary in
// lib/router/report.ts from the worker's report.
export async function recordJobSummary(jobId: string, actionKey: string, totalCostUsd: number): Promise<void> {
  await prisma.routingLog.create({
    data: {
      jobId,
      rowKey: null,
      step: 0,
      vendor: "-",
      tier: 0,
      actionKey,
      outcome: "summary",
      fallbackReason: "",
      costNative: 0,
      costUsd: totalCostUsd,
      costOurCredits: Math.round((totalCostUsd / 0.1) * 100) / 100,
    },
  });
}

export async function failJob(jobId: string, error: string): Promise<void> {
  await prisma.routerJob.update({ where: { id: jobId }, data: { status: "failed", error } });
}
