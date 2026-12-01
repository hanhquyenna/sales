import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ensureVendorDefaults } from "@/lib/vendors";
import { DbStore } from "@/lib/router/store-db";

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  await ensureVendorDefaults();
  const body = await req.json().catch(() => ({}));
  const { vendor, accountKey, enabled, monthlyCreditsBalance, label, balanceNative, freeBalanceNative } = body ?? {};
  // Accounts are first-class (router core): patch by accountKey. A
  // vendor-only patch falls back to that vendor's first account so the
  // legacy admin client keeps working.
  let account = null;
  if (accountKey) {
    account = await prisma.vendorAccount.findUnique({ where: { accountKey } });
  } else if (vendor) {
    account = await prisma.vendorAccount.findFirst({ where: { vendor }, orderBy: { createdAt: "asc" } });
  }
  if (!account) return NextResponse.json({ error: "account required" }, { status: 400 });

  // Balance recording (dashboard check): sets the balance AND the
  // quota-bar baseline and stamps the sync — the only manual path that
  // moves a baseline. Router decrements never touch baselines.
  if (typeof balanceNative === "number" || typeof freeBalanceNative === "number") {
    const store = new DbStore();
    await store.recordSyncedBalance(account.id, {
      ...(typeof balanceNative === "number" ? { balanceNative } : {}),
      ...(typeof freeBalanceNative === "number" ? { freeBalanceNative } : {}),
      source: "dashboard",
    });
  }

  const updated = await prisma.vendorAccount.update({
    where: { id: account.id },
    data: {
      ...(typeof enabled === "boolean" ? { enabled } : {}),
      ...(monthlyCreditsBalance === null || typeof monthlyCreditsBalance === "number" ? { monthlyCreditsBalance } : {}),
      ...(label ? { label: String(label) } : {}),
    },
  });
  return NextResponse.json({ vendor: updated });
}
