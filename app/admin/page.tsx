import Link from "next/link";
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
  // Batch D (SW-13): every card that counts rows links to the exact
  // list it counted — a flagged "Orders stale" card used to be a dead
  // end. "Workspaces" has no admin page of its own (workspaces are
  // reached through their owner on /admin/users), so it stays a plain
  // count rather than a link that lands somewhere wrong.
  const cards: Array<{ label: string; n: number; alert?: boolean; href?: string }> = [
    { label: "Users", n: users, href: "/admin/users" },
    { label: "Workspaces", n: workspaces },
    { label: "Vendor accounts", n: vendors, href: "/admin/vendors" },
    { label: "Jobs (latest 500)", n: jobs.length, href: "/admin/jobs" },
    { label: "Jobs failed", n: jobs.filter((j) => j.status === "failed").length, href: "/admin/jobs" },
    { label: "Jobs stale", n: staleJobs, alert: staleJobs > 0, href: "/admin/jobs" },
    { label: "Upgrade orders", n: orders.length, href: "/admin/orders" },
    { label: "Orders held", n: orders.filter((o) => o.status === "held").length, href: "/admin/orders?filter=held" },
    { label: "Orders no-show", n: orders.filter((o) => o.status === "no_show").length, alert: orders.some((o) => o.status === "no_show"), href: "/admin/orders?filter=no_show" },
    { label: "Orders stale", n: staleOrders, alert: staleOrders > 0, href: "/admin/orders?filter=stale" },
  ];
  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-tight">Overview</h1>
      <p className="mt-1 text-sm text-ink-soft">Two-way monitoring: stale = no verified report for 24h or past SLA. Failed and stale work is flagged red - it must be unmissable.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, n, alert, href }) => {
          const body = (
            <>
              <div className={`text-3xl font-extrabold ${alert ? "text-[#b3261e]" : ""}`}>{n}</div>
              <div className="mt-1 text-sm text-ink-soft">{label}{alert ? " - needs attention" : ""}</div>
            </>
          );
          const cls = `rounded-2xl p-5 ring-1 block ${alert ? "bg-red-50 ring-red-300" : "bg-white ring-line"}`;
          return href ? (
            <Link key={label} href={href} className={`${cls} transition hover:ring-ink-soft/50`}>{body}</Link>
          ) : (
            <div key={label} className={cls}>{body}</div>
          );
        })}
      </div>
    </div>
  );
}
