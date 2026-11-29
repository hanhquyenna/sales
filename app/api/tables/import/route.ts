import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { createJob, finishJob } from "@/lib/vendors";
import { parseCsv } from "@/lib/csv";

// Working data import (Clay "Import data" / Find-leads panel rows):
//  - CSV file: parse the uploaded CSV text and create a table with its rows.
//  - Quarry table: copy rows from an existing table in this workspace.
// Importing your own data is free — credits are charged when you run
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

export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const { name, csv, sourceTableId } = body as { name?: string; csv?: string; sourceTableId?: string };
  const wsId = ctx.workspace.id;

  // ---- Mode 2: copy rows from an existing table ("Quarry table") ----
  if (sourceTableId) {
    const src = await prisma.dataTable.findFirst({
      where: { id: sourceTableId, workspaceId: wsId },
      include: { rows: { orderBy: { position: "asc" } } },
    });
    if (!src) return NextResponse.json({ error: "source table not found" }, { status: 404 });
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
        data: src.rows.map((r, i) => ({ tableId: t.id, position: i, data: r.data })),
      });
      return t;
    });
    await finishJob(jobId, { status: "done", vendor: "Quarry table import", costUsd: 0 });
    return NextResponse.json({ tableId: table.id, rows: src.rows.length, jobId });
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

  const jobId = await createJob({ workspaceId: wsId, type: "import", payload: { rows: records.length } });
  const table = await prisma.$transaction(async (tx) => {
    const t = await tx.dataTable.create({
      data: {
        workspaceId: wsId,
        name: String(name || "CSV import"),
        sourceType: "import",
        filters: JSON.stringify({ importedFrom: "csv" }),
      },
    });
    await tx.tableRow.createMany({
      data: records.map((r, i) => ({ tableId: t.id, position: i, data: JSON.stringify(r) })),
    });
    return t;
  });
  await finishJob(jobId, { status: "done", vendor: "CSV import", costUsd: 0 });
  return NextResponse.json({ tableId: table.id, rows: records.length, jobId });
}
