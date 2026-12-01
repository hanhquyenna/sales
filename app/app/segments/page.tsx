import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import AudiencesShell from "@/components/app/AudiencesShell";
import SegmentsList, { type SegmentRow } from "@/components/app/SegmentsList";
import { segmentDetail } from "@/lib/segment-detail";
import AppPageHeader from "@/components/ui/AppPageHeader";

export const dynamic = "force-dynamic";

export default async function SegmentsPage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const tables = await prisma.dataTable.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { rows: true } } },
  });
  const nameById = new Map(tables.map((t) => [t.id, t.name]));
  const rows: SegmentRow[] = tables.map((t) => ({
    id: t.id, name: t.name, sourceType: t.sourceType,
    detail: segmentDetail(t, nameById),
    rows: t._count.rows, updatedISO: t.updatedAt.toISOString(),
  }));
  return (
    <AudiencesShell section="companies" active="segments" segments={rows}>
      <AppPageHeader title="Segments" sub="Group and enrich people or companies - every table is a segment you can run columns on." />
      <div className="mt-5">
        <SegmentsList tables={rows} grouped />
      </div>
    </AudiencesShell>
  );
}
