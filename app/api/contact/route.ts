import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Only the email is needed. Any email is accepted (personal or work); the format is checked here and in the form.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body?.email ?? "").trim();
  if (!EMAIL.test(email) || email.length > 320) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  // The message holds the contact answers as plain text lines, so no schema change is needed. Cap the sizes.
  const name = String(body?.name ?? "").trim();
  const message = String(body?.message ?? "").trim();
  await prisma.contactMessage.create({
    data: { name: name.slice(0, 200), email, message: message.slice(0, 5000) },
  });
  return NextResponse.json({ ok: true });
}
