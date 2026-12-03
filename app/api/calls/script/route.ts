import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { parseScript, sanitizeScript } from "@/lib/calls";

export const dynamic = "force-dynamic";

// The workspace's call script (Workspace.callScript JSON [{id, question, answers[]}]).
export async function GET() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ script: parseScript(ctx.workspace.callScript) });
}

export async function PUT(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { script?: unknown } | null;
  const script = sanitizeScript(body?.script);
  if (script.length === 0) return NextResponse.json({ error: "script_empty" }, { status: 400 });
  await prisma.workspace.update({ where: { id: ctx.workspace.id }, data: { callScript: JSON.stringify(script) } });
  return NextResponse.json({ script });
}
