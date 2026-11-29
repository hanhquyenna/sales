import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { getBalance } from "@/lib/credits";
import { fmtCredits, LOW_BALANCE_THRESHOLD, UPGRADES } from "@/lib/pricing";
import AppShell, { type ShellData } from "@/components/app/AppShell";
import { ToastProvider } from "@/components/app/Toasts";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) redirect("/login");
  const { user, workspace } = ctx;
  const balance = await getBalance(workspace.id);
  const [ledger, orders] = await Promise.all([
    prisma.creditLedger.findMany({ where: { workspaceId: workspace.id }, orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.upgradeOrder.findMany({ where: { workspaceId: workspace.id }, orderBy: { updatedAt: "desc" }, take: 4 }),
  ]);
  const notifications: ShellData["notifications"] = [
    // Low-balance warning - clearly labelled, raised when the balance drops
    // below the cost of one upgrade action (see lib/pricing.ts policy).
    ...(balance < LOW_BALANCE_THRESHOLD
      ? [{
          id: "low-balance",
          title: "⚠ Low balance",
          body: `Balance is ${fmtCredits(balance)} credits - below the cost of one ${UPGRADES.call.label} (${fmtCredits(LOW_BALANCE_THRESHOLD)}). Top up from the wallet or the Usage page to avoid interrupted runs.`,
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
      title: l.amount >= 0 ? `+${fmtCredits(l.amount)} credits` : `−${fmtCredits(-l.amount)} credits`,
      body: l.reason,
      at: l.createdAt.toLocaleString("en-GB"),
    })),
  ].slice(0, 10);

  const data: ShellData = {
    userName: user.name,
    userEmail: user.email,
    role: user.role,
    workspaceName: workspace.name,
    balance,
    planName: workspace.subscription?.planName ?? "Free",
    notifications,
  };
  return (
    <ToastProvider>
      <AppShell data={data}>{children}</AppShell>
    </ToastProvider>
  );
}
