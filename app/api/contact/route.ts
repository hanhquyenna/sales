import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const { name, email, message } = await req.json().catch(() => ({}));
  if (!name || !email || !message) {
    return NextResponse.json({ error: "Name, email and message are required." }, { status: 400 });
  }
  // The message holds the contact answers as plain text lines, so no schema change is needed. Cap the sizes.
  await prisma.contactMessage.create({
    data: { name: String(name).slice(0, 200), email: String(email).slice(0, 320), message: String(message).slice(0, 5000) },
  });
  return NextResponse.json({ ok: true });
}
