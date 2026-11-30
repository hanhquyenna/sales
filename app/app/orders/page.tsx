import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { fmtCredits, UPGRADES } from "@/lib/pricing";
import { isStale, statusLabel } from "@/lib/monitor";
import AppPageHeader from "@/components/ui/AppPageHeader";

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
      <AppPageHeader title="Upgrade orders" subClassName="max-w-2xl" sub={<>
        Booked discovery calls and held meetings, arranged for you. A call counts as booked when the other
        side confirms a time, and as held only when the meeting actually happens - booked is not held.
        Placing an order costs nothing - a discovery call is {fmtCredits(UPGRADES.call.credits)} credits
        per person, charged when the call is booked (invitation sent and accepted), and a held meeting
        {fmtCredits(UPGRADES.meeting.credits)} per person, charged only when the meeting is held and qualifies.
      </>} />
      <div className="mt-5 overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
        {orders.length === 0 ? (
          <div className="px-6 py-10">
            <div className="text-center">
              <div className="font-bold">No orders yet</div>
              <p className="mx-auto mt-1 max-w-md text-sm text-ink-soft">
                Upgrade orders turn people in your tables into booked calls and held meetings. Here is how they work:
              </p>
            </div>
            <div className="mx-auto mt-6 grid max-w-3xl gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-cream p-4 ring-1 ring-line">
                <div className="text-xs font-bold uppercase tracking-wider text-ink-soft">Step 1</div>
                <div className="mt-1 font-semibold">Pick people in a table</div>
                <p className="mt-1 text-sm text-ink-soft">Open any table and tick the people you want to meet - your sample table is a good place to start.</p>
              </div>
              <div className="rounded-2xl bg-cream p-4 ring-1 ring-line">
                <div className="text-xs font-bold uppercase tracking-wider text-ink-soft">Step 2</div>
                <div className="mt-1 font-semibold">Book a call or a meeting</div>
                <p className="mt-1 text-sm text-ink-soft">
                  Choose {UPGRADES.call.label} ({fmtCredits(UPGRADES.call.credits)} credits per person) or{" "}
                  {UPGRADES.meeting.label} ({fmtCredits(UPGRADES.meeting.credits)} credits per person) in the bar that appears.
                </p>
              </div>
              <div className="rounded-2xl bg-cream p-4 ring-1 ring-line">
                <div className="text-xs font-bold uppercase tracking-wider text-ink-soft">Step 3</div>
                <div className="mt-1 font-semibold">Pay only when it happens</div>
                <p className="mt-1 text-sm text-ink-soft">Nothing is charged to place the order - a booked call is charged when it is booked, a held meeting only when it is held and qualifies. If your balance is below the order price then, top up first. A call that never happens is never charged.</p>
              </div>
            </div>
            <div className="mt-6 text-center">
              <Link href="/app" className="inline-block rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">Open your tables</Link>
            </div>
          </div>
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
