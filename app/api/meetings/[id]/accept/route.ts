import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { createMeetingEvent } from "@/lib/calendar";
import { needsAccept, parseAttendees } from "@/lib/meetings";
import { backfillOrder, meetingFor } from "../../shared";

// POST /api/meetings/[id]/accept — the customer accepts a new booking:
// acceptedAt is set, the host's own status becomes Accepted, and the
// calendar event (with the video link and invites) is created.
// Moves no credits: charging stays on the guarantee transitions.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const found = await prisma.upgradeOrder.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
  if (!found) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (!needsAccept(found)) {
    return NextResponse.json({ error: "This meeting doesn't need accepting." }, { status: 400 });
  }
  const order = await backfillOrder(found, ctx);
  const attendees = parseAttendees(order.attendees).map((a) => (a.role === "host" ? { ...a, status: "accepted" as const } : a));
  await prisma.upgradeOrder.update({
    where: { id: order.id },
    data: { acceptedAt: new Date(), attendees: JSON.stringify(attendees) },
  });
  const calendar = await createMeetingEvent(order.id).catch(() => ({ ok: false, reason: "error" }));
  const meeting = await meetingFor(order.id, ctx);
  return NextResponse.json({ meeting, calendar });
}
