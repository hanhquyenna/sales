import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { UPGRADES, type UpgradeKey } from "@/lib/pricing";
import { createJob, finishJob } from "@/lib/vendors";
import {
  contactKeyOf, exclusionHit, parseDefinition, OPEN_STATUSES,
  type AcceptanceDefinition,
} from "@/lib/guarantee";

export async function GET() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const orders = await prisma.upgradeOrder.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "desc" },
    include: { table: { select: { name: true } } },
  });
  return NextResponse.json({ orders });
}

// Create upgrade orders. Guards (lib/guarantee.ts):
//  - the acceptance definition from intake is stored on every order;
//  - exclusion list is enforced per row - excluded rows are rejected with a reason;
//  - duplicate protection: no second OPEN order for the same contact + type,
//    and a contact already delivered as a HELD meeting cannot be re-sold one.
// Charge timing (ONE story, matching the modal + orders copy): placing an
// order requires NOTHING available and deducts NOTHING (AUD-153: a fresh
// 150-credit workspace must be able to place an order). Credits are deducted
// only when the meeting is marked "held" (see report route). If the
// workspace is short at held time, the held transition fails with a 402 and
// the customer tops up first - the placement gate must never come back. A
// no-show or a failed order therefore never costs anything and needs no
// refund (see resolve route).
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const { tableId, rowIds, type } = body as { tableId?: string; rowIds?: string[]; type?: string };
  const def = UPGRADES[type as UpgradeKey];
  if (!def || !tableId || !Array.isArray(rowIds) || rowIds.length === 0) {
    return NextResponse.json({ error: "Invalid upgrade request." }, { status: 400 });
  }
  const definition: AcceptanceDefinition = parseDefinition(JSON.stringify(body.definition ?? {}));
  const wsId = ctx.workspace.id;
  // The table must belong to the caller's workspace - never accept orders
  // against another workspace's table/rows.
  const table = await prisma.dataTable.findFirst({ where: { id: tableId, workspaceId: wsId } });
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });
  const rows = await prisma.tableRow.findMany({ where: { id: { in: rowIds }, tableId } });
  if (rows.length === 0) return NextResponse.json({ error: "No matching rows." }, { status: 400 });

  // ---- Guards, per row ----
  const accepted: typeof rows = [];
  const rejected: Array<{ rowId: string; person: string; reason: string }> = [];
  for (const row of rows) {
    const d = JSON.parse(row.data) as Record<string, any>;
    const person = d.person || d.name || "-";
    const company = d.company || "-";
    const ex = exclusionHit(definition, d);
    if (ex) { rejected.push({ rowId: row.id, person, reason: ex }); continue; }
    const key = contactKeyOf(person, company);
    const existing = await prisma.upgradeOrder.findMany({
      where: { workspaceId: wsId, contactKey: key },
      select: { status: true, type: true },
    });
    const openDup = existing.find((o) => o.type === def.key && OPEN_STATUSES.includes(o.status));
    if (openDup) {
      rejected.push({ rowId: row.id, person, reason: `An open ${def.key === "call" ? "discovery call" : "held meeting"} order already exists for this contact (status: ${openDup.status}) - duplicates are not allowed.` });
      continue;
    }
    if (def.key === "meeting" && existing.some((o) => o.type === "meeting" && o.status === "held")) {
      rejected.push({ rowId: row.id, person, reason: "This contact has already been delivered as a held meeting to your workspace - it cannot be sold again." });
      continue;
    }
    accepted.push(row);
  }
  if (accepted.length === 0) {
    return NextResponse.json({ error: "All selected contacts were rejected by the guarantee guards.", rejected }, { status: 400 });
  }

  // AUD-153: NO affordability gate at placement. An order places with 0
  // deducted regardless of the current balance; the deduction happens only
  // when the meeting is marked held (report route), which refuses the held
  // transition if the balance is short then. The 402 below is gone on
  // purpose - do not re-add a balance check here.

  const jobId = await createJob({ workspaceId: wsId, type: def.key === "call" ? "upgrade_call" : "upgrade_meeting", payload: { tableId, rowIds: accepted.map((r) => r.id) } });
  const created = await prisma.$transaction(async (tx) => {
    const out = [];
    for (const row of accepted) {
      const d = JSON.parse(row.data) as Record<string, any>;
      const person = d.person || d.name || "-";
      const company = d.company || "-";
      out.push(
        await tx.upgradeOrder.create({
          data: {
            workspaceId: wsId,
            tableId,
            rowId: row.id,
            personName: person,
            companyName: company,
            type: def.key,
            credits: def.credits,
            status: "received",
            definition: JSON.stringify(definition),
            contactKey: contactKeyOf(person, company),
            slaDueAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
            statusHistory: JSON.stringify([
              { status: "received", at: new Date().toISOString(), note: `Order created - we are arranging it now and will confirm the result here. Nothing is charged yet: credits are deducted ${def.key === "call" ? "when the call is booked (invitation sent and accepted)" : "only when the meeting is held and qualifies"}.`, actor: "BeeBlast" },
            ]),
          },
        }),
      );
    }
    return out;
  });
  await finishJob(jobId, { status: "done", vendor: "Supplier (manual fulfilment)", costUsd: 0 });
  return NextResponse.json({ orders: created, charged: 0, rejected, jobId });
}
