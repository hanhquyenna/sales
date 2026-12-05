import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { contactKeyOf } from "@/lib/guarantee";
import { createMeetingEvent } from "@/lib/calendar";
import { endOfDay } from "@/lib/tasks";
import { companyNameOf, meetingAttendees, parseLogCall, personNameOf, phoneOf, planTableCall } from "@/lib/calls";

import { callResult, planAfterCall } from "@/lib/call-outcome";
import { getRules, type Rules } from "@/lib/follow-ups";
import { applyEdit, type RecordData } from "@/lib/record-fields";

function recordData(value: unknown): RecordData {
  return value && typeof value === "object" && !Array.isArray(value) ? value as RecordData : {};
}

export const dynamic = "force-dynamic";

async function lastStepFor(db: Prisma.TransactionClient, workspaceId: string, recordId: string, data: RecordData, rules: Rules) {
  const stageStepIds = rules.steps.filter(({ stage }) => stage === (data.stage || "new")).map(({ id }) => id);
  if (!stageStepIds.length) return undefined;
  const editedAt = Date.parse(data._edits?.stage?.at ?? "");
  const task = await db.task.findFirst({
    where: {
      workspaceId,
      recordId,
      stepId: { in: stageStepIds },
      ...(Number.isFinite(editedAt) ? { createdAt: { gte: new Date(editedAt) } } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { stepId: true },
  });
  return task?.stepId ?? undefined;
}

function previousTableCalls(db: Prisma.TransactionClient, workspaceId: string, tableId: string | null, rowId: string | null) {
  return rowId ? db.callLog.count({ where: { workspaceId, tableId, rowId } }) : 0;
}

export async function GET(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const workspaceId = ctx.workspace.id;
  const params = new URL(req.url).searchParams;
  const recordId = params.get("recordId");
  if (!recordId) {
    const previousCalls = await previousTableCalls(prisma, workspaceId, params.get("tableId"), params.get("rowId"));
    return NextResponse.json({ previousCalls });
  }

  const record = await prisma.storeRecord.findFirst({
    where: { id: recordId, workspaceId, kind: "person" },
    select: { data: true },
  });
  if (!record) return NextResponse.json({ error: "person_not_found" }, { status: 404 });
  const data = recordData(JSON.parse(record.data));
  const rules = await getRules(workspaceId);
  const lastStepId = await lastStepFor(prisma, workspaceId, recordId, data, rules);
  const stage = typeof data.stage === "string" && data.stage ? data.stage : undefined;
  return NextResponse.json({ rules, stage, lastStepId });
}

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
  if (input.recordId) {
    const recordId = input.recordId;
    const rules = await getRules(workspace.id);
    const result = await prisma.$transaction(async (tx) => {
      const record = await tx.storeRecord.findFirst({
        where: { id: recordId, workspaceId: workspace.id, kind: "person" },
        select: { data: true },
      });
      if (!record) return null;

      const data = recordData(JSON.parse(record.data));
      const stage = typeof data.stage === "string" && data.stage ? data.stage : undefined;
      const lastStepId = await lastStepFor(tx, workspace.id, recordId, data, rules);
      const plan = planAfterCall(rules, stage, input.outcome, now, { callBackAt: input.callBackAt, lastStepId });
      const personName = personNameOf(data) || input.personName;
      const companyName = companyNameOf(data) || input.companyName;
      await tx.callLog.create({
        data: {
          workspaceId: workspace.id,
          userName: user.name,
          tableId: input.tableId,
          rowId: input.rowId,
          recordId,
          personName,
          companyName,
          phone: phoneOf(data) || input.phone,
          outcome: input.outcome,
          notes: input.notes,
          answers: JSON.stringify({ recordId, findOut: input.findOut, answers: input.answers }),
          durationSec: input.durationSec,
          calledAt: input.calledAt,
        },
      });

      const hasFindOut = Object.keys(input.findOut).length > 0;
      if (plan.moveTo || hasFindOut) {
        const updated = plan.moveTo ? applyEdit(data, "stage", plan.moveTo, user.name, now.toISOString()) : { ...data };
        if (hasFindOut) updated.findOut = { ...recordData(data.findOut), ...input.findOut };
        await tx.storeRecord.update({ where: { id: recordId }, data: { data: JSON.stringify(updated) } });
      }
      await tx.task.updateMany({
        where: { workspaceId: workspace.id, recordId, completedAt: null, type: { in: ["call", "email", "linkedin"] } },
        data: { completedAt: now },
      });
      if (plan.next) {
        await tx.task.create({
          data: {
            workspaceId: workspace.id,
            recordId,
            stepId: plan.next.stepId,
            createdAt: now,
            title: plan.next.title,
            type: plan.next.channel,
            personName,
            companyName,
            dueAt: plan.next.dueAt,
            assignedTo: user.name,
          },
        });
      }
      return plan;
    });
    if (!result) return NextResponse.json({ error: "person_not_found" }, { status: 404 });
    return NextResponse.json({ ok: true, ...callResult(result) });
  }

  const { next, orderId } = await prisma.$transaction(async (tx) => {
    const previousCalls = await previousTableCalls(tx, workspace.id, input.tableId, input.rowId);
    const log = await tx.callLog.create({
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
        answers: JSON.stringify({ findOut: input.findOut, answers: input.answers }),
        durationSec: input.durationSec,
        calledAt: input.calledAt,
      },
    });

    let orderId: string | undefined;
    if (input.meeting && input.tableId && input.rowId) {
      const m = input.meeting;
      const attendees = meetingAttendees(
        m.attendees.length ? m.attendees : [input.personName, user.name],
        { name: input.personName, email: input.personEmail },
        user.name,
        user.email,
      );
      const title = m.title || [input.companyName, workspace.name].filter(Boolean).join(" × ");
      const order = await tx.upgradeOrder.create({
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
      await tx.callLog.update({ where: { id: log.id }, data: { orderId } });
    }

    // Complete existing call tasks due today before creating the next one.
    if (input.rowId) {
      await tx.task.updateMany({
        where: {
          workspaceId: workspace.id,
          rowId: input.rowId,
          type: "call",
          completedAt: null,
          dueAt: { lte: endOfDay(now) },
        },
        data: { completedAt: now },
      });
    }

    const planned = planTableCall(input, previousCalls, now);
    const next = planned ? await tx.task.create({
      data: {
        ...planned,
        workspaceId: workspace.id,
        personName: input.personName,
        companyName: input.companyName,
        tableId: input.tableId,
        rowId: input.rowId,
        assignedTo: user.name,
      },
      select: { title: true, dueAt: true },
    }) : undefined;
    return { next, orderId };
  });

  if (orderId) await createMeetingEvent(orderId).catch(() => undefined);
  return NextResponse.json({ ok: true, ...callResult({ next }) });
}
