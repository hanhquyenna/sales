import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { fmtCredits } from "@/lib/pricing";
import { upgradeStage } from "@/lib/monitor";
import { parseDefinition } from "@/lib/guarantee";
import { getStandardInputs } from "@/lib/standard-inputs";
import { getHubSpotConnection } from "@/lib/hubspot";
import AppPageHeader from "@/components/ui/AppPageHeader";
import BookingSetupPanel from "@/components/app/BookingSetupPanel";

export const dynamic = "force-dynamic";

// AUD-205: the customer's booked-meetings pipeline. One row per upgrade
// order (call or meeting) with its live stage; the stage words come from
// lib/monitor upgradeStage(). No explanatory copy - the columns and chips
// carry the meaning.
function briefLine(o: { type: string; definition: string }): string {
  const def = parseDefinition(o.definition);
  const parts: string[] = [o.type === "call" ? "Call" : "Meeting"];
  if (def.titles.length > 0) parts.push(def.titles.join(", "));
  if (def.geography) parts.push(def.geography);
  return parts.join(" · ");
}

function scheduledLabel(evidence: string): string | null {
  try {
    const ev = JSON.parse(evidence || "{}") as { scheduledAt?: string };
    if (!ev.scheduledAt) return null;
    const d = new Date(ev.scheduledAt);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  } catch {
    return null;
  }
}

export default async function OrdersPage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const [orders, hubspotConn] = await Promise.all([
    prisma.upgradeOrder.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { createdAt: "desc" },
    }),
    getHubSpotConnection(ctx.workspace.id).catch(() => null),
  ]);
  // Booking setup lives in the Meetings part (owner structure
  // correction, 1 Dec 21:52) — the panel edits the registry's booking
  // fields through the one standardized-input accessor.
  const bookingInputs = getStandardInputs(ctx.workspace).fields;
  return (
    <div>
      <AppPageHeader title="Meetings" />
      <div className="mt-5">
        <BookingSetupPanel initialInputs={bookingInputs} hubspotConnected={!!hubspotConn} />
      </div>
      <div className="mt-5 overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
        {orders.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <div className="font-bold">No meetings yet</div>
            <p className="mt-1 text-sm text-ink-soft">Booked calls and meetings will appear here.</p>
            <Link href="/app" className="mt-5 inline-block rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">Open your tables</Link>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
              <th className="px-5 py-3">Contact</th><th className="px-5 py-3">Brief</th>
              <th className="px-5 py-3">Credits</th><th className="px-5 py-3">Stage</th><th className="px-5 py-3">Scheduled</th>
            </tr></thead>
            <tbody>
              {orders.map((o) => {
                const stage = upgradeStage(o.status, o.resolution);
                const scheduled = scheduledLabel(o.evidence);
                return (
                  <tr key={o.id} className="border-b border-line/60 hover:bg-cream/60">
                    <td className="px-5 py-3">
                      <Link href={`/app/orders/${o.id}`} className="font-medium hover:underline">{o.personName}</Link>
                      <span className="block text-xs text-ink-soft">{o.companyName}</span>
                    </td>
                    <td className="max-w-[280px] truncate px-5 py-3 text-ink-soft">{briefLine(o)}</td>
                    <td className="px-5 py-3">{fmtCredits(o.credits)}</td>
                    <td className="px-5 py-3"><span className={`pill ${stage.pill}`}>{stage.label}</span></td>
                    <td className="px-5 py-3">{scheduled ?? "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
