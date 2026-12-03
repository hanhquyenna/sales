// Server helpers for the Meetings page and /api/meetings/*.
// Derives the meeting view (event fields, attendees, ICP, prep, room,
// HubSpot rows) from an UpgradeOrder plus its source table row.
import type { UpgradeOrder } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { parseDefinition } from "@/lib/guarantee";
import { upgradeStage } from "@/lib/monitor";
import { parseIcpConfig, scoreSubject, subjectFromRow } from "@/lib/icp";
import {
  eventFromEvidence, meetingOutcome, needsAccept, parseAttendees, videoProviderOf,
  type Attendee,
} from "@/lib/meetings";
import type {
  MeetingDTO, MeetingHubSpot, MeetingPrep, MeetingRoom, PersonCard,
} from "@/components/app/meetings/types";

export interface MeetingCtx {
  user: { id: string; name: string; email: string };
  workspace: { id: string; name: string; icpConfig: string | null; aiIcpFields: string | null };
}

type Json = Record<string, unknown>;

export function parseJson(raw: string | null | undefined): Json {
  try {
    const v = JSON.parse(raw || "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {};
  } catch {
    return {};
  }
}

const str = (v: unknown) => (v == null ? "" : String(v));

function pick(data: Json, ...keys: string[]): string {
  for (const k of keys) {
    const v = data[k];
    if (v != null && String(v).trim() !== "") return String(v).trim();
  }
  return "";
}

export function parseRoom(ev: Json): MeetingRoom {
  const r = (ev.room && typeof ev.room === "object" ? ev.room : {}) as Json;
  const files = Array.isArray(r.files)
    ? (r.files as unknown[])
        .filter((f): f is Json => !!f && typeof f === "object")
        .map((f) => ({ label: str(f.label), name: str(f.name) }))
    : [];
  return { files, agenda: str(r.agenda), nextSteps: str(r.nextSteps) };
}

export function parsePrep(ev: Json, row: Json): MeetingPrep {
  const p = (ev.prep && typeof ev.prep === "object" ? ev.prep : {}) as Json;
  const c = (p.company && typeof p.company === "object" ? p.company : {}) as Json;
  const talk = Array.isArray(p.talk)
    ? (p.talk as unknown[])
        .filter((t): t is Json => !!t && typeof t === "object")
        .map((t) => ({ q: str(t.q), done: t.done === true }))
    : [];
  return {
    callNotes: str(p.callNotes),
    company: {
      industry: c.industry != null ? str(c.industry) : pick(row, "industry", "Industry"),
      employees: c.employees != null ? str(c.employees) : pick(row, "size", "employees", "employeeCount", "companySize", "Employees"),
      hiring: c.hiring != null ? str(c.hiring) : pick(row, "hiring", "Hiring"),
    },
    talk,
  };
}

/** Event fields for an order, filling gaps from the evidence (older orders). */
export function derivedEvent(order: UpgradeOrder, ctx: MeetingCtx, row: Json) {
  const ev = eventFromEvidence(order.evidence);
  const startAt = order.startAt ?? ev.startAt;
  const videoLink = order.videoLink ?? ev.videoLink;
  const videoProvider = order.videoProvider ?? videoProviderOf(videoLink);
  const title = order.title || [order.companyName, ctx.workspace.name].filter(Boolean).join(" × ");
  let attendees = parseAttendees(order.attendees);
  if (attendees.length === 0) {
    const outcome = meetingOutcome(order);
    const past = !!startAt && startAt.getTime() < Date.now();
    const prospectStatus: Attendee["status"] =
      past && outcome === "Completed" ? "joined" : past && outcome === "No show" ? "no_show" : "awaiting";
    const hostStatus: Attendee["status"] =
      past && (outcome === "Completed" || outcome === "No show") ? "joined" : order.acceptedAt ? "accepted" : "awaiting";
    attendees = [
      {
        name: order.personName || ev.attendeeName,
        email: ev.attendeeEmail || pick(row, "email", "workEmail", "Email"),
        role: "prospect",
        status: prospectStatus,
      },
      { name: ctx.user.name, email: ctx.user.email, role: "host", status: hostStatus },
    ].filter((a) => a.name) as Attendee[];
  }
  return { title, startAt, videoLink, videoProvider, attendees };
}

/** Persist derived event fields once, so calendar sync sees them. */
export async function backfillOrder(order: UpgradeOrder, ctx: MeetingCtx): Promise<UpgradeOrder> {
  if (order.title && order.startAt && parseAttendees(order.attendees).length > 0) return order;
  const row = await rowDataFor(order);
  const d = derivedEvent(order, ctx, row);
  return prisma.upgradeOrder.update({
    where: { id: order.id },
    data: {
      title: order.title || d.title,
      startAt: order.startAt ?? d.startAt,
      videoLink: order.videoLink ?? (d.videoLink || null),
      videoProvider: order.videoProvider ?? (d.videoProvider || null),
      attendees: parseAttendees(order.attendees).length > 0 ? order.attendees : JSON.stringify(d.attendees),
    },
  });
}

export async function rowDataFor(order: UpgradeOrder): Promise<Json> {
  const row = await prisma.tableRow.findUnique({ where: { id: order.rowId }, select: { data: true } }).catch(() => null);
  return parseJson(row?.data);
}

function isMeetingOrder(order: UpgradeOrder, startAt: Date | null): boolean {
  return !!startAt || !!order.bookedAt || ["booked", "held", "no_show"].includes(order.status);
}

function briefLine(o: UpgradeOrder): string {
  const def = parseDefinition(o.definition);
  const parts: string[] = [o.type === "call" ? "Call" : "Meeting"];
  if (def.titles.length > 0) parts.push(def.titles.join(", "));
  if (def.geography) parts.push(def.geography);
  return parts.join(" · ");
}

const fmtShort = (d: Date) =>
  d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).replace(",", "");

export async function buildMeetings(orders: UpgradeOrder[], ctx: MeetingCtx): Promise<MeetingDTO[]> {
  if (orders.length === 0) return [];
  const rowIds = [...new Set(orders.map((o) => o.rowId))];
  const orderIds = orders.map((o) => o.id);
  const [rows, calls] = await Promise.all([
    prisma.tableRow.findMany({ where: { id: { in: rowIds } }, select: { id: true, data: true } }),
    prisma.callLog
      .findMany({
        where: { workspaceId: ctx.workspace.id, OR: [{ orderId: { in: orderIds } }, { rowId: { in: rowIds } }] },
        orderBy: { calledAt: "desc" },
      })
      .catch(() => []),
  ]);
  const rowMap = new Map(rows.map((r) => [r.id, parseJson(r.data)]));
  const storeIds = [...new Set(rows.map((r) => str(rowMap.get(r.id)?._storeRecordId)).filter(Boolean))];
  const stores = storeIds.length
    ? await prisma.storeRecord.findMany({ where: { id: { in: storeIds }, workspaceId: ctx.workspace.id }, select: { id: true, hubspotId: true } })
    : [];
  const storeHs = new Map(stores.map((s) => [s.id, s.hubspotId]));

  let targeting: Record<string, unknown> | null = null;
  try { targeting = JSON.parse(ctx.workspace.aiIcpFields || "null"); } catch { targeting = null; }
  const icpCfg = parseIcpConfig(ctx.workspace.icpConfig, targeting as never);

  return orders.map((o) => {
    const row = rowMap.get(o.rowId) ?? {};
    const ev = parseJson(o.evidence);
    const d = derivedEvent(o, ctx, row);
    const outcome = meetingOutcome(o);

    // ICP: the source row, with the booking's evidence filling gaps.
    let icp: MeetingDTO["icp"] = null;
    if (icpCfg.rules.length > 0) {
      const subject = subjectFromRow(row);
      if (!subject.employees) subject.employees = pick(row, "size");
      if (!subject.jobTitle) subject.jobTitle = str(ev.attendeeTitle);
      if (!subject.company) subject.company = o.companyName;
      if (!subject.email) subject.email = str(ev.attendeeEmail);
      const r = scoreSubject(icpCfg, subject);
      icp = { score: r.score, band: r.band, matches: r.matches.map((m) => ({ label: m.label, matched: m.matched, points: m.points })) };
    }

    const person: PersonCard = {
      email: pick(row, "email", "workEmail", "Email") || str(ev.attendeeEmail),
      phone: pick(row, "phone", "mobile", "Phone"),
      jobTitle: pick(row, "title", "jobTitle", "job_title", "Title") || str(ev.attendeeTitle),
      company: pick(row, "company", "companyName", "Company") || o.companyName,
      linkedin: pick(row, "linkedin", "linkedinUrl", "LinkedIn"),
    };

    const call = calls.find((c) => c.orderId === o.id) ?? calls.find((c) => c.rowId === o.rowId);
    const contactHs = str(row._hubspotId) || (row._storeRecordId ? storeHs.get(str(row._storeRecordId)) ?? "" : "");
    const companyHs = str(row._hubspotCompanyId);
    const hsEv = (ev.hubspot && typeof ev.hubspot === "object" ? ev.hubspot : {}) as Json;
    const hubspot: MeetingHubSpot = {
      contact: { value: o.personName, status: contactHs ? "Updated" : "" },
      company: { value: o.companyName, status: companyHs ? "Updated" : "" },
      call: call
        ? { value: `${fmtShort(call.calledAt)} · ${call.outcome}`, status: call.hubspotId ? "Logged" : "" }
        : { value: "", status: "" },
      meeting: {
        value: d.startAt ? `${fmtShort(d.startAt)} · ${outcome}` : "",
        status: hsEv.meetingId ? "Logged" : "",
      },
      leadStatus: { value: str(hsEv.leadStatus), status: hsEv.leadStatus ? "Updated" : "" },
      deal: { value: str(hsEv.deal), status: hsEv.dealId ? "Created" : "" },
    };

    return {
      id: o.id,
      type: o.type,
      status: o.status,
      isMeeting: isMeetingOrder(o, d.startAt),
      personName: o.personName,
      companyName: o.companyName,
      title: d.title,
      startAt: d.startAt ? d.startAt.toISOString() : null,
      durationMin: o.durationMin || 30,
      videoProvider: d.videoProvider || "",
      videoLink: d.videoLink || "",
      outcome,
      needsAccept: needsAccept(o),
      attendees: d.attendees,
      notes: o.notes,
      credits: o.credits,
      charged: o.chargedAt != null && o.refundedAt == null,
      calendarProvider: o.calendarProvider ?? "",
      calendarEventId: o.calendarEventId ?? "",
      icp,
      person,
      prep: parsePrep(ev, row),
      room: parseRoom(ev),
      hubspot,
      createdAt: o.createdAt.toISOString(),
      brief: briefLine(o),
      stage: upgradeStage(o.status, o.resolution),
    };
  });
}

export async function meetingFor(orderId: string, ctx: MeetingCtx): Promise<MeetingDTO | null> {
  const o = await prisma.upgradeOrder.findFirst({ where: { id: orderId, workspaceId: ctx.workspace.id } });
  if (!o) return null;
  return (await buildMeetings([o], ctx))[0] ?? null;
}
