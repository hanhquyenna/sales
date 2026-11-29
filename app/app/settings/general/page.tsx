import { getSettingsContext, initialsOf } from "@/lib/settings";
import WorkspaceForm from "@/components/app/settings/WorkspaceForm";

export const dynamic = "force-dynamic";

export default async function WorkspaceSettingsPage() {
  const ctx = await getSettingsContext();
  if (!ctx) return null;
  const ws = ctx.workspace;
  return (
    <WorkspaceForm
      workspaceName={ws.name}
      workspaceInitials={initialsOf(ws.name)}
      workspaceAvatar={ws.avatarData ?? null}
      billingEmail={ws.billingEmail ?? ctx.user.email}
      ownerEmail={ctx.user.email}
      betaEnrolled={ws.betaEnrolled}
    />
  );
}
