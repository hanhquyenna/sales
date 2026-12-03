import { timingSafeEqual } from "node:crypto";
import type { CalendarConnection } from "@prisma/client";
import { parseCalendarSettings, syncMeetingEvent, type CalendarProvider } from "@/lib/calendar";
import { prisma } from "@/lib/prisma";

export function sameSecret(expected: string | null | undefined, received: string | null | undefined) {
  if (!expected || !received) return false;
  const left = Buffer.from(expected);
  const right = Buffer.from(received);
  return left.length === right.length && timingSafeEqual(left, right);
}

export const calendarApiPath = "/api/integrations/calendar";
export const calendarSettingsPath = "/app/settings/calendar";

export function stateCookie(provider: CalendarProvider) {
  return `beeblast_calendar_${provider}_state`;
}

export function callbackUri(origin: string, provider: CalendarProvider) {
  return `${origin}${calendarApiPath}/${provider}/callback`;
}

export function connectionView(connection: CalendarConnection) {
  const { id, provider, accountEmail, calendarId, calendarName, videoProvider } = connection;
  return { id, provider, accountEmail, calendarId, calendarName, videoProvider, settings: parseCalendarSettings(connection.settings) };
}

export async function syncCalendarOrders(filter: { workspaceId?: string; provider?: string; eventId?: string; window?: boolean }) {
  const now = Date.now();
  const day = 86_400_000;
  const orders = await prisma.upgradeOrder.findMany({
    where: {
      workspaceId: filter.workspaceId,
      calendarProvider: filter.provider,
      calendarEventId: filter.eventId ?? { not: null },
      ...(filter.window ? { startAt: { gte: new Date(now - 2 * day), lte: new Date(now + 30 * day) } } : {}),
    },
    select: { id: true },
  });
  let synced = 0;
  for (let offset = 0; offset < orders.length; offset += 5) {
    const results = await Promise.all(orders.slice(offset, offset + 5).map(({ id }) => syncMeetingEvent(id)));
    synced += results.filter((result) => result.ok).length;
  }
  return { synced, failed: orders.length - synced };
}
