import { NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword } from "@/lib/auth";
import { createAccount } from "@/lib/accounts";
import { sendVerificationEmail } from "@/lib/email";
import { issueVerificationToken } from "@/lib/verification";
import { originFromHeaders } from "@/lib/origin";

export async function POST(req: Request) {
  const { email, password, name, ref } = await req.json().catch(() => ({}));
  if (!email || !password || !name) {
    return NextResponse.json({ error: "Name, email and password are required." }, { status: 400 });
  }
  if (String(password).length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }
  const existing = await prisma.user.findUnique({ where: { email: String(email).toLowerCase() } });
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }
  const user = await createAccount({
    email: String(email),
    name: String(name),
    passwordHash: await hashPassword(String(password)),
    ref: typeof ref === "string" ? ref : null,
  });
  await createSession(user.id);
  // Email verification (AUD-126): issue a token and send the link in the
  // background (after() — the signup response never waits on the mail
  // provider). A send failure never fails the signup — the onboarding
  // step offers a resend, and the user can still be verified.
  const origin = originFromHeaders(req.headers, new URL(req.url).origin);
  const userEmail = user.email;
  const userName = user.name;
  const userId = user.id;
  after(async () => {
    try {
      const token = await issueVerificationToken(userId);
      await sendVerificationEmail({ email: userEmail, name: userName, token, origin });
    } catch (err) {
      console.error("[email] verification send failed at signup:", err);
    }
  });
  return NextResponse.json({ ok: true });
}
