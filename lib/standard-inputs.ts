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

export type StandardFieldGroup = "targeting" | "offer" | "booking" | "status" | "data-default";
export type StandardFieldStorage = "icp" | "booking" | "workspace";
export type StandardFieldType = "text" | "list" | "url" | "number" | "bool" | "minutes";
// "never" is stronger than "no": deal size and proof points are
// commercial facts only the user knows — an AI-filled value would
// poison a vendor fit gate / fabricate a case study (brief §1.2).
export type AiPrefill = "yes" | "partial" | "no" | "never";
export type StandardFieldSource =
  | "user" | "website" | "hubspot" | "company-enrich" | "booking" | "default";

export interface StandardFieldDef {
  code: string; // T1…T11 · O1…O6 · B1…B10 · S1…S3 (brief numbering)
  key: string;
  label: string; // plain words — the label every surface uses
  group: StandardFieldGroup;
  storage: StandardFieldStorage;
  type: StandardFieldType;
  why: string; // one line, shown when the booking flow asks for the field
  aiPrefill: AiPrefill;
  defaultValue?: unknown; // standing default (never a placement blocker)
}

export const STANDARD_FIELDS: StandardFieldDef[] = [
  // ---- Targeting — Hub home: the Ideal Customer Profile section ----
  { code: "T1", key: "industries", label: "Industries", group: "targeting", storage: "icp", type: "list", aiPrefill: "yes",
    why: "The booking team only targets companies in these industries." },
  { code: "T2", key: "locations", label: "Locations", group: "targeting", storage: "icp", type: "list", aiPrefill: "yes",
    why: "The booking team only works these countries and regions." },
  { code: "T3", key: "companySize", label: "Company size", group: "targeting", storage: "icp", type: "text", aiPrefill: "yes",
    why: "Companies outside this size band don't count." },
  { code: "T4", key: "jobTitles", label: "Job titles", group: "targeting", storage: "icp", type: "list", aiPrefill: "yes",
    why: "The titles the booking team aims to get in the room." },
  { code: "T5", key: "seniorityLevels", label: "Seniority", group: "targeting", storage: "icp", type: "list", aiPrefill: "yes",
    why: "Only these seniority levels count as qualified." },
  { code: "T6", key: "suppression", label: "Never contact (suppression list)", group: "targeting", storage: "icp", type: "list", aiPrefill: "partial",
    why: "These companies and people are never contacted — existing customers, open deals, competitors." },
  { code: "T7", key: "disqualifiers", label: "Hard rules — who never counts", group: "targeting", storage: "icp", type: "text", aiPrefill: "no",
    why: "Rules about who never counts — types of business, not names." },
  { code: "T8", key: "buyingSignals", label: "Buying signals / need triggers", group: "targeting", storage: "icp", type: "list", aiPrefill: "partial",
    why: "The signs that count as a real need — hiring, expansion, a trigger event." },
  { code: "T9", key: "businessModel", label: "Business model", group: "targeting", storage: "icp", type: "text", aiPrefill: "no",
    why: "How your target companies make money, e.g. SaaS subscription." },
  { code: "T10", key: "revenueRange", label: "Company revenue range", group: "targeting", storage: "icp", type: "text", aiPrefill: "no",
    why: "Target companies outside this revenue band don't count." },
  { code: "T11", key: "technologies", label: "Technologies they use", group: "targeting", storage: "icp", type: "list", aiPrefill: "no",
    why: "Tools and platforms your target companies already run." },

  // ---- Offer — Hub home: the Company Description section ----
  { code: "O1", key: "whatYouSell", label: "What you sell", group: "offer", storage: "booking", type: "text", aiPrefill: "yes",
    why: "The booking team pitches this — it has to be in your words." },
  { code: "O2", key: "problemSolved", label: "Problem it solves", group: "offer", storage: "booking", type: "text", aiPrefill: "yes",
    why: "The problem your offer removes for the buyer." },
  { code: "O3", key: "dealSize", label: "Typical deal size", group: "offer", storage: "booking", type: "text", aiPrefill: "never",
    why: "Some booking partners only take programs above a deal size — only you know this number." },
  { code: "O4", key: "positioning", label: "Positioning", group: "offer", storage: "booking", type: "text", aiPrefill: "yes",
    why: "How you differ from the alternatives, in one or two lines." },
  { code: "O5", key: "proofPoints", label: "Proof points / case studies", group: "offer", storage: "booking", type: "text", aiPrefill: "never",
    why: "Results you can stand behind — the booking team quotes these, so they must be real." },
  { code: "O6", key: "toneRules", label: "Tone & claims rules", group: "offer", storage: "booking", type: "text", aiPrefill: "no",
    why: "Tone and language for outreach, plus claims that must never be made." },

  // ---- Booking setup — Hub home: the "Booking setup" area ----
  { code: "B1", key: "calendarLink", label: "Your booking link", group: "booking", storage: "booking", type: "url", aiPrefill: "no",
    why: "The booking team books straight into your calendar." },
  { code: "B2", key: "hostNameTitle", label: "Meeting host — name & title", group: "booking", storage: "booking", type: "text", aiPrefill: "no",
    why: "The named person prospects will meet, and who outreach speaks for." },
  { code: "B3", key: "hostLinkedin", label: "Host's LinkedIn profile", group: "booking", storage: "booking", type: "url", aiPrefill: "no",
    why: "Some booking partners run outreach through this authorised profile." },
  { code: "B4", key: "hostEmail", label: "Host's email", group: "booking", storage: "booking", type: "text", aiPrefill: "no",
    why: "Booking confirmations are sent here." },
  { code: "B5", key: "meetingLength", label: "Meeting length", group: "booking", storage: "booking", type: "minutes", aiPrefill: "no", defaultValue: 30,
    why: "How long a booked meeting runs, in minutes." },
  { code: "B6", key: "timezoneHours", label: "Timezone & bookable hours", group: "booking", storage: "booking", type: "text", aiPrefill: "partial",
    why: "When meetings may be booked." },
  { code: "B7", key: "meetingCap", label: "Meeting cap (per week)", group: "booking", storage: "booking", type: "number", aiPrefill: "no",
    why: "The most meetings your team can take in a week. Empty means no cap." },
  { code: "B8", key: "salesTeamReady", label: "Sales team ready for calls", group: "booking", storage: "booking", type: "bool", aiPrefill: "no",
    why: "Someone on your team will actually take the calls." },
  { code: "B9", key: "crmDelivery", label: "Send booked meetings to my CRM", group: "booking", storage: "booking", type: "bool", aiPrefill: "no", defaultValue: false,
    why: "Booked meetings also land in your connected CRM." },
  { code: "B10", key: "timingWindow", label: "Timing window", group: "booking", storage: "booking", type: "text", aiPrefill: "no",
    why: "When outreach should run and meetings are wanted. Empty means no window." },

  // ---- Standing statuses and data defaults ----
  { code: "S1", key: "launchApproval", label: "Launch approval (criteria + copy)", group: "status", storage: "booking", type: "text", aiPrefill: "no",
    why: "Your approval of the acceptance criteria — and the outreach copy, when a partner produces it — before a program launches. Written by the booking flow, never typed." },
  { code: "S2", key: "verifyAcceptance", label: "Verification strictness", group: "data-default", storage: "booking", type: "text", aiPrefill: "no",
    why: "Your saved rule for catch-all email addresses on verify runs: count them as valid, or report them separately." },
  { code: "S3", key: "website", label: "Your website", group: "data-default", storage: "workspace", type: "url", aiPrefill: "no",
    why: "The site your Knowledge Hub draft is built from — the pre-fill source, not a vendor input." },
];

export const STANDARD_FIELDS_BY_KEY: Record<string, StandardFieldDef> = Object.fromEntries(
  STANDARD_FIELDS.map((f) => [f.key, f]),
);

// ---- Stored shapes ----

export interface StandardFieldState {
  value: unknown;
  source: StandardFieldSource | null;
  updatedAt: string | null; // ISO
  confirmedAt: string | null; // ISO; null = never human-confirmed
}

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

// ---- Emptiness + the booking matcher ----

export function isStandardFieldEmpty(def: StandardFieldDef, value: unknown): boolean {
  switch (def.type) {
    case "list":
      return !Array.isArray(value) || value.every((v) => typeof v !== "string" || v.trim() === "");
    case "bool":
      // A required bool is an attestation (e.g. B8 sales team ready):
      // anything but an explicit yes is unanswered.
      return value !== true;
    case "number":
    case "minutes":
      return value === null || value === undefined || value === "" || Number.isNaN(Number(value));
    default: // text | url
      return typeof value !== "string" || value.trim() === "";
  }
}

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
