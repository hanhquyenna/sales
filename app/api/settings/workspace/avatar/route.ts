import { NextResponse } from "next/server";
import { clearAvatar, setAvatar } from "@/lib/avatar";

export async function POST(req: Request) {
  const { dataUrl } = await req.json().catch(() => ({}));
  const r = await setAvatar("workspace", dataUrl);
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const ok = await clearAvatar("workspace");
  if (!ok) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ ok: true });
}
