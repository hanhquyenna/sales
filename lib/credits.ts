import { prisma } from "./prisma";
import type { Prisma } from "@prisma/client";
import {
  LEGACY_SIGNUP_GRANT_REASON,
  SIGNUP_GRANT_EXPIRED_REASON,
  SIGNUP_GRANT_REASON,
  SIGNUP_GRANT_TTL_DAYS,
} from "./pricing";

type Tx = Prisma.TransactionClient;

// Credit ledger - the single source of truth for the ONE credit balance.
// Policy (see lib/pricing.ts CREDIT POLICY block + pricing-page FAQ):
// subscription credits roll over up to 1 month once the subscription price
// is set; top-up credits do not expire; the balance NEVER goes
// negative - applyCredits throws rather than writing a negative balance,
// which rolls back the caller's transaction.

const SIGNUP_GRANT_TTL_MS = SIGNUP_GRANT_TTL_DAYS * 24 * 60 * 60 * 1000;

// Credits are fractional since the 29 Nov 2026 ÷10 unit change (1 credit =
// $0.10, e.g. verify costs 0.1). All ledger math is rounded to 2 decimals
// so binary float dust (0.1 * 3 = 0.30000000000000004) never reaches the
// stored amounts or balances.
export const roundCredits = (n: number): number => Math.round(n * 100) / 100;

// Lazy sign-up grant expiry. The grant is identified by its ledger reason
// (grants written before 29 Nov 2026 carry the legacy reason and expire on
// the same rule). On the first balance read after the TTL, the unused part
// of the grant - grant amount minus all spend recorded after the grant,
// floored at 0 - is removed with a "Sign-up grant expired" entry. The
// existence of that entry is the guard against ever posting it twice; it
// is re-checked inside the posting transaction.
async function expireSignupGrantIfDue(workspaceId: string): Promise<void> {
  const grant = await prisma.creditLedger.findFirst({
    where: { workspaceId, reason: { in: [SIGNUP_GRANT_REASON, LEGACY_SIGNUP_GRANT_REASON] } },
    orderBy: { createdAt: "asc" },
  });
  if (!grant) return;
  if (Date.now() - grant.createdAt.getTime() < SIGNUP_GRANT_TTL_MS) return;
  const already = await prisma.creditLedger.findFirst({
    where: { workspaceId, reason: SIGNUP_GRANT_EXPIRED_REASON },
    select: { id: true },
  });
  if (already) return;
  const spend = await prisma.creditLedger.aggregate({
    where: { workspaceId, amount: { lt: 0 }, createdAt: { gt: grant.createdAt } },
    _sum: { amount: true },
  });
  const spentAfterGrant = -(spend._sum.amount ?? 0);
  const unused = roundCredits(Math.max(0, grant.amount - spentAfterGrant));
  if (unused <= 0) return;
  await prisma.$transaction(async (tx) => {
    const dup = await tx.creditLedger.findFirst({
      where: { workspaceId, reason: SIGNUP_GRANT_EXPIRED_REASON },
      select: { id: true },
    });
    if (dup) return;
    await applyCredits(tx, workspaceId, -unused, SIGNUP_GRANT_EXPIRED_REASON);
  });
}

export async function getBalance(workspaceId: string): Promise<number> {
  await expireSignupGrantIfDue(workspaceId);
  const last = await prisma.creditLedger.findFirst({
    where: { workspaceId },
    // createdAt ties at millisecond precision under fast sequential
    // charges; the cuid tiebreaker keeps "last" deterministic (cuids
    // are monotonic within a millisecond in-process). Without it the
    // balanceAfter chain regresses whenever two entries share a ms —
    // the router's per-row charging exposed this (30 Nov 2026).
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  return last?.balanceAfter ?? 0;
}

export async function applyCredits(
  tx: Tx,
  workspaceId: string,
  amount: number,
  reason: string,
): Promise<number> {
  const roundedAmount = roundCredits(amount);
  const last = await tx.creditLedger.findFirst({
    where: { workspaceId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }], // see getBalance: ms ties need the cuid tiebreaker
  });
  const balanceAfter = roundCredits((last?.balanceAfter ?? 0) + roundedAmount);
  if (balanceAfter < 0) {
    // Hard invariant: the balance can never go negative. Throwing rolls
    // back the surrounding transaction, so a charge that would overdraw
    // the wallet writes nothing at all.
    throw new Error(`insufficient_credits: charge of ${-roundedAmount} exceeds balance ${(last?.balanceAfter ?? 0)}`);
  }
  await tx.creditLedger.create({
    data: { workspaceId, amount: roundedAmount, reason, balanceAfter },
  });
  return balanceAfter;
}
