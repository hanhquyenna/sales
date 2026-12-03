import { after, NextResponse, type NextRequest } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { sameSecret, syncCalendarOrders } from "@/lib/calendar/http";
import { ensureCalendarWatch } from "@/lib/calendar/watches";
import { requestOrigin } from "@/lib/origin";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const cron = secret && sameSecret(`Bearer ${secret}`, req.headers.get("authorization"));
  const ctx = cron ? null : await getCurrentWorkspace();
  if (!cron && !ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const workspaceId = ctx?.workspace.id;
  const origin = requestOrigin(req);
  after(async () => {
    const connections = await prisma.calendarConnection.findMany({ where: { workspaceId } });
    for (const connection of connections) await ensureCalendarWatch(connection, origin);
  });
  return NextResponse.json(await syncCalendarOrders({ workspaceId, window: true }));
}
