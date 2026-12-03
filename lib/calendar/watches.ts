import { createHmac, randomBytes, randomUUID } from "node:crypto";
import type { CalendarConnection } from "@prisma/client";
import { withCalendarToken } from "@/lib/calendar";
import { prisma } from "@/lib/prisma";
import { googleOAuth } from "./google";
import { calendarApiPath } from "./http";
import { api } from "./shared";

const google = "https://www.googleapis.com/calendar/v3";
const graph = "https://graph.microsoft.com/v1.0";

export function googleChannelToken(channel: string) {
  const secret = googleOAuth.credentials().secret;
  return secret ? createHmac("sha256", secret).update(channel).digest("hex") : null;
}

export async function stopCalendarWatch(connection: CalendarConnection) {
  if (!connection.watchId) return;
  await withCalendarToken(connection, (token) => connection.provider === "google"
    ? api(`${google}/channels/stop`, token, "POST", { id: connection.watchId, resourceId: connection.watchResource })
    : api(`${graph}/subscriptions/${encodeURIComponent(connection.watchId!)}`, token, "DELETE")).catch(() => undefined);
}

export async function ensureCalendarWatch(connection: CalendarConnection, origin: string) {
  if (!origin.startsWith("https://")) return;
  if (connection.watchExpiresAt && connection.watchExpiresAt.getTime() > Date.now() + 24 * 60 * 60_000) return;
  try {
    const webhook = `${origin}${calendarApiPath}/webhook/${connection.provider}`;
    const watch = await withCalendarToken(connection, async (token) => {
      if (connection.provider === "google") {
        const id = randomUUID();
        const channelToken = googleChannelToken(id);
        if (!channelToken) return null;
        const result = await api<{ id: string; resourceId: string; expiration: string }>(
          `${google}/calendars/${encodeURIComponent(connection.calendarId)}/events/watch`, token, "POST",
          { id, type: "web_hook", address: webhook, token: channelToken, params: { ttl: "604800" } },
        );
        return { watchId: result.id, watchResource: result.resourceId, watchExpiresAt: new Date(Number(result.expiration)) };
      }
      const expirationDateTime = new Date(Date.now() + 6 * 24 * 60 * 60_000).toISOString();
      if (connection.watchId && connection.watchExpiresAt && connection.watchExpiresAt > new Date()) {
        const renewed = await api<{ expirationDateTime: string }>(
          `${graph}/subscriptions/${encodeURIComponent(connection.watchId)}`, token, "PATCH", { expirationDateTime },
        );
        return { watchId: connection.watchId, watchResource: connection.watchResource, watchExpiresAt: new Date(renewed.expirationDateTime) };
      }
      const clientState = randomBytes(32).toString("hex");
      const result = await api<{ id: string; expirationDateTime: string }>(`${graph}/subscriptions`, token, "POST", {
        changeType: "updated,deleted",
        resource: "/me/events",
        notificationUrl: webhook,
        clientState,
        expirationDateTime,
      });
      return { watchId: result.id, watchResource: clientState, watchExpiresAt: new Date(result.expirationDateTime) };
    });
    if (!watch) return;
    const saved = await prisma.calendarConnection.updateMany({
      where: { id: connection.id, calendarId: connection.calendarId, accountEmail: connection.accountEmail, watchId: connection.watchId, watchExpiresAt: connection.watchExpiresAt },
      data: watch,
    });
    if (!saved.count && watch.watchId !== connection.watchId) await stopCalendarWatch({ ...connection, ...watch });
    if (saved.count && connection.watchId && watch.watchId !== connection.watchId) await stopCalendarWatch(connection);
  } catch {
    // Periodic sync continues while a subscription is unavailable.
  }
}
