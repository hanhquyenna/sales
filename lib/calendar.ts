import { prisma } from "@/lib/prisma";
import { createHash } from "node:crypto";
import type { CalendarConnection, UpgradeOrder } from "@prisma/client";
import { eventFromEvidence, parseAttendees, videoProviderOf, type Attendee, type MeetingOutcome } from "@/lib/meetings";
import { getGoogleEvent, googleAttendance, googleCalendars, googleEmail, googleOAuth, writeGoogleEvent } from "./calendar/google";
import { getMicrosoftEvent, microsoftAttendance, microsoftCalendars, microsoftEmail, microsoftOAuth, writeMicrosoftEvent } from "./calendar/microsoft";
import { jsonRequest, normalizeEmail, RequestError, type CalendarOption, type EventInput, type RemoteEvent } from "./calendar/shared";

export { mapGoogleResponse, mapGraphResponse } from "./calendar/responses";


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
  return prisma.calendarConnection.findFirst({ where: { workspaceId }, orderBy: { createdAt: "desc" } });
}

export const CALENDAR_PROVIDERS = ["google", "microsoft"] as const;
const oauth = { google: googleOAuth, microsoft: microsoftOAuth };

export function isCalendarProvider(value: unknown): value is CalendarProvider {
  return value === "google" || value === "microsoft";
}

export function calendarConfigured(provider: CalendarProvider) {
  const { id, secret } = oauth[provider].credentials();
  return Boolean(id && secret);
}

export function authUrl(provider: CalendarProvider, state: string, redirectUri: string) {
  const config = oauth[provider];
  const query = new URLSearchParams({
    client_id: config.credentials().id ?? "",
    redirect_uri: redirectUri,
    response_type: "code",
    scope: config.scope,
    state,
    ...(provider === "google" ? { access_type: "offline", prompt: "consent" } : {}),
  });
  return `${config.authorize}?${query}`;
}

async function tokenRequest(provider: CalendarProvider, params: Record<string, string>) {
  const { id, secret } = oauth[provider].credentials();
  if (!id || !secret) throw new Error("not_configured");
  const result = await jsonRequest<{ access_token?: string; refresh_token?: string; expires_in?: number }>(oauth[provider].token, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: id, client_secret: secret, ...params }),
  });
  if (!result.access_token) throw new Error("missing_access_token");
  return {
    accessToken: result.access_token,
    refreshToken: result.refresh_token || "",
    expiresAt: result.expires_in ? new Date(Date.now() + result.expires_in * 1000) : null,
  };
}

export function calendarFailure(error: unknown): CalendarResult & { ok: false } {
  if (error instanceof RequestError) return { ok: false, reason: error.message };
  return { ok: false, reason: "calendar_request_failed" };
}

export async function exchangeCode(provider: CalendarProvider, code: string, redirectUri: string) {
  try {
    const tokens = await tokenRequest(provider, { grant_type: "authorization_code", code, redirect_uri: redirectUri });
    return { ok: true as const, tokens };
  } catch (error) {
    return calendarFailure(error);
  }
}

export function calendarAccountEmail(provider: CalendarProvider, token: string) {
  return provider === "google" ? googleEmail(token) : microsoftEmail(token);
}

const refreshes = new Map<string, Promise<string>>();

async function refreshAccessToken(connection: CalendarConnection) {
  const existing = refreshes.get(connection.id);
  if (existing) return existing;
  const refresh = (async () => {
    const latest = await prisma.calendarConnection.findUnique({ where: { id: connection.id } });
    if (!latest || latest.accountEmail !== connection.accountEmail || !isCalendarProvider(latest.provider)) throw new Error("not_connected");
    if (latest.accessToken !== connection.accessToken && (!latest.expiresAt || latest.expiresAt.getTime() > Date.now() + 60_000)) {
      return latest.accessToken;
    }
    if (!latest.refreshToken) throw new Error("missing_refresh_token");
    const tokens = await tokenRequest(latest.provider, { grant_type: "refresh_token", refresh_token: latest.refreshToken });
    const saved = await prisma.calendarConnection.updateMany({
      where: { id: latest.id, accessToken: latest.accessToken, refreshToken: latest.refreshToken },
      data: { ...tokens, refreshToken: tokens.refreshToken || latest.refreshToken },
    });
    if (saved.count) return tokens.accessToken;
    const updated = await prisma.calendarConnection.findUnique({ where: { id: latest.id } });
    if (!updated) throw new Error("not_connected");
    return updated.accessToken;
  })();
  refreshes.set(connection.id, refresh);
  try {
    return await refresh;
  } finally {
    refreshes.delete(connection.id);
  }
}

export async function withCalendarToken<T>(connection: CalendarConnection, request: (token: string) => Promise<T>): Promise<T> {
  const expiresSoon = connection.expiresAt && connection.expiresAt.getTime() <= Date.now() + 60_000;
  if (expiresSoon) return request(await refreshAccessToken(connection));
  try {
    return await request(connection.accessToken);
  } catch (error) {
    if (!(error instanceof RequestError) || error.status !== 401) throw error;
    return request(await refreshAccessToken(connection));
  }
}

export async function listCalendars(connectionId: string): Promise<
  { ok: true; calendars: CalendarOption[] } | (CalendarResult & { ok: false })
> {
  try {
    const connection = await prisma.calendarConnection.findUnique({ where: { id: connectionId } });
    if (!connection || !isCalendarProvider(connection.provider)) return { ok: false, reason: "not_connected" };
    const calendars = await withCalendarToken(connection, (token) => connection.provider === "google"
      ? googleCalendars(token, connection.accountEmail) : microsoftCalendars(token));
    return { ok: true, calendars };
  } catch (error) {
    return calendarFailure(error);
  }
}

async function orderConnection(order: UpgradeOrder) {
  if (!order.calendarProvider) return getCalendarConnection(order.workspaceId);
  return prisma.calendarConnection.findUnique({
    where: { workspaceId_provider: { workspaceId: order.workspaceId, provider: order.calendarProvider } },
  });
}

function meetingAttendees(order: UpgradeOrder): Attendee[] {
  const attendees = parseAttendees(order.attendees);
  if (attendees.length) return attendees;
  const evidence = eventFromEvidence(order.evidence);
  return evidence.attendeeEmail ? [{
    email: evidence.attendeeEmail,
    name: evidence.attendeeName || order.personName || evidence.attendeeEmail,
    role: "prospect",
    status: "awaiting",
  }] : [];
}

function eventInput(order: UpgradeOrder): EventInput | null {
  const evidence = eventFromEvidence(order.evidence);
  const start = order.startAt ?? evidence.startAt;
  if (!start) return null;
  return {
    title: order.title || order.personName || "Meeting",
    start,
    end: new Date(start.getTime() + order.durationMin * 60_000),
    attendees: meetingAttendees(order).filter((guest) => guest.role !== "host" && guest.email.trim()),
    videoLink: order.videoLink || evidence.videoLink,
  };
}

async function googleEventLocation(token: string, connection: CalendarConnection, eventId: string) {
  const selected = connection.calendarId;
  try {
    return { event: await getGoogleEvent(token, selected, eventId), calendarId: selected };
  } catch (error) {
    if (!(error instanceof RequestError) || error.status !== 404) throw error;
    const calendars = await googleCalendars(token, connection.accountEmail);
    for (const { id } of calendars) {
      if (id === selected) continue;
      try {
        return { event: await getGoogleEvent(token, id, eventId), calendarId: id };
      } catch (lookupError) {
        if (!(lookupError instanceof RequestError) || lookupError.status !== 404) throw lookupError;
      }
    }
    throw error;
  }
}

export async function createMeetingEvent(orderId: string): Promise<CalendarResult> {
  try {
    const order = await prisma.upgradeOrder.findUnique({ where: { id: orderId } });
    if (!order) return { ok: false, reason: "order_not_found" };
    if (order.calendarEventId) return { ok: true };
    const connection = await orderConnection(order);
    if (!connection || !isCalendarProvider(connection.provider)) return { ok: false, reason: "not_connected" };
    if (!parseCalendarSettings(connection.settings).createEvent) return { ok: false, reason: "disabled" };
    const input = eventInput(order);
    if (!input) return { ok: false, reason: "missing_start" };

    const video = order.videoProvider || connection.videoProvider;
    // Provider-side idempotency protects retries after the remote write succeeds.
    const requestId = createHash("sha256").update(order.id).digest("hex");
    const event = await withCalendarToken(connection, async (token) => {
      if (connection.provider === "microsoft") {
        return writeMicrosoftEvent(token, connection.calendarId, input, requestId, video === "teams", true);
      }
      try {
        return await writeGoogleEvent(token, connection.calendarId, input, requestId, video === "google_meet", true);
      } catch (error) {
        if (!(error instanceof RequestError) || error.status !== 409) throw error;
        return getGoogleEvent(token, connection.calendarId, requestId);
      }
    });
    await prisma.upgradeOrder.updateMany({
      where: { id: orderId, calendarEventId: null },
      data: {
        calendarProvider: connection.provider,
        calendarEventId: event.id,
        videoProvider: video,
        videoLink: event.link || input.videoLink,
        calendarSyncedAt: new Date(),
      },
    });
    return { ok: true };
  } catch (error) {
    return calendarFailure(error);
  }
}

export async function updateMeetingEvent(orderId: string): Promise<CalendarResult> {
  try {
    const order = await prisma.upgradeOrder.findUnique({ where: { id: orderId } });
    if (!order) return { ok: false, reason: "order_not_found" };
    const eventId = order.calendarEventId;
    if (!eventId) return { ok: false, reason: "missing_event" };
    const connection = await orderConnection(order);
    if (!connection) return { ok: false, reason: "not_connected" };
    if (!parseCalendarSettings(connection.settings).twoWay) return { ok: false, reason: "disabled" };
    const input = eventInput(order);
    if (!input) return { ok: false, reason: "missing_start" };
    const event = await withCalendarToken(connection, async (token) => {
      if (connection.provider === "microsoft") return writeMicrosoftEvent(token, connection.calendarId, input, eventId, false, false);
      const { calendarId } = await googleEventLocation(token, connection, eventId);
      return writeGoogleEvent(token, calendarId, input, eventId, false, false);
    });
    await prisma.upgradeOrder.updateMany({
      where: { id: orderId, calendarEventId: eventId, updatedAt: order.updatedAt },
      data: { calendarSyncedAt: new Date(), videoLink: event.link || input.videoLink },
    });
    return { ok: true };
  } catch (error) {
    return calendarFailure(error);
  }
}

function pullAttendees(local: Attendee[], remote: RemoteEvent["attendees"], settings: CalendarSettings) {
  if (!remote) return local;
  const existing = new Map(local.map((guest) => [normalizeEmail(guest.email), guest]));
  const guests = remote.map((guest): Attendee => {
    const old = existing.get(normalizeEmail(guest.email));
    return {
      email: guest.email,
      name: guest.name || old?.name || guest.email,
      role: old?.role ?? "guest",
      status: settings.showReplies && old?.status !== "joined" && old?.status !== "no_show"
        ? guest.status : old?.status ?? "awaiting",
    };
  });
  if (!settings.twoWay) {
    const replies = new Map(guests.map((guest) => [normalizeEmail(guest.email), guest.status]));
    return local.map((guest) => ({ ...guest, status: replies.get(normalizeEmail(guest.email)) ?? guest.status }));
  }
  return [...local.filter((guest) => guest.role === "host" || !guest.email), ...guests.filter((guest) => guest.role !== "host")];
}

export async function syncMeetingEvent(orderId: string): Promise<CalendarResult> {
  try {
    const order = await prisma.upgradeOrder.findUnique({ where: { id: orderId } });
    if (!order) return { ok: false, reason: "order_not_found" };
    const eventId = order.calendarEventId;
    if (!eventId) return { ok: false, reason: "missing_event" };
    const connection = await orderConnection(order);
    if (!connection) return { ok: false, reason: "not_connected" };
    const settings = parseCalendarSettings(connection.settings);
    let event: RemoteEvent;
    try {
      event = await withCalendarToken(connection, async (token) => connection.provider === "google"
        ? (await googleEventLocation(token, connection, eventId)).event : getMicrosoftEvent(token, eventId));
    } catch (error) {
      if (!(error instanceof RequestError) || (error.status !== 410 && !(connection.provider === "microsoft" && error.status === 404))) throw error;
      event = { id: eventId, canceled: true };
    }
    const input = eventInput(order);
    const start = event.start && Number.isFinite(Date.parse(event.start)) ? new Date(event.start) : input?.start;
    const end = event.end && Number.isFinite(Date.parse(event.end)) ? new Date(event.end) : input?.end;
    const moved = Boolean(start && input && start.getTime() !== input.start.getTime());
    const link = event.link || order.videoLink;
    const localAttendees = meetingAttendees(order).map((guest): Attendee =>
      moved && (guest.status === "joined" || guest.status === "no_show") ? { ...guest, status: "awaiting" } : guest,
    );
    let attendees = pullAttendees(localAttendees, event.attendees, settings);
    let outcome: MeetingOutcome | undefined = event.canceled ? "Canceled" : moved ? "Rescheduled" : undefined;
    let attendanceFailure: (CalendarResult & { ok: false }) | undefined;
    const nativeVideo = connection.provider === "google" ? "google_meet" : "teams";
    if (!outcome && settings.attendance && link && videoProviderOf(link) === nativeVideo && start && end && end.getTime() < Date.now()) {
      try {
        const attendance = await withCalendarToken(connection, (token) => connection.provider === "google"
          ? googleAttendance(token, link, start, end, event.attendees, event.organizerIdentity) : microsoftAttendance(token, link, start, end));
        if (attendance) {
          attendees = attendees.map((guest) => {
            if (guest.role === "host" || !guest.email) return guest;
            const email = normalizeEmail(guest.email);
            if (attendance.joined.has(email)) return { ...guest, status: "joined" };
            if (guest.status === "joined" || !attendance.canMarkAbsent(email)) return guest;
            return { ...guest, status: "no_show" };
          });
          const guests = attendees.filter((guest) => guest.role !== "host");
          if (guests.length && guests.every((guest) => guest.status === "joined")) outcome = "Completed";
          else if (guests.some((guest) => guest.role === "prospect" && guest.status === "no_show")) outcome = "No show";
        }
      } catch (error) {
        attendanceFailure = calendarFailure(error);
      }
    }
    const saved = await prisma.upgradeOrder.updateMany({
      where: { id: orderId, calendarEventId: eventId, updatedAt: order.updatedAt },
      data: {
        outcome,
        ...(event.canceled ? {} : {
          attendees: JSON.stringify(attendees),
          startAt: start,
          videoLink: link,
          videoProvider: event.link ? videoProviderOf(event.link) || undefined : undefined,
          ...(settings.twoWay ? {
            title: event.title,
            durationMin: start && end && end > start ? Math.round((end.getTime() - start.getTime()) / 60_000) : undefined,
          } : {}),
        }),
        calendarSyncedAt: new Date(),
      },
    });
    if (!saved.count) return { ok: false, reason: "order_changed" };
    return attendanceFailure ?? { ok: true };
  } catch (error) {
    return calendarFailure(error);
  }
}
