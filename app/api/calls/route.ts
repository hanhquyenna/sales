import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { contactKeyOf } from "@/lib/guarantee";
import { createMeetingEvent } from "@/lib/calendar";
import { endOfDay } from "@/lib/tasks";
import { autoCallTask, followUpTask, meetingAttendees, parseLogCall } from "@/lib/calls";

export const dynamic = "force-dynamic";

// Log a call (Calls page > End call > Log call).
//  - one CallLog row;
//  - Meeting booked -> an UpgradeOrder of type "meeting" (0 credits,
//    booked, accepted now) and a calendar event via lib/calendar;
//  - No answer / Left voicemail -> the next call task in 2 days, up to 3
//    attempts for this person (lib/calls autoCallTask);
//  - the Follow-up switch -> a call task in 2 days.
// HubSpot: lib/hubspot.ts has no engagement (call log) helper yet, so the
// call is not pushed there.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { user, workspace } = ctx;
  const body = await req.json().catch(() => null);
  const parsed = parseLogCall(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const input = parsed.input;

  // The person's table and row must be this workspace's.
  if (input.tableId) {
    const table = await prisma.dataTable.findFirst({ where: { id: input.tableId, workspaceId: workspace.id }, select: { id: true } });
    if (!table) return NextResponse.json({ error: "table_not_found" }, { status: 404 });
    if (input.rowId) {
      const row = await prisma.tableRow.findFirst({ where: { id: input.rowId, tableId: input.tableId }, select: { id: true } });
      if (!row) return NextResponse.json({ error: "row_not_found" }, { status: 404 });
    }
  } else if (input.rowId) {
    return NextResponse.json({ error: "table_required" }, { status: 400 });
  }
  if (input.meeting && (!input.tableId || !input.rowId)) {
    return NextResponse.json({ error: "person_required_for_meeting" }, { status: 400 });
  }

  const now = new Date();
  const previousCalls = input.rowId
    ? await prisma.callLog.count({ where: { workspaceId: workspace.id, rowId: input.rowId } })
    : 0;

  const log = await prisma.callLog.create({
    data: {
      workspaceId: workspace.id,
      userName: user.name,
      tableId: input.tableId,
      rowId: input.rowId,
      personName: input.personName,
      companyName: input.companyName,
      phone: input.phone,
      outcome: input.outcome,
      notes: input.notes,
      answers: JSON.stringify(input.answers),
      durationSec: input.durationSec,
      calledAt: input.calledAt,
    },
  });

  let orderId: string | null = null;
  let calendar: { ok: boolean; reason?: string } | null = null;
  if (input.meeting && input.tableId && input.rowId) {
    const m = input.meeting;
    const attendees = meetingAttendees(
      m.attendees.length ? m.attendees : [input.personName, user.name],
      { name: input.personName, email: input.personEmail },
      user.name,
      user.email,
    );
    const title = m.title || [input.companyName, workspace.name].filter(Boolean).join(" × ");
    const order = await prisma.upgradeOrder.create({
      data: {
        workspaceId: workspace.id,
        tableId: input.tableId,
        rowId: input.rowId,
        personName: input.personName,
        companyName: input.companyName,
        type: "meeting",
        credits: 0,
        status: "booked",
        definition: "{}",
        contactKey: contactKeyOf(input.personName, input.companyName),
        statusHistory: JSON.stringify([{ status: "booked", at: now.toISOString(), note: "Booked on a call", actor: user.name }]),
        lastUpdateAt: now,
        bookedAt: now,
        acceptedAt: now,
        evidence: JSON.stringify({
          scheduledAt: m.startAt.toISOString(),
          attendeeName: input.personName,
          attendeeEmail: input.personEmail,
          attendeeCompany: input.companyName,
        }),
        outcome: "Scheduled",
        title,
        startAt: m.startAt,
        durationMin: m.durationMin,
        videoProvider: m.location,
        attendees: JSON.stringify(attendees),
        notes: input.notes,
      },
    });
    orderId = order.id;
    await prisma.callLog.update({ where: { id: log.id }, data: { orderId } });
    calendar = await createMeetingEvent(order.id).catch(() => ({ ok: false, reason: "error" }));
  }

  const tasks: Array<{ id: string; title: string; dueAt: Date; attempt: number }> = [];
  const auto = autoCallTask(input.outcome, input.personName, previousCalls + 1, now);
  const plan = [auto, input.followUp && !auto ? followUpTask(input.personName, now) : null].filter(Boolean);
  for (const t of plan) {
    if (!t) continue;
    const task = await prisma.task.create({
      data: {
        workspaceId: workspace.id,
        title: t.title,
        type: t.type,
        personName: input.personName,
        companyName: input.companyName,
        tableId: input.tableId,
        rowId: input.rowId,
        dueAt: t.dueAt,
        assignedTo: user.name,
        attempt: t.attempt,
      },
    });
    tasks.push({ id: task.id, title: task.title, dueAt: task.dueAt, attempt: task.attempt });
  }

  // A call logged against an open call task for this person completes it.
  if (input.rowId) {
    await prisma.task.updateMany({
      where: {
        workspaceId: workspace.id,
        rowId: input.rowId,
        type: "call",
        completedAt: null,
        dueAt: { lte: endOfDay(now) },
        id: { notIn: tasks.map((t) => t.id) },
      },
      data: { completedAt: now },
    });
  }

  return NextResponse.json({ ok: true, callLogId: log.id, orderId, calendar, tasks });
}
