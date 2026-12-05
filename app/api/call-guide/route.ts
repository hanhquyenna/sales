import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { getGuide, guideSaveRequiresAdmin, parseGuide, saveGuide, validateGuide } from "@/lib/call-guide";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "Sign in to view the call guide." }, { status: 401 });
  return NextResponse.json({ guide: await getGuide(ctx.workspace.id) });
}

export async function PUT(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "Sign in to save the call guide." }, { status: 401 });

  const result = validateGuide(await req.json().catch(() => null));
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });

  const previous = ctx.workspace.callScript;
  const current = parseGuide(previous);
  if (ctx.workspace.ownerId !== ctx.user.id && guideSaveRequiresAdmin(current.editors, result.guide.editors)) {
    const admin = await prisma.member.findFirst({
      where: { workspaceId: ctx.workspace.id, userId: ctx.user.id, role: "Admin", status: "Active" },
      select: { id: true },
    });
    if (!admin) {
      const error = current.editors === result.guide.editors
        ? "Only admins can edit the call guide."
        : "Only admins can change who can edit the call guide.";
      return NextResponse.json({ error }, { status: 403 });
    }
  }

  const guide = await saveGuide(ctx.workspace.id, result.guide, ctx.user.name, previous);
  if (!guide) return NextResponse.json({ error: "The call guide changed while you were saving. Reload and try again." }, { status: 409 });
  return NextResponse.json({ guide });
}
