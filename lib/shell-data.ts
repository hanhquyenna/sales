import { prisma } from "@/lib/prisma";
import { creditWord, fmtCredits, LOW_BALANCE_THRESHOLD, UPGRADES } from "@/lib/pricing";

export interface ShellNotification {
  id: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
}

// The notification list shown by the app shell header and by the settings
// top bar: a low-balance warning (when the balance drops below the cost of
// one upgrade action), then the latest upgrade orders and ledger entries.
// Read state is persisted per workspace in NotificationRead (the ids are
// stable because the list is derived deterministically from orders/ledger).
export async function buildNotifications(workspaceId: string, balance: number): Promise<ShellNotification[]> {
  const [ledger, orders, reads] = await Promise.all([
    prisma.creditLedger.findMany({ where: { workspaceId }, orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.upgradeOrder.findMany({ where: { workspaceId }, orderBy: { updatedAt: "desc" }, take: 4 }),
    prisma.notificationRead.findMany({ where: { workspaceId }, select: { notificationId: true } }),
  ]);
  const readIds = new Set(reads.map((r) => r.notificationId));
  const items: Array<Omit<ShellNotification, "read">> = [
    ...(balance < LOW_BALANCE_THRESHOLD
      ? [{
          id: "low-balance",
          title: "⚠ Low balance",
          body: `Balance is ${fmtCredits(balance)} ${creditWord(balance)} - below the cost of one ${UPGRADES.call.label} (${fmtCredits(LOW_BALANCE_THRESHOLD)}). Top up from the wallet or the Usage page to avoid interrupted runs.`,
          at: new Date().toLocaleString("en-GB"),
        }]
      : []),
    ...orders.map((o) => ({
      id: "o" + o.id,
      title: `${o.type === "call" ? "Book discovery call" : "Book held meeting"} - ${o.personName}`,
      body: `Status: ${o.status}. Credits: ${fmtCredits(o.credits)}.`,
      at: o.updatedAt.toLocaleString("en-GB"),
    })),
    ...ledger.map((l) => ({
      id: "l" + l.id,
      title: l.amount >= 0
        ? `+${fmtCredits(l.amount)} credit${Math.abs(l.amount) === 1 ? "" : "s"}`
        : `−${fmtCredits(-l.amount)} credit${Math.abs(l.amount) === 1 ? "" : "s"}`,
      body: l.reason,
      at: l.createdAt.toLocaleString("en-GB"),
    })),
  ].slice(0, 10);
  return items.map((n) => ({ ...n, read: readIds.has(n.id) }));
}
