import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { mailConfigured } from "@/lib/email";

// Polled by the onboarding verification step (AUD-126) so it can advance
// the moment the user clicks the link in their inbox.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  return NextResponse.json({
    verified: !!user.emailVerifiedAt,
    mailConfigured: mailConfigured(),
    email: user.email,
  });
}
