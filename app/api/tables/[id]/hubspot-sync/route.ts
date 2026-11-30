import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { createJob, finishJob } from "@/lib/vendors";
import {
  getHubSpotConnection,
  findContactByEmail,
  ensureQuarryProperties,
  updateContact,
  QUARRY_PROPERTIES,
  type QuarryEmailStatus,
  HubSpotError,
} from "@/lib/hubspot";

// POST: sync a HubSpot-imported table's results back to HubSpot.
//
// Per row, the contact is matched on the email the row was imported
// with (the row's base email - find/verify results live in column
// cells, never overwrite it). For every matched contact we PATCH:
//   - email                  -> the found work email, ONLY when a
//                               find-email run found one and it differs
//                               from the email on the HubSpot contact.
//   - quarry_email_status    -> the verification result when a verify
//                               run exists ("verified" / "invalid" /
//                               "not_found"); otherwise the find
//                               result ("found" / "not_found").
//   - quarry_last_run        -> today's date (UTC), on every contact
//                               this sync updates.
// The two quarry_* properties are created on the account first when
// missing (properties API). Rows with no find/verify result yet, and
// rows whose email matches no HubSpot contact, are skipped and counted.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id: tableId } = await params;
  const wsId = ctx.workspace.id;

  const table = await prisma.dataTable.findFirst({
    where: { id: tableId, workspaceId: wsId },
    include: {
      rows: { orderBy: { position: "asc" } },
      columns: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!table) return NextResponse.json({ error: "table not found" }, { status: 404 });

  let filters: Record<string, any> = {};
  try { filters = JSON.parse(table.filters || "{}"); } catch { filters = {}; }
  if (filters.importedFrom !== "hubspot") {
    return NextResponse.json({ error: "This table was not imported from HubSpot." }, { status: 400 });
  }

  // Prefer the connection the table was imported with; fall back to the
  // workspace's current HubSpot connection (e.g. the key was re-added).
  let conn = null;
  if (filters.hubspotConnectionId) {
    conn = await prisma.connection.findFirst({
      where: { id: String(filters.hubspotConnectionId), workspaceId: wsId, provider: "hubspot" },
    });
  }
  if (!conn) conn = await getHubSpotConnection(wsId);
  if (!conn) {
    return NextResponse.json({ error: "HubSpot is not connected. Add your Service Key in Settings, Connections first." }, { status: 400 });
  }
  const token = conn.secret;

  const findCol = table.columns.find((c) => c.actionKey === "find_email");
  const verifyCol = table.columns.find((c) => c.actionKey === "verify_email");
  const today = new Date().toISOString().slice(0, 10); // HubSpot date properties take YYYY-MM-DD

  const jobId = await createJob({
    workspaceId: wsId,
    type: "hubspot_sync",
    payload: { tableId, listId: filters.hubspotListId ?? null },
  });

  let updated = 0;
  let unmatched = 0;
  let noResult = 0;
  let propertiesEnsured = false;
  const errors: { row: number; message: string }[] = [];

  try {
    for (const row of table.rows) {
      let data: Record<string, any> = {};
      try { data = JSON.parse(row.data); } catch { /* unparsable row */ }
      const baseEmail = String(data.email ?? "").trim();
      if (!baseEmail) { noResult++; continue; }

      const findRes = findCol ? data[`col_${findCol.id}`] : undefined;
      const verifyRes = verifyCol ? data[`col_${verifyCol.id}`] : undefined;

      let status: QuarryEmailStatus | null = null;
      if (verifyRes && typeof verifyRes === "object") {
        if (verifyRes.status === "verified") status = "verified";
        else if (verifyRes.status === "invalid") status = "invalid";
        else if (verifyRes.status === "not_found") status = "not_found";
      }
      if (!status && findRes && typeof findRes === "object") {
        if (findRes.status === "found") status = "found";
        else if (findRes.status === "not_found") status = "not_found";
      }
      if (!status) { noResult++; continue; }

      const foundEmail =
        findRes && findRes.status === "found" && typeof findRes.value === "string" && findRes.value.includes("@")
          ? findRes.value
          : null;

      try {
        const match = await findContactByEmail(token, baseEmail);
        if (!match) { unmatched++; continue; }
        if (!propertiesEnsured) {
          await ensureQuarryProperties(token);
          propertiesEnsured = true;
        }
        const properties: Record<string, string> = {
          [QUARRY_PROPERTIES.emailStatus]: status,
          [QUARRY_PROPERTIES.lastRun]: today,
        };
        if (foundEmail && foundEmail.toLowerCase() !== match.email.toLowerCase()) {
          properties.email = foundEmail;
        }
        await updateContact(token, match.id, properties);
        updated++;
      } catch (e) {
        errors.push({
          row: row.position + 1,
          message: e instanceof HubSpotError ? e.message : "Sync failed for this contact.",
        });
      }
    }
  } catch (e) {
    await finishJob(jobId, {
      status: "failed",
      vendor: "HubSpot sync",
      costUsd: 0,
      error: e instanceof HubSpotError ? e.message : "HubSpot sync failed.",
    });
    if (e instanceof HubSpotError) return NextResponse.json({ error: e.message }, { status: 502 });
    return NextResponse.json({ error: "HubSpot sync failed." }, { status: 502 });
  }

  await finishJob(jobId, {
    status: errors.length > 0 && updated === 0 ? "failed" : "done",
    vendor: "HubSpot sync",
    costUsd: 0,
    ...(errors.length ? { error: `${errors.length} contact(s) could not be updated.` } : {}),
  });

  // Remember the last sync on the table itself so the table view can
  // show its sync state after a reload.
  const syncedAt = new Date().toISOString();
  await prisma.dataTable.update({
    where: { id: table.id },
    data: { filters: JSON.stringify({ ...filters, hubspotLastSyncAt: syncedAt, hubspotLastSyncUpdated: updated }) },
  });

  return NextResponse.json({ updated, unmatched, noResult, errors: errors.slice(0, 20), syncedAt });
}
