import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { getBalance } from "@/lib/credits";
import { ACTIONS, type ActionKey } from "@/lib/pricing";
import { lookupCacheKey } from "@/lib/lookup-cache-key";
import { sendRecordsToTable, storeSendTableName } from "@/lib/store";
import type { StoreKind } from "@/lib/store-shared";

// AUD-287 Slice 3: run an action FROM the store (brief §6 Slice 3 —
// Flow C1 steps 6–7, Flow C4 step 4). The store has no runs of its own:
// a run stages a table from the selected records, adds the action
// column, and the client runs the rows through the normal per-row run
// route — the same charges, cache and write-back as a run started in
// a table. POST /api/store/run { kind, recordIds, actionKey, preview? }:
// preview quotes the run (fresh/cached split counted exactly from
// LookupCache on the record data — the same keys the run route will
// use on the staged table, so the quote can never drift) WITHOUT
// writing anything; perform creates the table + column and returns
// their ids plus the staged row ids for the client's run loop.
// v1 actions only: Find work emails for people (1/row), Enrich
// companies for companies (2.5/row). Companies have no emails to find,
// so Find is never offered for them.
const RUN_ACTION: Record<StoreKind, ActionKey> = {
  person: "find_email",
  company: "enrich_company",
};

function parseJson(s: string): Record<string, any> {
  try {
    const v = JSON.parse(s);
    return v && typeof v === "object" ? (v as Record<string, any>) : {};
  } catch {
    return {};
  }
}

export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { kind, recordIds, actionKey, preview } = await req.json().catch(() => ({}));
  const storeKind = (kind === "company" ? "company" : "person") as StoreKind;
  const action = ACTIONS[(actionKey ?? RUN_ACTION[storeKind]) as ActionKey];
  if (!action || action.key !== RUN_ACTION[storeKind]) {
    return NextResponse.json(
      { error: "bad_action", message: "That action can't run from this shelf." },
      { status: 400 },
    );
  }
  if (!action.sellable) {
    return NextResponse.json({ error: "not_available", message: "This action is not available yet." }, { status: 400 });
  }
  if (!Array.isArray(recordIds) || recordIds.length === 0) {
    return NextResponse.json({ error: "no_records", message: "Select records to run." }, { status: 400 });
  }
  const wsId = ctx.workspace.id;
  const records = await prisma.storeRecord.findMany({
    where: { workspaceId: wsId, kind: storeKind, id: { in: recordIds } },
  });
  if (records.length !== recordIds.length) {
    return NextResponse.json({ error: "records_not_found", message: "Some selected records are no longer in the store." }, { status: 404 });
  }
  const noun = storeKind === "person" ? "People" : "Companies";
  const recordNoun = storeKind === "person" ? "people" : "companies";
  const data = records.map((r) => parseJson(r.data));

  if (preview) {
    // The cached/fresh split, counted exactly by the run-preview
    // machinery's key rule — the staged table's rows will carry this
    // same record data, so the run route will see the same keys.
    const keys = records.map((r, i) => lookupCacheKey(action.key, data[i], r.id));
    const hits =
      keys.length > 0
        ? await prisma.lookupCache.findMany({
            where: { workspaceId: wsId, cacheKey: { in: keys } },
            select: { cacheKey: true },
          })
        : [];
    const cached = hits.length;
    const fresh = records.length - cached;
    const cachedPrice = action.cachedCredits ?? action.credits;
    const est = cached * cachedPrice + fresh * action.credits;
    const balance = await getBalance(wsId);
    return NextResponse.json({
      preview: true,
      kind: storeKind,
      noun,
      actionKey: action.key,
      actionLabel: action.label,
      total: records.length,
      cached,
      fresh,
      cachedPrice,
      freshPrice: action.credits,
      est,
      balance,
      tableName: storeSendTableName(storeKind, records.map((r) => r.sourceLabel)),
    });
  }

  const sent = await sendRecordsToTable(wsId, storeKind, recordIds, null);
  const column = await prisma.tableColumn.create({
    data: { tableId: sent.tableId, actionKey: action.key, label: action.label, config: "{}" },
  });
  const stagedRows = await prisma.tableRow.findMany({
    where: { tableId: sent.tableId },
    orderBy: { position: "asc" },
    select: { id: true },
  });
  return NextResponse.json({
    tableId: sent.tableId,
    tableName: sent.tableName,
    columnId: column.id,
    rowIds: stagedRows.map((r) => r.id),
    total: sent.added,
    kind: storeKind,
    noun,
    recordNoun,
    actionKey: action.key,
    actionLabel: action.label,
  });
}
