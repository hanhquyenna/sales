import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { updateMeetingEvent } from "@/lib/calendar";
import { ATTENDEE_STATUS, MEETING_OUTCOMES, parseAttendees, type Attendee } from "@/lib/meetings";
import { backfillOrder, meetingFor, parseJson, parsePrep, parseRoom } from "../shared";

// PATCH /api/meetings/[id] — edit the meeting event and its side data.
//
// Outcome: the customer may pick any HubSpot outcome, but the guarantee
// status (and with it every credit charge / refund) is NOT moved here.
// lib/guarantee.ts only lets an admin/operator report move an order to
// held / no_show / failed (app/api/upgrades/report), and the customer's
// own cancel is limited to a received order inside the 20-minute window
// (app/api/upgrades/cancel). So this route stores `outcome` only and the
// charging rules stay exactly where they are.
const EVENT_KEYS = ["title", "startAt", "durationMin", "videoProvider", "videoLink", "attendees"] as const;

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const meeting = await meetingFor(id, ctx);
  if (!meeting) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ meeting });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const found = await prisma.upgradeOrder.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
  if (!found) return NextResponse.json({ error: "not found" }, { status: 404 });
  const order = await backfillOrder(found, ctx);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  const data: Prisma.UpgradeOrderUpdateInput = {};
  if (typeof body.title === "string") data.title = body.title.slice(0, 300);
  if (body.startAt !== undefined) {
    if (body.startAt === null || body.startAt === "") data.startAt = null;
    else {
      const d = new Date(String(body.startAt));
      if (Number.isNaN(d.getTime())) return NextResponse.json({ error: "Invalid time" }, { status: 400 });
      data.startAt = d;
    }
  }
  if (body.durationMin !== undefined) {
    const n = Math.round(Number(body.durationMin));
    if (!Number.isFinite(n) || n < 5 || n > 480) return NextResponse.json({ error: "Invalid duration" }, { status: 400 });
    data.durationMin = n;
  }
  if (typeof body.videoProvider === "string") data.videoProvider = body.videoProvider || null;
  if (typeof body.videoLink === "string") data.videoLink = body.videoLink.trim().slice(0, 1000) || null;
  if (body.outcome !== undefined) {
    if (!(MEETING_OUTCOMES as readonly string[]).includes(String(body.outcome))) {
      return NextResponse.json({ error: "Invalid outcome" }, { status: 400 });
    }
    data.outcome = String(body.outcome);
  }
  if (Array.isArray(body.attendees)) {
    const list: Attendee[] = parseAttendees(JSON.stringify(body.attendees));
    for (const a of list) if (!(a.status in ATTENDEE_STATUS)) a.status = "awaiting";
    data.attendees = JSON.stringify(list.slice(0, 30));
  }
  if (typeof body.notes === "string") data.notes = body.notes.slice(0, 20000);

  // Room and prep live inside the evidence JSON (keys `room`, `prep`),
  // merged so the booking evidence itself is never touched.
  if (body.room !== undefined || body.prep !== undefined || body.notFit !== undefined) {
    const ev = parseJson(order.evidence);
    if (body.room && typeof body.room === "object") {
      ev.room = parseRoom({ room: body.room });
    }
    if (body.prep && typeof body.prep === "object") {
      const p = parsePrep({ prep: body.prep }, {});
      ev.prep = { callNotes: p.callNotes.slice(0, 20000), company: p.company, talk: p.talk.slice(0, 50) };
    }
    if (typeof body.notFit === "boolean") ev.notFit = body.notFit;
    data.evidence = JSON.stringify(ev);
  }

  if (Object.keys(data).length > 0) {
    await prisma.upgradeOrder.update({ where: { id: order.id }, data });
  }
  let calendar: { ok: boolean; reason?: string } | null = null;
  if (EVENT_KEYS.some((k) => body[k] !== undefined) && order.calendarEventId) {
    calendar = await updateMeetingEvent(order.id).catch(() => ({ ok: false, reason: "error" }));
  }
  const meeting = await meetingFor(order.id, ctx);
  return NextResponse.json({ meeting, calendar });
}
