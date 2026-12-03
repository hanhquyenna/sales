import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseIcpConfig } from "@/lib/icp";

// Knowledge Hub > ICP. GET returns the workspace's scoring config (the
// targeting-built defaults while nothing is saved); PUT stores it.

function targetingOf(raw: string | null | undefined) {
  try { return JSON.parse(raw ?? "{}"); } catch { return {}; }
}

export async function GET() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const ws = ctx.workspace;
  const config = parseIcpConfig(ws.icpConfig, targetingOf(ws.aiIcpFields));
  return NextResponse.json({ config, saved: !!ws.icpConfig });
}

export async function PUT(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const raw = body && typeof body === "object" && "config" in body ? (body as { config: unknown }).config : body;
  if (!raw || typeof raw !== "object" || !Array.isArray((raw as { rules?: unknown }).rules)) {
    return NextResponse.json({ error: "The rules are missing." }, { status: 400 });
  }
  const cfg = parseIcpConfig(JSON.stringify(raw));
  if (cfg.rules.length > 100) return NextResponse.json({ error: "Too many rules." }, { status: 400 });
  cfg.limit = Math.min(10000, Math.max(1, Math.round(cfg.limit)));
  const clamp = (n: number) => (Number.isFinite(n) ? Math.min(cfg.limit, Math.max(0, Math.round(n))) : 0);
  cfg.bands = { high: clamp(cfg.bands.high), medium: clamp(cfg.bands.medium) };
  if (cfg.bands.medium > cfg.bands.high) {
    return NextResponse.json({ error: "Medium must start below High." }, { status: 400 });
  }
  cfg.describe = cfg.describe.slice(0, 2000);
  cfg.rules = cfg.rules.map((r) => ({ ...r, values: r.values.map((v) => v.trim()).filter((v, i) => r.op === "is_between" ? i < 2 : !!v) }));
  await prisma.workspace.update({ where: { id: ctx.workspace.id }, data: { icpConfig: JSON.stringify(cfg) } });
  return NextResponse.json({ config: cfg, saved: true });
}
