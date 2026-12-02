import { prisma } from "@/lib/prisma";
import { creditWord, fmtCredits, isLowBalance, PLANS, type PlanKey } from "@/lib/pricing";

// OBS-3: runs charge in child views (TableView / StoreView) without
// re-rendering the shell, so the sidebar balance kept showing the
// pre-run value until a reload. A run publishes the fresh workspace
// balance on this window event and AppShell applies it at once. The
// detail carries the authoritative balance from GET /api/workspace —
// never a locally computed delta, so the sidebar can never drift from
// the ledger.
export const BALANCE_UPDATED_EVENT = "beeblast:balance-updated";

export interface ShellNotification {
  id: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
  // SP-17 (1 Dec 2026): where the notification takes the user. Clicking
  // one used to do nothing but mark it read (a dead end). An order opens
  // its order page; a low-balance or ledger entry opens Usage, where the
  // balance and the top-up packs live.
  href: string;
}

// The notification list shown by the app shell header and by the settings
// top bar: a low-balance warning (when the balance is nearly exhausted
// relative to the plan's monthly grant), then the latest upgrade orders
// and ledger entries.
// Read state is persisted per workspace in NotificationRead (the ids are
// stable because the list is derived deterministically from orders/ledger).
export async function buildNotifications(workspaceId: string, balance: number): Promise<ShellNotification[]> {
  const [ledger, orders, reads, workspace] = await Promise.all([
    prisma.creditLedger.findMany({ where: { workspaceId }, orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.upgradeOrder.findMany({ where: { workspaceId }, orderBy: { updatedAt: "desc" }, take: 4 }),
    prisma.notificationRead.findMany({ where: { workspaceId }, select: { notificationId: true } }),
    prisma.workspace.findUnique({ where: { id: workspaceId }, select: { subscription: { select: { planName: true } } } }),
  ]);
  const readIds = new Set(reads.map((r) => r.notificationId));
  // AUD-185: the low-balance rule is relative to the plan's monthly grant
  // (lib/pricing isLowBalance) — resolved here the same way the app layout
  // resolves the plan, so the notification and the shell label never drift.
  const planKey = (PLANS[(workspace?.subscription?.planName ?? "Free") as PlanKey] ? workspace?.subscription?.planName : "Free") as PlanKey;
  const monthlyGrant = PLANS[planKey].monthlyCredits;
  const items: Array<Omit<ShellNotification, "read">> = [
    ...(isLowBalance(balance, monthlyGrant)
      ? [{
          id: "low-balance",
          title: "⚠ Low balance",
          body: `Balance is ${fmtCredits(balance)} ${creditWord(balance)} - under 10% of your plan's ${fmtCredits(monthlyGrant)} monthly credits. Top up from the wallet or the Usage page to avoid interrupted runs.`,
          at: new Date().toLocaleString("en-GB"),
          href: "/app/settings/usage",
        }]
      : []),
    ...orders.map((o) => ({
      id: "o" + o.id,
      title: `${o.type === "call" ? "Book discovery call" : "Book held meeting"} - ${o.personName}`,
      body: `Status: ${o.status}. Credits: ${fmtCredits(o.credits)}.`,
      at: o.updatedAt.toLocaleString("en-GB"),
      href: `/app/orders/${o.id}`,
    })),
    ...ledger.map((l) => ({
      id: "l" + l.id,
      title: l.amount >= 0
        ? `+${fmtCredits(l.amount)} credit${Math.abs(l.amount) === 1 ? "" : "s"}`
        : `−${fmtCredits(-l.amount)} credit${Math.abs(l.amount) === 1 ? "" : "s"}`,
      body: l.reason,
      at: l.createdAt.toLocaleString("en-GB"),
      href: "/app/settings/usage",
    })),
  ].slice(0, 10);
  return items.map((n) => ({ ...n, read: readIds.has(n.id) }));
}
