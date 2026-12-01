import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { mailConfigured, sendVerificationEmail } from "@/lib/email";
import { issueVerificationToken } from "@/lib/verification";
import { originFromHeaders } from "@/lib/origin";

// Resend the verification email (AUD-126). Throttled to one send per
// minute per account so the button cannot be hammered.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (user.emailVerifiedAt) return NextResponse.json({ ok: true, alreadyVerified: true });
  const { prisma } = await import("@/lib/prisma");
  const recent = await prisma.emailVerificationToken.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
  if (recent && Date.now() - recent.createdAt.getTime() < 60 * 1000) {
    return NextResponse.json({ error: "Please wait a minute before asking for another email." }, { status: 429 });
  }
  const token = await issueVerificationToken(user.id);
  const origin = originFromHeaders(req.headers, new URL(req.url).origin);
  const result = await sendVerificationEmail({ email: user.email, name: user.name, token, origin });
  // Dev mode (no key): the link is logged server-side and nothing was
  // actually sent — report ok so the UI can say "check your inbox" is
  // not the story; the server log holds the link for local testing.
  if (!mailConfigured()) return NextResponse.json({ ok: true, devMode: true });
  if (!result.sent) return NextResponse.json({ error: "The email could not be sent. Try again shortly." }, { status: 502 });
  return NextResponse.json({ ok: true });
}
