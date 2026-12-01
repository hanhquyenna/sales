import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { verifyEmailToken } from "@/lib/verification";
import { requestOrigin } from "@/lib/origin";

// Email verification link (AUD-126): GET /api/auth/verify-email?token=…
// Marks the address verified (single-use token) and sends the user on to
// onboarding (or login when the link was opened without a session).
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") || "";
  const origin = requestOrigin(req);
  const result = await verifyEmailToken(token);
  if (!result.ok) {
    const error = result.reason === "expired" ? "expired" : "invalid";
    return NextResponse.redirect(new URL(`/login?error=verify_${error}`, origin));
  }
  const user = await getCurrentUser();
  return NextResponse.redirect(new URL(user ? "/onboarding?verified=1" : "/login?verified=1", origin));
}
