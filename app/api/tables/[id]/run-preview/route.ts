import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { ACTIONS, type ActionKey } from "@/lib/pricing";
import { lookupCacheKey } from "@/lib/lookup-cache-key";
import { assembleAiContext, aiWriteDigest, extractLeadFields, parseAiWriteConfig } from "@/lib/ai-write";
import { cacheKeyFor } from "@/lib/router/cache-key";

// Cost preview for the run-confirm modal (AUD-255): for the rows about to
// run, count how many resolve from LookupCache (charged the cached price)
// vs fresh (charged the full per-row price), so the quoted total matches
// the charge. Uses the same key builder as the run route — never a
// separate key rule. Read-only: no charges, no cache writes.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id: tableId } = await params;
  const { columnId, rowIds } = await req.json().catch(() => ({}));
  const wsId = ctx.workspace.id;

  const table = await prisma.dataTable.findFirst({ where: { id: tableId, workspaceId: wsId } });
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });
  const column = await prisma.tableColumn.findFirst({ where: { id: columnId, tableId } });
  if (!column) return NextResponse.json({ error: "column not found" }, { status: 404 });
  if (!Array.isArray(rowIds) || rowIds.length === 0) {
    return NextResponse.json({ error: "rowIds required" }, { status: 400 });
  }

  const def = ACTIONS[column.actionKey as ActionKey];
  const rows = await prisma.tableRow.findMany({
    where: { id: { in: rowIds }, tableId },
    select: { id: true, data: true },
  });
  // AUD-271: Write with AI caches on the digest of brief + Knowledge
  // Hub context + lead fields — the same key the job runner uses
  // (lib/router/cache-key.ts), assembled the same way as job creation.
  const keys = column.actionKey === "ai_write"
    ? await (async () => {
        const config = parseAiWriteConfig(column.config);
        const context = assembleAiContext(ctx.workspace, config);
        return rows.map((r) => {
          const lead = extractLeadFields(JSON.parse(r.data) as Record<string, any>, column.id);
          return cacheKeyFor("ai_write", { aiCacheKey: aiWriteDigest(config, context.text, lead) });
        });
      })()
    : rows.map((r) => lookupCacheKey(column.actionKey, JSON.parse(r.data) as Record<string, any>, r.id));
  const hits = keys.length
    ? await prisma.lookupCache.findMany({
        where: { workspaceId: wsId, cacheKey: { in: keys } },
        select: { cacheKey: true },
      })
    : [];
  const cached = hits.length;
  const fresh = rows.length - cached;
  const cachedPrice = def.cachedCredits ?? def.credits;
  const est = cached * cachedPrice + fresh * def.credits;
  return NextResponse.json({ cached, fresh, cachedPrice, freshPrice: def.credits, est });
}
