import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { createJob, finishJob } from "@/lib/vendors";
import { parseCsv } from "@/lib/csv";
import { mapHeader, slugHeader, CSV_TARGET_KEYS } from "@/lib/csv-fields";
import { saveToStore } from "@/lib/store";
import { dedupeRecords, identityKeys, type EntityKind } from "@/lib/dedupe";
import { inferTableKindFromRows, resolveTableKind } from "@/lib/table-kind";
import {
  getHubSpotConnection,
  getList,
  listMembershipIds,
  fetchContactsByIds,
  HubSpotError,
} from "@/lib/hubspot";

// Working data import (Clay "Import data" / Find-leads panel rows):
//  - CSV file: parse the uploaded CSV text and create a table with its rows,
//    or add the rows to the People / Companies store (AUD-322/324).
//  - BeeBlast table: copy rows from an existing table in this workspace.
// Importing your own data is free - credits are charged when you run
// find/verify/enrich columns on the rows, not for bringing them in.
// Header mapping lives in lib/csv-fields.ts (shared with the mapping
// screen): the legacy auto-map is mapHeader(); a client-supplied
// mapping array (one entry per CSV header: a target base-field key,
// "custom" = keep a slug of the header, null = do not import) wins.

const MAX_ROWS = 1000;

// Identity keys of every row already stored in the workspace (optionally
// excluding one table - the copy source, whose rows are the input).
// AUD-258: each row is keyed with ITS OWN table's kind, so a company
// stored as a people-enriched sample row keys the same way as the plain
// company row being imported (domain + company name), while two people
// at one company stay distinct. Import tables resolve their kind from
// their rows (lib/table-kind.ts).
// AUD-310: the saved store (People / Companies) is workspace data too —
// a record held ONLY there (saved from Find, present in no table) must
// still dedupe an import, so the store's identity keys join the set.
// StoreRecord.identityKeys were computed at save time with the record's
// own kind (lib/store.ts), so they drop straight in; the consult is
// kind-aware — a people import checks person records, a companies
// import company records — and with no kind known every store record
// is consulted (the no-kind fallback, as in lib/dedupe.ts).
async function workspaceIdentityKeys(wsId: string, excludeTableId?: string, kind?: EntityKind): Promise<Set<string>> {
  const tables = await prisma.dataTable.findMany({
    where: { workspaceId: wsId, ...(excludeTableId ? { id: { not: excludeTableId } } : {}) },
    select: { id: true, sourceType: true },
  });
  const byId = new Map(tables.map((t) => [t.id, t.sourceType]));
  const rows = await prisma.tableRow.findMany({
    where: { table: { workspaceId: wsId }, ...(excludeTableId ? { tableId: { not: excludeTableId } } : {}) },
    select: { tableId: true, data: true },
  });
  const parsedByTable = new Map<string, Array<Record<string, any>>>();
  for (const r of rows) {
    let rec: Record<string, any> = {};
    try { rec = JSON.parse(r.data) as Record<string, any>; } catch { /* unparsable legacy row - no keys */ }
    const list = parsedByTable.get(r.tableId) ?? [];
    list.push(rec);
    parsedByTable.set(r.tableId, list);
  }
  const keys = new Set<string>();
  for (const [tableId, recs] of parsedByTable) {
    const tableKind = resolveTableKind(byId.get(tableId) ?? "import", recs);
    for (const rec of recs) {
      for (const k of identityKeys(rec, tableKind === "unknown" ? undefined : tableKind)) keys.add(k);
    }
  }
  const storeRecords = await prisma.storeRecord.findMany({
    where: { workspaceId: wsId, ...(kind ? { kind } : {}) },
    select: { identityKeys: true },
  });
  for (const rec of storeRecords) {
    try {
      const arr = JSON.parse(rec.identityKeys) as unknown;
      if (Array.isArray(arr)) {
        for (const k of arr) if (typeof k === "string") keys.add(k);
      }
    } catch { /* unparsable legacy keys - no keys */ }
  }
  return keys;
}

// Split records into the ones to insert and the duplicate count —
// dedupeRecords lives in lib/dedupe.ts (shared with Find append, AUD-218).

export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const { name, csv, sourceTableId, hubspotListId, mapping, destination } = body as {
    name?: string; csv?: string; sourceTableId?: string; hubspotListId?: string;
    mapping?: unknown; destination?: unknown;
  };
  const wsId = ctx.workspace.id;

  // ---- Mode 2: copy rows from an existing table ("BeeBlast table") ----
  if (sourceTableId) {
    const src = await prisma.dataTable.findFirst({
      where: { id: sourceTableId, workspaceId: wsId },
      include: { rows: { orderBy: { position: "asc" } } },
    });
    if (!src) return NextResponse.json({ error: "source table not found" }, { status: 404 });
    // Dedupe against the rest of the workspace (the source table itself is
    // the input, so it is excluded from the comparison set). The copied
    // rows keep their source table's kind (AUD-258): a copy of a company
    // table is company rows even when the rows carry a contact name.
    // AUD-310: the store consult uses the same kind.
    const srcRecords = src.rows.map((r) => { try { return JSON.parse(r.data) as Record<string, any>; } catch { return {}; } });
    const srcKind = resolveTableKind(src.sourceType, srcRecords);
    const existing = await workspaceIdentityKeys(wsId, src.id, srcKind === "unknown" ? undefined : srcKind);
    const { kept, skipped } = dedupeRecords(
      srcRecords,
      existing,
      srcKind === "unknown" ? undefined : srcKind,
    );
    const jobId = await createJob({ workspaceId: wsId, type: "import", payload: { sourceTableId } });
    const table = await prisma.$transaction(async (tx) => {
      const t = await tx.dataTable.create({
        data: {
          workspaceId: wsId,
          name: String(name || `${src.name} (import)`),
          sourceType: "import",
          filters: JSON.stringify({ importedFrom: src.id }),
          // LAND-32: Clay creates tables with Auto-run ON.
          runMode: "automatic",
        },
      });
      await tx.tableRow.createMany({
        data: kept.map((rec, i) => ({ tableId: t.id, position: i, data: JSON.stringify(rec) })),
      });
      return t;
    });
    await finishJob(jobId, { status: "done", vendor: "BeeBlast table import", costUsd: 0 });
    return NextResponse.json({ tableId: table.id, rows: kept.length, skippedDuplicates: skipped, jobId });
  }

  // ---- Mode 3: import a contact list from the connected HubSpot ----
  // The list's contacts become the rows of a new table (name, email,
  // company, title, domain where present). The HubSpot contact id rides
  // along as the hidden "_hubspotId" field (underscore keys are never
  // rendered as columns) so the table keeps its link to the source.
  // Same dedupe rule as every other import, applied before insert.
  if (hubspotListId) {
    const conn = await getHubSpotConnection(wsId);
    if (!conn) {
      return NextResponse.json({ error: "HubSpot is not connected. Add your Service Key in Settings, Connections first." }, { status: 400 });
    }
    let listName = "";
    let records: Record<string, string>[] = [];
    try {
      const list = await getList(conn.secret, String(hubspotListId));
      listName = list?.name ?? "";
      const ids = await listMembershipIds(conn.secret, String(hubspotListId), MAX_ROWS);
      const contacts = await fetchContactsByIds(conn.secret, ids);
      records = contacts.map((c) => {
        const rec: Record<string, string> = { _hubspotId: c.id };
        const person = [c.firstName, c.lastName].filter(Boolean).join(" ").trim();
        if (person) rec.person = person;
        if (c.email) rec.email = c.email;
        if (c.company) rec.company = c.company;
        if (c.title) rec.title = c.title;
        if (c.domain) rec.domain = c.domain;
        return rec;
      }).filter((r) => Object.keys(r).length > 1);
    } catch (e) {
      if (e instanceof HubSpotError) return NextResponse.json({ error: e.message }, { status: 502 });
      return NextResponse.json({ error: "Could not import from HubSpot." }, { status: 502 });
    }
    if (records.length === 0) {
      return NextResponse.json({ error: "That HubSpot list has no contacts to import." }, { status: 400 });
    }
    // HubSpot contacts are people (AUD-258 kind) — the AUD-310 store
    // consult checks the People shelf.
    const existing = await workspaceIdentityKeys(wsId, undefined, "person");
    const { kept, skipped } = dedupeRecords(records, existing, "person");
    const jobId = await createJob({ workspaceId: wsId, type: "import", payload: { hubspotListId } });
    const table = await prisma.$transaction(async (tx) => {
      const t = await tx.dataTable.create({
        data: {
          workspaceId: wsId,
          name: String(name || listName || "HubSpot import"),
          sourceType: "import",
          filters: JSON.stringify({
            importedFrom: "hubspot",
            hubspotListId: String(hubspotListId),
            hubspotListName: listName,
            hubspotConnectionId: conn.id,
          }),
          // LAND-32: Clay creates tables with Auto-run ON.
          runMode: "automatic",
        },
      });
      if (kept.length > 0) {
        await tx.tableRow.createMany({
          data: kept.map((r, i) => ({ tableId: t.id, position: i, data: JSON.stringify(r) })),
        });
      }
      return t;
    });
    await finishJob(jobId, { status: "done", vendor: "HubSpot import", costUsd: 0 });
    return NextResponse.json({ tableId: table.id, rows: kept.length, skippedDuplicates: skipped, jobId });
  }

  // ---- Mode 1: CSV upload ----
  if (!csv || typeof csv !== "string" || !csv.trim()) {
    return NextResponse.json({ error: "Provide a CSV file (csv) or a source table (sourceTableId)." }, { status: 400 });
  }
  const parsed = parseCsv(csv);
  if (parsed.length < 2) {
    return NextResponse.json({ error: "CSV needs a header row and at least one data row." }, { status: 400 });
  }
  // AUD-324: the mapping screen's choices win when supplied — one entry
  // per CSV header (target key, "custom" = slug of the header, null =
  // do not import). Anything malformed falls back to the legacy auto-map.
  const rawHeaders = parsed[0];
  const suppliedMapping = Array.isArray(mapping) && mapping.length === rawHeaders.length
    ? (mapping as Array<string | null>)
    : null;
  const headers = suppliedMapping
    ? suppliedMapping.map((m, i) => {
        if (m === null) return null;
        if (m === "custom") return slugHeader(rawHeaders[i]) || "field";
        return typeof m === "string" && CSV_TARGET_KEYS.has(m) ? m : slugHeader(rawHeaders[i]) || "field";
      })
    : rawHeaders.map(mapHeader);
  // De-duplicate mapped headers (first occurrence wins).
  const seen = new Set<string>();
  const cols = headers.map((h) => (seen.has(h as string) ? null : (seen.add(h as string), h)));
  const records = parsed.slice(1, MAX_ROWS + 1).map((cells) => {
    const rec: Record<string, string> = {};
    cols.forEach((h, i) => { if (h && cells[i]?.trim()) rec[h] = cells[i].trim(); });
    return rec;
  }).filter((r) => Object.keys(r).length > 0);
  if (records.length === 0) return NextResponse.json({ error: "No data rows found in the CSV." }, { status: 400 });

  // AUD-322: CSV into the saved store instead of a new table. The rows
  // go through saveToStore — the ONE store door (lib/store.ts) — so
  // the shelf's dedupe (AUD-258 identity, refresh merge, unkeyed count)
  // applies exactly as it does to a Find save. Saving is free (SP-07).
  const storeKind = destination === "person" || destination === "company" ? destination : null;
  if (storeKind) {
    const jobId = await createJob({ workspaceId: wsId, type: "import", payload: { destination: storeKind, rows: records.length } });
    const saved = await saveToStore(wsId, storeKind, records, "csv", String(name || "CSV import"));
    await finishJob(jobId, { status: "done", vendor: "CSV import", costUsd: 0 });
    return NextResponse.json({
      store: storeKind, added: saved.added, alreadyOwned: saved.alreadyOwned,
      unkeyed: saved.unkeyed, total: saved.total, rows: saved.added, jobId,
    });
  }

  // Dedupe BEFORE insert: against the workspace's existing rows and
  // against earlier rows in this same file. Skips are reported back so
  // the customer sees exactly what was not imported and why. The CSV's
  // kind is inferred from its rows (AUD-258): a file of contacts is
  // people, a file of companies is companies.
  const csvKind = inferTableKindFromRows(records);
  const existing = await workspaceIdentityKeys(wsId, undefined, csvKind === "unknown" ? undefined : csvKind);
  const { kept, skipped } = dedupeRecords(records, existing, csvKind === "unknown" ? undefined : csvKind);

  const jobId = await createJob({ workspaceId: wsId, type: "import", payload: { rows: kept.length } });
  const table = await prisma.$transaction(async (tx) => {
    const t = await tx.dataTable.create({
      data: {
        workspaceId: wsId,
        name: String(name || "CSV import"),
        sourceType: "import",
        filters: JSON.stringify({ importedFrom: "csv" }),
        // LAND-32: Clay creates tables with Auto-run ON.
        runMode: "automatic",
      },
    });
    if (kept.length > 0) {
      await tx.tableRow.createMany({
        data: kept.map((r, i) => ({ tableId: t.id, position: i, data: JSON.stringify(r) })),
      });
    }
    return t;
  });
  await finishJob(jobId, { status: "done", vendor: "CSV import", costUsd: 0 });
  return NextResponse.json({ tableId: table.id, rows: kept.length, skippedDuplicates: skipped, jobId });
}
