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

// The store-update merge (brief §2.6): per field, a non-empty new value
// wins; an empty result never erases a held value; results[actionKey]
// is replaced by the latest result for that action.
export function mergeStoreData(
  existing: Record<string, any>,
  incoming: Record<string, any>,
): Record<string, any> {
  const out: Record<string, any> = { ...existing };
  for (const [k, v] of Object.entries(incoming)) {
    if (k === "results") continue;
    if (v === undefined || v === null) continue;
    if (typeof v === "string" && v.trim() === "") continue;
    out[k] = v;
  }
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
  const rows = records.map((r) => ({ ...parseJson(r.data), _storeRecordId: r.id }));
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
