import { prisma } from "./prisma";
import type { Prisma } from "@prisma/client";

type Tx = Prisma.TransactionClient;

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
  await tx.creditLedger.create({
    data: { workspaceId, amount, reason, balanceAfter },
  });
  return balanceAfter;
}
