import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { buildMeetings } from "./shared";

// GET /api/meetings — the workspace's meetings with derived outcome,
// attendees, ICP score, prep, room and HubSpot rows.
export async function GET() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const orders = await prisma.upgradeOrder.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "desc" },
  });
  const meetings = await buildMeetings(orders, ctx);
  return NextResponse.json({ meetings });
}
