import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { createAccount } from "@/lib/accounts";
import {
  GOOGLE_REF_COOKIE,
  GOOGLE_STATE_COOKIE,
  exchangeGoogleCode,
  googleConfigured,
  verifyGoogleIdToken,
} from "@/lib/google";
import { requestOrigin } from "@/lib/origin";

// Google sign-in callback. Every failure lands back on /login with a plain
// error flag — never a stack trace or internal wording.
function fail(origin: string, error: string) {
  return NextResponse.redirect(new URL(`/login?error=${error}`, origin));
}

export async function GET(req: NextRequest) {
  const origin = requestOrigin(req);
  if (!googleConfigured()) return fail(origin, "google");
  try {
    const code = req.nextUrl.searchParams.get("code");
    const state = req.nextUrl.searchParams.get("state");
    const store = await cookies();
    const expectedState = store.get(GOOGLE_STATE_COOKIE)?.value;
    const ref = store.get(GOOGLE_REF_COOKIE)?.value ?? null;
    store.delete(GOOGLE_STATE_COOKIE);
    store.delete(GOOGLE_REF_COOKIE);
    if (!code || !state || !expectedState || state !== expectedState) {
      return fail(origin, "google_state");
    }
    const idToken = await exchangeGoogleCode(origin, code);
    if (!idToken) return fail(origin, "google");
    const identity = await verifyGoogleIdToken(idToken);
    if (identity === "unverified") return fail(origin, "google_unverified");
    if (!identity) return fail(origin, "google");

    // Same-email rule: a verified Google email that matches an existing
    // account (password or Google) signs straight into that account.
    // A brand-new Google account goes through onboarding first (workspace
    // naming + segmentation, AUD-126), like an email signup.
    let user = await prisma.user.findUnique({ where: { email: identity.email } });
    const isNew = !user;
    if (!user) {
      user = await createAccount({
        email: identity.email,
        name: identity.name,
        passwordHash: null,
        ref,
        emailVerified: true, // Google verified this address (AUD-126)
      });
    } else if (!user.emailVerifiedAt) {
      // Same-email rule: signing in with a Google-verified address
      // proves ownership of it, so it verifies the account too.
      user = await prisma.user.update({
        where: { id: user.id },
        data: { emailVerifiedAt: new Date() },
      });
    }
    await createSession(user.id);
    return NextResponse.redirect(new URL(isNew ? "/onboarding" : "/app", origin));
  } catch {
    return fail(origin, "google");
  }
}
