import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import ApiCliClient, { type JobRow } from "@/components/app/ApiCliClient";

export const dynamic = "force-dynamic";

export default async function ApiCliPage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const jobs = await prisma.job.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const tableIds = [...new Set(jobs.map((j) => {
    try { return JSON.parse(j.payload).tableId as string | undefined; } catch { return undefined; }
  }).filter(Boolean) as string[])];
  const tables = tableIds.length
    ? await prisma.dataTable.findMany({ where: { id: { in: tableIds } }, select: { id: true, name: true } })
    : [];
  const tableNames = Object.fromEntries(tables.map((t) => [t.id, t.name]));
  const jobRows: JobRow[] = jobs.map((j) => {
    let tableId: string | undefined;
    let sandbox = false;
    try {
      const p = JSON.parse(j.payload);
      tableId = p.tableId;
      sandbox = p.sandbox === true;
    } catch { /* payload stays opaque */ }
    return {
      id: j.id,
      type: j.type,
      status: j.status,
      vendor: j.vendor,
      createdAt: j.createdAt.toISOString(),
      tableId,
      tableName: tableId ? tableNames[tableId] : undefined,
      sandbox,
    };
  });
  return (
    <ApiCliClient
      workspaceName={ctx.workspace.name}
      apiKeyPrefix={ctx.workspace.apiKeyPrefix}
      searchUsed={ctx.workspace.searchUsed}
      jobs={jobRows}
    />
  );
}
