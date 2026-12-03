import { getCurrentWorkspace } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseIcpConfig, subjectFromRow, nameFromRow } from "@/lib/icp";
import IcpEditor, { type TestSubject } from "@/components/app/icp/IcpEditor";

export const dynamic = "force-dynamic";

// Knowledge Hub > ICP: scoring rules, bands and a live test person.
export default async function IcpPage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const ws = ctx.workspace;
  let targeting = {};
  try { targeting = JSON.parse(ws.aiIcpFields ?? "{}"); } catch { /* none */ }
  const config = parseIcpConfig(ws.icpConfig, targeting);

  // Test a person: the first ~200 named rows across the workspace's tables.
  const rows = await prisma.tableRow.findMany({
    where: { table: { workspaceId: ws.id } },
    orderBy: [{ createdAt: "desc" }],
    take: 1500,
    select: { id: true, tableId: true, data: true },
  });
  const people: TestSubject[] = [];
  const seen = new Set<string>();
  for (const r of rows) {
    if (people.length >= 200) break;
    let data: Record<string, unknown> = {};
    try { data = JSON.parse(r.data || "{}"); } catch { continue; }
    const name = nameFromRow(data);
    if (!name) continue;
    const subject = subjectFromRow(data);
    const key = `${name}|${subject.company ?? ""}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    people.push({ id: r.id, tableId: r.tableId, name, subject });
  }
  people.sort((a, b) => a.name.localeCompare(b.name));

  return <IcpEditor initial={config} people={people} />;
}
