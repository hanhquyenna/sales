import { prisma } from "./prisma";
import { getCurrentWorkspace } from "./auth";
import type { MemberRole, TeamMember } from "./settings-shared";

export { MEMBER_ROLES, initialsOf, isEmail, extractEmails } from "./settings-shared";
export type { MemberRole, TeamMember } from "./settings-shared";

// Settings-area helpers: the signed-in user's role inside their workspace
// and the member list shown on Settings > Team.

export async function getSettingsContext() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  // The workspace owner is always an Admin. A Member row for the owner's
  // own email never overrides that.
  const myRole: MemberRole = "Admin";
  return { ...ctx, myRole };
}

export async function listTeamMembers(workspaceId: string, ownerId: string, selfId: string): Promise<TeamMember[]> {
  const [owner, members] = await Promise.all([
    prisma.user.findUnique({ where: { id: ownerId } }),
    prisma.member.findMany({ where: { workspaceId }, orderBy: { createdAt: "asc" } }),
  ]);
  const rows: TeamMember[] = [];
  if (owner) {
    rows.push({
      id: "owner",
      name: owner.name,
      email: owner.email,
      role: "Admin",
      status: "Active",
      isOwner: true,
      isSelf: owner.id === selfId,
      avatarData: owner.avatarData,
    });
  }
  for (const m of members) {
    if (owner && m.email.toLowerCase() === owner.email.toLowerCase()) continue;
    rows.push({
      id: m.id,
      name: m.name ?? "",
      email: m.email,
      role: m.role,
      status: m.status,
      isOwner: false,
      isSelf: m.userId === selfId,
      avatarData: null,
    });
  }
  return rows;
}
