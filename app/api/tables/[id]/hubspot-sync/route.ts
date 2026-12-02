import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { createJob, finishJob } from "@/lib/vendors";
import { identityKeys } from "@/lib/dedupe";
import { resolveTableKind } from "@/lib/table-kind";
import {
  getHubSpotConnection,
  findContactByEmail,
  createContact,
  ensureQuarryProperties,
  updateContact,
  contactBaseProps,
  emailStatusFromResults,
  quarryStatusProps,
  QUARRY_PROPERTIES,
  HubSpotError,
} from "@/lib/hubspot";

// POST: sync a table's rows back to the workspace's HubSpot account
// (AUD-276 — EVERY table can push, not just HubSpot-imported ones: a
// table is a table, whatever door it came through).
//
// Connection: the connection the table was imported with when it has
// one, else the workspace's default HubSpot connection.
//
// Per row, the target contact is resolved in this order:
//   1. The row's own HubSpot contact id ("_hubspotId", set by the
//      HubSpot import, carried through table copies, or written back
//      by an earlier push that matched/created the contact — AUD-308)
//      -> update it.
//   1b. The linked store record's HubSpot id (AUD-314): a row sent
//      FROM the store carries "_storeRecordId" — the store record
//      may already hold the contact's id (written back by the store
//      sync), so consult it before falling back to email match. An
//      email edited after the store sync must still update the SAME
//      contact, never create a duplicate.
//   2. Match on email — the found work email when a find-email run
//      produced one, else the row's own email -> update the match.
//   3. No match: a table that was NOT imported from HubSpot CREATES
//      the contact (its rows would otherwise have nowhere to go).
//      Imported tables keep their original semantics: the row is
//      counted "unmatched" and nothing is created.
//
// What is written:
//   - firstname / lastname / company / jobtitle / hs_linkedin_url from
//     the row's base fields (non-imported tables; imported rows update
//     their source contact's run results, as before).
//   - email -> the row's effective email (AUD-314), on every update
//     as well as every create: an edited email must reach HubSpot,
//     or the next email-match sync creates a duplicate. (Imported
//     tables keep their narrower rule below: the found work email,
//     only when a find-email run found one that differs from the
//     email the row was imported with.)
//   - quarry_email_status -> the verification result when a verify run
//     exists ("verified" / "invalid" / "not_found"); otherwise the
//     find result ("found" / "not_found"). Only when a run produced
//     one — a row with no result still pushes its base fields on a
//     non-imported table, but writes no quarry_* values.
//   - quarry_last_run -> today's date (UTC), on every contact this
//     sync writes quarry_* values to.
// The two quarry_* properties are created on the account first when
// missing (properties API).
//
// Skips are counted with their reason: rows with no email anywhere
// (base or found) cannot be matched or created; a second row carrying
// an identity (email / LinkedIn / domain+name — the decided dedupe
// rule) already synced in the same run is a duplicate. Imported rows
// with no find/verify result yet keep the original "noResult" skip.
//
// Delta sync: a successful sync records a content hash of every row
// it pushed (filters.hubspotSyncHashes). Later syncs push only rows
// whose data changed since (new rows have no hash; edited rows hash
// differently — any write path counts, no schema change needed).
// Unchanged rows are counted separately as "unchanged" — "nothing to
// send, already up to date" is a real outcome, never folded into the
// created/updated counts. Rows that were skipped or errored keep no
// hash, so they are re-evaluated on the next sync.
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
  const imported = filters.importedFrom === "hubspot";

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
  let created = 0;
  let unmatched = 0;
  let noResult = 0;
  let skippedNoEmail = 0;
  let skippedDuplicate = 0;
  let unchanged = 0;
  let propertiesEnsured = false;
  // Delta state: hashes of the rows the last successful sync pushed.
  const rowHash = (raw: string) => createHash("sha256").update(raw).digest("hex").slice(0, 16);
  const storedHashes: Record<string, string> =
    filters.hubspotSyncHashes && typeof filters.hubspotSyncHashes === "object" ? filters.hubspotSyncHashes : {};
  const newHashes: Record<string, string> = { ...storedHashes };
  const errors: { row: number; message: string }[] = [];
  // Identities already pushed in THIS run (decided dedupe rule): a
  // second row with the same email / LinkedIn / domain+name updates
  // nothing twice and creates no duplicate contact.
  const seenIdentities = new Set<string>();
  // AUD-258: the table's kind, computed once — the dedupe identity keys
  // each row as the entity the table holds.
  const tableKind = resolveTableKind(
    table.sourceType,
    table.rows.map((r) => { try { return JSON.parse(r.data) as Record<string, any>; } catch { return {}; } }),
  );

  // AUD-314: rows sent FROM the store carry "_storeRecordId" — the
  // store record may already hold the contact's HubSpot id (written
  // back by the store sync). One batched lookup, consulted before
  // any email match, so an email edited after the store sync still
  // updates the SAME contact instead of creating a duplicate.
  const storeLinkIds = [...new Set(table.rows.map((r) => {
    try { return String(JSON.parse(r.data)._storeRecordId ?? ""); } catch { return ""; }
  }).filter(Boolean))];
  const storeHubspot = new Map<string, string>();
  if (storeLinkIds.length > 0) {
    for (const rec of await prisma.storeRecord.findMany({
      where: { id: { in: storeLinkIds }, workspaceId: wsId },
      select: { id: true, hubspotId: true },
    })) {
      if (rec.hubspotId) storeHubspot.set(rec.id, rec.hubspotId);
    }
  }

  async function ensureProps() {
    if (!propertiesEnsured) {
      await ensureQuarryProperties(token);
      propertiesEnsured = true;
    }
  }

  // AUD-308: when a push resolves a row's HubSpot contact by email
  // match or by creation, persist the id on the row itself (the hidden
  // "_hubspotId" field the HubSpot import uses) so every later push
  // updates THAT contact by id — even if the row's email is edited
  // afterwards. Without the write-back the next sync re-searched by
  // email alone, missed the contact it had adopted/created under the
  // old address, and created a duplicate. Returns the row's final raw
  // JSON: the caller stores the delta hash of THIS string, so the
  // stored hash covers the post-write-back state and the next sync
  // reads the row as unchanged (hashing the pre-write-back string
  // would make every adopted/created row look edited and re-push).
  // Only called after a successful push — skipped/failed rows keep
  // no id.
  async function persistHubspotId(rowId: string, data: Record<string, any>, contactId: string): Promise<string> {
    data._hubspotId = contactId;
    const raw = JSON.stringify(data);
    await prisma.tableRow.update({ where: { id: rowId }, data: { data: raw } });
    return raw;
  }

  try {
    for (const row of table.rows) {
      let data: Record<string, any> = {};
      try { data = JSON.parse(row.data); } catch { /* unparsable row */ }
      // The row's raw JSON as it will stand after this sync (AUD-308:
      // a _hubspotId write-back rewrites it; the delta hash below is
      // taken over the final value).
      let rawData = row.data;
      const baseEmail = String(data.email ?? "").trim();

      const findRes = findCol ? data[`col_${findCol.id}`] : undefined;
      const verifyRes = verifyCol ? data[`col_${verifyCol.id}`] : undefined;

      // Shared helper (lib/hubspot.ts emailStatusFromResults): a verify
      // result wins over a find result; neither writes no quarry_*.
      const status = emailStatusFromResults(findRes, verifyRes);

      const foundEmail =
        findRes && findRes.status === "found" && typeof findRes.value === "string" && findRes.value.includes("@")
          ? findRes.value
          : null;

      // The row's own HubSpot contact id (import / table copy), else
      // the linked store record's id (AUD-314) — either steers the
      // push to the same contact even after an email edit.
      const hubspotId =
        String(data._hubspotId ?? "").trim() ||
        (data._storeRecordId ? storeHubspot.get(String(data._storeRecordId)) ?? "" : "");

      if (imported) {
        // ---- Original imported-table semantics, unchanged ----
        if (!baseEmail) { noResult++; continue; }
        if (!status) { noResult++; continue; }
        // Delta: this exact row content was already pushed.
        if (storedHashes[row.id] === rowHash(row.data)) { unchanged++; continue; }
        try {
          let targetId = hubspotId;
          let matchedEmail = baseEmail;
          if (!targetId) {
            const match = await findContactByEmail(token, baseEmail);
            if (!match) { unmatched++; continue; }
            targetId = match.id;
            matchedEmail = match.email;
          }
          await ensureProps();
          const properties: Record<string, string> = {
            [QUARRY_PROPERTIES.emailStatus]: status,
            [QUARRY_PROPERTIES.lastRun]: today,
          };
          if (foundEmail && foundEmail.toLowerCase() !== matchedEmail.toLowerCase()) {
            properties.email = foundEmail;
          }
          await updateContact(token, targetId, properties);
          updated++;
          newHashes[row.id] = rowHash(row.data);
        } catch (e) {
          errors.push({
            row: row.position + 1,
            message: e instanceof HubSpotError ? e.message : "Sync failed for this contact.",
          });
        }
        continue;
      }

      // ---- Universal push (AUD-276): any other table ----
      const effectiveEmail = foundEmail ?? (baseEmail || null);
      if (!effectiveEmail && !hubspotId) { skippedNoEmail++; continue; }

      // Dedupe inside the run, on the decided identity rule. The
      // identity registers even when the row turns out unchanged, so
      // a later duplicate of an already-synced row is still caught.
      // AUD-258: keyed with the table's kind, so the same company keys
      // the same way on every row shape in the table.
      const identity = identityKeys({ ...data, email: effectiveEmail ?? data.email }, tableKind === "unknown" ? undefined : tableKind);
      if (identity.length > 0 && identity.some((k) => seenIdentities.has(k))) {
        skippedDuplicate++;
        continue;
      }
      for (const k of identity) seenIdentities.add(k);

      // Delta: this exact row content was already pushed.
      if (storedHashes[row.id] === rowHash(row.data)) { unchanged++; continue; }

      // Base-field properties from the row itself (shared helper).
      const baseProps = contactBaseProps(data);

      try {
        if (status) await ensureProps();
        const quarryProps = quarryStatusProps(status, today);
        // AUD-314: the update PATCH carries the row's effective
        // email too, so an edited email reaches HubSpot instead of
        // leaving the stale address (and the next email-match sync
        // creating a duplicate for it).
        const emailProps: Record<string, string> = effectiveEmail ? { email: effectiveEmail } : {};

        if (hubspotId) {
          const props = { ...emailProps, ...baseProps, ...quarryProps };
          if (Object.keys(props).length === 0) { noResult++; continue; }
          await updateContact(token, hubspotId, props);
          updated++;
        } else {
          const match = await findContactByEmail(token, effectiveEmail!);
          if (match) {
            await updateContact(token, match.id, { ...emailProps, ...baseProps, ...quarryProps });
            updated++;
            rawData = await persistHubspotId(row.id, data, match.id);
          } else {
            const made = await createContact(token, {
              email: effectiveEmail!,
              ...baseProps,
              ...quarryProps,
            });
            if (!made.id) throw new HubSpotError(0, "HubSpot did not return the new contact's id.");
            created++;
            rawData = await persistHubspotId(row.id, data, made.id);
          }
        }
        newHashes[row.id] = rowHash(rawData);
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
    status: errors.length > 0 && updated === 0 && created === 0 ? "failed" : "done",
    vendor: "HubSpot sync",
    costUsd: 0,
    ...(errors.length ? { error: `${errors.length} contact(s) could not be synced.` } : {}),
  });

  // Remember the last sync on the table itself so the table view can
  // show its sync state after a reload — and prune the delta hashes
  // to rows that still exist.
  const syncedAt = new Date().toISOString();
  const finalHashes: Record<string, string> = {};
  for (const r of table.rows) if (newHashes[r.id]) finalHashes[r.id] = newHashes[r.id];
  await prisma.dataTable.update({
    where: { id: table.id },
    data: {
      filters: JSON.stringify({
        ...filters,
        hubspotLastSyncAt: syncedAt,
        hubspotLastSyncUpdated: updated,
        hubspotLastSyncCreated: created,
        hubspotSyncHashes: finalHashes,
      }),
    },
  });

  return NextResponse.json({
    updated, created, unmatched, noResult, skippedNoEmail, skippedDuplicate, unchanged,
    errors: errors.slice(0, 20), syncedAt,
  });
}
