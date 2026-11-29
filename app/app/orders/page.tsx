import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { fmtCredits } from "@/lib/pricing";
import { isStale, statusLabel } from "@/lib/monitor";

export const dynamic = "force-dynamic";

const PILL: Record<string, string> = {
  received: "pill-grey", in_progress: "pill-yellow", booked: "pill-yellow",
  held: "pill-green", no_show: "pill-red", refunded: "pill-grey", failed: "pill-red",
};

export default async function OrdersPage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const orders = await prisma.upgradeOrder.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "desc" },
    include: { table: { select: { name: true } } },
  });
  return (
    <div>
      <h1 className="text-2xl font-bold">Upgrade orders</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink-soft">
        Booked discovery calls and held meetings, arranged for you. A call counts as booked when the other
        side confirms a time, and as held only when the meeting actually happens - booked is not held, and
        your credits are only final once a meeting is held.
      </p>
      <div className="mt-5 overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
        {orders.length === 0 ? (
          <div className="py-16 text-center text-sm text-ink-soft">No results - select people in a table and choose an upgrade to place your first order.</div>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
              <th className="px-5 py-3">Person</th><th className="px-5 py-3">Company</th><th className="px-5 py-3">Type</th>
              <th className="px-5 py-3">Credits</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Table</th><th className="px-5 py-3">Created</th>
            </tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-line/60 hover:bg-cream/60">
                  <td className="px-5 py-3"><Link href={`/app/orders/${o.id}`} className="font-medium hover:underline">{o.personName}</Link></td>
                  <td className="px-5 py-3">{o.companyName}</td>
                  <td className="px-5 py-3">{o.type === "call" ? "Discovery call" : "Held meeting"}</td>
                  <td className="px-5 py-3">{fmtCredits(o.credits)}</td>
                  <td className="px-5 py-3">
                    <span className={`pill ${PILL[o.status] ?? "pill-grey"}`}>{statusLabel(o.status)}</span>
                    {isStale(o.lastUpdateAt, o.status, o.slaDueAt) && <span className="pill pill-red ml-1.5">Overdue - no report</span>}
                  </td>
                  <td className="px-5 py-3 text-ink-soft">{o.table.name}</td>
                  <td className="px-5 py-3">{o.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
