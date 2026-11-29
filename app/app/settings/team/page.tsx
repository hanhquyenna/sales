import { getSettingsContext, listTeamMembers } from "@/lib/settings";
import TeamClient from "@/components/app/settings/TeamClient";

export const dynamic = "force-dynamic";

export default async function TeamSettingsPage() {
  const ctx = await getSettingsContext();
  if (!ctx) return null;
  const members = await listTeamMembers(ctx.workspace.id, ctx.workspace.ownerId, ctx.user.id);
  return <TeamClient members={members} myRole={ctx.myRole} />;
}
