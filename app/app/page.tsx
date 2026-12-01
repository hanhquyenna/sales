import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import HomeFiles, { type FileRow, type FolderRow } from "@/components/app/HomeFiles";

export const dynamic = "force-dynamic";

export default async function AppHome() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const { user, workspace } = ctx;
  const [tables, folders] = await Promise.all([
    prisma.dataTable.findMany({
      where: { workspaceId: workspace.id },
      orderBy: { updatedAt: "desc" },
      include: { _count: { select: { rows: true } } },
    }),
    prisma.folder.findMany({
      where: { workspaceId: workspace.id },
      orderBy: { updatedAt: "desc" },
      include: { _count: { select: { tables: true } } },
    }),
  ]);
  const fmt = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const parseTags = (raw: string): string[] => {
    try { const v = JSON.parse(raw); return Array.isArray(v) ? v.filter((t): t is string => typeof t === "string") : []; } catch { return []; }
  };
  const files: FileRow[] = tables.map((t) => ({
    id: t.id, name: t.name, sourceType: t.sourceType, favorite: t.favorite,
    rows: t._count.rows, created: fmt(t.createdAt), updated: fmt(t.updatedAt), ownerName: user.name,
    tags: parseTags(t.tags), description: t.description, folderId: t.folderId,
  }));
  const folderRows: FolderRow[] = folders.map((f) => ({
    id: f.id, name: f.name, created: fmt(f.createdAt), tables: f._count.tables,
  }));
  // AUD-178: greet by the user's own first name — the workspace name is
  // the team's name ("Quarry Test's Workspace"), not a person. When the
  // account carries no usable first name, pass null so the greeting stays
  // neutral instead of inventing a name.
  const firstName = user.name.trim().split(/\s+/)[0] || null;
  // BF-04 V3 fix: every signup auto-creates the demo sample table
  // (lib/accounts.ts), so "no tables" is never true for a fresh
  // workspace. The strip shows when onboarding was SKIPPED and the
  // workspace still has no real (non-demo) table.
  let skipped = false;
  try { skipped = JSON.parse(workspace.onboardingAnswers ?? "null")?.skipped === true; } catch { skipped = false; }
  const hasRealTable = tables.some((t) => t.sourceType !== "demo");
  const showCreditStrip = skipped && !hasRealTable;
  return <HomeFiles firstName={firstName} files={files} folders={folderRows} showCreditStrip={showCreditStrip} />;
}
