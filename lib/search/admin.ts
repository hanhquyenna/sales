import type { SearchLimits, SearchStep } from "./types";

export const SUPPRESSION_LABELS = {
  email: "Email",
  linkedin: "LinkedIn URL",
  domain: "Domain",
  name_company: "Name and company",
} as const;

export type SuppressionKind = keyof typeof SUPPRESSION_LABELS;

export function parseJson(raw: string | null | undefined): unknown {
  try {
    return JSON.parse(raw ?? "null");
  } catch {
    return null;
  }
}

export function parseWorkerSeen(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;
  const time = /^\d+$/.test(value) ? Number(value) : Date.parse(value);
  const date = new Date(time);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

export function stringList(value: unknown): string[] | null {
  return Array.isArray(value) && value.every((item) => typeof item === "string" && item.trim() === item && item.length)
    ? value
    : null;
}

export const SUPPRESSION_PAGE_SIZE = 50;

export function suppressionSearch(params: URLSearchParams) {
  const page = Number(params.get("page") ?? 1);
  const query = (params.get("q") ?? "").trim().toLowerCase();
  return {
    page: Number.isInteger(page) && page > 0 && page <= Math.floor(2_147_483_647 / SUPPRESSION_PAGE_SIZE) ? page : 1,
    query,
    matchingKinds: Object.entries(SUPPRESSION_LABELS)
      .filter(([kind, label]) => kind.includes(query) || label.toLowerCase().includes(query))
      .map(([kind]) => kind),
  };
}

export function isResaleBlocked(vendor: string, blocked: Iterable<string>): boolean {
  return Array.from(blocked).some((name) => name.toLowerCase() === vendor.toLowerCase());
}

export function resaleState(allowed: boolean, dealAt: Date | string | null) {
  if (!allowed) return "Not allowed";
  return dealAt ? "Deal signed" : "Allowed";
}

export function liveSearchSetUp(
  chain: readonly string[],
  vendors: readonly { vendor: string; liveReady: boolean }[],
): boolean {
  return vendors.some((vendor) => vendor.liveReady && chain.includes(vendor.vendor));
}

export function validateChain(
  value: unknown,
  allowed: ReadonlySet<string>,
  blocked: (vendor: string) => boolean,
): { vendors: string[] } | { error: string } {
  const vendors = stringList(value);
  if (!vendors) return { error: "Enter an ordered list of vendors." };
  if (new Set(vendors).size !== vendors.length) return { error: "A vendor can appear only once." };
  for (const vendor of vendors) {
    if (blocked(vendor)) return { error: `${vendor} is banned from resale.` };
    if (!allowed.has(vendor)) return { error: `${vendor} has no accounts.` };
  }
  return { vendors };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isNonnegativeUsd(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function isNonnegativeInt32(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 2_147_483_647;
}

export function validateLimits(value: unknown): SearchLimits | null {
  if (!isRecord(value)) return null;
  const { perSearchMaxRecords, workspaceDailyUsd, previewSize } = value;
  if (!isNonnegativeInt32(perSearchMaxRecords) || perSearchMaxRecords < 1 ||
      typeof previewSize !== "number" || !Number.isSafeInteger(previewSize) || previewSize < 1 ||
      previewSize > perSearchMaxRecords || !isNonnegativeUsd(workspaceDailyUsd)) return null;
  return { perSearchMaxRecords, workspaceDailyUsd, previewSize };
}

export function normalizeSuppression(value: unknown) {
  if (!isRecord(value)) return null;
  const { kind, value: input, reason } = value;
  if (typeof kind !== "string" || !Object.hasOwn(SUPPRESSION_LABELS, kind) ||
      typeof input !== "string" || typeof reason !== "string") return null;
  let normalized = input.trim().toLowerCase();
  if (kind === "linkedin") normalized = normalized.split(/[?#]/, 1)[0].replace(/\/+$/, "");
  if (kind === "name_company") {
    const separator = normalized.indexOf("@");
    const name = normalized.slice(0, separator).trim();
    const company = normalized.slice(separator + 1).trim();
    if (separator < 0 || !name || !company) return null;
    normalized = `${name}@${company}`;
  }
  if (!normalized) return null;
  return { kind: kind as SuppressionKind, value: normalized, reason: reason.trim() };
}

export function parseSearchSteps(raw: string): SearchStep[] {
  const value = parseJson(raw);
  if (!Array.isArray(value)) return [];
  return value.filter((step): step is SearchStep => isRecord(step) &&
    typeof step.vendor === "string" && (step.accountKey === null || typeof step.accountKey === "string") &&
    typeof step.outcome === "string" && ["hit", "miss", "error", "skipped"].includes(step.outcome) &&
    typeof step.reason === "string" && isNonnegativeUsd(step.costUsd) &&
    typeof step.records === "number" && typeof step.ms === "number");
}
