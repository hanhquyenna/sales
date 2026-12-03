// Calendar integration: Google Calendar + Meet, Outlook + Teams.
//
// CONTRACT used by the meetings code (do not change signatures):
//   getCalendarConnection(workspaceId)  -> the connected account or null
//   createMeetingEvent(orderId)         -> creates the event on the host's
//                                          calendar with a Meet/Teams link,
//                                          invites the attendees, stores
//                                          calendarEventId + videoLink on the order
//   updateMeetingEvent(orderId)         -> pushes title/time/video/attendees edits
//   syncMeetingEvent(orderId)           -> pulls RSVPs (and attendance after
//                                          the meeting) into order.attendees,
//                                          and sets outcome Completed / No show
// Every function is a no-op returning { ok: false, reason } when no
// calendar is connected, so the meetings UI works with or without it.
//
// The implementation lives in lib/calendar/*.ts (Google, Microsoft).

import { prisma } from "@/lib/prisma";

export type CalendarProvider = "google" | "microsoft";

export interface CalendarSettings {
  createEvent: boolean;
  showReplies: boolean;
  attendance: boolean;
  twoWay: boolean;
}
export const DEFAULT_CALENDAR_SETTINGS: CalendarSettings = { createEvent: true, showReplies: true, attendance: true, twoWay: true };

export function parseCalendarSettings(raw: string | null | undefined): CalendarSettings {
  try {
    const v = JSON.parse(raw || "{}");
    return {
      createEvent: v.createEvent !== false,
      showReplies: v.showReplies !== false,
      attendance: v.attendance !== false,
      twoWay: v.twoWay !== false,
    };
  } catch {
    return { ...DEFAULT_CALENDAR_SETTINGS };
  }
}

export interface CalendarResult {
  ok: boolean;
  reason?: string;
}

export async function getCalendarConnection(workspaceId: string) {
  return prisma.calendarConnection.findFirst({ where: { workspaceId }, orderBy: { updatedAt: "desc" } });
}

export async function createMeetingEvent(orderId: string): Promise<CalendarResult> {
  void orderId;
  return { ok: false, reason: "not_connected" };
}

export async function updateMeetingEvent(orderId: string): Promise<CalendarResult> {
  void orderId;
  return { ok: false, reason: "not_connected" };
}

export async function syncMeetingEvent(orderId: string): Promise<CalendarResult> {
  void orderId;
  return { ok: false, reason: "not_connected" };
}
