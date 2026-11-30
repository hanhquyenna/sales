import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const hasSession = !!req.cookies.get("quarry_session")?.value;
  const isApp = req.nextUrl.pathname.startsWith("/app");
  const isOnboarding = req.nextUrl.pathname === "/onboarding";
  const isAuthPage = req.nextUrl.pathname === "/login" || req.nextUrl.pathname === "/signup";
  if ((isApp || isOnboarding) && !hasSession) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  if (isAuthPage && hasSession) {
    return NextResponse.redirect(new URL("/app", req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/app/:path*", "/login", "/signup", "/onboarding"] };
