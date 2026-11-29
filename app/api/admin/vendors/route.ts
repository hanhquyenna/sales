import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ensureVendorDefaults } from "@/lib/vendors";

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  await ensureVendorDefaults();
  const { vendor, enabled, monthlyCreditsBalance, label } = await req.json().catch(() => ({}));
  if (!vendor) return NextResponse.json({ error: "vendor required" }, { status: 400 });
  const updated = await prisma.vendorAccount.update({
    where: { vendor },
    data: {
      ...(typeof enabled === "boolean" ? { enabled } : {}),
      ...(monthlyCreditsBalance === null || typeof monthlyCreditsBalance === "number" ? { monthlyCreditsBalance } : {}),
      ...(label ? { label: String(label) } : {}),
    },
  });
  return NextResponse.json({ vendor: updated });
}
