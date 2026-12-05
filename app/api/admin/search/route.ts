import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isResaleBlocked, normalizeSuppression, parseJson, parseSearchSteps, parseWorkerSeen, resaleState, stringList, suppressionSearch, SUPPRESSION_PAGE_SIZE, validateChain, validateLimits } from "@/lib/search/admin";
import { DEFAULT_SEARCH_CHAINS, hasLiveConnection, resaleAllowed, RESALE_BLOCKED } from "@/lib/search/chains";
import { DEFAULT_SEARCH_LIMITS, type SearchActionKey } from "@/lib/search/types";

const actionKeys = Object.keys(DEFAULT_SEARCH_CHAINS) as SearchActionKey[];
const SPEND_SCAN_CAP = 5000;

// Sum step costs per account. When the scan hit its cap, add a
// { accountKey: null } row so the page says the figure is partial.
function todaySpendByAccount(rows: { steps: string }[]): { accountKey: string | null; spent: number }[] {
  const totals = new Map<string, number>();
  for (const row of rows.slice(0, SPEND_SCAN_CAP)) {
    const steps = parseJson(row.steps);
    if (!Array.isArray(steps)) continue;
    for (const step of steps) {
      if (!step || typeof step !== "object") continue;
      const { accountKey, costUsd } = step as { accountKey?: unknown; costUsd?: unknown };
      if (typeof accountKey !== "string" || typeof costUsd !== "number" || !(costUsd > 0)) continue;
      totals.set(accountKey, (totals.get(accountKey) ?? 0) + costUsd);
    }
  }
  const out: { accountKey: string | null; spent: number }[] = [...totals].map(([accountKey, spent]) => ({ accountKey, spent }));
  if (rows.length > SPEND_SCAN_CAP) out.push({ accountKey: null, spent: 0 });
  return out;
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const params = new URL(req.url).searchParams;
  if (params.get("view") === "suppressions") {
    const { page, query, matchingKinds } = suppressionSearch(params);
    const entries = await prisma.suppression.findMany({
      where: query ? { OR: [
        { value: { contains: query } },
        { reason: { contains: query } },
        { kind: { in: matchingKinds } },
      ] } : undefined,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * SUPPRESSION_PAGE_SIZE,
      take: SUPPRESSION_PAGE_SIZE + 1,
      select: { id: true, kind: true, value: true, reason: true },
    });
    return NextResponse.json({ entries: entries.slice(0, SUPPRESSION_PAGE_SIZE), hasNext: entries.length > SUPPRESSION_PAGE_SIZE });
  }

  const dayStart = new Date();
  dayStart.setUTCHours(0, 0, 0, 0);
  const [accounts, profiles, overrides, meta, requests, queued, today] = await Promise.all([
    prisma.vendorAccount.findMany({
      orderBy: [{ vendor: "asc" }, { priority: "asc" }, { createdAt: "asc" }],
      select: {
        id: true, vendor: true, label: true, accountKey: true, apiKeyRef: true, enabled: true, status: true,
        connectionType: true, sessionState: true, healthState: true, dailyCapUsd: true,
      },
    }),
    prisma.vendorProfile.findMany({ select: { vendor: true, resale: true, reuseHours: true, resaleDealAt: true, resaleDealBy: true } }),
    prisma.waterfallConfig.findMany({ where: { actionKey: { in: actionKeys } } }),
    prisma.appMeta.findMany({ where: { key: { in: ["search_limits", "search_worker_seen"] } } }),
    prisma.searchRequest.findMany({
      take: 200,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true, workspaceId: true, userName: true, kind: true, phase: true, vendor: true,
        sample: true, records: true, costUsd: true, createdAt: true, finishedAt: true, status: true, steps: true,
      },
    }),
    prisma.searchRequest.count({ where: { status: "queued" } }),
    // Portable across SQLite (local) and Postgres (production): read today's
    // costed requests (capped) and add up the per-account step costs in code.
    prisma.searchRequest.findMany({
      where: { createdAt: { gte: dayStart }, costUsd: { gt: 0 }, status: { in: ["done", "failed"] } },
      orderBy: { createdAt: "desc" },
      take: SPEND_SCAN_CAP + 1,
      select: { steps: true },
    }).then((rows) => todaySpendByAccount(rows)),
  ]);
  const workspaces = await prisma.workspace.findMany({
    where: { id: { in: [...new Set(requests.map((request) => request.workspaceId))] } },
    select: { id: true, name: true },
  });
  const workspaceNames = new Map(workspaces.map((workspace) => [workspace.id, workspace.name]));
  const spend = new Map(today.map(({ accountKey, spent }) => [accountKey, spent]));

  const chains = actionKeys.map((actionKey) => ({
    actionKey,
    vendors: [...new Set(stringList(parseJson(overrides.find((row) => row.actionKey === actionKey)?.vendors)) ??
      DEFAULT_SEARCH_CHAINS[actionKey])],
  }));
  const vendorNames = new Set([...accounts.map((account) => account.vendor), ...chains.flatMap((chain) => chain.vendors)]);
  const vendors = Array.from(vendorNames, (vendor) => {
    const profile = profiles.find((row) => row.vendor === vendor);
    const vendorAccounts = accounts.filter((account) => account.vendor === vendor);
    const connected = vendorAccounts.filter((account) => account.enabled && (
      account.connectionType === "session" ? account.sessionState === "alive" :
        account.healthState === "healthy" || (account.status === "connected" && account.healthState !== "unhealthy")
    )).length;
    const blocked = isResaleBlocked(vendor, RESALE_BLOCKED);
    const allowed = !blocked && resaleAllowed(profile ?? null);
    const hasKey = vendorAccounts.some((account) => account.enabled && Boolean(account.apiKeyRef?.trim()));
    return {
      vendor, connected, reuseHours: profile?.reuseHours ?? null,
      blocked,
      resaleState: resaleState(allowed, profile?.resaleDealAt ?? null),
      resaleDealAt: profile?.resaleDealAt ?? null,
      resaleDealBy: profile?.resaleDealBy ?? "",
      resaleTermsAllow: resaleAllowed(profile ? { ...profile, resaleDealAt: null } : null),
      liveReady: allowed && hasKey && hasLiveConnection(vendor),
      connectionBuilt: hasLiveConnection(vendor),
      hasKey,
      accounts: vendorAccounts.map((account) => ({
        id: account.id, label: account.label, cap: account.dailyCapUsd,
        spent: spend.get(account.accountKey ?? account.id) ?? 0,
      })),
      unhealthy: vendorAccounts.some((account) => account.enabled &&
        (account.healthState === "unhealthy" || ["expired", "unreachable"].includes(account.sessionState))),
    };
  });

  return NextResponse.json({
    chains, vendors, queued, spendCapped: today.some((row) => row.accountKey === null),
    limits: validateLimits(parseJson(meta.find((row) => row.key === "search_limits")?.value)) ?? DEFAULT_SEARCH_LIMITS,
    workerSeen: parseWorkerSeen(meta.find((row) => row.key === "search_worker_seen")?.value),
    requests: requests.map(({ createdAt, finishedAt, steps, ...request }) => ({
      ...request,
      workspace: workspaceNames.get(request.workspaceId) ?? null,
      time: createdAt.toISOString(),
      durationMs: finishedAt ? finishedAt.getTime() - createdAt.getTime() : null,
      steps: parseSearchSteps(steps),
    })),
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);

  if (body?.op === "chain" && actionKeys.includes(body.actionKey)) {
    const actionKey: SearchActionKey = body.actionKey;
    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.waterfallConfig.findUnique({ where: { actionKey } });
      const previous = stringList(parseJson(current?.vendors)) ?? DEFAULT_SEARCH_CHAINS[actionKey];
      const names = stringList(body.vendors) ?? [];
      const [accounts, profiles] = await Promise.all([
        tx.vendorAccount.findMany({ where: { vendor: { in: names } }, select: { vendor: true } }),
        tx.vendorProfile.findMany({ where: { vendor: { in: names } }, select: { vendor: true } }),
      ]);
      const allowed = new Set([...previous, ...accounts.map(({ vendor }) => vendor), ...profiles.map(({ vendor }) => vendor)]);
      const validated = validateChain(body.vendors, allowed, (vendor) => isResaleBlocked(vendor, RESALE_BLOCKED));
      if ("error" in validated) return validated;
      const vendors = JSON.stringify(validated.vendors);
      await tx.waterfallConfig.upsert({ where: { actionKey }, create: { actionKey, vendors }, update: { vendors } });
      return validated;
    });
    return NextResponse.json(result, { status: "error" in result ? 400 : 200 });
  }

  if (body?.op === "resale_deal") {
    const { vendor, signed } = body;
    if (typeof vendor !== "string" || !vendor.trim() || typeof signed !== "boolean" ||
        (signed && isResaleBlocked(vendor, RESALE_BLOCKED))) {
      return NextResponse.json({ error: "Choose an eligible vendor." }, { status: 400 });
    }
    const deal = await prisma.$transaction(async (tx) => {
      const current = await tx.vendorProfile.findUnique({ where: { vendor } });
      if (!current) {
        if (!signed) return { resaleDealAt: null, resaleDealBy: "" };
        const account = await tx.vendorAccount.findFirst({ where: { vendor }, select: { id: true } });
        const known = Object.values(DEFAULT_SEARCH_CHAINS).some((chain) => chain.includes(vendor));
        if (!account && !known) {
          const chains = await tx.waterfallConfig.findMany({ where: { actionKey: { in: actionKeys } } });
          if (!chains.some((chain) => stringList(parseJson(chain.vendors))?.includes(vendor))) return null;
        }
      }
      const resaleDealAt = signed ? current?.resaleDealAt ?? new Date() : null;
      const resaleDealBy = signed ? (current?.resaleDealAt ? current.resaleDealBy : user.name) : "";
      const data = { resaleDealAt, resaleDealBy };
      return tx.vendorProfile.upsert({
        where: { vendor },
        create: { vendor, kind: "data", sells: "", ...data },
        update: data,
        select: { resaleDealAt: true, resaleDealBy: true },
      });
    });
    if (!deal) return NextResponse.json({ error: "Vendor not found." }, { status: 404 });
    return NextResponse.json(deal);
  }

  if (body?.op === "limits") {
    const limits = validateLimits(body.limits);
    if (!limits) {
      return NextResponse.json({
        error: "Enter positive whole record counts, a preview size within the record limit, and a daily cap of zero or more.",
      }, { status: 400 });
    }
    const key = "search_limits";
    const value = JSON.stringify(limits);
    await prisma.appMeta.upsert({ where: { key }, create: { key, value }, update: { value } });
    return NextResponse.json({ limits });
  }

  if (body?.op === "suppression") {
    const entry = normalizeSuppression(body);
    if (!entry) return NextResponse.json({ error: "Choose a kind and enter a value." }, { status: 400 });
    const { kind, value } = entry;
    const suppression = await prisma.suppression.upsert({
      where: { kind_value: { kind, value } },
      create: { ...entry, addedBy: user.email },
      update: { reason: entry.reason },
      select: { id: true, kind: true, value: true, reason: true },
    });
    return NextResponse.json({ suppression });
  }

  return NextResponse.json({ error: "Unknown search setting." }, { status: 400 });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (typeof body?.id !== "string" || !body.id.trim()) {
    return NextResponse.json({ error: "Choose an entry to remove." }, { status: 400 });
  }
  await prisma.suppression.deleteMany({ where: { id: body.id } });
  return NextResponse.json({ ok: true });
}
