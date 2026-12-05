import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { parseIcpConfig, scoreSubject, subjectFromRow } from "@/lib/icp";
import { resolveTableKind } from "@/lib/table-kind";
import { companyNameOf, doneTodayRowIds, emailOf, jobTitleOf, personNameOf, phoneOf, sortQueue } from "@/lib/calls";
import { parseGuide } from "@/lib/call-guide";
import { matchCompany, parseCallRecord, savedFit, sortSavedQueue } from "@/lib/call-screen";
import { getRules } from "@/lib/follow-ups";
import { companyKey, fieldValue, type RecordData } from "@/lib/record-fields";
import CallsClient, { type CallActivity, type QueuePerson } from "@/components/app/calls/CallsClient";

export const dynamic = "force-dynamic";

const ROW_CAP = 2000;
const SAVED_CAP = 500;
const HISTORY_CAP = 200;

function personDetails(data: RecordData) {
  return {
    data,
    name: fieldValue(data, "person").trim() || personNameOf(data) || "Not found",
    company: fieldValue(data, "company").trim() || companyNameOf(data),
    title: fieldValue(data, "title").trim() || jobTitleOf(data),
    email: fieldValue(data, "email").trim() || emailOf(data),
    phone: phoneOf(data) || phoneOf({ mobile: fieldValue(data, "mobile"), phone: fieldValue(data, "phone") }),
    stage: fieldValue(data, "stage") || undefined,
  };
}

function savedPerson({ id, data: raw }: { id: string; data: string }): QueuePerson {
  const data = parseCallRecord(raw);
  return { ...personDetails(data), id, recordId: id, score: savedFit(data) };
}

export default async function CallsPage({ searchParams }: {
  searchParams: Promise<{ table?: string | string[]; row?: string | string[]; record?: string | string[] }>;
}) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const { user, workspace } = ctx;
  const params = await searchParams;
  const sp = {
    table: typeof params.table === "string" ? params.table : undefined,
    row: typeof params.row === "string" ? params.row : undefined,
    record: typeof params.record === "string" ? params.record : undefined,
  };
  const where = { workspaceId: workspace.id };

  const [candidates, rules] = await Promise.all([
    prisma.dataTable.findMany({
      where: { ...where, sandboxOf: "", sourceType: { in: ["people", "import"] } },
      orderBy: { updatedAt: "desc" },
      select: { id: true, name: true, sourceType: true },
    }),
    getRules(workspace.id),
  ]);
  const supported = await Promise.all(candidates.map(async (table) => {
    if (table.sourceType === "people") return true;
    const sample = await prisma.tableRow.findMany({ where: { tableId: table.id }, take: 50, select: { data: true } });
    return resolveTableKind(table.sourceType, sample.map((row) => parseCallRecord(row.data))) === "person";
  }));
  const tables = candidates.filter((_, index) => supported[index]).map(({ id, name }) => ({ id, name }));

  let tableId = !sp.record && tables.some((table) => table.id === sp.table) ? sp.table ?? "" : "";
  if (!sp.record && !tableId && sp.row) {
    const row = await prisma.tableRow.findFirst({ where: { id: sp.row, table: where }, select: { tableId: true } });
    if (row && tables.some((table) => table.id === row.tableId)) tableId = row.tableId;
  }

  let queue: QueuePerson[];
  let focusedPerson: QueuePerson | undefined;
  let emptyText: string;
  let linkToLeads = false;
  if (tableId) {
    let targeting = null;
    try { targeting = JSON.parse(workspace.aiIcpFields || "null"); } catch { targeting = null; }
    const icp = parseIcpConfig(workspace.icpConfig, targeting);
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const [rows, logsToday] = await Promise.all([
      prisma.tableRow.findMany({ where: { tableId }, orderBy: { position: "asc" }, take: ROW_CAP, select: { id: true, data: true } }),
      prisma.callLog.findMany({
        where: { ...where, tableId, calledAt: { gte: startOfToday } },
        select: { rowId: true, outcome: true, calledAt: true },
      }),
    ]);
    const done = doneTodayRowIds(logsToday, now);
    const people = rows.flatMap(({ id, data: raw }) => {
      const data = parseCallRecord(raw);
      const details = personDetails(data);
      if (!details.phone || details.name === "Not found" || (done.has(id) && id !== sp.row)) return [];
      const subject = subjectFromRow(data);
      if (!subject.employees && data.size != null) subject.employees = String(data.size);
      const { score } = scoreSubject(icp, subject);
      return [{ ...details, id, rowId: id, tableId, score }];
    });
    queue = sortQueue(people);
    emptyText = "No one to call in this table";
  } else {
    const savedWhere = { ...where, kind: "person" };
    const records = await prisma.storeRecord.findMany({
      where: savedWhere,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: SAVED_CAP,
      select: { id: true, data: true },
    });
    const people = records.map(savedPerson);
    focusedPerson = people.find((person) => person.id === sp.record);
    if (sp.record && !focusedPerson) {
      const record = await prisma.storeRecord.findFirst({
        where: { ...savedWhere, id: sp.record },
        select: { id: true, data: true },
      });
      if (record) {
        focusedPerson = savedPerson(record);
        if (focusedPerson.phone) {
          if (people.length === SAVED_CAP) people.pop();
          people.push(focusedPerson);
        }
      }
    }
    queue = sortSavedQueue(people.filter((person) => person.phone));
    linkToLeads = people.length > 0;
    emptyText = linkToLeads ? "No saved people with a phone number. Add a mobile in" : "No saved people";
  }

  const people = focusedPerson && !queue.some((person) => person.id === focusedPerson?.id)
    ? [...queue, focusedPerson]
    : queue;
  const personIds = people.map((person) => person.id);
  const keys = [...new Set(people.map(({ data }) => companyKey(data)).filter(Boolean))];
  const [companyRows, logs] = await Promise.all([
    keys.length ? prisma.storeRecord.findMany({
      where: { ...where, kind: "company", OR: keys.map((key) => ({ data: { contains: key } })) },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      take: SAVED_CAP,
      select: { data: true },
    }) : [],
    personIds.length ? prisma.callLog.findMany({
      where: {
        ...where,
        ...(tableId ? { tableId, rowId: { in: personIds } } : { recordId: { in: personIds } }),
      },
      orderBy: [{ calledAt: "desc" }, { id: "desc" }],
      take: HISTORY_CAP,
      select: { id: true, rowId: true, recordId: true, calledAt: true, outcome: true, userName: true, notes: true },
    }) : [],
  ]);
  const companies = companyRows.map(({ data }) => parseCallRecord(data));
  const companyDataByPerson: Record<string, RecordData | null> = {};
  for (const person of people) {
    companyDataByPerson[person.id] = matchCompany(person.data, companies, companyKey);
  }

  const activity: Record<string, CallActivity[]> = {};
  for (const { id, rowId, recordId, calledAt, outcome, userName, notes } of logs) {
    const personId = tableId ? rowId : recordId;
    if (!personId) continue;
    (activity[personId] ??= []).push({ id, calledAt: calledAt.toISOString(), outcome, userName, notes });
  }

  return (
    <CallsClient
      key={JSON.stringify([tableId, sp.row, sp.record])}
      tables={tables}
      tableId={tableId}
      queue={queue}
      focusedPerson={focusedPerson}
      focusRowId={sp.row}
      emptyText={emptyText}
      linkToLeads={linkToLeads}
      guide={parseGuide(workspace.callScript)}
      rules={rules}
      activity={activity}
      companyDataByPerson={companyDataByPerson}
      userName={user.name}
    />
  );
}
