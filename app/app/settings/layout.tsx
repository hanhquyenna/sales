import { getCurrentWorkspace } from "@/lib/auth";
import { getBalance } from "@/lib/credits";
import { initialsOf } from "@/lib/settings";
import { buildNotifications } from "@/lib/shell-data";
import SettingsShell from "@/components/app/settings/SettingsShell";

export const dynamic = "force-dynamic";

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return <>{children}</>;
  const balance = await getBalance(ctx.workspace.id);
  const notifications = await buildNotifications(ctx.workspace.id, balance);
  return (
    <SettingsShell
      workspaceName={ctx.workspace.name}
      workspaceInitials={initialsOf(ctx.workspace.name)}
      workspaceAvatar={ctx.workspace.avatarData ?? null}
      userName={ctx.user.name}
      userInitials={initialsOf(ctx.user.name)}
      notifications={notifications}
    >
      {children}
    </SettingsShell>
  );
}
