import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";

// Mark notifications as read for the caller's workspace. Body: { ids: string[] }
// (the client sends the ids it currently shows, e.g. all of them for
// "Mark all as read"). Read state is workspace-scoped and persisted in
// NotificationRead; unknown ids are stored harmlessly and simply never
// match a derived notification.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { ids } = await req.json().catch(() => ({}));
  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: "ids required" }, { status: 400 });
  }
  const clean = [...new Set(ids.filter((x): x is string => typeof x === "string" && x.length > 0 && x.length <= 200))].slice(0, 100);
  if (clean.length === 0) return NextResponse.json({ error: "ids required" }, { status: 400 });
  // Upsert per id (SQLite has no createMany skipDuplicates in Prisma).
  for (const notificationId of clean) {
    await prisma.notificationRead.upsert({
      where: { workspaceId_notificationId: { workspaceId: ctx.workspace.id, notificationId } },
      create: { workspaceId: ctx.workspace.id, notificationId },
      update: {},
    });
  }
  return NextResponse.json({ ok: true, marked: clean.length });
}
