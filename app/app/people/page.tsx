import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import AudiencesShell, { AudiencesEmptyState } from "@/components/app/AudiencesShell";
import SegmentsList, { type SegmentRow } from "@/components/app/SegmentsList";
import { segmentDetail } from "@/lib/segment-detail";

export const dynamic = "force-dynamic";

export default async function PeoplePage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const all = await prisma.dataTable.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { rows: true } } },
  });
  const nameById = new Map(all.map((t) => [t.id, t.name]));
  const toRow = (t: (typeof all)[number]): SegmentRow => ({
    id: t.id, name: t.name, sourceType: t.sourceType,
    detail: segmentDetail(t, nameById),
    rows: t._count.rows, updatedISO: t.updatedAt.toISOString(),
  });
  const segments = all.map(toRow);
  const rows = all.filter((t) => t.sourceType === "people").map(toRow);
  return (
    <AudiencesShell section="people" active="all" segments={segments}>
      {rows.length === 0 ? (
        <AudiencesEmptyState section="people" />
      ) : (
        <>
          <h1 className="text-2xl font-bold">People</h1>
          <p className="mt-1 text-sm text-ink-soft">Saved people segments (tables built with Find People).</p>
          <div className="mt-5">
            <SegmentsList tables={rows} />
          </div>
        </>
      )}
    </AudiencesShell>
  );
}
