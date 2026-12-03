import { after, NextResponse, type NextRequest } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { calendarAccountEmail, calendarConfigured, exchangeCode, isCalendarProvider } from "@/lib/calendar";
import { calendarSettingsPath, callbackUri, sameSecret, stateCookie } from "@/lib/calendar/http";
import { ensureCalendarWatch, stopCalendarWatch } from "@/lib/calendar/watches";
import { requestOrigin } from "@/lib/origin";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (!isCalendarProvider(provider) || !calendarConfigured(provider)) {
    return new NextResponse("Not found", { status: 404 });
  }
  const origin = requestOrigin(req);
  const cookie = stateCookie(provider);
  const redirect = (failed = false) => {
    const url = new URL(calendarSettingsPath, origin);
    if (failed) url.searchParams.set("error", "connect");
    const response = NextResponse.redirect(url);
    response.cookies.delete(cookie);
    return response;
  };

  try {
    const ctx = await getCurrentWorkspace();
    const code = req.nextUrl.searchParams.get("code");
    const state = req.nextUrl.searchParams.get("state");
    const expected = JSON.parse(req.cookies.get(cookie)?.value ?? "{}");
    if (!ctx || !code || !sameSecret(expected.state, state) ||
      expected.workspaceId !== ctx.workspace.id || expected.userId !== ctx.user.id) return redirect(true);

    const result = await exchangeCode(provider, code, callbackUri(origin, provider));
    if (!result.ok) return redirect(true);
    const email = (await calendarAccountEmail(provider, result.tokens.accessToken))?.trim().toLowerCase();
    if (!email) return redirect(true);

    const key = { workspaceId: ctx.workspace.id, provider };
    const previous = await prisma.calendarConnection.findUnique({ where: { workspaceId_provider: key } });
    const sameAccount = previous?.accountEmail === email;
    const defaults = {
      calendarId: "primary",
      calendarName: "",
      videoProvider: provider === "google" ? "google_meet" : "teams",
      watchId: null,
      watchResource: null,
      watchExpiresAt: null,
    };
    const account = { ...result.tokens, accountEmail: email, userId: ctx.user.id };
    const connection = await prisma.calendarConnection.upsert({
      where: { workspaceId_provider: key },
      create: { ...key, ...account, ...defaults },
      update: {
        ...account,
        ...(sameAccount ? { refreshToken: account.refreshToken || previous.refreshToken } : defaults),
      },
    });
    after(async () => {
      if (previous && !sameAccount) await stopCalendarWatch(previous);
      await ensureCalendarWatch(connection, origin);
    });
    return redirect();
  } catch {
    return redirect(true);
  }
}
