import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ensureVendorDefaults } from "@/lib/vendors";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  await ensureVendorDefaults();
  const { actionKey, vendors } = await req.json().catch(() => ({}));
  if (!actionKey || !Array.isArray(vendors)) {
    return NextResponse.json({ error: "actionKey and vendors[] required" }, { status: 400 });
  }
  const cfg = await prisma.waterfallConfig.upsert({
    where: { actionKey },
    create: { actionKey, vendors: JSON.stringify(vendors) },
    update: { vendors: JSON.stringify(vendors) },
  });
  return NextResponse.json({ config: cfg });
}
