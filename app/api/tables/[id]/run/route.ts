import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { applyCredits, getBalance, rowEntityName, runReasonSuffix } from "@/lib/credits";
import { ACTIONS, type ActionKey } from "@/lib/pricing";
import {
  DemoAdapter,
  IcypeasAdapter,
  adapterFor,
  findEmailWaterfallOrdered,
  type PersonIdentity,
  type SupplierResult,
} from "@/lib/suppliers";
import { createJob, finishJob, getWaterfall } from "@/lib/vendors";
import { lookupCacheKey, findFirstEmail } from "@/lib/lookup-cache-key";
import { splitPersonName } from "@/lib/names";
import { writeBackRunResult } from "@/lib/store";

// Runs ONE row of ONE action column: cache → waterfall → ledger → row update.
// The client loops rows so progress is progressive, like Clay.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id: tableId } = await params;
  const { columnId, rowId, sandbox } = await req.json().catch(() => ({}));
  const isSandbox = sandbox === true;
  const wsId = ctx.workspace.id;

  const table = await prisma.dataTable.findFirst({ where: { id: tableId, workspaceId: wsId } });
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });
  const column = await prisma.tableColumn.findFirst({ where: { id: columnId, tableId } });
  if (!column) return NextResponse.json({ error: "column not found" }, { status: 404 });
  const row = await prisma.tableRow.findFirst({ where: { id: rowId, tableId } });
  if (!row) return NextResponse.json({ error: "row not found" }, { status: 404 });

  const def = ACTIONS[column.actionKey as ActionKey];
  // AUD-271: Write with AI columns never run through this legacy
  // per-row path — they run as RouterJobs through the platform's AI
  // runner. Refuse plainly so a stale client can never silently
  // produce enrichment data in a writing column.
  if (column.actionKey === "ai_write") {
    return NextResponse.json(
      { error: "Write with AI columns run from the column's Run button — they are written in the background, not row by row here." },
      { status: 400 },
    );
  }
  const data = JSON.parse(row.data) as Record<string, any>;
  // AUD-221: split the name with post-nominals stripped first, so a
  // honours-bearing full name ("Paul Wilson CEng FICE CMgr FCMI") yields
  // lastName "Wilson", not "FCMI". The fullName field keeps the honours.
  // The cache key is built by the shared helper (AUD-255) so the preview
  // endpoint quotes exactly what this route will charge.
  const split = splitPersonName(data.person || data.name || "");
  const identity: PersonIdentity = {
    fullName: split.fullName,
    firstName: split.firstName,
    lastName: split.lastName,
    domain: data.domain,
    company: data.company,
    linkedinUrl: data.linkedin,
  };
  // For verify_email the cache MUST be keyed on the email being verified -
  // i.e. the address found for THIS row (base field or another column's
  // result). Keying on the verify column's own (empty) cell made every row
  // share the key "verify_email:email:" and return row 1's result.
  const emailToVerify =
    column.actionKey === "verify_email" ? (data.email || findFirstEmail(data)) : undefined;
  const cacheKey = lookupCacheKey(column.actionKey, data, row.id);

  // 1) Cache first - cached rows are charged the cached price and tagged CACHE.
  // Sandbox runs bypass the cache entirely (fresh result, no charge, no write).
  const cached = isSandbox ? null : await prisma.lookupCache.findUnique({
    where: { workspaceId_cacheKey: { workspaceId: wsId, cacheKey } },
  });
  if (cached) {
    const price = def.cachedCredits ?? def.credits;
    const balance = await getBalance(wsId);
    if (balance < price) return NextResponse.json({ error: "insufficient_credits", balance }, { status: 402 });
    const payload = JSON.parse(cached.payload) as SupplierResult;
    const newBalance = await prisma.$transaction(async (tx) => {
      const b = await applyCredits(tx, wsId, -price, `${def.label} (cache) - row ${row.position + 1}${runReasonSuffix(table.name, rowEntityName(column.actionKey, data))}`);
      data[`col_${columnId}`] = { ...payload, cached: true };
      await tx.tableRow.update({ where: { id: row.id }, data: { data: JSON.stringify(data) } });
      return b;
    });
    // AUD-287 Slice 3: a linked row's cached result writes back into
    // its store record too — the store stays the richest copy.
    await writeBackRunResult(wsId, data, column.actionKey, { ...payload, cached: true });
    return NextResponse.json({ result: { ...payload, cached: true }, charged: price, balance: newBalance, jobId: null });
  }

  // 2) Enqueue a Job, then process it in-process (v1 worker). The same Job
  // queue can later be picked up by external agents.
  const jobId = await createJob({
    workspaceId: wsId,
    type: column.actionKey,
    payload: { tableId, columnId, rowId, sandbox: isSandbox },
  });
  await prisma.job.update({ where: { id: jobId }, data: { status: "running" } });
  let result: SupplierResult;
  // AUD-281: the vendor call must never escape as an uncaught 500 — that
  // left the job orphaned in "running", the cell stuck on "Not run" and
  // the user with no error (fresh find_email 500'd this way when the
  // dev DB was missing VendorAccount.identity). A vendor failure now
  // fails the job with the error and returns a plain 500 JSON at 0 charge.
  try {
    const order = await getWaterfall(column.actionKey);
    // No vendor available (AUD-093): every vendor for this action is disabled
    // in Admin (or the waterfall is empty). The run is refused at 0 charge -
    // and the job must SAY so: recording it "done" with vendor "-" made a
    // refused run indistinguishable from a success in /admin/jobs.
    if (order.length === 0) {
      await finishJob(jobId, { status: "failed", error: "No vendor available" });
      result = { status: "not_found", payload: {}, supplier: "-", demo: false, costUsd: 0 };
      data[`col_${columnId}`] = result;
      await prisma.tableRow.update({ where: { id: row.id }, data: { data: JSON.stringify(data) } });
      const balance = await getBalance(wsId);
      return NextResponse.json({ result, charged: 0, balance, jobId, error: "no_vendor_available" });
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
    console.error("run route: vendor call failed", err);
    await finishJob(jobId, { status: "failed", error: err instanceof Error ? err.message : "vendor call failed" });
    return NextResponse.json(
      { error: "The run failed before any vendor answered — nothing was charged. Please try again." },
      { status: 500 },
    );
  }
  // Truthful lifecycle (AUD-093): a run that produced no result is a
  // failed job with an error, never a silent "done". Successful runs keep
  // recording the vendor that actually served them (waterfall order is
  // honoured above, so a reorder still shows up on the next job).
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
  // enrichment returns no result - pricing FAQ in website-inventory.md).
  // Sandbox runs are never charged.
  const billable = result.status === "found" || result.status === "verified" || result.status === "invalid" || result.status === "done";
  const price = isSandbox ? 0 : billable ? def.credits : 0;
  if (isSandbox) result = { ...result, sandbox: true };
  const balance = await getBalance(wsId);
  if (price > 0 && balance < price) {
    return NextResponse.json({ error: "insufficient_credits", balance }, { status: 402 });
  }

  const newBalance = await prisma.$transaction(async (tx) => {
    let b = balance;
    if (price > 0) {
      b = await applyCredits(tx, wsId, -price, `${def.label} - row ${row.position + 1}${runReasonSuffix(table.name, rowEntityName(column.actionKey, data))}`);
    }
    data[`col_${columnId}`] = result;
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
    return b;
  });

  // AUD-287 Slice 3: a linked row's result writes back into its store
  // record — the store stays the richest copy. Best-effort: the run
  // already charged and wrote the row; a failed write-back never
  // rewinds it (writeBackRunResult logs and returns false). Sandbox
  // runs never write back — their results are not real.
  if (!isSandbox) await writeBackRunResult(wsId, data, column.actionKey, result);

  return NextResponse.json({ result, charged: price, balance: newBalance, jobId });
}
