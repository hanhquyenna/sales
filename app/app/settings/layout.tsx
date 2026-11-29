import { getCurrentWorkspace } from "@/lib/auth";
import { initialsOf } from "@/lib/settings";
import SettingsShell from "@/components/app/settings/SettingsShell";

export const dynamic = "force-dynamic";

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return <>{children}</>;
  return (
    <SettingsShell
      workspaceName={ctx.workspace.name}
      workspaceInitials={initialsOf(ctx.workspace.name)}
      workspaceAvatar={ctx.workspace.avatarData ?? null}
      theme={ctx.user.theme ?? "standard"}
    >
      {children}
    </SettingsShell>
  );
}
