import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { PROVIDER_BY_KEY, maskSecret } from "@/lib/connections";

// Settings > Connections API. The stored secret is never returned - list
// and create responses carry only the masked form.

function publicView(c: {
  id: string; provider: string; name: string; accountType: string;
  secretMask: string; isDefault: boolean; addedBy: string; createdAt: Date;
}) {
  return {
    id: c.id,
    provider: c.provider,
    name: c.name,
    accountType: c.accountType,
    secretMask: c.secretMask,
    isDefault: c.isDefault,
    addedBy: c.addedBy,
    createdAt: c.createdAt.toISOString(),
    status: "Connected" as const,
  };
}

export async function GET() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const rows = await prisma.connection.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ connections: rows.map(publicView) });
}

export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const provider = PROVIDER_BY_KEY[String(body.provider ?? "")];
  if (!provider) return NextResponse.json({ error: "unknown provider" }, { status: 400 });
  const secret = String(body.secret ?? "").trim();
  if (!secret) return NextResponse.json({ error: "A key is required to connect." }, { status: 400 });
  const name = String(body.name ?? "").trim() || `${provider.name} account`;

  const existing = await prisma.connection.count({ where: { workspaceId: ctx.workspace.id } });
  const created = await prisma.connection.create({
    data: {
      workspaceId: ctx.workspace.id,
      provider: provider.key,
      name,
      secret,
      secretMask: maskSecret(secret),
      isDefault: existing === 0,
      addedBy: ctx.user.name,
    },
  });
  return NextResponse.json({ connection: publicView(created) }, { status: 201 });
}
