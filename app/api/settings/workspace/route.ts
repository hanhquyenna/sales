import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSettingsContext, isEmail } from "@/lib/settings";

// Settings > Workspace: name + billing email, persisted on the workspace.
export async function PATCH(req: Request) {
  const ctx = await getSettingsContext();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const data: { name?: string; billingEmail?: string | null; aiWebsite?: string | null; aiContext?: string | null } = {};
  if (typeof body.name === "string") {
    const name = body.name.trim();
    if (!name) return NextResponse.json({ error: "Workspace name is required." }, { status: 400 });
    data.name = name;
  }
  if (typeof body.billingEmail === "string") {
    const email = body.billingEmail.trim();
    if (email && !isEmail(email)) return NextResponse.json({ error: "Billing email is not a valid email address." }, { status: 400 });
    data.billingEmail = email || null;
  }
  if (typeof body.aiWebsite === "string") data.aiWebsite = body.aiWebsite.trim() || null;
  if (typeof body.aiContext === "string") data.aiContext = body.aiContext.trim() || null;
  const ws = await prisma.workspace.update({ where: { id: ctx.workspace.id }, data });
  return NextResponse.json({ workspace: { id: ws.id, name: ws.name, billingEmail: ws.billingEmail } });
}
