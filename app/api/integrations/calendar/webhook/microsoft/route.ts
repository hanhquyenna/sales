import { after, NextResponse, type NextRequest } from "next/server";
import { sameSecret, syncCalendarOrders } from "@/lib/calendar/http";
import { prisma } from "@/lib/prisma";

interface Notification {
  subscriptionId?: string;
  clientState?: string;
  resourceData?: { id?: string };
  resource?: string;
}

export async function POST(req: NextRequest) {
  const validation = req.nextUrl.searchParams.get("validationToken");
  if (validation !== null) return new NextResponse(validation, { headers: { "Content-Type": "text/plain" } });
  const body = await req.json().catch(() => null);
  if (!Array.isArray(body?.value) || !body.value.length) return new NextResponse(null, { status: 400 });

  const matches = new Map<string, { workspaceId: string; eventId: string }>();
  for (const item of body.value as Notification[]) {
    if (typeof item?.subscriptionId !== "string" || typeof item.clientState !== "string") continue;
    const connection = await prisma.calendarConnection.findFirst({
      where: { provider: "microsoft", watchId: item.subscriptionId, watchExpiresAt: { gt: new Date() } },
      select: { workspaceId: true, watchResource: true },
    });
    if (!connection || !sameSecret(connection.watchResource, item.clientState)) continue;
    const path = typeof item.resource === "string" ? item.resource : "";
    const pathId = /\/events\/([^/?]+)$/i.exec(path)?.[1] ?? /\/events\('([^']+)'\)$/i.exec(path)?.[1];
    let eventId = item.resourceData?.id;
    if (!eventId && pathId) {
      try {
        eventId = decodeURIComponent(pathId);
      } catch {
        continue;
      }
    }
    if (typeof eventId === "string" && eventId) matches.set(JSON.stringify([connection.workspaceId, eventId]), {
      workspaceId: connection.workspaceId, eventId,
    });
  }
  if (!matches.size) return new NextResponse(null, { status: 403 });
  after(async () => {
    for (const match of matches.values()) await syncCalendarOrders({ ...match, provider: "microsoft" });
  });
  return new NextResponse(null, { status: 202 });
}
