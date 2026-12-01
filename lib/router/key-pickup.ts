import { prisma } from "../prisma";

// Platform side of the key hand-off queue (attach redesign, 1 Dec
// 2026). The flow, end to end:
//   1. An admin pastes a vendor API key ONCE in Admin Vendors. The
//      admin attach route creates the account (Checking) and queues
//      the value here — the ONLY place it ever rests on the platform.
//   2. The Mac 2 worker polls POST /api/worker/key-pickups, which
//      CLAIMS queued rows (claim-once: a claimed row is never handed
//      out again) and returns them over the WORKER_TOKEN channel.
//   3. The worker writes each value into ~/quarry-keys/.env itself,
//      then confirms via POST /api/worker/key-pickups/confirm — the
//      platform DELETES the row, value and all. The account flips to
//      Connected only when the worker's normal account sync then
//      reports the key present + its check passed (AUD-249a) — the
//      pickup itself never marks anything connected.
//   4. A row nobody claims within KEY_PICKUP_TTL_MS expires: the
//      sweep deletes it and stamps the account's
//      keyHandoffExpiredAt, so the card honestly offers Sign in
//      again instead of waiting forever.
//
// The value is never rendered, never logged and never returned by
// any admin-facing API. Functions in this file return it ONLY from
// claimKeyPickups, whose sole caller is the worker claim route.

// How long a pasted key waits for the worker before the platform
// deletes it. 15 minutes: long enough for a worker that polls every
// ACCOUNT_SYNC_MS (default 5 min) to pick it up with slack, short
// enough that a forgotten paste does not linger.
export const KEY_PICKUP_TTL_MS = 15 * 60 * 1000;

export interface QueuedPickup {
  id: string;
  accountId: string;
  accountKey: string;
  vendor: string;
  apiKeyRef: string;
  expiresAt: Date;
}

// Queue a freshly pasted key for one account. Any older queued row
// for the same account is deleted first — a re-paste replaces the
// pending hand-off, and the old value dies with its row.
export async function queueKeyPickup(input: {
  accountId: string;
  accountKey: string;
  vendor: string;
  apiKeyRef: string;
  keyValue: string;
}): Promise<QueuedPickup> {
  await prisma.vendorKeyPickup.deleteMany({ where: { accountId: input.accountId } });
  const row = await prisma.vendorKeyPickup.create({
    data: {
      accountId: input.accountId,
      accountKey: input.accountKey,
      vendor: input.vendor,
      apiKeyRef: input.apiKeyRef,
      keyValue: input.keyValue,
      expiresAt: new Date(Date.now() + KEY_PICKUP_TTL_MS),
    },
  });
  await prisma.vendorAccount.update({
    where: { id: input.accountId },
    data: { keyHandoffExpiredAt: null },
  });
  return {
    id: row.id,
    accountId: row.accountId,
    accountKey: row.accountKey,
    vendor: row.vendor,
    apiKeyRef: row.apiKeyRef,
    expiresAt: row.expiresAt,
  };
}

// Delete every expired row and leave the tombstone on its account.
// Idempotent; called opportunistically from the admin page render,
// the admin attach route and the worker claim, so expiry is enforced
// by whichever side touches the queue first. A row the worker
// already CLAIMED is not swept — the worker holds the value by then
// and its confirm (or the account's own state) is what resolves it;
// only never-claimed rows expire.
export async function expireStalePickups(now = new Date()): Promise<{ expired: number }> {
  const stale = await prisma.vendorKeyPickup.findMany({
    where: { status: "queued", expiresAt: { lt: now } },
    select: { id: true, accountId: true },
  });
  if (stale.length === 0) return { expired: 0 };
  await prisma.vendorKeyPickup.deleteMany({ where: { id: { in: stale.map((s) => s.id) } } });
  for (const s of stale) {
    // Only stamp the tombstone when no fresher pickup is queued for
    // the account (a re-paste may already have replaced this row).
    const pending = await prisma.vendorKeyPickup.count({ where: { accountId: s.accountId } });
    if (pending === 0) {
      await prisma.vendorAccount.update({
        where: { id: s.accountId },
        data: { keyHandoffExpiredAt: now },
      }).catch(() => {});
    }
  }
  return { expired: stale.length };
}

export interface ClaimedPickup extends QueuedPickup {
  keyValue: string;
}

// Claim every queued, unexpired row for a worker. Claim-once: each
// row flips queued -> claimed under a conditional update, so two
// workers (or a double poll) can never receive the same value twice.
export async function claimKeyPickups(workerId: string): Promise<ClaimedPickup[]> {
  await expireStalePickups();
  const queued = await prisma.vendorKeyPickup.findMany({
    where: { status: "queued", expiresAt: { gte: new Date() } },
    orderBy: { createdAt: "asc" },
  });
  const claimed: ClaimedPickup[] = [];
  for (const row of queued) {
    const res = await prisma.vendorKeyPickup.updateMany({
      where: { id: row.id, status: "queued" },
      data: { status: "claimed", claimedBy: workerId },
    });
    if (res.count === 1) {
      claimed.push({
        id: row.id,
        accountId: row.accountId,
        accountKey: row.accountKey,
        vendor: row.vendor,
        apiKeyRef: row.apiKeyRef,
        keyValue: row.keyValue,
        expiresAt: row.expiresAt,
      });
    }
  }
  return claimed;
}

// The worker has written the value into its key file: delete the
// platform's copy. Idempotent — confirming twice (or confirming a
// row already gone) is a no-op success.
export async function confirmKeyPickup(pickupId: string): Promise<{ deleted: boolean }> {
  const res = await prisma.vendorKeyPickup.deleteMany({ where: { id: pickupId } });
  return { deleted: res.count > 0 };
}

// Whether an account currently has a live (queued or claimed,
// unexpired) hand-off waiting — drives the card's waiting state.
export async function hasPendingPickup(accountId: string): Promise<boolean> {
  const n = await prisma.vendorKeyPickup.count({
    where: { accountId, expiresAt: { gte: new Date() } },
  });
  return n > 0;
}
