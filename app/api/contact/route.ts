import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const { name, email, message } = await req.json().catch(() => ({}));
  if (!name || !email || !message) {
    return NextResponse.json({ error: "Name, email and message are required." }, { status: 400 });
  }
  await prisma.contactMessage.create({ data: { name: String(name), email: String(email), message: String(message) } });
  return NextResponse.json({ ok: true });
}
