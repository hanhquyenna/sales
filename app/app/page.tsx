import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import HomeFiles, { type FileRow } from "@/components/app/HomeFiles";

export const dynamic = "force-dynamic";

export default async function AppHome() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const { user, workspace } = ctx;
  const tables = await prisma.dataTable.findMany({
    where: { workspaceId: workspace.id },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { rows: true } } },
  });
  const fmt = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const files: FileRow[] = tables.map((t) => ({
    id: t.id, name: t.name, sourceType: t.sourceType, favorite: t.favorite,
    rows: t._count.rows, created: fmt(t.createdAt), updated: fmt(t.updatedAt), ownerName: user.name,
  }));
  // Greet by workspace name, not the account name's first token (an account
  // called "Quarry Test" would otherwise be greeted as "Hey Quarry").
  return <HomeFiles firstName={workspace.name} files={files} />;
}
