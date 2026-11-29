import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { fmtCredits } from "@/lib/pricing";
import { disputeEndsAt, parseHistory, statusLabel } from "@/lib/monitor";
import { parseDefinition } from "@/lib/guarantee";
import ResolveButtons from "@/components/app/ResolveButtons";

export const dynamic = "force-dynamic";

const PILL: Record<string, string> = {
  received: "pill-grey", in_progress: "pill-yellow", booked: "pill-yellow",
  held: "pill-green", no_show: "pill-red", refunded: "pill-grey", failed: "pill-red",
};

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const { id } = await params;
  const order = await prisma.upgradeOrder.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
    include: { table: { select: { name: true, id: true } } },
  });
  if (!order) notFound();
  const history = parseHistory(order.statusHistory);
  const def = parseDefinition(order.definition);
  const ev = JSON.parse(order.evidence || "{}") as Record<string, any>;
  const disputeEnd = order.heldAt ? disputeEndsAt(order.heldAt) : null;
  const disputeDaysLeft = disputeEnd ? Math.max(0, Math.ceil((disputeEnd.getTime() - Date.now()) / 86400000)) : null;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-center gap-2 text-sm text-ink-soft">
        <Link href="/app/orders" className="hover:underline">Upgrade orders</Link> <span>/</span>
        <span className="font-semibold text-ink">{order.personName}</span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{order.type === "call" ? "Book discovery call" : "Book held meeting"} - {order.personName}</h1>
        <span className={`pill ${PILL[order.status] ?? "pill-grey"}`}>{statusLabel(order.status)}</span>
      </div>
      <p className="mt-1 text-sm text-ink-soft">
        {order.companyName} · {fmtCredits(order.credits)} credits · from table{" "}
        <Link href={`/app/tables/${order.table.id}`} className="underline">{order.table.name}</Link>
        {order.assignedTo ? ` · Supplier/operator: ${order.assignedTo}` : ""}
      </p>

      {order.status === "no_show" && (
        <div className="mt-5 rounded-[24px] bg-red-50 p-5 ring-1 ring-red-200">
          <div className="font-bold text-red-900">This meeting was a no-show - choose what happens next</div>
          <p className="mt-1 text-sm text-red-900/80">Charge is not final yet (it is only final when Held). Choose a free reschedule, or get all credits back.</p>
          <div className="mt-3"><ResolveButtons orderId={order.id} credits={order.credits} /></div>
        </div>
      )}

      {order.status === "held" && disputeEnd && (
        <div className="mt-5 rounded-[24px] bg-white p-5 ring-1 ring-line">
          <div className="font-bold">Dispute window</div>
          <p className="mt-1 text-sm text-ink-soft">
            Meeting held at {order.heldAt?.toLocaleString("en-GB")}. You can dispute this delivery until{" "}
            <b>{disputeEnd.toLocaleString("en-GB")}</b> ({disputeDaysLeft} day{disputeDaysLeft === 1 ? "" : "s"} left).
          </p>
        </div>
      )}

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-[24px] bg-white p-5 ring-1 ring-line">
          <div className="font-bold">Acceptance definition (intake)</div>
          <dl className="mt-2 space-y-1.5 text-sm">
            <div><dt className="inline font-semibold">Titles: </dt><dd className="inline">{def.titles.join(", ") || "-"}</dd></div>
            <div><dt className="inline font-semibold">Seniority: </dt><dd className="inline">{def.seniority.join(", ") || "-"}</dd></div>
            <div><dt className="inline font-semibold">Company size: </dt><dd className="inline">{def.companySize || "-"}</dd></div>
            <div><dt className="inline font-semibold">Industry: </dt><dd className="inline">{def.industry || "-"}</dd></div>
            <div><dt className="inline font-semibold">Geography: </dt><dd className="inline">{def.geography || "-"}</dd></div>
            <div><dt className="inline font-semibold">Exclusions: </dt><dd className="inline">{def.exclusions.join(", ") || "-"}</dd></div>
            <div><dt className="inline font-semibold">Calendar link: </dt><dd className="inline">{def.calendarLink || "-"}</dd></div>
          </dl>
        </div>
        <div className="rounded-[24px] bg-white p-5 ring-1 ring-line">
          <div className="font-bold">Delivery evidence (verified reports)</div>
          {Object.keys(ev).length === 0 ? (
            <p className="mt-2 text-sm text-ink-soft">No evidence yet - status moves only when the supplier reports back with evidence.</p>
          ) : (
            <dl className="mt-2 space-y-1.5 text-sm">
              {ev.scheduledAt && <div><dt className="inline font-semibold">Scheduled: </dt><dd className="inline">{new Date(ev.scheduledAt).toLocaleString("en-GB")}</dd></div>}
              {ev.attendeeName && <div><dt className="inline font-semibold">Attendee: </dt><dd className="inline">{ev.attendeeName} ({ev.attendeeEmail})</dd></div>}
              {ev.attendeeTitle && <div><dt className="inline font-semibold">Title: </dt><dd className="inline">{ev.attendeeTitle} · {ev.attendeeCompany}</dd></div>}
              {ev.meetingLink && <div><dt className="inline font-semibold">Meeting: </dt><dd className="inline break-all">{ev.meetingLink}</dd></div>}
              {ev.supplier && <div><dt className="inline font-semibold">Supplier: </dt><dd className="inline">{ev.supplier}</dd></div>}
              {order.bookedAt && <div><dt className="inline font-semibold">Booked at: </dt><dd className="inline">{order.bookedAt.toLocaleString("en-GB")}</dd></div>}
              {order.heldAt && <div><dt className="inline font-semibold">Held at: </dt><dd className="inline">{order.heldAt.toLocaleString("en-GB")}</dd></div>}
            </dl>
          )}
        </div>
      </div>

      <div className="mt-5 rounded-[24px] bg-white p-5 ring-1 ring-line">
        <div className="font-bold">Status timeline</div>
        <p className="text-xs text-ink-soft">Derived only from verified reports - never from the initial dispatch.</p>
        <ol className="mt-3 space-y-3">
          {history.map((h, i) => (
            <li key={i} className="flex gap-3">
              <span className={`pill ${PILL[h.status] ?? "pill-grey"} h-fit`}>{statusLabel(h.status)}</span>
              <div className="text-sm">
                <div>{h.note || "-"}</div>
                <div className="text-xs text-ink-soft">{new Date(h.at).toLocaleString("en-GB")} · {h.actor}</div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
