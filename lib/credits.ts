import { prisma } from "./prisma";
import type { Prisma } from "@prisma/client";

type Tx = Prisma.TransactionClient;

// Credit ledger — the single source of truth for the ONE credit balance.
// Policy (see lib/pricing.ts CREDIT POLICY block + pricing-page FAQ):
// subscription credits roll over up to 1 month once the subscription price
// is set; top-up credits do not expire in v1; the balance NEVER goes
// negative — applyCredits throws rather than writing a negative balance,
// which rolls back the caller's transaction.

export async function getBalance(workspaceId: string): Promise<number> {
  const last = await prisma.creditLedger.findFirst({
    where: { workspaceId },
    orderBy: { createdAt: "desc" },
  });
  return last?.balanceAfter ?? 0;
}

export async function applyCredits(
  tx: Tx,
  workspaceId: string,
  amount: number,
  reason: string,
): Promise<number> {
  const last = await tx.creditLedger.findFirst({
    where: { workspaceId },
    orderBy: { createdAt: "desc" },
  });
  const balanceAfter = (last?.balanceAfter ?? 0) + amount;
  if (balanceAfter < 0) {
    // Hard invariant: the balance can never go negative. Throwing rolls
    // back the surrounding transaction, so a charge that would overdraw
    // the wallet writes nothing at all.
    throw new Error(`insufficient_credits: charge of ${-amount} exceeds balance ${(last?.balanceAfter ?? 0)}`);
  }
  await tx.creditLedger.create({
    data: { workspaceId, amount, reason, balanceAfter },
  });
  return balanceAfter;
}
