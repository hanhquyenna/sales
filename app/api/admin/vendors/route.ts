import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ensureVendorDefaults, SUPPORTED_ACCOUNT_VENDORS } from "@/lib/vendors";
import { isNonnegativeUsd, isNonnegativeInt32 } from "@/lib/search/admin";
import { DbStore } from "@/lib/router/store-db";

function slugifyKey(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
}

// Create a vendor account (admin "Add account" flow). The account stores
// only the key's env-var NAME (apiKeyRef) — the key value itself lives
// in ~/quarry-keys/.env on Mac 2 and is read by the worker in place; it
// never reaches this API or the database. Balances start untracked
// (null) unless the admin records a starting balance copied from the
// vendor dashboard, which goes through recordSyncedBalance like any
// other dashboard recording (sets balance + baseline + sync stamp).
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  await ensureVendorDefaults();
  const body = await req.json().catch(() => ({}));
  const spec = SUPPORTED_ACCOUNT_VENDORS.find((v) => v.vendor === body?.vendor);
  if (!spec) return NextResponse.json({ error: "unsupported vendor" }, { status: 400 });
  const label = String(body?.label ?? "").trim() || spec.defaultLabel;
  const isSession = spec.connectionType === "session";
  // Session accounts (Clay, §L): no key exists and no balance is ever
  // typed in — the account registers WHICH session it is (the Clay
  // workspace id), and every status/balance figure on its card will
  // come from worker session reports. Anything key- or balance-shaped
  // in the body is ignored for a session vendor.
  const sessionRef = isSession ? String(body?.sessionRef ?? "").trim() || null : null;
  const apiKeyRef = isSession ? null : String(body?.apiKeyRef ?? "").trim() || null;
  // Optional account identity (AUD-279): the email / profile name /
  // phone that identifies this account at the vendor. Entered by the
  // admin who holds the account; never required, never validated
  // against anything — it is a display label for the owner's own
  // accounts, capped so it stays a label.
  const identity = String(body?.identity ?? "").trim().slice(0, 200);
  if (apiKeyRef && !/^[A-Za-z_][A-Za-z0-9_]*$/.test(apiKeyRef)) {
    return NextResponse.json({ error: "Key name must look like an environment variable name, e.g. ICYPEAS_API_KEY_2" }, { status: 400 });
  }
  // Unique accountKey from vendor + label, deduped with -2, -3, …
  // (the default labels start with the vendor's own name — strip that
  // prefix so keys read "icypeas-email-find-…", not "icypeas-icypeas-…").
  const vendorSlug = slugifyKey(spec.vendor) || "account";
  const labelSlug = slugifyKey(label).replace(new RegExp(`^${vendorSlug}-?`), "");
  const base = (labelSlug ? `${vendorSlug}-${labelSlug}` : `${vendorSlug}-main`).slice(0, 48);
  let accountKey = base;
  for (let n = 2; await prisma.vendorAccount.findUnique({ where: { accountKey } }); n++) {
    accountKey = `${base}-${n}`;
  }
  // Fallback order (AUD-249c): a new account APPENDS to the end of
  // the vendor's stack (9Router MAX+1) — it never jumps the queue.
  const stackSize = await prisma.vendorAccount.count({ where: { vendor: spec.vendor } });
  const account = await prisma.vendorAccount.create({
    data: {
      accountKey,
      vendor: spec.vendor,
      label,
      connectionType: spec.connectionType,
      apiKeyRef,
      sessionRef,
      identity,
      balanceUnit: spec.balanceUnit,
      nativeToUsd: spec.nativeToUsd,
      enabled: true,
      status: "not_configured",
      priority: stackSize,
    },
  });
  const start: { balanceNative?: number; freeBalanceNative?: number } = {};
  if (!isSession && typeof body?.balanceNative === "number" && body.balanceNative >= 0) start.balanceNative = body.balanceNative;
  if (!isSession && typeof body?.freeBalanceNative === "number" && body.freeBalanceNative >= 0) start.freeBalanceNative = body.freeBalanceNative;
  if (start.balanceNative !== undefined || start.freeBalanceNative !== undefined) {
    await new DbStore().recordSyncedBalance(account.id, { ...start, source: "dashboard" });
  }
  const created = await prisma.vendorAccount.findUnique({ where: { id: account.id } });
  return NextResponse.json({ account: created });
}

// Remove a vendor account. Reservations cascade-delete with the
// account; routing-log rows keep their copied accountKey string and
// lose only the account link (onDelete: SetNull), so run history stays
// readable after an account is removed.
export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const accountKey = String(body?.accountKey ?? "");
  if (!accountKey) return NextResponse.json({ error: "account required" }, { status: 400 });
  const account = await prisma.vendorAccount.findUnique({ where: { accountKey } });
  if (!account) return NextResponse.json({ error: "account not found" }, { status: 404 });
  await prisma.vendorAccount.delete({ where: { id: account.id } });
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  await ensureVendorDefaults();
  const body = await req.json().catch(() => ({}));
  const { vendor, accountKey, enabled, monthlyCreditsBalance, label, balanceNative, freeBalanceNative } = body ?? {};

  if (body?.reuseHours !== undefined) {
    if (typeof vendor !== "string" || !vendor || !isNonnegativeInt32(body.reuseHours)) {
      return NextResponse.json({ error: "Choose a vendor and enter a nonnegative whole number of hours." }, { status: 400 });
    }
    const result = await prisma.vendorProfile.updateMany({
      where: { vendor },
      data: { reuseHours: body.reuseHours },
    });
    if (!result.count) return NextResponse.json({ error: "Vendor profile not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  }
  if (body?.dailyCapUsd !== undefined && body.dailyCapUsd !== null && !isNonnegativeUsd(body.dailyCapUsd)) {
    return NextResponse.json({ error: "Enter a daily cap of zero or more, or leave it empty." }, { status: 400 });
  }

  // Fallback-order move (AUD-249c, 9Router ↑/↓ pattern): swap the
  // account with its neighbour inside the VENDOR's stack. The whole
  // stack is renormalised to 0..n-1 in current display order first,
  // so legacy rows (all priority 0) get a stable order from the swap.
  if ((body?.move === "up" || body?.move === "down") && accountKey) {
    const target = await prisma.vendorAccount.findUnique({ where: { accountKey } });
    if (!target) return NextResponse.json({ error: "account not found" }, { status: 404 });
    const stack = await prisma.vendorAccount.findMany({
      where: { vendor: target.vendor },
      orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
    });
    const idx = stack.findIndex((a) => a.id === target.id);
    const swapIdx = body.move === "up" ? idx - 1 : idx + 1;
    if (idx === -1 || swapIdx < 0 || swapIdx >= stack.length) {
      return NextResponse.json({ ok: true, unchanged: true });
    }
    const reordered = [...stack];
    [reordered[idx], reordered[swapIdx]] = [reordered[swapIdx], reordered[idx]];
    await prisma.$transaction(
      reordered.map((a, i) => prisma.vendorAccount.update({ where: { id: a.id }, data: { priority: i } })),
    );
    return NextResponse.json({ ok: true });
  }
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

  // Re-enabling an account the router disabled (e.g. a rejected key,
  // since fixed in the key file) clears the disable: without this the
  // toggle would flip `enabled` while the status — and the router —
  // kept reading "disabled". For a SESSION account the restored
  // status comes from the last worker session report, never from the
  // balance-sync stamp: an expired session must not come back
  // labelled "connected" (§L — the next check re-stamps it anyway,
  // but the label is never wrong in between).
  const reenable = enabled === true && account.status === "disabled";
  const reenableStatus = account.connectionType === "session"
    ? account.sessionState === "alive" ? "connected" : account.sessionState ? "stale" : "not_configured"
    : account.lastSyncedAt ? "connected" : "not_configured";
  const updated = await prisma.vendorAccount.update({
    where: { id: account.id },
    data: {
      ...(typeof enabled === "boolean" ? { enabled } : {}),
      ...(body?.freeResetsAt === null
        ? { freeResetsAt: null }
        : typeof body?.freeResetsAt === "string" && body.freeResetsAt
          ? { freeResetsAt: new Date(body.freeResetsAt) }
          : {}),
      ...(reenable ? { status: reenableStatus, statusReason: reenableStatus === "stale" ? account.statusReason : "" } : {}),
      ...(monthlyCreditsBalance === null || typeof monthlyCreditsBalance === "number" ? { monthlyCreditsBalance } : {}),
      ...(label ? { label: String(label) } : {}),
      ...(body?.dailyCapUsd === null || isNonnegativeUsd(body?.dailyCapUsd) ? { dailyCapUsd: body.dailyCapUsd } : {}),
    },
  });
  return NextResponse.json({ vendor: updated });
}
