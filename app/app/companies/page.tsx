import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CompaniesPage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const tables = await prisma.dataTable.findMany({
    where: { workspaceId: ctx.workspace.id, sourceType: "companies" },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { rows: true } } },
  });
  return (
    <div>
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold">Companies</h1>
        <Link href="/app/find/companies" className="ml-auto rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-white">+ New segment</Link>
      </div>
      <p className="mt-1 text-sm text-ink-soft">Saved companies segments (tables built with Find Companies).</p>
      <div className="mt-5 overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
        {tables.length === 0 ? (
          <div className="py-16 text-center text-sm text-ink-soft">No segments found</div>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
              <th className="px-5 py-3">Name</th><th className="px-5 py-3">Rows</th><th className="px-5 py-3">Updated</th>
            </tr></thead>
            <tbody>
              {tables.map((t) => (
                <tr key={t.id} className="border-b border-line/60 hover:bg-cream/60">
                  <td className="px-5 py-3"><Link href={`/app/tables/${t.id}`} className="font-medium hover:underline">{t.name}</Link></td>
                  <td className="px-5 py-3">{t._count.rows}</td>
                  <td className="px-5 py-3">{t.updatedAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
