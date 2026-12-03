import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { authUrl, calendarConfigured, isCalendarProvider } from "@/lib/calendar";
import { callbackUri, stateCookie } from "@/lib/calendar/http";
import { requestOrigin } from "@/lib/origin";

export async function GET(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (!isCalendarProvider(provider) || !calendarConfigured(provider)) {
    return new NextResponse("Not found", { status: 404 });
  }
  const ctx = await getCurrentWorkspace();
  if (!ctx) return new NextResponse("Unauthorized", { status: 401 });

  const origin = requestOrigin(req);
  const state = randomBytes(32).toString("hex");
  const res = NextResponse.redirect(authUrl(provider, state, callbackUri(origin, provider)));
  res.cookies.set(stateCookie(provider), JSON.stringify({ state, workspaceId: ctx.workspace.id, userId: ctx.user.id }), {
    httpOnly: true,
    sameSite: "lax",
    secure: origin.startsWith("https://"),
    path: "/",
    maxAge: 600,
  });
  return res;
}
