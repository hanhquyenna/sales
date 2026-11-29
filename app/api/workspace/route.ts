import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { getBalance } from "@/lib/credits";

export async function GET() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const balance = await getBalance(ctx.workspace.id);
  return NextResponse.json({
    workspace: { id: ctx.workspace.id, name: ctx.workspace.name },
    balance,
  });
}

export async function PATCH(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { name } = await req.json().catch(() => ({}));
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });
  const ws = await prisma.workspace.update({ where: { id: ctx.workspace.id }, data: { name: String(name) } });
  return NextResponse.json({ workspace: ws });
}
