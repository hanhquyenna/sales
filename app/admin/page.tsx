import { prisma } from "@/lib/prisma";
import { isStale } from "@/lib/monitor";

export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  const [users, workspaces, jobs, orders, vendors] = await Promise.all([
    prisma.user.count(),
    prisma.workspace.count(),
    prisma.job.findMany({ orderBy: { createdAt: "desc" }, take: 500 }),
    prisma.upgradeOrder.findMany({ orderBy: { createdAt: "desc" }, take: 500 }),
    prisma.vendorAccount.count(),
  ]);
  const staleJobs = jobs.filter((j) => isStale(j.lastUpdateAt, j.status, j.slaDueAt)).length;
  const staleOrders = orders.filter((o) => isStale(o.lastUpdateAt, o.status, o.slaDueAt)).length;
  const cards: Array<[string, number, boolean?]> = [
    ["Users", users], ["Workspaces", workspaces], ["Vendor accounts", vendors],
    ["Jobs (latest 500)", jobs.length], ["Jobs failed", jobs.filter((j) => j.status === "failed").length],
    ["Jobs stale", staleJobs, staleJobs > 0],
    ["Upgrade orders", orders.length],
    ["Orders held", orders.filter((o) => o.status === "held").length],
    ["Orders no-show", orders.filter((o) => o.status === "no_show").length, orders.some((o) => o.status === "no_show")],
    ["Orders stale", staleOrders, staleOrders > 0],
  ];
  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-tight">Overview</h1>
      <p className="mt-1 text-sm text-ink-soft">Two-way monitoring: stale = no verified report for 24h or past SLA. Failed and stale work is flagged red - it must be unmissable.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([label, n, alert]) => (
          <div key={label} className={`rounded-2xl p-5 ring-1 ${alert ? "bg-red-50 ring-red-300" : "bg-white ring-line"}`}>
            <div className={`text-3xl font-extrabold ${alert ? "text-[#b3261e]" : ""}`}>{n}</div>
            <div className="mt-1 text-sm text-ink-soft">{label}{alert ? " - needs attention" : ""}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
