import { redirect } from "next/navigation";
import { getCurrentWorkspace } from "@/lib/auth";
import { getBalance } from "@/lib/credits";
import { buildNotifications } from "@/lib/shell-data";
import AppShell, { type ShellData } from "@/components/app/AppShell";
import ThemeApplier from "@/components/app/ThemeApplier";
import { ToastProvider } from "@/components/app/Toasts";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) redirect("/login");
  const { user, workspace } = ctx;
  const balance = await getBalance(workspace.id);
  const notifications = await buildNotifications(workspace.id, balance);

  const data: ShellData = {
    userName: user.name,
    userEmail: user.email,
    role: user.role,
    workspaceName: workspace.name,
    balance,
    planName: workspace.subscription?.planName ?? "Free",
    notifications,
    guideDismissed: !!user.guideDismissedAt,
  };
  return (
    <ToastProvider>
      <ThemeApplier theme={user.theme ?? "standard"} />
      <AppShell data={data}>{children}</AppShell>
    </ToastProvider>
  );
}
