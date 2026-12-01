// AUD-270 — Admin per-user drill-down: data assembly for /admin/users/[id].
//
// Everything on the detail page is computed from the real records of the
// user's own workspaces: the CreditLedger (single source of truth for the
// ONE balance), Job / RouterJob run records, DataTable, UpgradeOrder and
// Connection rows. Nothing is invented: a section with no records renders
// its real empty state, and ledger reasons the classifier does not know
// are shown verbatim under "Other" so the totals always reconcile —
// total in − total out == current balance, by construction.

import { prisma } from "./prisma";
import { getBalance, roundCredits } from "./credits";
import {
  LEGACY_SIGNUP_GRANT_REASON,
  PLAN_GRANT_REASON,
  PLANS,
  REFERRAL_REWARD_REASON,
  SIGNUP_GRANT_EXPIRED_REASON,
  SIGNUP_GRANT_REASON,
  type PlanKey,
} from "./pricing";

// SW-14 (AUD-266): ONE plan name for a free workspace everywhere. A
// legacy seeded subscription row can carry a plan name that is not a
// real plan ("Demo"); the billing pages already fall back to Free for
// unknown names — Admin must agree with them, never show a second name.
export function displayPlanName(raw: string | null | undefined): string | null {
  if (!raw) return null;
  return PLANS[raw as PlanKey] ? raw : "Free";
}

// ---- Ledger classification -------------------------------------------------

export interface LedgerBucket {
  key: string;
  label: string;
  credits: number; // absolute value, always positive
  charges: number; // number of ledger entries in the bucket
  rows: number | null; // rows covered, when the reason encodes them
}

interface Classified {
  side: "in" | "usage" | "adjust";
  key: string;
  label: string;
  rowsPerEntry: number | null; // rows ONE entry of this exact reason covers
}

const USAGE_RULES: Array<{ prefix: string; key: string; label: string }> = [
  { prefix: "Find work email", key: "find_email", label: "Find email" },
  { prefix: "Verify email", key: "verify_email", label: "Verify email" },
  { prefix: "Enrich person", key: "enrich_person", label: "Enrich person" },
  { prefix: "Enrich company", key: "enrich_company", label: "Enrich company" },
  { prefix: "Find mobile", key: "find_mobile", label: "Find mobile" },
  { prefix: "Find people", key: "find_people", label: "Find people" },
  { prefix: "Find company", key: "find_company", label: "Find company" },
  { prefix: "Book discovery call", key: "booked_call", label: "Booked call" },
  { prefix: "Book held meeting", key: "held_meeting", label: "Held meeting" },
  { prefix: "Cached lookup", key: "cached_lookup", label: "Cached lookup" },
];

// Spend reasons are written by the run routes / router engine as
// "<Action label> - row N", "<Action label> (cache) - row N" or, for the
// find searches, "<Action label> - N rows". Since SP-20(a) a run reason
// may carry " · <table> · <entity>" AFTER that text, so Usage can name
// what the credits bought; the row-count match below tolerates the
// suffix. Upgrade charges read "Book discovery call - held (Name)" /
// "Book held meeting - held (Name)".
export function classifyLedgerReason(reason: string, amount: number): Classified {
  // Known credit-in reasons match on the reason itself, so a group whose
  // entries happen to net to zero still lands on the right side.
  if (reason === SIGNUP_GRANT_REASON || reason === LEGACY_SIGNUP_GRANT_REASON)
    return { side: "in", key: "signup_grant", label: "Sign-up grant", rowsPerEntry: null };
  if (reason === "Top-up") return { side: "in", key: "topup", label: "Top-ups", rowsPerEntry: null };
  if (reason === PLAN_GRANT_REASON) return { side: "in", key: "plan_grant", label: "Plan credits", rowsPerEntry: null };
  if (reason === REFERRAL_REWARD_REASON) return { side: "in", key: "referral", label: "Referral rewards", rowsPerEntry: null };
  if (/refund/i.test(reason) && amount > 0) return { side: "in", key: "refund", label: "Refunds", rowsPerEntry: null };
  if (reason === SIGNUP_GRANT_EXPIRED_REASON)
    return { side: "adjust", key: "grant_expired", label: "Sign-up grant expired", rowsPerEntry: null };
  if (reason.includes("(cache)"))
    return { side: "usage", key: "cached", label: "Cached lookups", rowsPerEntry: 1 };
  for (const rule of USAGE_RULES) {
    if (reason.startsWith(rule.prefix)) {
      const rowsMatch = reason.match(/- (\d+) rows?(?= ·|$)/);
      return {
        side: "usage",
        key: rule.key,
        label: rule.label,
        rowsPerEntry: rowsMatch ? parseInt(rowsMatch[1], 10) : 1,
      };
    }
  }
  // Unknown reason: keep it visible under its own words rather than
  // dropping it from the sums (a one-off grant, a test top-up, …).
  if (amount > 0) return { side: "in", key: `in:${reason}`, label: reason, rowsPerEntry: null };
  return { side: "usage", key: `out:${reason}`, label: reason, rowsPerEntry: null };
}

// ---- Per-workspace detail ----------------------------------------------------

export interface TimelineEvent {
  at: Date;
  text: string;
  amount: number | null; // signed credit movement, when the event has one
}

export interface WorkspaceDetail {
  workspace: { id: string; name: string; createdAt: Date };
  planName: string | null;
  stripeStatus: string | null;
  balance: number;
  totalIn: number;
  totalOut: number; // absolute: every negative ledger amount, incl. grant expiry
  inBuckets: LedgerBucket[];
  usageBuckets: LedgerBucket[];
  adjustBuckets: LedgerBucket[];
  ledger: Array<{ id: string; reason: string; amount: number; balanceAfter: number; createdAt: Date }>;
  ledgerCount: number;
  timeline: TimelineEvent[];
  timelineTruncated: boolean;
  tables: Array<{ id: string; name: string; sourceType: string; sourceLabel: string; rows: number; updatedAt: Date }>;
  orders: Array<{
    id: string; personName: string; companyName: string; type: string;
    credits: number; status: string; createdAt: Date; bookedAt: Date | null; heldAt: Date | null;
  }>;
  connections: Array<{ id: string; provider: string; name: string; isDefault: boolean; createdAt: Date }>;
}

const LEDGER_LIST_LIMIT = 200;
const TIMELINE_LIMIT = 300;

const ACTION_LABELS: Record<string, string> = {
  find_company: "Find company",
  find_people: "Find people",
  find_email: "Find email",
  verify_email: "Verify email",
  enrich_person: "Enrich person",
  enrich_company: "Enrich company",
  find_mobile: "Find mobile",
  upgrade_call: "Book discovery call",
  upgrade_meeting: "Book held meeting",
};

const SOURCE_LABELS: Record<string, string> = {
  companies: "Find companies",
  people: "Find people",
  import: "Import",
  demo: "Sample table",
};

function parseHistory(raw: string): Array<{ status: string; at: string; note?: string }> {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function getWorkspaceDetail(workspaceId: string): Promise<WorkspaceDetail | null> {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { id: true, name: true, createdAt: true, subscription: { select: { planName: true, stripeStatus: true, planStartedAt: true } } },
  });
  if (!workspace) return null;

  const [balance, reasonGroups, totals, ledgerCount, ledgerList, jobs, routerJobs, tables, orders, connections] =
    await Promise.all([
      getBalance(workspaceId),
      prisma.creditLedger.groupBy({
        by: ["reason"],
        where: { workspaceId },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      (async () => {
        const [pos, neg] = await Promise.all([
          prisma.creditLedger.aggregate({ where: { workspaceId, amount: { gt: 0 } }, _sum: { amount: true } }),
          prisma.creditLedger.aggregate({ where: { workspaceId, amount: { lt: 0 } }, _sum: { amount: true } }),
        ]);
        // `-(null ?? 0)` would surface as "-0" on an untouched workspace.
        return { in: pos._sum.amount ?? 0, out: neg._sum.amount ? -neg._sum.amount : 0 };
      })(),
      prisma.creditLedger.count({ where: { workspaceId } }),
      prisma.creditLedger.findMany({
        where: { workspaceId },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: LEDGER_LIST_LIMIT,
        select: { id: true, reason: true, amount: true, balanceAfter: true, createdAt: true },
      }),
      prisma.job.findMany({
        where: { workspaceId },
        orderBy: { createdAt: "desc" },
        take: 200,
        select: { id: true, type: true, status: true, vendor: true, error: true, createdAt: true },
      }),
      prisma.routerJob.findMany({
        where: { workspaceId },
        orderBy: { createdAt: "desc" },
        take: 100,
        select: { id: true, actionKey: true, status: true, totalRows: true, foundRows: true, error: true, createdAt: true },
      }),
      prisma.dataTable.findMany({
        where: { workspaceId },
        orderBy: { updatedAt: "desc" },
        select: { id: true, name: true, sourceType: true, createdAt: true, updatedAt: true, _count: { select: { rows: true } } },
      }),
      prisma.upgradeOrder.findMany({
        where: { workspaceId },
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true, personName: true, companyName: true, type: true, credits: true, status: true,
          createdAt: true, bookedAt: true, heldAt: true, statusHistory: true,
        },
      }),
      prisma.connection.findMany({
        where: { workspaceId },
        orderBy: { createdAt: "asc" },
        select: { id: true, provider: true, name: true, isDefault: true, createdAt: true },
      }),
    ]);

  // Per-router-job customer charge (real credits charged by that run).
  const routerCharges = routerJobs.length
    ? await prisma.routerJobRow.groupBy({
        by: ["jobId"],
        where: { jobId: { in: routerJobs.map((j) => j.id) } },
        _sum: { customerCharge: true },
      })
    : [];
  const chargeByJob = new Map(routerCharges.map((r) => [r.jobId, r._sum.customerCharge ?? 0]));

  // Ledger buckets from the grouped reasons — every entry lands in exactly
  // one bucket, so bucket sums reconcile with the totals by construction.
  const buckets = { in: new Map<string, LedgerBucket>(), usage: new Map<string, LedgerBucket>(), adjust: new Map<string, LedgerBucket>() };
  for (const g of reasonGroups) {
    const sum = g._sum.amount ?? 0;
    const c = classifyLedgerReason(g.reason, sum);
    const map = buckets[c.side];
    const existing = map.get(c.key) ?? { key: c.key, label: c.label, credits: 0, charges: 0, rows: c.rowsPerEntry === null ? null : 0 };
    existing.credits = roundCredits(existing.credits + Math.abs(sum));
    existing.charges += g._count._all;
    if (c.rowsPerEntry !== null) existing.rows = (existing.rows ?? 0) + c.rowsPerEntry * g._count._all;
    map.set(c.key, existing);
  }
  const byCreditsDesc = (a: LedgerBucket, b: LedgerBucket) => b.credits - a.credits;

  // Money-in + adjustment ledger entries also appear in the timeline;
  // per-row spend is represented by the run records instead (and in full
  // in the ledger list below), so the timeline stays readable.
  const moneyEvents = await prisma.creditLedger.findMany({
    where: { workspaceId, OR: [{ amount: { gt: 0 } }, { reason: SIGNUP_GRANT_EXPIRED_REASON }] },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: { reason: true, amount: true, createdAt: true },
  });

  const timeline: TimelineEvent[] = [];
  timeline.push({ at: workspace.createdAt, text: `Workspace created — ${workspace.name}`, amount: null });
  if (workspace.subscription) {
    timeline.push({
      at: workspace.subscription.planStartedAt,
      text: `Plan started — ${displayPlanName(workspace.subscription.planName)}`,
      amount: null,
    });
  }
  for (const e of moneyEvents) {
    timeline.push({ at: e.createdAt, text: e.reason, amount: e.amount });
  }
  for (const t of tables) {
    timeline.push({
      at: t.createdAt,
      text: `Table created — "${t.name}" (${SOURCE_LABELS[t.sourceType] ?? t.sourceType}, ${t._count.rows} rows)`,
      amount: null,
    });
  }
  for (const j of jobs) {
    const label = ACTION_LABELS[j.type] ?? j.type;
    timeline.push({
      at: j.createdAt,
      text: `Run — ${label} · ${j.status}${j.vendor ? ` · ${j.vendor}` : ""}${j.status === "failed" && j.error ? ` · ${j.error}` : ""}`,
      amount: null,
    });
  }
  for (const j of routerJobs) {
    const label = ACTION_LABELS[j.actionKey] ?? j.actionKey;
    const charge = chargeByJob.get(j.id) ?? 0;
    timeline.push({
      at: j.createdAt,
      text: `Run — ${label} · ${j.status} · ${j.foundRows}/${j.totalRows} rows found${j.status === "failed" && j.error ? ` · ${j.error}` : ""}`,
      amount: charge > 0 ? -charge : null,
    });
  }
  for (const o of orders) {
    const what = `${o.type === "call" ? "Discovery call" : "Meeting"} — ${o.personName} (${o.companyName})`;
    timeline.push({ at: o.createdAt, text: `Upgrade order placed — ${what} · ${o.credits} credits, charged when held`, amount: null });
    for (const h of parseHistory(o.statusHistory)) {
      const at = new Date(h.at);
      if (Number.isNaN(at.getTime())) continue;
      timeline.push({
        at,
        text: `Order ${h.status} — ${what}${h.note ? ` · ${h.note}` : ""}`,
        amount: null,
      });
    }
  }
  for (const c of connections) {
    timeline.push({
      at: c.createdAt,
      text: `Connected ${c.provider} — ${c.name}${c.isDefault ? " · default" : ""}`,
      amount: null,
    });
  }
  timeline.sort((a, b) => b.at.getTime() - a.at.getTime());

  return {
    workspace: { id: workspace.id, name: workspace.name, createdAt: workspace.createdAt },
    planName: displayPlanName(workspace.subscription?.planName),
    stripeStatus: workspace.subscription?.stripeStatus ?? null,
    balance,
    totalIn: roundCredits(totals.in),
    totalOut: roundCredits(totals.out),
    inBuckets: [...buckets.in.values()].sort(byCreditsDesc),
    usageBuckets: [...buckets.usage.values()].sort(byCreditsDesc),
    adjustBuckets: [...buckets.adjust.values()].sort(byCreditsDesc),
    ledger: ledgerList,
    ledgerCount,
    timeline: timeline.slice(0, TIMELINE_LIMIT),
    timelineTruncated: timeline.length > TIMELINE_LIMIT,
    tables: tables.map((t) => ({
      id: t.id, name: t.name, sourceType: t.sourceType,
      sourceLabel: SOURCE_LABELS[t.sourceType] ?? t.sourceType,
      rows: t._count.rows, updatedAt: t.updatedAt,
    })),
    orders: orders.map(({ statusHistory: _history, ...o }) => o),
    connections,
  };
}
