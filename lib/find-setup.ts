// AUD-317 (land-24): a find-created table's stored setup. DataTable.filters
// is a shared bag: the Find form's filters record lives there next to
// bookkeeping keys other features own (HubSpot sync state, import origin).
// These helpers decide what counts as a find setup, how the result limits
// ride inside the record, and how a re-run writes the new setup back
// without clobbering the other features' keys. Pure functions — safe to
// import from client components.

// Keys written by the HubSpot sync / import paths, never by the Find form.
// Sync STATE describes the rows that were pushed; a Replace deletes those
// rows, so the state must go with them (the list association stays — it
// names where the table syncs TO, not what was synced).
export const SYNC_STATE_KEYS = [
  "hubspotSyncHashes",
  "hubspotLastSyncAt",
  "hubspotLastSyncUpdated",
  "hubspotLastSyncCreated",
] as const;

// Bookkeeping keys that survive a setup rewrite: they are not find
// criteria, and dropping them would orphan the table's sync target /
// import origin. sourceTableIds (LAND-30) is lineage, not a criterion:
// the Companies tables whose companies were loaded into Target
// companies via the bridge (AUD-265 Slice B) or "+ Add → Select table"
// (AUD-318). The workbook Overview canvas draws its companies →
// people edge from this record and from nothing else.
const PRESERVED_KEYS = new Set(["importedFrom", "hubspotListId", "hubspotListName", "sourceTableIds"]);

export function parseTableFilters(raw: string | null | undefined): Record<string, unknown> {
  try {
    const v = JSON.parse(raw || "{}") as unknown;
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

// A stored filters object is a find setup when it carries at least one key
// that is not bookkeeping: the find record (flat fields, matchGroups,
// targetCompaniesMode, resultLimit, peoplePerCompany, variant...). Store
// tables are created with filters "{}" and import/demo tables carry only
// bookkeeping keys, so neither is mistaken for a find.
export function isFindSetup(filters: Record<string, unknown>): boolean {
  return Object.keys(filters).some(
    (k) => !PRESERVED_KEYS.has(k) && !(SYNC_STATE_KEYS as readonly string[]).includes(k),
  );
}

// The result limits ride inside the record (resultLimit / peoplePerCompany)
// so a reopened setup shows the numbers the table was created with — the
// /api/find route receives them as separate arguments and embeds them
// here; absent values remove the keys (Max available / no cap).
export function withSetupLimits<T extends Record<string, unknown>>(
  filters: T,
  limit?: number,
  perCompany?: number,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...filters };
  if (typeof limit === "number" && Number.isFinite(limit) && limit > 0) out.resultLimit = Math.floor(limit);
  else delete out.resultLimit;
  if (typeof perCompany === "number" && Number.isFinite(perCompany) && perCompany > 0) out.peoplePerCompany = Math.floor(perCompany);
  else delete out.peoplePerCompany;
  return out;
}

// The stored record after a re-run: the preserved bookkeeping keys plus
// the NEW setup (stale criteria keys from the old setup never linger —
// the new record replaces them wholesale). A Replace also drops the
// HubSpot sync state, because the rows it described are gone; an Add
// keeps it, because the existing rows (and their hashes) survive.
export function mergeStoredSetup(
  existingRaw: string | null | undefined,
  newSetup: Record<string, unknown>,
  opts: { dropSyncState: boolean },
): Record<string, unknown> {
  const existing = parseTableFilters(existingRaw);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(existing)) {
    if (PRESERVED_KEYS.has(k)) out[k] = v;
    else if (k.startsWith("hubspot") && !(SYNC_STATE_KEYS as readonly string[]).includes(k)) out[k] = v;
  }
  Object.assign(out, newSetup);
  if (opts.dropSyncState) for (const k of SYNC_STATE_KEYS) delete out[k];
  return out;
}
