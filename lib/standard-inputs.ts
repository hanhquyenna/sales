// ---- Standardized field registry (hub-input system, Slice 1) ----
//
// Every input any vendor or action needs lives ONCE, as a standardized
// field whose home is the Knowledge Hub. This module is the ONLY place
// field keys are defined and the ONLY reader/writer of the two storage
// blobs behind them:
//
//   - Targeting fields (T1–T11) extend Workspace.aiIcpFields (the
//     AUD-265 structured ICP store, written by lib/ai-context-draft.ts).
//   - Offer + booking-setup fields (O1–O6, B1–B10), the launch-approval
//     status (S1) and the verify default (S2) live in the one new blob
//     Workspace.aiBookingSetup: { fields: { <key>: FieldState },
//     approvals: [{ scope, at, orderId? }], dataDefaults: {...} }.
//   - S3 (website) is the pre-existing Workspace.aiWebsite column.
//
// Field sets a vendor requires are research data on the tracked-vendor
// records (lib/vendor-tracking.ts: requiredInputs + source + date) —
// never invented here. A vendor with NO documented set is NOT ROUTABLE:
// missingForVendor reports it as unroutable, never as "requires
// nothing" (absent ≠ empty).
//
// Design: hub-input-system-brief-20261201.md §1, §3. No UI, no routes
// in this slice — data + pure helpers + the one accessor.

import { prisma } from "./prisma";
import { TRACKED_VENDORS } from "./vendor-tracking";
import {
  STANDARD_FIELDS,
  STANDARD_FIELDS_BY_KEY,
  isStandardFieldEmpty,
  validateStandardFieldValue,
  type StandardFieldDef,
  type StandardFieldSource,
  type StandardFieldState,
} from "./standard-input-defs";

export {
  STANDARD_FIELDS,
  STANDARD_FIELDS_BY_KEY,
  validateStandardFieldValue,
  isStandardFieldEmpty,
  type StandardFieldDef,
  type StandardFieldGroup,
  type StandardFieldStorage,
  type StandardFieldType,
  type AiPrefill,
  type StandardFieldSource,
  type StandardFieldState,
} from "./standard-input-defs";

// ---- Stored shapes ----

export interface StandardInputs {
  fields: Record<string, StandardFieldState>;
}

interface IcpBlob {
  [key: string]: unknown;
  fieldSources?: Record<string, string[]>;
  fieldMeta?: Record<string, { source?: string; updatedAt?: string; confirmedAt?: string | null }>;
  updatedAt?: string;
}

interface BookingBlob {
  fields?: Record<string, Partial<StandardFieldState>>;
  approvals?: { scope: string; at: string; orderId?: string }[];
  dataDefaults?: { verifyAcceptance?: Partial<StandardFieldState> };
}

function parseJson<T>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed !== null && typeof parsed === "object" ? (parsed as T) : null;
  } catch {
    return null;
  }
}

function emptyValueFor(def: StandardFieldDef): unknown {
  if (def.defaultValue !== undefined) return def.defaultValue;
  switch (def.type) {
    case "list": return [];
    case "bool": return false;
    case "number":
    case "minutes": return null;
    default: return "";
  }
}

function asSource(raw: string | undefined): StandardFieldSource | null {
  switch (raw) {
    case "user":
    case "website":
    case "hubspot":
    case "booking":
    case "default":
      return raw;
    case "company": // aiIcpFields fieldSources vocabulary (lib/ai-context-draft.ts)
    case "company-enrich":
      return "company-enrich";
    default:
      return null;
  }
}

// ---- The accessor (the only reader/writer of the two blobs) ----

export interface WorkspaceInputRow {
  aiIcpFields?: string | null;
  aiBookingSetup?: string | null;
  aiWebsite?: string | null;
}

export function getStandardInputs(workspace: WorkspaceInputRow): StandardInputs {
  const icp = parseJson<IcpBlob>(workspace.aiIcpFields) ?? {};
  const booking = parseJson<BookingBlob>(workspace.aiBookingSetup) ?? {};
  const fields: Record<string, StandardFieldState> = {};

  for (const def of STANDARD_FIELDS) {
    if (def.storage === "icp") {
      const stored = icp[def.key];
      const meta = icp.fieldMeta?.[def.key];
      const draftedFrom = icp.fieldSources?.[def.key]?.[0];
      fields[def.key] = {
        value: stored ?? emptyValueFor(def),
        source: asSource(meta?.source) ?? asSource(draftedFrom) ?? (stored !== undefined && def.defaultValue !== undefined ? "default" : null),
        updatedAt: meta?.updatedAt ?? icp.updatedAt ?? null,
        confirmedAt: meta?.confirmedAt ?? null,
      };
    } else if (def.storage === "workspace") {
      // S3: the pre-existing aiWebsite column.
      const value = workspace.aiWebsite ?? "";
      fields[def.key] = { value, source: value ? "user" : null, updatedAt: null, confirmedAt: null };
    } else if (def.key === "launchApproval") {
      // S1: a status list written by the flow, never a typed field.
      const approvals = booking.approvals ?? [];
      const last = approvals[approvals.length - 1];
      fields[def.key] = {
        value: approvals,
        source: approvals.length > 0 ? "user" : null,
        updatedAt: last?.at ?? null,
        confirmedAt: last?.at ?? null,
      };
    } else if (def.key === "verifyAcceptance") {
      // S2: a workspace run default riding the booking blob (§3.1).
      const stored = booking.dataDefaults?.verifyAcceptance;
      fields[def.key] = {
        value: stored?.value ?? emptyValueFor(def),
        source: (stored?.source as StandardFieldSource | undefined) ?? null,
        updatedAt: stored?.updatedAt ?? null,
        confirmedAt: stored?.confirmedAt ?? null,
      };
    } else {
      const stored = booking.fields?.[def.key];
      fields[def.key] = {
        value: stored?.value ?? emptyValueFor(def),
        source: (stored?.source as StandardFieldSource | undefined) ?? (stored === undefined && def.defaultValue !== undefined ? "default" : null),
        updatedAt: stored?.updatedAt ?? null,
        confirmedAt: stored?.confirmedAt ?? null,
      };
    }
  }
  return { fields };
}

async function loadWorkspaceRow(workspaceId: string) {
  return prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { id: true, aiIcpFields: true, aiBookingSetup: true, aiWebsite: true },
  });
}

// A human-supplied value (typed in the Hub, or answered at booking) is
// confirmed by the act of supplying it; a machine-supplied one (draft,
// enrich, default) is not — the confirm screen must never present a
// machine guess as a settled fact (brief §3.2).
function confirmedAtFor(source: StandardFieldSource, now: string): string | null {
  return source === "user" || source === "booking" ? now : null;
}

export async function setStandardField(
  workspaceId: string,
  key: string,
  value: unknown,
  source: StandardFieldSource,
): Promise<void> {
  const def = STANDARD_FIELDS_BY_KEY[key];
  if (!def) throw new Error(`Unknown standard field: ${key}`);
  const ws = await loadWorkspaceRow(workspaceId);
  if (!ws) throw new Error(`Workspace not found: ${workspaceId}`);
  const now = new Date().toISOString();
  const state: StandardFieldState = { value, source, updatedAt: now, confirmedAt: confirmedAtFor(source, now) };

  if (def.storage === "workspace") {
    await prisma.workspace.update({ where: { id: workspaceId }, data: { aiWebsite: value ? String(value) : null } });
    return;
  }

  if (def.storage === "icp") {
    const blob: IcpBlob = parseJson<IcpBlob>(ws.aiIcpFields) ?? {};
    blob[key] = value;
    blob.fieldMeta = { ...(blob.fieldMeta ?? {}), [key]: { source, updatedAt: now, confirmedAt: state.confirmedAt } };
    blob.updatedAt = now;
    await prisma.workspace.update({ where: { id: workspaceId }, data: { aiIcpFields: JSON.stringify(blob) } });
    return;
  }

  const blob: BookingBlob = parseJson<BookingBlob>(ws.aiBookingSetup) ?? {};
  if (key === "launchApproval") {
    blob.approvals = Array.isArray(value) ? (value as BookingBlob["approvals"]) : [];
  } else if (key === "verifyAcceptance") {
    blob.dataDefaults = { ...(blob.dataDefaults ?? {}), verifyAcceptance: state };
  } else {
    blob.fields = { ...(blob.fields ?? {}), [key]: state };
  }
  await prisma.workspace.update({ where: { id: workspaceId }, data: { aiBookingSetup: JSON.stringify(blob) } });
}

// Placement (or an explicit Hub save) confirms the values it showed:
// bump confirmedAt for the named fields without touching their values.
export async function confirmStandardFields(workspaceId: string, keys: string[]): Promise<void> {
  const ws = await loadWorkspaceRow(workspaceId);
  if (!ws) throw new Error(`Workspace not found: ${workspaceId}`);
  const now = new Date().toISOString();
  let icp: IcpBlob | null = null;
  let booking: BookingBlob | null = null;

  for (const key of keys) {
    const def = STANDARD_FIELDS_BY_KEY[key];
    if (!def) throw new Error(`Unknown standard field: ${key}`);
    if (def.storage === "icp") {
      icp ??= parseJson<IcpBlob>(ws.aiIcpFields) ?? {};
      const meta = icp.fieldMeta?.[key];
      icp.fieldMeta = {
        ...(icp.fieldMeta ?? {}),
        [key]: { source: meta?.source ?? icp.fieldSources?.[key]?.[0] ?? "user", updatedAt: meta?.updatedAt ?? icp.updatedAt ?? now, confirmedAt: now },
      };
    } else if (def.storage === "booking" && key !== "launchApproval") {
      booking ??= parseJson<BookingBlob>(ws.aiBookingSetup) ?? {};
      if (key === "verifyAcceptance") {
        const cur = booking.dataDefaults?.verifyAcceptance ?? {};
        booking.dataDefaults = { ...(booking.dataDefaults ?? {}), verifyAcceptance: { ...cur, confirmedAt: now } };
      } else {
        const cur = booking.fields?.[key];
        if (cur) booking.fields = { ...(booking.fields ?? {}), [key]: { ...cur, confirmedAt: now } };
      }
    }
    // S1 (its approvals carry their own timestamps) and S3 (the website
    // column) have no separate confirmation state to bump.
  }

  const data: { aiIcpFields?: string; aiBookingSetup?: string } = {};
  if (icp) data.aiIcpFields = JSON.stringify(icp);
  if (booking) data.aiBookingSetup = JSON.stringify(booking);
  if (Object.keys(data).length > 0) {
    await prisma.workspace.update({ where: { id: workspaceId }, data });
  }
}

// Merge values submitted by a dialog (the booking gap-fill, an ICP
// editor) over the stored inputs, IN MEMORY — nothing is persisted
// here. The routing match and the missing-field computation run on
// the merged shape so what the customer just typed counts (brief
// §4.1 step 3), while save-back stays a separate, explicit step that
// happens only at Place (brief §4.4). Coercion mirrors the Hub write
// route: a list may arrive as a comma-separated string, a number as
// "" for unset, a bool as "true". Provenance is left untouched —
// until a value is actually saved back it is still the stored fact's
// provenance that describes it. S1 (launchApproval) is a status the
// flow writes, never a submitted value.
export function applyFieldValues(
  inputs: StandardInputs,
  fieldValues: Record<string, unknown>,
): { ok: true; inputs: StandardInputs } | { ok: false; error: string; field?: string } {
  const fields: Record<string, StandardFieldState> = { ...inputs.fields };
  for (const [key, raw] of Object.entries(fieldValues ?? {})) {
    const def = STANDARD_FIELDS_BY_KEY[key];
    if (!def) return { ok: false, error: `Unknown field: ${key}`, field: key };
    if (key === "launchApproval") {
      return { ok: false, error: "Launch approval is set by the booking flow, not typed here.", field: key };
    }
    let value: unknown = raw;
    if (def.type === "list" && typeof raw === "string") {
      value = raw.split(",").map((v) => v.trim()).filter(Boolean);
    }
    if (def.type === "minutes" || def.type === "number") {
      value = raw === "" || raw === null || raw === undefined ? null : Number(raw);
    }
    if (def.type === "bool") {
      value = raw === true || raw === "true";
    }
    const problem = validateStandardFieldValue(def, value);
    if (problem) return { ok: false, error: problem, field: key };
    const prev = fields[key] ?? { value: undefined, source: null, updatedAt: null, confirmedAt: null };
    fields[key] = { ...prev, value };
  }
  return { ok: true, inputs: { fields } };
}

// ---- Emptiness + the booking matcher ----

export interface VendorMissing {
  // True when the vendor has NO documented required-input set: the
  // matcher reads that as not routable, never as "requires nothing".
  unroutable: boolean;
  // Required-but-empty field keys, in registry order.
  missing: string[];
}

export function missingForVendor(inputs: StandardInputs, vendorKey: string): VendorMissing {
  const vendor =
    TRACKED_VENDORS.find((v) => v.vendor === vendorKey) ??
    TRACKED_VENDORS.find((v) => v.vendor.toLowerCase() === vendorKey.toLowerCase());
  if (!vendor || !vendor.requiredInputs) return { unroutable: true, missing: [] };
  const required = new Set(vendor.requiredInputs);
  const missing = STANDARD_FIELDS
    .filter((def) => required.has(def.key))
    .filter((def) => {
      const state = inputs.fields[def.key];
      return !state || isStandardFieldEmpty(def, state.value);
    })
    .map((def) => def.key);
  return { unroutable: false, missing };
}
