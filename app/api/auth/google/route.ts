import { randomBytes } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { GOOGLE_REF_COOKIE, GOOGLE_STATE_COOKIE, googleAuthUrl, googleClientId } from "@/lib/google";
import { requestOrigin } from "@/lib/origin";

// Starts Google sign-in: sets the state nonce (and any referral code) in
// httpOnly cookies, then redirects to Google. 404s when Google sign-in is
// not configured, so the route simply does not exist on those deploys.
export async function GET(req: NextRequest) {
  if (!googleClientId()) {
    return new NextResponse("Not found", { status: 404 });
  }
  const state = randomBytes(32).toString("hex");
  const res = NextResponse.redirect(googleAuthUrl(requestOrigin(req), state));
  const cookieOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 10 * 60,
  };
  res.cookies.set(GOOGLE_STATE_COOKIE, state, cookieOpts);
  const ref = req.nextUrl.searchParams.get("ref");
  if (ref) {
    res.cookies.set(GOOGLE_REF_COOKIE, ref, cookieOpts);
  } else {
    // No code on this attempt — clear any stale one so it cannot be
    // applied to a later, unrelated sign-up.
    res.cookies.delete(GOOGLE_REF_COOKIE);
  }
  return res;
}
