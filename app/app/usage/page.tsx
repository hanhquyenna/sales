import Link from "next/link";
import { EmptyLine } from "@/components/ui/EmptyState";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { fmtCredits, isLowBalance, lowBalanceThreshold, PLANS, type PlanKey } from "@/lib/pricing";
import { statusLabel } from "@/lib/monitor";
import { COLUMN_RUN_TYPES } from "@/lib/vendors";
import TopupPacks from "@/components/app/TopupPacks";

export const dynamic = "force-dynamic";

// "View usage" target (billing popover) - Clay-style usage visibility:
// balance, low-balance warning, top-up packs, spend breakdown by action
// type and runs by table, then the full raw credit ledger.
export default async function UsagePage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const wsId = ctx.workspace.id;
  const [ledger, jobs, routerJobs, pendingOrders] = await Promise.all([
    prisma.creditLedger.findMany({ where: { workspaceId: wsId }, orderBy: { createdAt: "desc" }, take: 500 }),
    // AUD-172: count column runs ONLY. Upgrade orders create a Job too
    // (upgrade_call / upgrade_meeting, payload carries tableId, finished
    // "done" at placement) and were counted as a run, inflating RUNS /
    // COMPLETED and moving LAST RUN to the order time.
    prisma.job.findMany({ where: { workspaceId: wsId, type: { in: [...COLUMN_RUN_TYPES] } }, orderBy: { createdAt: "desc" }, take: 200 }),
    // AUD-271 gate W-03: routed runs live in RouterJob, not the legacy
    // Job queue — a table whose only runs are routed (Write with AI
    // today, every action as they move to the router) showed "No runs
    // yet" here while the ledger above listed their charges. Internal
    // platform jobs (the Knowledge Hub's own enrich) are not customer
    // runs and stay out.
    prisma.routerJob.findMany({ where: { workspaceId: wsId, tableId: { not: null }, isInternal: false }, orderBy: { createdAt: "desc" }, take: 200 }),
    // SP-20(b): upgrade orders placed but not yet charged. Charge timing
    // (lib/guarantee.ts): a booked call is charged at "booked", a held
    // meeting only at "held" — so an open order with chargedAt null is a
    // real commitment against the balance, not spend yet.
    prisma.upgradeOrder.findMany({
      where: { workspaceId: wsId, status: { in: ["received", "in_progress", "booked"] }, chargedAt: null },
      orderBy: { createdAt: "asc" },
      select: { id: true, personName: true, companyName: true, type: true, credits: true, status: true, createdAt: true },
    }),
  ]);
  const balance = ledger[0]?.balanceAfter ?? 0;
  // AUD-185: same low-balance rule as the shell (relative to the plan's
  // monthly grant), resolved the same way the app layout resolves the plan.
  const planKey = (PLANS[(ctx.workspace.subscription?.planName ?? "Free") as PlanKey] ? ctx.workspace.subscription?.planName : "Free") as PlanKey;
  const monthlyGrant = PLANS[planKey].monthlyCredits;
  const lowBalance = isLowBalance(balance, monthlyGrant);

  // ---- Spend by action type (from the ledger; charges only) ----
  const labelOf = (reason: string) => reason.split(" - ")[0].split(" (")[0].split(" × ")[0].trim();
  const spend = new Map<string, { total: number; count: number }>();
  for (const l of ledger) {
    if (l.amount >= 0) continue;
    const key = labelOf(l.reason);
    const cur = spend.get(key) ?? { total: 0, count: 0 };
    cur.total += -l.amount;
    cur.count += 1;
    spend.set(key, cur);
  }
  const spendRows = [...spend.entries()].sort((a, b) => b[1].total - a[1].total);
  const totalSpend = spendRows.reduce((s, [, v]) => s + v.total, 0);

  // ---- Runs by table (from the job queue) ----
  const tableIds = [...new Set([
    ...jobs.map((j) => {
      try { return JSON.parse(j.payload).tableId as string | undefined; } catch { return undefined; }
    }).filter(Boolean) as string[],
    ...routerJobs.map((j) => j.tableId).filter(Boolean) as string[],
  ])];
  const tables = tableIds.length
    ? await prisma.dataTable.findMany({ where: { id: { in: tableIds } }, select: { id: true, name: true } })
    : [];
  const tableNames = Object.fromEntries(tables.map((t) => [t.id, t.name]));
  const byTable = new Map<string, { runs: number; done: number; last: Date }>();
  for (const j of jobs) {
    let tid: string | undefined;
    try { tid = JSON.parse(j.payload).tableId; } catch { /* opaque payload */ }
    if (!tid) continue;
    const cur = byTable.get(tid) ?? { runs: 0, done: 0, last: j.createdAt };
    cur.runs += 1;
    if (j.status === "done") cur.done += 1;
    if (j.createdAt > cur.last) cur.last = j.createdAt;
    byTable.set(tid, cur);
  }
  // A RouterJob is ONE job per column run, not per row — convert it to
  // the legacy queue's per-row counting so the two sources add up the
  // same way: runs = the rows the run covered (totalRows), completed =
  // the rows that produced a result (foundRows, the router's coverage
  // count — written/found/verified rows; skipped and not-found rows
  // are not "completed", exactly as a legacy not-found Job is not).
  for (const j of routerJobs) {
    if (!j.tableId) continue;
    const cur = byTable.get(j.tableId) ?? { runs: 0, done: 0, last: j.createdAt };
    cur.runs += j.totalRows;
    cur.done += j.foundRows;
    if (j.createdAt > cur.last) cur.last = j.createdAt;
    byTable.set(j.tableId, cur);
  }
  const tableRows = [...byTable.entries()].sort((a, b) => b[1].runs - a[1].runs);

  return (
    <div>
      <h1 className="text-2xl font-bold">Usage</h1>
      <p className="mt-1 text-sm text-ink-soft">
        {ctx.workspace.name} · <b>{fmtCredits(balance)} credits available</b> · 1 credit = $0.10 · every credit in and out is listed in your credit history below.
      </p>

      {lowBalance && (
        <div className="mt-4 rounded-2xl bg-[#fdf3d7] px-5 py-4 text-sm ring-1 ring-[#d9a514]">
          <b>⚠ Low balance.</b> Your balance is below {fmtCredits(lowBalanceThreshold(monthlyGrant))} credits -
          under 10% of your plan&apos;s {fmtCredits(monthlyGrant)} monthly credits. Runs stop gracefully when
          credits run out (you are only ever charged for completed rows), so top up below to avoid interruptions.
        </div>
      )}

      {/* Top-up packs - rendered from lib/pricing.ts TOPUP_PACKS */}
      <div className="mt-5 rounded-[24px] bg-white p-6 ring-1 ring-line">
        <div className="font-bold">Top up credits</div>
        <p className="mt-1 text-sm text-ink-soft">The same packs as the <Link href="/pricing" className="font-medium text-accent hover:underline">pricing page</Link>. Top-up credits do not expire.</p>
        <div className="mt-4"><TopupPacks /></div>
      </div>

      {/* Spend by action type */}
      <div className="mt-5 rounded-[24px] bg-white p-6 ring-1 ring-line">
        <div className="font-bold">Spend by action</div>
        <p className="mt-1 text-sm text-ink-soft">What you have spent on each kind of action. Credits added and refunds are not counted as spend.</p>
        {spendRows.length === 0 ? (
          <EmptyLine>No spend yet</EmptyLine>
        ) : (
          <table className="mt-3 w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
              <th className="px-3 py-2">Action</th><th className="px-3 py-2">Charges</th>
              <th className="px-3 py-2">Share</th><th className="px-3 py-2 text-right">Credits</th>
            </tr></thead>
            <tbody>
              {spendRows.map(([label, v]) => (
                <tr key={label} className="border-b border-line/60">
                  <td className="px-3 py-2">{label}</td>
                  <td className="px-3 py-2">{v.count}</td>
                  <td className="px-3 py-2">
                    <span className="flex items-center gap-2">
                      <span className="h-1.5 w-28 overflow-hidden rounded-full bg-cream-dark">
                        <span className="block h-full bg-accent" style={{ width: `${totalSpend ? Math.round((v.total / totalSpend) * 100) : 0}%` }} />
                      </span>
                      {totalSpend ? Math.round((v.total / totalSpend) * 100) : 0}%
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right font-medium">−{fmtCredits(v.total)}</td>
                </tr>
              ))}
              <tr>
                <td className="px-3 py-2 font-bold">Total spend</td><td></td><td></td>
                <td className="px-3 py-2 text-right font-bold">−{fmtCredits(totalSpend)}</td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      {/* Runs by table */}
      <div className="mt-5 rounded-[24px] bg-white p-6 ring-1 ring-line">
        <div className="font-bold">Runs by table</div>
        <p className="mt-1 text-sm text-ink-soft">How much each of your tables has run. Running one column on a table counts as one run per row.</p>
        {tableRows.length === 0 ? (
          <EmptyLine>No runs yet</EmptyLine>
        ) : (
          <table className="mt-3 w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
              <th className="px-3 py-2">Table</th><th className="px-3 py-2">Runs</th>
              <th className="px-3 py-2">Completed</th><th className="px-3 py-2">Last run</th><th className="px-3 py-2"></th>
            </tr></thead>
            <tbody>
              {tableRows.map(([tid, v]) => (
                <tr key={tid} className="border-b border-line/60">
                  <td className="px-3 py-2">{tableNames[tid] ?? tid}</td>
                  <td className="px-3 py-2">{v.runs}</td>
                  <td className="px-3 py-2">{v.done}</td>
                  <td className="px-3 py-2">{v.last.toLocaleString("en-GB")}</td>
                  <td className="px-3 py-2"><Link href={`/app/tables/${tid}`} className="font-medium text-accent hover:underline">Open</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pending upgrade orders - SP-20(b): orders placed but not yet
          charged. A discovery call is charged when it is booked; a held
          meeting is charged only when it is held. Until then the credits
          below are committed, not spent. */}
      <div className="mt-5 rounded-[24px] bg-white p-6 ring-1 ring-line">
        <div className="font-bold">Pending upgrade orders</div>
        <p className="mt-1 text-sm text-ink-soft">Orders placed but not yet charged. Discovery calls are charged when booked; meetings are charged only when held.</p>
        {pendingOrders.length === 0 ? (
          <EmptyLine>No pending upgrade orders</EmptyLine>
        ) : (
          <table className="mt-3 w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
              <th className="px-3 py-2">Person</th><th className="px-3 py-2">Company</th>
              <th className="px-3 py-2">Type</th><th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Placed</th><th className="px-3 py-2 text-right">Credits committed</th><th className="px-3 py-2"></th>
            </tr></thead>
            <tbody>
              {pendingOrders.map((o) => (
                <tr key={o.id} className="border-b border-line/60">
                  <td className="px-3 py-2">{o.personName}</td>
                  <td className="px-3 py-2">{o.companyName}</td>
                  <td className="px-3 py-2">{o.type === "call" ? "Discovery call" : "Held meeting"}</td>
                  <td className="px-3 py-2">{statusLabel(o.status)}</td>
                  <td className="px-3 py-2">{o.createdAt.toLocaleString("en-GB")}</td>
                  <td className="px-3 py-2 text-right font-medium">{fmtCredits(o.credits)}</td>
                  <td className="px-3 py-2 text-right"><Link href={`/app/orders/${o.id}`} className="font-medium text-accent hover:underline">View order</Link></td>
                </tr>
              ))}
              <tr>
                <td className="px-3 py-2 font-bold" colSpan={5}>Total committed</td>
                <td className="px-3 py-2 text-right font-bold">{fmtCredits(pendingOrders.reduce((s, o) => s + o.credits, 0))}</td>
                <td></td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      {/* Full credit history */}
      <h2 className="mt-8 text-lg font-bold">Credit history</h2>
      <div className="mt-3 overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
        {ledger.length === 0 ? (
          <EmptyLine>No results</EmptyLine>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
              <th className="px-5 py-3">When</th><th className="px-5 py-3">What</th><th className="px-5 py-3 text-right">Amount</th><th className="px-5 py-3 text-right">Balance after</th>
            </tr></thead>
            <tbody>
              {ledger.slice(0, 200).map((l) => (
                <tr key={l.id} className="border-b border-line/60">
                  <td className="px-5 py-3">{l.createdAt.toLocaleString("en-GB")}</td>
                  <td className="px-5 py-3">{l.reason}</td>
                  <td className={`px-5 py-3 text-right font-medium ${l.amount >= 0 ? "text-accent" : ""}`}>{l.amount >= 0 ? "+" : "−"}{fmtCredits(Math.abs(l.amount))}</td>
                  <td className="px-5 py-3 text-right">{fmtCredits(l.balanceAfter)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
