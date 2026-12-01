import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ensureVendorDefaults, SUPPORTED_ACCOUNT_VENDORS, type SupportedAccountVendor } from "@/lib/vendors";
import { expireStalePickups, queueKeyPickup } from "@/lib/router/key-pickup";

// Attach an account (attach redesign, 1 Dec 2026) — the submit path
// behind the ONE-paste-box panel. Four shapes, all admin-only:
//   { vendor, keyValue }     new API-key account + queued hand-off
//   { accountKey, keyValue } fresh hand-off for an existing account
//                            (re-attach after expiry / a rejected key)
//   { vendor, session: true }     new session account, waiting for
//                                 sign-in on the worker machine
//   { accountKey, session: true } mark an existing session account
//                                 waiting for sign-in again
// The pasted VALUE is never stored on the account, never echoed in
// the response and never logged: it goes straight into the pickup
// queue (lib/router/key-pickup.ts), whose only exit is the worker's
// claim. The account's label is automatic — "Account N" until a
// worker sync reports the account's identity at the vendor.

function slugifyKey(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
}

function validKeyValue(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0 && v.trim().length <= 512 && !/\s/.test(v.trim());
}

async function nextAccountIdentity(spec: SupportedAccountVendor): Promise<{ label: string; accountKey: string; priority: number }> {
  const stack = await prisma.vendorAccount.findMany({
    where: { vendor: spec.vendor },
    select: { accountKey: true },
    orderBy: { createdAt: "asc" },
  });
  const label = `Account ${stack.length + 1}`;
  const base = `${slugifyKey(spec.vendor) || "account"}-account-${stack.length + 1}`;
  let accountKey = base;
  for (let n = 2; await prisma.vendorAccount.findUnique({ where: { accountKey } }); n++) {
    accountKey = `${base}-${n}`;
  }
  void stack;
  return { label, accountKey, priority: stack.length };
}

// The env-var NAME a new account's key will live under in the
// worker's key file: the vendor's default name, then _2, _3, … —
// skipping names any account or pending hand-off already uses, so
// two accounts never share one key-file line.
async function nextKeyRef(spec: SupportedAccountVendor): Promise<string | null> {
  const base = spec.defaultKeyRef;
  if (!base) return null;
  const used = new Set<string>();
  for (const a of await prisma.vendorAccount.findMany({ select: { apiKeyRef: true } })) {
    if (a.apiKeyRef) used.add(a.apiKeyRef);
  }
  for (const p of await prisma.vendorKeyPickup.findMany({ select: { apiKeyRef: true } })) {
    used.add(p.apiKeyRef);
  }
  if (!used.has(base)) return base;
  for (let n = 2; n <= 99; n++) {
    const candidate = `${base}_${n}`;
    if (!used.has(candidate)) return candidate;
  }
  return base;
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  await ensureVendorDefaults();
  await expireStalePickups();
  const body = await req.json().catch(() => ({}));
  const wantsSession = body?.session === true;

  // ---- existing account -------------------------------------------------
  if (typeof body?.accountKey === "string" && body.accountKey) {
    const account = await prisma.vendorAccount.findUnique({ where: { accountKey: body.accountKey } });
    if (!account) return NextResponse.json({ error: "account not found" }, { status: 404 });
    if (account.connectionType === "session") {
      if (!wantsSession) return NextResponse.json({ error: "session accounts take no key" }, { status: 400 });
      const updated = await prisma.vendorAccount.update({
        where: { id: account.id },
        data: { sessionSignInAt: new Date() },
      });
      return NextResponse.json({ account: updated });
    }
    if (wantsSession) return NextResponse.json({ error: "not a session account" }, { status: 400 });
    if (!validKeyValue(body?.keyValue)) {
      return NextResponse.json({ error: "Paste the API key" }, { status: 400 });
    }
    const spec = SUPPORTED_ACCOUNT_VENDORS.find((v) => v.vendor === account.vendor);
    let apiKeyRef = account.apiKeyRef;
    if (!apiKeyRef) {
      if (!spec) return NextResponse.json({ error: "unsupported vendor" }, { status: 400 });
      apiKeyRef = await nextKeyRef(spec);
      if (!apiKeyRef) return NextResponse.json({ error: "this vendor has no key name on record" }, { status: 400 });
      await prisma.vendorAccount.update({ where: { id: account.id }, data: { apiKeyRef } });
    }
    await queueKeyPickup({
      accountId: account.id,
      accountKey: account.accountKey ?? account.id,
      vendor: account.vendor,
      apiKeyRef,
      keyValue: body.keyValue.trim(),
    });
    const updated = await prisma.vendorAccount.findUnique({ where: { id: account.id } });
    return NextResponse.json({ account: updated });
  }

  // ---- new account -------------------------------------------------------
  const spec = SUPPORTED_ACCOUNT_VENDORS.find((v) => v.vendor === body?.vendor);
  if (!spec) return NextResponse.json({ error: "unsupported vendor" }, { status: 400 });
  const { label, accountKey, priority } = await nextAccountIdentity(spec);

  if (spec.connectionType === "session") {
    if (!wantsSession) return NextResponse.json({ error: "session accounts take no key" }, { status: 400 });
    const account = await prisma.vendorAccount.create({
      data: {
        accountKey,
        vendor: spec.vendor,
        label,
        connectionType: "session",
        balanceUnit: spec.balanceUnit,
        nativeToUsd: spec.nativeToUsd,
        enabled: true,
        status: "not_configured",
        priority,
        sessionSignInAt: new Date(),
      },
    });
    return NextResponse.json({ account });
  }

  if (wantsSession) return NextResponse.json({ error: "not a session vendor" }, { status: 400 });
  if (!validKeyValue(body?.keyValue)) {
    return NextResponse.json({ error: "Paste the API key" }, { status: 400 });
  }
  const apiKeyRef = await nextKeyRef(spec);
  if (!apiKeyRef) return NextResponse.json({ error: "this vendor has no key name on record" }, { status: 400 });
  const account = await prisma.vendorAccount.create({
    data: {
      accountKey,
      vendor: spec.vendor,
      label,
      connectionType: "api_key",
      apiKeyRef,
      balanceUnit: spec.balanceUnit,
      nativeToUsd: spec.nativeToUsd,
      enabled: true,
      status: "not_configured",
      priority,
    },
  });
  await queueKeyPickup({
    accountId: account.id,
    accountKey,
    vendor: spec.vendor,
    apiKeyRef,
    keyValue: body.keyValue.trim(),
  });
  const created = await prisma.vendorAccount.findUnique({ where: { id: account.id } });
  return NextResponse.json({ account: created });
}
