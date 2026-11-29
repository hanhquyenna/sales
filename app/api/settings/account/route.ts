import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, getCurrentUser } from "@/lib/auth";

const THEMES = ["standard", "system", "dark"];

// Settings > Account: profile name, theme preference, and full account
// deletion (Your details / Appearance / Account deletion).
export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const data: { name?: string; theme?: string; guideDismissedAt?: Date } = {};
  if (typeof body.name === "string") {
    const name = body.name.trim();
    if (!name) return NextResponse.json({ error: "Name is required." }, { status: 400 });
    data.name = name;
  }
  if (typeof body.theme === "string") {
    if (!THEMES.includes(body.theme)) return NextResponse.json({ error: "Unknown theme." }, { status: 400 });
    data.theme = body.theme;
  }
  // Onboarding-guide dismissal lives here (an account preference, like the
  // theme): once true it is stamped server-side and never auto-shows again.
  if (body.guideDismissed === true && !user.guideDismissedAt) {
    data.guideDismissedAt = new Date();
  }
  const updated = await prisma.user.update({ where: { id: user.id }, data });
  return NextResponse.json({
    user: { id: updated.id, name: updated.name, theme: updated.theme, guideDismissed: !!updated.guideDismissedAt },
  });
}

// Account deletion: removes the user, their sessions and everything in
// their workspace (tables cascade their rows and columns).
export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (typeof body.confirmEmail !== "string" || body.confirmEmail.trim().toLowerCase() !== user.email.toLowerCase()) {
    return NextResponse.json({ error: "Type your account email to confirm deletion." }, { status: 400 });
  }
  const workspaces = await prisma.workspace.findMany({ where: { ownerId: user.id }, select: { id: true } });
  for (const ws of workspaces) {
    await prisma.$transaction([
      prisma.upgradeOrder.deleteMany({ where: { workspaceId: ws.id } }),
      prisma.creditLedger.deleteMany({ where: { workspaceId: ws.id } }),
      prisma.lookupCache.deleteMany({ where: { workspaceId: ws.id } }),
      prisma.job.deleteMany({ where: { workspaceId: ws.id } }),
      prisma.subscription.deleteMany({ where: { workspaceId: ws.id } }),
      prisma.dataTable.deleteMany({ where: { workspaceId: ws.id } }),
      prisma.member.deleteMany({ where: { workspaceId: ws.id } }),
      prisma.workspace.delete({ where: { id: ws.id } }),
    ]);
  }
  await prisma.session.deleteMany({ where: { userId: user.id } });
  await prisma.user.delete({ where: { id: user.id } });
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  return NextResponse.json({ ok: true });
}
