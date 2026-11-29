import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { getBalance } from "@/lib/credits";
import { fmtCredits } from "@/lib/pricing";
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
    ...orders.map((o) => ({
      id: "o" + o.id,
      title: `${o.type === "call" ? "Book discovery call" : "Book held meeting"} — ${o.personName}`,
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
    planName: workspace.subscription?.planName ?? "Demo",
    notifications,
  };
  return (
    <ToastProvider>
      <AppShell data={data}>{children}</AppShell>
    </ToastProvider>
  );
}
