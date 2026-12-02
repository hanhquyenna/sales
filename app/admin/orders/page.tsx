import { prisma } from "@/lib/prisma";
import { isStale, ORDER_FILTERS, type OrderFilter } from "@/lib/monitor";
import AdminOrders, { type OrderRow } from "@/components/app/AdminOrders";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const orders = await prisma.upgradeOrder.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  const wsIds = [...new Set(orders.map((o) => o.workspaceId))];
  const workspaces = await prisma.workspace.findMany({ where: { id: { in: wsIds } }, select: { id: true, name: true, ownerId: true } });
  const wsName = new Map(workspaces.map((w) => [w.id, w.name]));
  const wsOwner = new Map(workspaces.map((w) => [w.id, w.ownerId]));
  const rows: OrderRow[] = orders.map((o) => ({
    id: o.id, personName: o.personName, companyName: o.companyName, type: o.type, credits: o.credits,
    status: o.status, workspaceName: wsName.get(o.workspaceId) ?? o.workspaceId,
    ownerId: wsOwner.get(o.workspaceId) ?? null,
    assignedTo: o.assignedTo, lastUpdateAt: o.lastUpdateAt.toISOString(),
    slaDueAt: o.slaDueAt?.toISOString() ?? null,
    stale: isStale(o.lastUpdateAt, o.status, o.slaDueAt),
  }));
  // Batch D: the Admin Overview cards deep-link here (?filter=stale
  // etc.) so a flagged count lands on the exact rows it counted. An
  // unknown filter value falls back to "all" — never a blank table.
  const { filter } = await searchParams;
  const initialFilter: OrderFilter = (ORDER_FILTERS as readonly string[]).includes(filter ?? "")
    ? (filter as OrderFilter)
    : "all";
  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-tight">Orders - guarantee monitoring</h1>
      <p className="mt-1 max-w-3xl text-sm text-ink-soft">
        State machine: received → in_progress → booked → held / no_show / failed. Booked needs invite evidence validated against the order definition;
        booked makes a call's charge final; held needs the time passed + attendance confirmed and makes a meeting's charge final (7-day dispute window starts). No-show waits for the customer's replace/refund choice.
      </p>
      <div className="mt-5"><AdminOrders orders={rows} initialFilter={initialFilter} /></div>
    </div>
  );
}
