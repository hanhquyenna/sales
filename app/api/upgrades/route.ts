import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { UPGRADES, type UpgradeKey } from "@/lib/pricing";
import { createJob, finishJob } from "@/lib/vendors";
import {
  contactKeyOf, exclusionHit, definitionFromInputs, OPEN_STATUSES,
  type AcceptanceDefinition,
} from "@/lib/guarantee";
import {
  getStandardInputs, applyFieldValues, missingForVendor, setStandardField, confirmStandardFields,
  STANDARD_FIELDS, STANDARD_FIELDS_BY_KEY,
} from "@/lib/standard-inputs";
import { matchOutcomeVendor } from "@/lib/router/outcome-match";

// The stored snapshot carries the routed vendor's key (owner-side
// only — brief §3.5); a customer-facing response never does. The
// rest of the snapshot is the customer's own data and round-trips
// unchanged.
function publicOrder<T extends { definition: string }>(o: T): T {
  try {
    const def = JSON.parse(o.definition) as Record<string, unknown>;
    if (def && typeof def === "object" && "vendorKey" in def) {
      delete def.vendorKey;
      return { ...o, definition: JSON.stringify(def) };
    }
  } catch { /* an unreadable snapshot is returned as stored */ }
  return o;
}

export async function GET() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const orders = await prisma.upgradeOrder.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "desc" },
    include: { table: { select: { name: true } } },
  });
  return NextResponse.json({ orders: orders.map(publicOrder) });
}

// Create upgrade orders. Guards (lib/guarantee.ts):
//  - the acceptance definition is assembled from the standardized
//    registry at placement and stored on every order (hub-input
//    Slice 3, brief §3.5) — the dialog's old per-order definition
//    form is gone; the Hub is the one living copy;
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
//
// Booking completeness (hub-input Slice 3, brief §4.4) is enforced
// HERE, server-side, before any of the guards above: the routed
// vendor is matched from the workspace's registry values (the
// dialog's submitted answers merged over them), and an order whose
// routed vendor still has required-but-empty fields is refused with
// the fields named — a hand-crafted request cannot place an
// incomplete order. Answers save back to the registry (source
// "booking") and the shown values are confirmed BEFORE the orders
// are created, in that order, so the Hub and the order snapshot can
// never disagree. Closing the dialog without placing writes nothing.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const { tableId, rowIds, type, fieldValues } = body as {
    tableId?: string; rowIds?: string[]; type?: string; fieldValues?: Record<string, unknown>;
  };
  const def = UPGRADES[type as UpgradeKey];
  if (!def || !tableId || !Array.isArray(rowIds) || rowIds.length === 0) {
    return NextResponse.json({ error: "Invalid upgrade request." }, { status: 400 });
  }
  const wsId = ctx.workspace.id;
  // The table must belong to the caller's workspace - never accept orders
  // against another workspace's table/rows.
  const table = await prisma.dataTable.findFirst({ where: { id: tableId, workspaceId: wsId } });
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });
  const rows = await prisma.tableRow.findMany({ where: { id: { in: rowIds }, tableId } });
  if (rows.length === 0) return NextResponse.json({ error: "No matching rows." }, { status: 400 });

  // ---- Routing + completeness gate (Slice 3) ----
  const savedInputs = getStandardInputs(ctx.workspace);
  let effectiveInputs = savedInputs;
  if (fieldValues && typeof fieldValues === "object") {
    const applied = applyFieldValues(savedInputs, fieldValues);
    if (!applied.ok) {
      return NextResponse.json({ error: applied.error, field: applied.field, code: "invalid_field" }, { status: 400 });
    }
    effectiveInputs = applied.inputs;
  }
  const match = matchOutcomeVendor(def.key, effectiveInputs);
  if (!match) {
    const locations = effectiveInputs.fields.locations?.value;
    const geo = Array.isArray(locations) ? locations.filter((v): v is string => typeof v === "string" && !!v.trim()).join(", ") : "";
    return NextResponse.json({
      error: geo
        ? `No booking partner covers ${geo} yet.`
        : "No booking partner can take this booking yet.",
      code: "no_vendor",
    }, { status: 422 });
  }
  const requiredSet = new Set(match.vendor.requiredInputs ?? []);
  const requiredKeys = STANDARD_FIELDS.filter((f) => requiredSet.has(f.key)).map((f) => f.key);
  const { missing } = missingForVendor(effectiveInputs, match.vendor.vendor);
  if (missing.length > 0) {
    return NextResponse.json({
      error: `This booking still needs ${missing.length} ${missing.length === 1 ? "detail" : "details"}: ${missing.map((k) => STANDARD_FIELDS_BY_KEY[k]?.label ?? k).join(", ")}.`,
      code: "missing_fields",
      missing: missing.map((k) => ({
        key: k,
        label: STANDARD_FIELDS_BY_KEY[k]?.label ?? k,
        why: STANDARD_FIELDS_BY_KEY[k]?.why ?? "",
      })),
    }, { status: 422 });
  }
  // The snapshot is assembled from the registry (brief §3.5): the
  // acceptance criteria + the routed vendor's frozen input package +
  // the vendor key (owner-side only).
  const definition: AcceptanceDefinition = definitionFromInputs(effectiveInputs.fields, match.vendor.vendor, requiredKeys);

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

  // ---- Save-back, then confirm, THEN create (brief §4.4) ----
  // Only values that actually change are written, with source
  // "booking" — a value the dialog merely showed keeps its original
  // provenance. The placement then confirms every field it showed
  // (placing IS approving the criteria shown, registry S1): the
  // required fields' confirmedAt moves to now, and the criteria
  // approval is recorded on the workspace's approval status.
  const savedBack: string[] = [];
  if (fieldValues && typeof fieldValues === "object") {
    for (const key of Object.keys(fieldValues)) {
      const before = savedInputs.fields[key]?.value;
      const after = effectiveInputs.fields[key]?.value;
      if (JSON.stringify(before ?? null) !== JSON.stringify(after ?? null)) {
        await setStandardField(wsId, key, after, "booking");
        savedBack.push(key);
      }
    }
  }
  await confirmStandardFields(wsId, requiredKeys);
  const approvalsRaw = savedInputs.fields.launchApproval?.value;
  const approvals = Array.isArray(approvalsRaw) ? [...approvalsRaw] : [];
  approvals.push({ scope: "criteria", at: new Date().toISOString() });
  await setStandardField(wsId, "launchApproval", approvals, "user");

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
  return NextResponse.json({ orders: created.map(publicOrder), charged: 0, rejected, jobId, savedBack });
}
