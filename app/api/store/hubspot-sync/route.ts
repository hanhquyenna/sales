import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { createJob, finishJob } from "@/lib/vendors";
import { identityKeys } from "@/lib/dedupe";
import type { StoreKind } from "@/lib/store-shared";
import {
  getHubSpotConnection,
  findContactByEmail,
  createContact,
  updateContact,
  findCompanyByDomain,
  createCompany,
  updateCompany,
  ensureQuarryProperties,
  contactBaseProps,
  companyProps,
  emailStatusFromResults,
  quarryStatusProps,
  contentHash,
  type QuarryEmailStatus,
  HubSpotError,
} from "@/lib/hubspot";

// POST /api/store/hubspot-sync — AUD-287 Slice 4a (people) + 4b
// (companies): sync selected StoreRecords to HubSpot through the
// workspace's default connection, reusing the table sync's push
// semantics (AUD-276, app/api/tables/[id]/hubspot-sync/route.ts):
//
//   People -> HubSpot contacts. Match by effective email -> update
//     (including quarry_email_status / quarry_last_run when the record
//     holds find/verify results); no match -> create; no email ->
//     skipped, with the reason grouped in the response/toast.
//   Companies -> HubSpot companies, matched by domain -> update,
//     else create.
//
// The two differences from table sync (brief §5): (i) the unit is the
// store record, and the record's own `hubspotId` column (not a
// `_hubspotId` inside row JSON) makes every later push an update —
// including records that have never been in a table; (ii) the store
// view carries its own last-sync line, stored on the workspace
// (storeHubspotSync JSON) in the same wording family as tables.
//
// Delta sync: a per-record content hash (StoreRecord.hubspotSyncHash,
// over the record's `data` JSON — the hubspotId write-back lives in
// its own column, so it never re-dirties a record) makes a repeat
// sync of unchanged records answer "Nothing to send — already up to
// date". Skipped/errored records keep no hash, so they are
// re-evaluated on the next sync.
//
// Body: { kind: "person" | "company", recordIds?: string[],
//         preview?: boolean }.
//   recordIds selects the scope; omitted/empty means the whole shelf
//   (the store view syncs the selection when one exists, else all).
//   preview: true quotes the counts (to update / to create /
//   unchanged / skipped) with read-only HubSpot lookups and writes
//   nothing — the confirm dialog quotes it, the charge (zero —
//   syncing is free) can never drift.
// Syncing charges no credits.
type SkipReason = "no email" | "no domain" | "already synced in this run" | "nothing to send";

function parseData(s: string): Record<string, any> {
  try {
    const v = JSON.parse(s);
    return v && typeof v === "object" ? (v as Record<string, any>) : {};
  } catch {
    return {};
  }
}

function displayName(kind: StoreKind, data: Record<string, any>): string {
  return String(kind === "person" ? data.person ?? "" : data.company ?? "").trim() || "Unnamed record";
}

export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const wsId = ctx.workspace.id;
  const body = await req.json().catch(() => ({}));
  const kind = (body.kind === "company" ? "company" : "person") as StoreKind;
  const preview = body.preview === true;
  const requestedIds: string[] = Array.isArray(body.recordIds)
    ? body.recordIds.map((v: unknown) => String(v)).filter(Boolean)
    : [];

  const records = await prisma.storeRecord.findMany({
    where: {
      workspaceId: wsId,
      kind,
      ...(requestedIds.length > 0 ? { id: { in: requestedIds } } : {}),
    },
    orderBy: { createdAt: "asc" },
  });
  if (requestedIds.length > 0 && records.length !== requestedIds.length) {
    return NextResponse.json({ error: "Some selected records could not be found." }, { status: 400 });
  }

  const conn = await getHubSpotConnection(wsId);
  if (!conn) {
    return NextResponse.json(
      { error: "HubSpot is not connected. Connect HubSpot in Settings, Connections first.", code: "not_connected" },
      { status: 400 },
    );
  }
  const token = conn.secret;
  const today = new Date().toISOString().slice(0, 10); // HubSpot date properties take YYYY-MM-DD

  const jobId = preview
    ? null
    : await createJob({
        workspaceId: wsId,
        type: "hubspot_sync",
        payload: { storeKind: kind, recordIds: requestedIds.length > 0 ? requestedIds : null },
      });

  let updated = 0;
  let created = 0;
  let unchanged = 0;
  let skippedDuplicate = 0;
  const skipCounts = new Map<SkipReason, number>();
  const bumpSkip = (reason: SkipReason) => skipCounts.set(reason, (skipCounts.get(reason) ?? 0) + 1);
  const errors: { record: string; message: string }[] = [];
  const syncedRecordIds: string[] = [];
  let propertiesEnsured = false;
  // Identities already pushed in THIS run (decided dedupe rule): a
  // second record with the same email / LinkedIn / domain+name
  // updates nothing twice and creates no duplicate contact/company.
  const seenIdentities = new Set<string>();

  async function ensureProps() {
    if (!propertiesEnsured) {
      await ensureQuarryProperties(token);
      propertiesEnsured = true;
    }
  }

  try {
    for (const rec of records) {
      const data = parseData(rec.data);
      const name = displayName(kind, data);
      const hash = contentHash(rec.data);
      const hubspotId = String(rec.hubspotId ?? "").trim();

      if (kind === "person") {
        // Effective email: the promoted base field, else the latest
        // find-email result held on the record.
        const findRes = data.results?.find_email;
        const verifyRes = data.results?.verify_email;
        const resultEmail =
          findRes && findRes.status === "found" && typeof findRes.value === "string" && findRes.value.includes("@")
            ? findRes.value
            : null;
        const effectiveEmail = String(data.email ?? "").trim() || resultEmail;
        if (!effectiveEmail && !hubspotId) { bumpSkip("no email"); continue; }

        // Dedupe inside the run, on the decided identity rule — BEFORE
        // the delta check, so the identity registers even when this
        // record turns out unchanged and a later duplicate of an
        // already-synced record is still caught (the table route's
        // rule; the reverse order let a duplicate re-push on the
        // second sync).
        const identity = identityKeys({ ...data, email: effectiveEmail ?? data.email }, kind);
        if (identity.length > 0 && identity.some((k) => seenIdentities.has(k))) {
          skippedDuplicate++;
          bumpSkip("already synced in this run");
          continue;
        }
        for (const k of identity) seenIdentities.add(k);

        // Delta: this exact record content was already pushed.
        if (rec.hubspotSyncHash && rec.hubspotSyncHash === hash) { unchanged++; continue; }

        // Status: a verify result wins over a find result; the
        // promoted emailStatus is the fallback when no result object
        // survived (e.g. a record saved from a Find preview).
        let status: QuarryEmailStatus | null = emailStatusFromResults(findRes, verifyRes);
        if (!status) {
          const promoted = String(data.emailStatus ?? "").trim().toLowerCase();
          if (promoted === "verified" || promoted === "invalid") status = promoted;
        }
        const baseProps = contactBaseProps(data);
        const quarryProps = quarryStatusProps(status, today);

        if (preview) {
          if (hubspotId) { updated++; continue; }
          try {
            const match = await findContactByEmail(token, effectiveEmail!);
            if (match) updated++;
            else created++;
          } catch (e) {
            errors.push({ record: name, message: e instanceof HubSpotError ? e.message : "Could not check HubSpot." });
          }
          continue;
        }

        try {
          if (status) await ensureProps();
          // AUD-314: the update PATCH carries the record's current
          // email too — contactBaseProps builds name/company/title
          // only, so before this fix an edited email never reached
          // HubSpot (the hash still converged, and the next
          // email-match sync then created a duplicate).
          const emailProps: Record<string, string> = effectiveEmail ? { email: effectiveEmail } : {};
          if (hubspotId) {
            const props = { ...emailProps, ...baseProps, ...quarryProps };
            if (Object.keys(props).length === 0) { bumpSkip("nothing to send"); continue; }
            await updateContact(token, hubspotId, props);
            updated++;
          } else {
            const match = await findContactByEmail(token, effectiveEmail!);
            if (match) {
              await updateContact(token, match.id, { ...emailProps, ...baseProps, ...quarryProps });
              updated++;
              await prisma.storeRecord.update({ where: { id: rec.id }, data: { hubspotId: match.id } });
            } else {
              const made = await createContact(token, {
                email: effectiveEmail!,
                ...baseProps,
                ...quarryProps,
              });
              if (!made.id) throw new HubSpotError(0, "HubSpot did not return the new contact's id.");
              created++;
              await prisma.storeRecord.update({ where: { id: rec.id }, data: { hubspotId: made.id } });
            }
          }
          await prisma.storeRecord.update({ where: { id: rec.id }, data: { hubspotSyncHash: hash } });
          syncedRecordIds.push(rec.id);
        } catch (e) {
          errors.push({
            record: name,
            message: e instanceof HubSpotError ? e.message : "Sync failed for this contact.",
          });
        }
        continue;
      }

      // ---- Companies ----
      const domain = String(data.domain ?? "").trim();
      if (!domain && !hubspotId) { bumpSkip("no domain"); continue; }

      // Identity registers before the delta check, as for people
      // above: an unchanged company still claims its identity for
      // the run, so its duplicate is caught, not re-pushed.
      const identity = identityKeys(data, kind);
      if (identity.length > 0 && identity.some((k) => seenIdentities.has(k))) {
        skippedDuplicate++;
        bumpSkip("already synced in this run");
        continue;
      }
      for (const k of identity) seenIdentities.add(k);

      // Delta: this exact record content was already pushed.
      if (rec.hubspotSyncHash && rec.hubspotSyncHash === hash) { unchanged++; continue; }

      const props = companyProps(data);

      if (preview) {
        if (hubspotId) { updated++; continue; }
        try {
          const match = await findCompanyByDomain(token, domain);
          if (match) updated++;
          else created++;
        } catch (e) {
          errors.push({ record: name, message: e instanceof HubSpotError ? e.message : "Could not check HubSpot." });
        }
        continue;
      }

      try {
        if (hubspotId) {
          if (Object.keys(props).length === 0) { bumpSkip("nothing to send"); continue; }
          await updateCompany(token, hubspotId, props);
          updated++;
        } else {
          const match = await findCompanyByDomain(token, domain);
          if (match) {
            await updateCompany(token, match.id, props);
            updated++;
            await prisma.storeRecord.update({ where: { id: rec.id }, data: { hubspotId: match.id } });
          } else {
            const made = await createCompany(token, props);
            if (!made.id) throw new HubSpotError(0, "HubSpot did not return the new company's id.");
            created++;
            await prisma.storeRecord.update({ where: { id: rec.id }, data: { hubspotId: made.id } });
          }
        }
        await prisma.storeRecord.update({ where: { id: rec.id }, data: { hubspotSyncHash: hash } });
        syncedRecordIds.push(rec.id);
      } catch (e) {
        errors.push({
          record: name,
          message: e instanceof HubSpotError ? e.message : "Sync failed for this company.",
        });
      }
    }
  } catch (e) {
    if (jobId) {
      await finishJob(jobId, {
        status: "failed",
        vendor: "HubSpot sync",
        costUsd: 0,
        error: e instanceof HubSpotError ? e.message : "HubSpot sync failed.",
      });
    }
    if (e instanceof HubSpotError) return NextResponse.json({ error: e.message }, { status: 502 });
    return NextResponse.json({ error: "HubSpot sync failed." }, { status: 502 });
  }

  const skipped = [...skipCounts.entries()].map(([reason, count]) => ({ reason, count }));

  if (preview) {
    // Preview quotes, never writes: no job, no hashes, no last-sync.
    return NextResponse.json({
      preview: true,
      kind,
      total: records.length,
      toUpdate: updated,
      toCreate: created,
      unchanged,
      skipped,
      skippedDuplicate,
      errors: errors.slice(0, 20),
    });
  }

  if (jobId) {
    await finishJob(jobId, {
      status: errors.length > 0 && updated === 0 && created === 0 ? "failed" : "done",
      vendor: "HubSpot sync",
      costUsd: 0,
      ...(errors.length ? { error: `${errors.length} record(s) could not be synced.` } : {}),
    });
  }

  // Remember the last sync on the workspace so the store view can show
  // its sync state after a reload. Re-read the row instead of trusting
  // ctx.workspace: the context may predate an earlier sync's write
  // (the other shelf's entry would otherwise be wiped).
  const syncedAt = new Date().toISOString();
  let prevSync: Record<string, any> = {};
  try {
    const fresh = await prisma.workspace.findUnique({ where: { id: wsId }, select: { storeHubspotSync: true } });
    prevSync = JSON.parse(fresh?.storeHubspotSync || "{}");
  } catch { prevSync = {}; }
  await prisma.workspace.update({
    where: { id: wsId },
    data: {
      storeHubspotSync: JSON.stringify({
        ...prevSync,
        [kind]: { at: syncedAt, updated, created },
      }),
    },
  });

  return NextResponse.json({
    kind,
    total: records.length,
    updated,
    created,
    unchanged,
    skipped,
    skippedNoEmail: kind === "person" ? (skipCounts.get("no email") ?? 0) : 0,
    skippedNoDomain: kind === "company" ? (skipCounts.get("no domain") ?? 0) : 0,
    skippedDuplicate,
    errors: errors.slice(0, 20),
    syncedAt,
    syncedRecordIds,
  });
}
