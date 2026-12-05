// AUD-287 (saved store) — the ONE door every store save runs through
// (brief §2.5). Records are saved from a Find (Slice 1) or a table
// (Slice 3) only through saveToStore, so dedupe, the refresh merge and
// the counts can never diverge between surfaces.
//
// The SP-06 rule applies exactly as it does to table appends
// (lib/find-append.ts): computeStoreSavePlan decides — without writing
// — what a save would do, and saveToStore performs THAT plan. The
// Find menu quotes the plan; the save route performs it; the numbers
// can never drift apart.
//
// Saving is FREE (SP-07, owner decision 1 Dec 2026): no balance check,
// no ledger entry, ever. Identity is the AUD-258 rule, computed by
// lib/dedupe.ts identityKeys() on the CANONICAL shape only
// (lib/store-shared.ts canonicalRecord) and recomputed on every write.
import { prisma } from "./prisma";
import { getBalance } from "./credits";
import { identityKeys, dedupeRecords, recordsIdentityKeys } from "./dedupe";
import { canonicalRecord, type StoreKind } from "./store-shared";
import { resolveTableKind, type ResolvedTableKind } from "./table-kind";

export type { StoreKind };

export interface StoreSavePlan {
  ok: true;
  kind: StoreKind;
  total: number; // incoming rows, as canonical records
  added: number; // records that will be inserted
  alreadyOwned: number; // records already in the store (refreshed, never duplicated)
  unkeyed: number; // incoming records with NO identity keys — saved, but
  // they cannot be recognised as duplicates later (counted out loud, §2.5)
  charged: 0; // saving is free — stated, never computed
  balance: number;
  // The plan itself, for saveToStore to perform. The preview route
  // drops these fields before responding.
  inserts: Array<Record<string, any>>;
  refreshes: Array<{ id: string; data: Record<string, any> }>;
}

// The store-update merge (brief §2.6): a non-empty new value
// wins unless the user edited the field; results[actionKey]
// is replaced by the latest result for that action.
export function mergeStoreData(
  existing: Record<string, any>,
  incoming: Record<string, any>,
): Record<string, any> {
  const out: Record<string, any> = { ...existing };
  const edits = existing._edits ?? {};
  for (const [k, v] of Object.entries(incoming)) {
    if (k === "results" || k === "_edits" || Object.hasOwn(edits, k)) continue;
    if (v === undefined || v === null) continue;
    if (typeof v === "string" && v.trim() === "") continue;
    out[k] = v;
  }
  if (Object.hasOwn(edits, "results")) return out;
  const oldResults = existing.results && typeof existing.results === "object" ? existing.results : {};
  const newResults = incoming.results && typeof incoming.results === "object" ? incoming.results : {};
  const merged = { ...oldResults, ...newResults };
  if (Object.keys(merged).length > 0) out.results = merged;
  return out;
}

function parseJson(s: string): Record<string, any> {
  try {
    const v = JSON.parse(s);
    return v && typeof v === "object" ? (v as Record<string, any>) : {};
  } catch {
    return {};
  }
}
function parseKeys(s: string): string[] {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v.filter((k): k is string => typeof k === "string") : [];
  } catch {
    return [];
  }
}

// Decide what saving `rows` into the (workspace, kind) shelf would do.
// Reads the shelf's records once and matches in memory — the same
// pattern the append path runs (recordsIdentityKeys / dedupeRecords),
// extended with the refresh merge for already-owned records.
export async function computeStoreSavePlan(
  wsId: string,
  kind: StoreKind,
  rows: Array<Record<string, any>>,
): Promise<StoreSavePlan> {
  const canonical = rows.map((r) => canonicalRecord(kind, r));
  const existing = await prisma.storeRecord.findMany({
    where: { workspaceId: wsId, kind },
    select: { id: true, data: true, identityKeys: true },
  });
  // key → the record that owns it (first owner wins; the store holds
  // one record per entity, so a key has exactly one owner).
  const ownerByKey = new Map<string, { id: string; data: Record<string, any> }>();
  for (const rec of existing) {
    const data = parseJson(rec.data);
    for (const k of parseKeys(rec.identityKeys)) {
      if (!ownerByKey.has(k)) ownerByKey.set(k, { id: rec.id, data });
    }
  }
  const inserts: Array<Record<string, any>> = [];
  const refreshById = new Map<string, { id: string; data: Record<string, any> }>();
  let alreadyOwned = 0;
  let unkeyed = 0;
  for (const rec of canonical) {
    // AUD-258: the shelf's kind decides the identity — a person record
    // keys on the person (two contacts at one company stay distinct),
    // a company record on the company (the same company keys the same
    // way whether it came from Find People, Find Companies or a table).
    const keys = identityKeys(rec, kind);
    if (keys.length === 0) {
      // No email, no LinkedIn, no domain+name: the record is saved
      // (dedupeRecords semantics — keyless records are kept) but can
      // never be recognised later. Counted out loud, never silent.
      unkeyed++;
      inserts.push(rec);
      continue;
    }
    const owner = keys.map((k) => ownerByKey.get(k)).find(Boolean);
    if (owner) {
      alreadyOwned++;
      const prior = refreshById.get(owner.id)?.data ?? owner.data;
      refreshById.set(owner.id, { id: owner.id, data: mergeStoreData(prior, rec) });
      continue;
    }
    inserts.push(rec);
    // A later row in the SAME batch matching this one is already owned
    // the moment this insert lands — register its keys against a
    // pending refresh of the insert itself.
    const pendingIdx = inserts.length - 1;
    for (const k of keys) {
      ownerByKey.set(k, { id: `__pending_${pendingIdx}`, data: rec });
    }
  }
  // Fold refreshes that target a pending insert back into that insert.
  const refreshes: Array<{ id: string; data: Record<string, any> }> = [];
  for (const r of refreshById.values()) {
    if (r.id.startsWith("__pending_")) {
      const idx = Number(r.id.slice("__pending_".length));
      if (Number.isInteger(idx) && inserts[idx]) inserts[idx] = r.data;
    } else {
      refreshes.push(r);
    }
  }
  const balance = await getBalance(wsId);
  return {
    ok: true,
    kind,
    total: canonical.length,
    added: inserts.length,
    alreadyOwned,
    unkeyed,
    charged: 0,
    balance,
    inserts,
    refreshes,
  };
}

// Perform the plan: insert the new records, refresh the owned ones
// (identity keys recomputed on the merged shape — a newly found email
// ADDS the email: key, so the record is recognisable by email too).
export async function saveToStore(
  wsId: string,
  kind: StoreKind,
  rows: Array<Record<string, any>>,
  source: string,
  sourceLabel: string,
): Promise<{ added: number; alreadyOwned: number; refreshed: number; unkeyed: number; total: number }> {
  const plan = await computeStoreSavePlan(wsId, kind, rows);
  if (plan.inserts.length > 0 || plan.refreshes.length > 0) {
    await prisma.$transaction(async (tx) => {
      if (plan.inserts.length > 0) {
        await tx.storeRecord.createMany({
          data: plan.inserts.map((data) => ({
            workspaceId: wsId,
            kind,
            data: JSON.stringify(data),
            identityKeys: JSON.stringify(identityKeys(data, kind)),
            source,
            sourceLabel,
          })),
        });
      }
      for (const r of plan.refreshes) {
        await tx.storeRecord.update({
          where: { id: r.id },
          data: {
            data: JSON.stringify(r.data),
            identityKeys: JSON.stringify(identityKeys(r.data, kind)),
          },
        });
      }
    });
  }
  return {
    added: plan.added,
    alreadyOwned: plan.alreadyOwned,
    refreshed: plan.refreshes.length,
    unkeyed: plan.unkeyed,
    total: plan.total,
  };
}

export function storeKindForFindKind(kind: StoreKind): "people" | "companies" {
  return kind === "person" ? "people" : "companies";
}

// ---- Store → table (AUD-287 Slice 2, brief §3.3 + Flow C3 step 3) --------
// Send saved records to a table: a NEW table (created here, auto-named
// from the records' shared origin — C1 step 7) or an EXISTING table of
// the SAME kind (AUD-258: destinations are same-kind only; a people
// record never lands in a companies table). The SP-06 pattern again:
// computeStoreSendPlan decides without writing; sendRecordsToTable
// performs THAT plan, so the confirm's "N new · M already in it" can
// never drift from the act. Sending is FREE — moving records the user
// already owns costs nothing, on either destination.

export interface StoreSendPlan {
  ok: true;
  kind: StoreKind;
  mode: "new" | "existing";
  total: number; // selected records
  added: number; // rows that will land in the table
  skipped: number; // already in the destination table
  tableName: string;
  tableId: string | null; // null for a new table (created on perform)
  charged: 0;
}

function sendTableName(kind: StoreKind, sourceLabels: string[]): string {
  const noun = kind === "person" ? "People" : "Companies";
  const labels = [...new Set(sourceLabels.map((l) => String(l ?? "").trim()).filter(Boolean))];
  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return labels.length === 1 ? `${noun} — ${labels[0]} · ${date}` : `${noun} store · ${date}`;
}

// The auto-name a store send/run gives its new table (brief C1 step 7).
// Exported so the store-run preview quotes the exact name the perform
// will create — the quote can never drift from the act.
export { sendTableName as storeSendTableName };

export async function computeStoreSendPlan(
  wsId: string,
  kind: StoreKind,
  recordIds: string[],
  targetTableId: string | null,
): Promise<StoreSendPlan | { ok: false; error: string }> {
  if (!Array.isArray(recordIds) || recordIds.length === 0) {
    return { ok: false, error: "no_records" };
  }
  const records = await prisma.storeRecord.findMany({
    where: { workspaceId: wsId, kind, id: { in: recordIds } },
  });
  if (records.length !== recordIds.length) {
    return { ok: false, error: "records_not_found" };
  }
  const data = records.map((r) => parseJson(r.data));
  if (!targetTableId) {
    return {
      ok: true,
      kind,
      mode: "new",
      total: records.length,
      added: records.length,
      skipped: 0,
      tableName: sendTableName(kind, records.map((r) => r.sourceLabel)),
      tableId: null,
      charged: 0,
    };
  }
  const target = await prisma.dataTable.findFirst({
    where: { id: targetTableId, workspaceId: wsId },
    include: { rows: true },
  });
  if (!target) return { ok: false, error: "table_not_found" };
  // Same-kind only: a people shelf sends to people tables, a companies
  // shelf to companies tables — never across (AUD-258 rule).
  if (target.sourceType !== storeKindForFindKind(kind)) {
    return { ok: false, error: "wrong_kind" };
  }
  const existingKeys = recordsIdentityKeys(target.rows.map((r) => parseJson(r.data)));
  const { kept, skipped } = dedupeRecords(data, existingKeys);
  return {
    ok: true,
    kind,
    mode: "existing",
    total: records.length,
    added: kept.length,
    skipped,
    tableName: target.name,
    tableId: target.id,
    charged: 0,
  };
}

// Perform the plan. Rows land as the record's canonical data — the same
// base-field names table rows already carry — plus _storeRecordId, the
// link Slice 3's write-back reads (§2.6: a row sent from the store is a
// linked row from the moment it lands). AUD-297: the key carries the
// "_" internal prefix — TableView (and ai-write) never render "_"-keys
// as columns, so the linkage stays in the data, invisible in the UI.
export async function sendRecordsToTable(
  wsId: string,
  kind: StoreKind,
  recordIds: string[],
  targetTableId: string | null,
): Promise<{ tableId: string; tableName: string; added: number; skipped: number; charged: 0 }> {
  const plan = await computeStoreSendPlan(wsId, kind, recordIds, targetTableId);
  if (!plan.ok) throw new Error(`store_send_${plan.error}`);
  const records = await prisma.storeRecord.findMany({
    where: { workspaceId: wsId, kind, id: { in: recordIds } },
  });
  // AUD-315: the store record's internal `results` object
  // ({actionKey: {...}}) is store state, not table data — staging it
  // wholesale made TableView derive a `results` base column whose
  // cells rendered "[object Object]". The table's own results live in
  // its col_<id> action columns; nothing on the table side reads
  // row.data.results.
  const rows = records.map((r) => {
    const rowData = parseJson(r.data);
    delete rowData.results;
    return { ...rowData, _storeRecordId: r.id };
  });
  if (plan.mode === "new") {
    const table = await prisma.$transaction(async (tx) => {
      const t = await tx.dataTable.create({
        data: {
          workspaceId: wsId,
          name: plan.tableName,
          sourceType: storeKindForFindKind(kind),
          filters: "{}",
        },
      });
      await tx.tableRow.createMany({
        data: rows.map((row, i) => ({ tableId: t.id, position: i, data: JSON.stringify(row) })),
      });
      return t;
    });
    return { tableId: table.id, tableName: table.name, added: rows.length, skipped: 0, charged: 0 };
  }
  // Existing table: the plan already deduped against the destination.
  const target = await prisma.dataTable.findFirst({
    where: { id: plan.tableId!, workspaceId: wsId },
    include: { rows: { orderBy: { position: "asc" } } },
  });
  if (!target) throw new Error("store_send_table_not_found");
  const existingKeys = recordsIdentityKeys(target.rows.map((r) => parseJson(r.data)));
  const { kept } = dedupeRecords(rows, existingKeys);
  const maxPos = target.rows.length > 0 ? Math.max(...target.rows.map((r) => r.position)) : -1;
  if (kept.length > 0) {
    await prisma.tableRow.createMany({
      data: kept.map((row, i) => ({ tableId: target.id, position: maxPos + 1 + i, data: JSON.stringify(row) })),
    });
    // LAND-32: records sent into an EXISTING Automatic table are new
    // records — their action columns run (Clay's Auto-run). Dynamic
    // import: lib/auto-run reaches lib/run-cell, which reaches this
    // module for write-backs; a static import would close the cycle.
    const newRows = await prisma.tableRow.findMany({
      where: { tableId: target.id, position: { gt: maxPos } },
      select: { id: true },
    });
    const { autoRunNewRows } = await import("@/lib/auto-run");
    await autoRunNewRows(wsId, target.id, newRows.map((r) => r.id)).catch((e) => {
      console.error("auto-run after store send failed", e);
      return null;
    });
  }
  return { tableId: target.id, tableName: target.name, added: kept.length, skipped: rows.length - kept.length, charged: 0 };
}

// Which of the given identity-key sets are already in the store
// (brief §3.1: the Find preview check). A record counts as owned when
// ANY of its keys is held by a store record of the same kind — the
// dedupe rule itself. Read-only; on any doubt the caller shows no
// tags (the screen never claims ownership it could not check).
export async function checkStoreOwnership(
  wsId: string,
  kind: StoreKind,
  keySets: string[][],
): Promise<{ owned: boolean[]; ownedCount: number }> {
  const existing = await prisma.storeRecord.findMany({
    where: { workspaceId: wsId, kind },
    select: { identityKeys: true },
  });
  const held = new Set<string>();
  for (const rec of existing) for (const k of parseKeys(rec.identityKeys)) held.add(k);
  const owned = keySets.map((keys) => keys.some((k) => held.has(k)));
  return { owned, ownedCount: owned.filter(Boolean).length };
}

// ---- Slice 3 — Table ↔ store link + write-back (brief §2.6, §6) ---------
// A table row is LINKED to a store record when it carries
// `_storeRecordId` in its row data — set when the row was sent FROM the
// store (Slice 2) or when its table was saved INTO the store (below).
// When a paid column run finalises a result on a linked row, the result
// merges back into the store record (the §2.6 merge: non-empty wins,
// empty never erases, results[actionKey] replaced by the latest).
// Only the four data actions write back; ai_write results live in the
// table only (brief §2.3 lists find/verify/enrich — no ai_write slot).
// Best-effort by design: it never throws into the run that just charged
// and wrote the row — a failed write-back is logged and the run stands.

const WRITEBACK_ACTIONS = new Set(["find_email", "verify_email", "enrich_person", "enrich_company"]);

function resultEmail(result: Record<string, any>): string | undefined {
  const v = result.value;
  if (typeof v === "string" && v.includes("@")) return v;
  const p = result.payload;
  if (p && typeof p === "object") {
    const e = (p as Record<string, any>).email;
    if (typeof e === "string" && e.includes("@")) return e;
  }
  return undefined;
}

export async function writeBackRunResult(
  wsId: string,
  rowData: Record<string, any>,
  actionKey: string,
  result: Record<string, any>,
): Promise<boolean> {
  try {
    if (!WRITEBACK_ACTIONS.has(actionKey)) return false;
    if (!result || result.status === "not_found") return false;
    const recordId = rowData._storeRecordId;
    if (typeof recordId !== "string" || !recordId) return false;
    const record = await prisma.storeRecord.findFirst({ where: { id: recordId, workspaceId: wsId } });
    if (!record) return false;
    const kind = record.kind as StoreKind;
    const incoming: Record<string, any> = {
      results: { [actionKey]: { ...result, at: new Date().toISOString() } },
    };
    // Promoted fields (§2.2): the found email, and the verification
    // state when the action judged one. A found email is not a verified
    // one — find_email leaves emailStatus alone.
    const email = resultEmail(result);
    if (email) incoming.email = email;
    if (actionKey === "verify_email" && (result.status === "verified" || result.status === "invalid")) {
      incoming.emailStatus = result.status;
    }
    const merged = mergeStoreData(parseJson(record.data), incoming);
    await prisma.storeRecord.update({
      where: { id: record.id },
      data: {
        data: JSON.stringify(merged),
        identityKeys: JSON.stringify(identityKeys(merged, kind)),
      },
    });
    return true;
  } catch (err) {
    console.error("store write-back failed (run stands)", err);
    return false;
  }
}

// Save a table's rows into the store AND link them back (§2.6): after
// the save, each source row whose record could be identified carries
// `_storeRecordId` in its data JSON, so later runs on that row write
// their results back into the store. Unkeyed rows save (counted out
// loud) but cannot be linked — there is nothing to match them by later.
export async function saveTableRowsToStore(
  wsId: string,
  tableId: string,
  rowIds?: string[],
): Promise<
  | { ok: true; kind: StoreKind; total: number; added: number; alreadyOwned: number; refreshed: number; unkeyed: number; linked: number; charged: 0; balance: number }
  | { ok: false; error: string }
> {
  const table = await prisma.dataTable.findFirst({
    where: { id: tableId, workspaceId: wsId },
    include: { rows: { orderBy: { position: "asc" } } },
  });
  if (!table) return { ok: false, error: "table_not_found" };
  const rows =
    Array.isArray(rowIds) && rowIds.length > 0 ? table.rows.filter((r) => rowIds.includes(r.id)) : table.rows;
  if (rows.length === 0) return { ok: false, error: "no_rows" };
  const rowData = rows.map((r) => parseJson(r.data));
  const kind: ResolvedTableKind = resolveTableKind(table.sourceType, rowData);
  if (kind === "unknown") return { ok: false, error: "unknown_kind" };
  const saved = await saveToStore(wsId, kind, rowData, "table", table.name);
  // Match each source row to the record that now holds it, by identity
  // keys on the canonical shape — the same keys the save just keyed on.
  const records = await prisma.storeRecord.findMany({
    where: { workspaceId: wsId, kind },
    select: { id: true, identityKeys: true },
  });
  const ownerByKey = new Map<string, string>();
  for (const rec of records) {
    for (const k of parseKeys(rec.identityKeys)) {
      if (!ownerByKey.has(k)) ownerByKey.set(k, rec.id);
    }
  }
  const updates: Array<ReturnType<typeof prisma.tableRow.update>> = [];
  let linked = 0;
  for (let i = 0; i < rows.length; i++) {
    const keys = identityKeys(canonicalRecord(kind, rowData[i]), kind);
    const owner = keys.map((k) => ownerByKey.get(k)).find(Boolean);
    if (!owner) continue;
    linked++;
    const d = { ...rowData[i], _storeRecordId: owner };
    updates.push(
      prisma.tableRow.update({ where: { id: rows[i].id }, data: { data: JSON.stringify(d) } }),
    );
  }
  if (updates.length > 0) await prisma.$transaction(updates);
  const balance = await getBalance(wsId);
  return {
    ok: true,
    kind,
    total: saved.total,
    added: saved.added,
    alreadyOwned: saved.alreadyOwned,
    refreshed: saved.refreshed,
    unkeyed: saved.unkeyed,
    linked,
    charged: 0,
    balance,
  };
}
