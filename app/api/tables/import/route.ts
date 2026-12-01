import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { createJob, finishJob } from "@/lib/vendors";
import { parseCsv } from "@/lib/csv";
import {
  getHubSpotConnection,
  getList,
  listMembershipIds,
  fetchContactsByIds,
  HubSpotError,
} from "@/lib/hubspot";

// Working data import (Clay "Import data" / Find-leads panel rows):
//  - CSV file: parse the uploaded CSV text and create a table with its rows.
//  - BeeBlast table: copy rows from an existing table in this workspace.
// Importing your own data is free - credits are charged when you run
// find/verify/enrich columns on the rows, not for bringing them in.

// Map common CSV headers onto the platform's base fields; unknown headers
// keep a slug of their own name so no data is lost.
const HEADER_MAP: Record<string, string> = {
  company: "company", companyname: "company", organisation: "company", organization: "company",
  domain: "domain", website: "domain", url: "domain",
  industry: "industry", size: "size", companysize: "size", employees: "size",
  location: "location", city: "location", country: "location",
  type: "type", companytype: "type", description: "description",
  name: "person", fullname: "person", person: "person", contact: "person",
  title: "title", jobtitle: "title", seniority: "seniority",
  linkedin: "linkedin", linkedinurl: "linkedin",
  email: "email",
};
function headerKey(h: string): string {
  const slug = h.trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
  return HEADER_MAP[slug] ?? (slug || "field");
}

const MAX_ROWS = 1000;

// ---- Import dedupe (Ivy's rule, 29 Nov 2026) ----
// A row is never imported twice: before insert, every record is checked
// against the rows already in the workspace and against the rows accepted
// earlier from the same file. A record counts as a duplicate when it
// matches on email, on LinkedIn URL, or on company domain + name (the
// no-email/no-LinkedIn case). Matching is normalised: case, "www.",
// scheme and trailing slashes are ignored.
function normEmail(v: unknown): string {
  const s = String(v ?? "").trim().toLowerCase();
  return s.includes("@") ? s : "";
}
function normDomain(v: unknown): string {
  return String(v ?? "").trim().toLowerCase()
    .replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0] ?? "";
}
function normLinkedin(v: unknown): string {
  return String(v ?? "").trim().toLowerCase()
    .replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");
}
function identityKeys(rec: Record<string, any>): string[] {
  const keys: string[] = [];
  const email = normEmail(rec.email);
  if (email) keys.push(`email:${email}`);
  const linkedin = normLinkedin(rec.linkedin);
  if (linkedin) keys.push(`linkedin:${linkedin}`);
  const domain = normDomain(rec.domain);
  const name = String(rec.person ?? rec.company ?? "").trim().toLowerCase();
  if (domain && name) keys.push(`domain+name:${domain}|${name}`);
  return keys;
}

// Identity keys of every row already stored in the workspace (optionally
// excluding one table - the copy source, whose rows are the input).
async function workspaceIdentityKeys(wsId: string, excludeTableId?: string): Promise<Set<string>> {
  const rows = await prisma.tableRow.findMany({
    where: { table: { workspaceId: wsId }, ...(excludeTableId ? { tableId: { not: excludeTableId } } : {}) },
    select: { data: true },
  });
  const keys = new Set<string>();
  for (const r of rows) {
    try {
      const rec = JSON.parse(r.data) as Record<string, any>;
      for (const k of identityKeys(rec)) keys.add(k);
    } catch { /* unparsable legacy row - no keys */ }
  }
  return keys;
}

// Split records into the ones to insert and the duplicate count, checking
// each record against `existing` plus the records accepted before it.
function dedupeRecords<T extends Record<string, any>>(records: T[], existing: Set<string>): { kept: T[]; skipped: number } {
  const seen = new Set(existing);
  const kept: T[] = [];
  let skipped = 0;
  for (const rec of records) {
    const keys = identityKeys(rec);
    if (keys.length > 0 && keys.some((k) => seen.has(k))) { skipped++; continue; }
    for (const k of keys) seen.add(k);
    kept.push(rec);
  }
  return { kept, skipped };
}

export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const { name, csv, sourceTableId, hubspotListId } = body as {
    name?: string; csv?: string; sourceTableId?: string; hubspotListId?: string;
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
    // the input, so it is excluded from the comparison set).
    const existing = await workspaceIdentityKeys(wsId, src.id);
    const { kept, skipped } = dedupeRecords(
      src.rows.map((r) => { try { return JSON.parse(r.data) as Record<string, any>; } catch { return {}; } }),
      existing,
    );
    const jobId = await createJob({ workspaceId: wsId, type: "import", payload: { sourceTableId } });
    const table = await prisma.$transaction(async (tx) => {
      const t = await tx.dataTable.create({
        data: {
          workspaceId: wsId,
          name: String(name || `${src.name} (import)`),
          sourceType: "import",
          filters: JSON.stringify({ importedFrom: src.id }),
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
    const existing = await workspaceIdentityKeys(wsId);
    const { kept, skipped } = dedupeRecords(records, existing);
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
  const headers = parsed[0].map(headerKey);
  // De-duplicate mapped headers (first occurrence wins).
  const seen = new Set<string>();
  const cols = headers.map((h) => (seen.has(h) ? null : (seen.add(h), h)));
  const records = parsed.slice(1, MAX_ROWS + 1).map((cells) => {
    const rec: Record<string, string> = {};
    cols.forEach((h, i) => { if (h && cells[i]?.trim()) rec[h] = cells[i].trim(); });
    return rec;
  }).filter((r) => Object.keys(r).length > 0);
  if (records.length === 0) return NextResponse.json({ error: "No data rows found in the CSV." }, { status: 400 });

  // Dedupe BEFORE insert: against the workspace's existing rows and
  // against earlier rows in this same file. Skips are reported back so
  // the customer sees exactly what was not imported and why.
  const existing = await workspaceIdentityKeys(wsId);
  const { kept, skipped } = dedupeRecords(records, existing);

  const jobId = await createJob({ workspaceId: wsId, type: "import", payload: { rows: kept.length } });
  const table = await prisma.$transaction(async (tx) => {
    const t = await tx.dataTable.create({
      data: {
        workspaceId: wsId,
        name: String(name || "CSV import"),
        sourceType: "import",
        filters: JSON.stringify({ importedFrom: "csv" }),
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
