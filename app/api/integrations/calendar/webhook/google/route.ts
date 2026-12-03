import { after, NextResponse, type NextRequest } from "next/server";
import { sameSecret, syncCalendarOrders } from "@/lib/calendar/http";
import { googleChannelToken } from "@/lib/calendar/watches";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const watchId = req.headers.get("x-goog-channel-id");
  const watchResource = req.headers.get("x-goog-resource-id");
  const token = req.headers.get("x-goog-channel-token");
  if (!watchId || !watchResource || !sameSecret(googleChannelToken(watchId), token)) {
    return new NextResponse(null, { status: 403 });
  }
  // Google's initial handshake can arrive before the channel has been saved.
  if (req.headers.get("x-goog-resource-state") === "sync") return new NextResponse(null, { status: 204 });
  const connection = await prisma.calendarConnection.findFirst({
    where: { provider: "google", watchId, watchResource, watchExpiresAt: { gt: new Date() } },
    select: { workspaceId: true },
  });
  if (!connection) return new NextResponse(null, { status: 403 });
  after(() => syncCalendarOrders({ ...connection, provider: "google" }).then(() => undefined));
  return new NextResponse(null, { status: 204 });
}
