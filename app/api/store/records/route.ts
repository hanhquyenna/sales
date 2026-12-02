import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { getHubSpotConnection } from "@/lib/hubspot";
import type { StoreKind } from "@/lib/store-shared";

// AUD-287 Slice 2: the store's list + search + remove.
// GET /api/store/records?kind=person|company[&q=...] — the records on
// one shelf (parsed data, source, HubSpot link, saved date) plus the
// live counts for BOTH shelves (the slim switcher shows them). Search
// matches name / company / domain / email, case-insensitive.
// DELETE /api/store/records?id=... — PLAIN REMOVE (brief §8 Q1 default,
// owner answer still outstanding): the record leaves the store and
// nothing else moves — tables and HubSpot keep their copies, and the
// record can be saved again from a later Find or table (§2.6).
// Removing is free and silent server-side; the view states the
// consequence before the click and confirms after it.
function parseData(s: string): Record<string, any> {
  try {
    const v = JSON.parse(s);
    return v && typeof v === "object" ? (v as Record<string, any>) : {};
  } catch {
    return {};
  }
}

function matchesQuery(data: Record<string, any>, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const hay = [data.person, data.company, data.domain, data.email, data.title, data.industry]
    .map((v) => String(v ?? "").toLowerCase())
    .join(" ");
  return hay.includes(needle);
}

export async function GET(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const kind = (url.searchParams.get("kind") === "company" ? "company" : "person") as StoreKind;
  const q = url.searchParams.get("q") ?? "";
  const [records, personCount, companyCount, hubspotConn] = await Promise.all([
    prisma.storeRecord.findMany({
      where: { workspaceId: ctx.workspace.id, kind },
      orderBy: { createdAt: "asc" },
    }),
    prisma.storeRecord.count({ where: { workspaceId: ctx.workspace.id, kind: "person" } }),
    prisma.storeRecord.count({ where: { workspaceId: ctx.workspace.id, kind: "company" } }),
    getHubSpotConnection(ctx.workspace.id),
  ]);
  // AUD-287 Slice 4: the store view's sync control is the connect door
  // when there is no connection, and its last-sync line reads the
  // workspace's stored per-shelf sync state (same wording family as
  // the table route's filters.hubspotLastSyncAt).
  let lastSync: { at: string; updated: number; created: number } | null = null;
  try {
    const all = JSON.parse(ctx.workspace.storeHubspotSync || "{}") as Record<string, any>;
    const entry = all[kind];
    if (entry && typeof entry.at === "string") {
      lastSync = { at: entry.at, updated: Number(entry.updated ?? 0), created: Number(entry.created ?? 0) };
    }
  } catch { /* stored sync state unparsable — no line */ }
  return NextResponse.json({
    kind,
    counts: { person: personCount, company: companyCount },
    hubspotConnected: Boolean(hubspotConn),
    lastSync,
    records: records
      .filter((r) => matchesQuery(parseData(r.data), q))
      .map((r) => ({
        id: r.id,
        kind: r.kind,
        data: parseData(r.data),
        source: r.source,
        sourceLabel: r.sourceLabel,
        hubspotId: r.hubspotId,
        createdAt: r.createdAt.toISOString(),
      })),
  });
}

export async function DELETE(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const id = url.searchParams.get("id") ?? "";
  if (!id) return NextResponse.json({ error: "missing_id" }, { status: 400 });
  const rec = await prisma.storeRecord.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!rec) return NextResponse.json({ error: "not_found" }, { status: 404 });
  await prisma.storeRecord.delete({ where: { id: rec.id } });
  return NextResponse.json({ deleted: 1, kind: rec.kind });
}
