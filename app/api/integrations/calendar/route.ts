import { after, NextResponse, type NextRequest } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { CALENDAR_PROVIDERS, calendarConfigured, DEFAULT_CALENDAR_SETTINGS, listCalendars, parseCalendarSettings } from "@/lib/calendar";
import { connectionView } from "@/lib/calendar/http";
import { ensureCalendarWatch, stopCalendarWatch } from "@/lib/calendar/watches";
import { requestOrigin } from "@/lib/origin";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const where = { workspaceId: ctx.workspace.id };
  const id = req.nextUrl.searchParams.get("connectionId");
  if (id) {
    const connection = await prisma.calendarConnection.findFirst({ where: { ...where, id }, select: { id: true } });
    if (!connection) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const result = await listCalendars(id);
    return NextResponse.json(result, { status: result.ok ? 200 : 502 });
  }
  const connections = await prisma.calendarConnection.findMany({ where, orderBy: { createdAt: "asc" } });
  const configured = Object.fromEntries(CALENDAR_PROVIDERS.map((provider) => [provider, calendarConfigured(provider)]));
  return NextResponse.json({ connections: connections.map(connectionView), configured });
}

export async function PATCH(req: NextRequest) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body.connectionId !== "string") {
    return NextResponse.json({ error: "Invalid settings" }, { status: 400 });
  }
  const connection = await prisma.calendarConnection.findFirst({ where: { id: body.connectionId, workspaceId: ctx.workspace.id } });
  if (!connection) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let calendarName: string | undefined;
  let calendarId: string | undefined;
  if (body.calendarId !== undefined) {
    if (typeof body.calendarId !== "string" || !body.calendarId) return NextResponse.json({ error: "Invalid calendar" }, { status: 400 });
    const options = await listCalendars(connection.id);
    if (!options.ok) return NextResponse.json({ error: "Could not load calendars" }, { status: 502 });
    const option = options.calendars.find((item) => item.id === body.calendarId);
    if (!option) return NextResponse.json({ error: "Invalid calendar" }, { status: 400 });
    calendarId = option.id;
    calendarName = option.name;
  }
  if (body.videoProvider !== undefined && body.videoProvider !== "google_meet" && body.videoProvider !== "teams") {
    return NextResponse.json({ error: "Invalid video setting" }, { status: 400 });
  }
  let settings: string | undefined;
  if (body.settings !== undefined) {
    if (!body.settings || typeof body.settings !== "object" || Array.isArray(body.settings) ||
      Object.entries(body.settings).some(([key, value]) => !Object.hasOwn(DEFAULT_CALENDAR_SETTINGS, key) || typeof value !== "boolean")) {
      return NextResponse.json({ error: "Invalid settings" }, { status: 400 });
    }
    settings = JSON.stringify({ ...parseCalendarSettings(connection.settings), ...body.settings });
  }
  const replaceWatch = connection.provider === "google" && calendarId !== undefined && calendarId !== connection.calendarId;
  const updated = await prisma.calendarConnection.update({
    where: { id: connection.id, workspaceId: ctx.workspace.id },
    data: {
      calendarId,
      calendarName,
      videoProvider: body.videoProvider,
      settings,
      ...(replaceWatch ? { watchId: null, watchResource: null, watchExpiresAt: null } : {}),
    },
  });
  const origin = requestOrigin(req);
  after(async () => {
    if (replaceWatch) await stopCalendarWatch(connection);
    await ensureCalendarWatch(updated, origin);
  });
  return NextResponse.json({ connection: connectionView(updated) });
}

export async function DELETE(req: NextRequest) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = req.nextUrl.searchParams.get("connectionId");
  if (!id) return NextResponse.json({ error: "Missing connection" }, { status: 400 });
  const where = { id, workspaceId: ctx.workspace.id };
  const connection = await prisma.calendarConnection.findFirst({ where });
  if (connection) {
    // Use the active connection for cleanup before removing its credentials.
    await stopCalendarWatch(connection);
    await prisma.calendarConnection.deleteMany({ where });
  }
  return new NextResponse(null, { status: 204 });
}
