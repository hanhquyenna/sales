import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import AudiencesNav from "@/components/app/AudiencesNav";
import SegmentsList, { type SegmentRow } from "@/components/app/SegmentsList";

export const dynamic = "force-dynamic";

export default async function SegmentsPage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const tables = await prisma.dataTable.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { rows: true } } },
  });
  const rows: SegmentRow[] = tables.map((t) => ({
    id: t.id, name: t.name, sourceType: t.sourceType,
    rows: t._count.rows, updatedISO: t.updatedAt.toISOString(),
  }));
  return (
    <div>
      <AudiencesNav />
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold">Segments</h1>
        <Link href="/app/find/companies" className="ml-auto rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-white">Create segment</Link>
      </div>
      <p className="mt-1 text-sm text-ink-soft">Group and enrich people or companies - every table is a segment you can run columns on.</p>
      <div className="mt-5">
        <SegmentsList tables={rows} grouped />
      </div>
    </div>
  );
}
