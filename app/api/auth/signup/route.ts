import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword } from "@/lib/auth";
import { createAccount } from "@/lib/accounts";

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
  return NextResponse.json({ ok: true });
}
