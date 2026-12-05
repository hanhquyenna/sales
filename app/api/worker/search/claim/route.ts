import { setTimeout as delay } from "node:timers/promises";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { workerAuthError } from "@/lib/router/worker-auth";
import {
  cleanSearchHistory, failStaleSearches, remainingSearchBudget, searchAccounts, searchChain, searchLimits,
  spentToday, staleQueuedBefore, stampSearchWorker, workspaceSpentToday,
} from "@/lib/search/store";
import type { SearchKind, SearchQuery } from "@/lib/search/types";

export const maxDuration = 25;

export async function POST(req: Request) {
  const authError = workerAuthError(req);
  if (authError) return authError;
  const body = await req.json().catch(() => null);
  const workerId = body?.workerId;
  if (typeof workerId !== "string" || !workerId.trim()) {
    return NextResponse.json({ error: "invalid_worker_id" }, { status: 400 });
  }

  const deadline = Date.now() + 20_000;
  // The poll itself proves the worker is available, even with no queued work.
  await stampSearchWorker();
  await cleanSearchHistory();
  while (!req.signal.aborted && Date.now() < deadline) {
    const now = Date.now();
    await failStaleSearches(now);
    const queued = await prisma.searchRequest.findFirst({
      where: { status: "queued" },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { id: true, workspaceId: true, kind: true, phase: true, query: true, offset: true, limit: true },
    });
    if (queued) {
      const claimedAt = new Date();
      const claim = await prisma.searchRequest.updateMany({
        where: { id: queued.id, status: "queued", createdAt: { gte: staleQueuedBefore(claimedAt.getTime()) } },
        data: { status: "claimed", workerId, claimedAt },
      });
      if (!claim.count) continue;

      const { workspaceId, query: storedQuery, ...request } = queued;
      const { perCompany, ...query } = JSON.parse(storedQuery) as SearchQuery & { perCompany?: number };
      const [chain, limits, spent] = await Promise.all([
        searchChain(queued.kind as SearchKind), searchLimits(), workspaceSpentToday(workspaceId),
      ]);
      const [accounts] = await Promise.all([searchAccounts(chain), stampSearchWorker()]);
      return NextResponse.json({
        request: { ...request, query, perCompany },
        chain, allowedVendors: chain, accounts,
        budgetUsd: remainingSearchBudget(limits.workspaceDailyUsd, spent),
        spentToday: await spentToday(accounts),
      });
    }
    const remaining = deadline - Date.now();
    if (remaining > 0) await delay(Math.min(300, remaining));
  }
  return new NextResponse(null, { status: 204 });
}
