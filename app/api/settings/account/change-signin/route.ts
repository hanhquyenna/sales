import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";
import { isEmail } from "@/lib/settings";

// Change how you sign in: change the account email and/or password.
// The current password is always required.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  if (!user.passwordHash) {
    return NextResponse.json({ error: "This account signs in with Google, so there is no password to check. Sign in with Google instead." }, { status: 400 });
  }
  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    return NextResponse.json({ error: "Your current password is not correct." }, { status: 400 });
  }
  const data: { email?: string; passwordHash?: string } = {};
  if (typeof body.newEmail === "string" && body.newEmail.trim() && body.newEmail.trim().toLowerCase() !== user.email.toLowerCase()) {
    const email = body.newEmail.trim().toLowerCase();
    if (!isEmail(email)) return NextResponse.json({ error: "That is not a valid email address." }, { status: 400 });
    const clash = await prisma.user.findUnique({ where: { email } });
    if (clash) return NextResponse.json({ error: "An account with that email already exists." }, { status: 400 });
    data.email = email;
  }
  if (typeof body.newPassword === "string" && body.newPassword) {
    if (body.newPassword.length < 8) return NextResponse.json({ error: "Your new password needs at least 8 characters." }, { status: 400 });
    data.passwordHash = await hashPassword(body.newPassword);
  }
  if (!data.email && !data.passwordHash) {
    return NextResponse.json({ error: "Enter a new email or a new password first." }, { status: 400 });
  }
  await prisma.user.update({ where: { id: user.id }, data });
  return NextResponse.json({ ok: true });
}

