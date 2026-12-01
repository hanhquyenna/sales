import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mailConfigured, sendPasswordResetEmail } from "@/lib/email";
import { issuePasswordResetToken } from "@/lib/password-reset";
import { originFromHeaders } from "@/lib/origin";

// Request a password reset email. The response is the same whether or
// not the address has an account (no account enumeration); a token is
// only issued for accounts that actually have a password — Google-only
// accounts have no password to reset and sign in with Google instead.
// Throttled to one issued token per minute per account, mirroring the
// verification resend. When mail is not configured the response carries
// devMode (the codebase's AUD-126 convention): no email was sent and the
// link lives in the server log — the page says so plainly instead of
// telling the user to check an inbox that will never receive anything.
export async function POST(req: Request) {
  const { email } = await req.json().catch(() => ({}));
  if (!email) {
    return NextResponse.json({ error: "Email is required." }, { status: 400 });
  }
  const user = await prisma.user.findUnique({
    where: { email: String(email).toLowerCase() },
  });
  if (user?.passwordHash) {
    const recent = await prisma.passwordResetToken.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });
    if (!recent || Date.now() - recent.createdAt.getTime() >= 60 * 1000) {
      const token = await issuePasswordResetToken(user.id);
      const origin = originFromHeaders(req.headers, new URL(req.url).origin);
      await sendPasswordResetEmail({ email: user.email, name: user.name, token, origin });
    }
  }
  return NextResponse.json(mailConfigured() ? { ok: true } : { ok: true, devMode: true });
}
