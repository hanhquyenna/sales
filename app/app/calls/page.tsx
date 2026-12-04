import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { parseIcpConfig, scoreSubject, subjectFromRow } from "@/lib/icp";
import { resolveTableKind } from "@/lib/table-kind";
import {
  companyNameOf, doneTodayRowIds, emailOf, jobTitleOf, parseScript, personNameOf, phoneOf, sortQueue,
} from "@/lib/calls";
import CallsClient, { type QueuePerson } from "@/components/app/calls/CallsClient";

export const dynamic = "force-dynamic";

const ROW_CAP = 2000;

// Calls: the chosen people table as a call queue (people with a phone,
// highest ICP score first), the workspace's call script and the call bar.
export default async function CallsPage({ searchParams }: { searchParams: Promise<{ table?: string; row?: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const { user, workspace } = ctx;
  const sp = await searchParams;

  // People tables: origin "people", or imports whose rows are people.
  const candidates = await prisma.dataTable.findMany({
    where: { workspaceId: workspace.id, sandboxOf: "", sourceType: { in: ["people", "import"] } },
    orderBy: { updatedAt: "desc" },
    select: { id: true, name: true, sourceType: true },
  });
  const tables: Array<{ id: string; name: string }> = [];
  for (const t of candidates) {
    if (t.sourceType === "people") { tables.push({ id: t.id, name: t.name }); continue; }
    const sample = await prisma.tableRow.findMany({ where: { tableId: t.id }, take: 50, select: { data: true } });
    const rows = sample.map((r) => { try { return JSON.parse(r.data) as Record<string, unknown>; } catch { return {}; } });
    if (resolveTableKind(t.sourceType, rows) === "person") tables.push({ id: t.id, name: t.name });
  }

  // A ?row= from Tasks picks that row's table when ?table= is missing.
  let tableId = sp.table && tables.some((t) => t.id === sp.table) ? sp.table : "";
  if (!tableId && sp.row) {
    const r = await prisma.tableRow.findFirst({ where: { id: sp.row, table: { workspaceId: workspace.id } }, select: { tableId: true } });
    if (r && tables.some((t) => t.id === r.tableId)) tableId = r.tableId;
  }
  if (!tableId) tableId = tables[0]?.id ?? "";

  let targeting: Record<string, unknown> | null = null;
  try { targeting = JSON.parse(workspace.aiIcpFields || "null"); } catch { targeting = null; }
  const icp = parseIcpConfig(workspace.icpConfig, targeting as never);

  let queue: QueuePerson[] = [];
  // Why the list is empty, in plain words.
  let emptyText = tables.length === 0 ? "No people tables yet" : "No one to call in this table";
  if (tableId) {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const [rows, logsToday] = await Promise.all([
      prisma.tableRow.findMany({ where: { tableId }, orderBy: { position: "asc" }, take: ROW_CAP, select: { id: true, data: true } }),
      prisma.callLog.findMany({
        where: { workspaceId: workspace.id, tableId, calledAt: { gte: startOfToday } },
        select: { rowId: true, outcome: true, calledAt: true },
      }),
    ]);
    const done = doneTodayRowIds(logsToday, new Date());
    const people: QueuePerson[] = [];
    let withPhone = 0;
    for (const r of rows) {
      let data: Record<string, unknown> = {};
      try { data = JSON.parse(r.data); } catch { continue; }
      const phone = phoneOf(data);
      const name = personNameOf(data);
      if (!phone || !name) continue;
      withPhone++;
      if (done.has(r.id) && r.id !== sp.row) continue;
      const subject = subjectFromRow(data);
      if (!subject.employees && data.size != null) subject.employees = String(data.size);
      const res = scoreSubject(icp, subject);
      people.push({
        rowId: r.id,
        name,
        company: companyNameOf(data),
        title: jobTitleOf(data),
        email: emailOf(data),
        phone,
        score: res.score,
        band: res.band,
        matches: res.matches.map((m) => ({ label: m.label, matched: m.matched, points: m.matched ? m.points : (m.rule.action === "subtract" ? -m.rule.points : m.rule.points) })),
      });
    }
    queue = sortQueue(people);
    emptyText = rows.length === 0
      ? "This table has no people yet"
      : withPhone === 0
        ? "No one in this table has a phone number yet. Find phone numbers in the table to call them here."
        : "Everyone in this table has been called today";
  }

  return (
    <CallsClient
      key={tableId}
      tables={tables}
      tableId={tableId}
      queue={queue}
      emptyText={emptyText}
      focusRowId={sp.row && queue.some((q) => q.rowId === sp.row) ? sp.row : null}
      initialScript={parseScript(workspace.callScript)}
      userName={user.name}
      workspaceName={workspace.name}
    />
  );
}
