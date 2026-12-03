import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { getStandardInputs } from "@/lib/standard-inputs";
import { getHubSpotConnection } from "@/lib/hubspot";
import { buildPlatformAi } from "@/lib/ai-vertex";
import AppPageHeader from "@/components/ui/AppPageHeader";
import BookingSetupPanel from "@/components/app/BookingSetupPanel";
import MeetingsView, { type Tab, type View } from "@/components/app/meetings/MeetingsView";
import { buildMeetings } from "@/app/api/meetings/shared";

export const dynamic = "force-dynamic";

// AUD-205: the customer's booked-meetings pipeline. One row per upgrade
// order. Meetings (booked and later) show as List / Board / Calendar with
// a detail panel (?id=); the original orders table lives under the
// Orders tab. Booking setup opens from "+ Book meetings" (?setup=1) and
// stays open when there is nothing booked yet.
const VIEWS: View[] = ["list", "board", "calendar"];
const TABS: Tab[] = ["all", "needs", "upcoming", "past", "orders"];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : (sp[k] as string | undefined)) ?? "";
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
  const setup = <BookingSetupPanel initialInputs={bookingInputs} hubspotConnected={!!hubspotConn} />;

  if (orders.length === 0) {
    return (
      <div>
        <AppPageHeader title="Meetings" />
        <div className="mt-5">{setup}</div>
        <div className="mt-5 overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
          <div className="px-6 py-10 text-center">
            <div className="font-bold">No meetings yet</div>
            <p className="mt-1 text-sm text-ink-soft">Booked calls and meetings will appear here.</p>
            <Link href="/app" className="mt-5 inline-block rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">Open your tables</Link>
          </div>
        </div>
      </div>
    );
  }

  const meetings = await buildMeetings(orders, ctx);
  const view = (VIEWS as string[]).includes(one("view")) ? (one("view") as View) : "list";
  const hasMeetings = meetings.some((m) => m.isMeeting);
  const tabParam = one("tab");
  const tab: Tab = (TABS as string[]).includes(tabParam) ? (tabParam as Tab) : hasMeetings ? "all" : "orders";
  const id = one("id");
  const week = one("week");

  return (
    <MeetingsView
      initial={meetings}
      initialView={view}
      initialTab={tab}
      initialId={id && meetings.some((m) => m.id === id) ? id : null}
      initialSetup={one("setup") === "1" || !hasMeetings}
      initialWeek={/^\d{4}-\d{2}-\d{2}$/.test(week) ? week : null}
      initialNow={Date.now()}
      aiAvailable={buildPlatformAi().available()}
      setup={setup}
    />
  );
}
