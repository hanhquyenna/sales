import { ACTIONS } from "../lib/pricing";
import { rowEntityName, runReasonSuffix } from "../lib/credits";
import { cacheKeyFor } from "../lib/router/cache-key";
import type { ClayJobPackage } from "../lib/router/clay-package";
import type { WorkerReport } from "../lib/router/store-memory";
import type { RouterActionKey, RowInput } from "../lib/router/types";

// Clay driver — PURE CORE (AUD-253 unattended driver, owner order
// 2 Dec 2026). Everything in this file is deterministic logic the
// harness proves without a browser: the run plan as data, the spend
// guard, the CSV the ephemeral table is built from, the harvest
// mapping (Clay export rows -> package rows, by identity), and the
// WorkerReport the results are posted back as. The browser mechanics
// live behind the adapter interface in worker/clay-driver.ts; the
// Playwright implementation is worker/clay-driver-browser.ts.
//
// Clay mechanics + prices are from our own traces
// (clay-workflow-trace-20261201.md Steps 3–9 and
// clay-find-people-save-walk-20261201.md) — cited per plan below.

// Clay data credits cost $0.05 each at the small tier (lib/vendors.ts
// SESSION_ACCOUNT_VENDORS — the session account's nativeToUsd; the
// routing log converts step costNative with the account's own rate,
// this constant is only for the cache-write cost attribution).
export const CLAY_NATIVE_TO_USD = 0.05;
export const CLAY_VENDOR_NAME = "Clay";

export type ClayDriverReason =
  | "session_expired"
  | "session_unreachable"
  | "session_never_checked"
  | "balance_unreadable"
  | "spend_guard_refused"
  | "action_not_supported"
  | "package_not_ready"
  | "table_create_failed"
  | "manual_mode_failed"
  | "column_add_failed"
  | "run_timeout"
  | "run_error"
  | "harvest_mismatch"
  | "harvest_failed"
  | "delete_failed"
  | "platform_rejected"
  | "driver_error";

export class ClayDriverError extends Error {
  constructor(readonly reason: ClayDriverReason, message: string) {
    super(message);
    this.name = "ClayDriverError";
  }
}

export function driverReasonOf(e: unknown): ClayDriverReason {
  if (e instanceof ClayDriverError) return e.reason;
  return "driver_error";
}

// ---- The per-action Clay column plan --------------------------------

export interface ClayColumnPlan {
  actionKey: RouterActionKey;
  // Tools panel search text + the enrichment's Clay name (trace
  // Step 6: Tools → Enrich, search "Search providers, enrichments,
  // owners...").
  clayToolName: string;
  // Header patterns the result column may carry in the CSV export.
  resultHeaderPatterns: RegExp[];
  // Traced per-row cost in Clay credits — the spend-guard estimate.
  estimatePerRow: number;
  // Where the mechanic + price come from (our traces, not Clay docs).
  mechanic: string;
}

export const CLAY_COLUMN_PLANS: Partial<Record<RouterActionKey, ClayColumnPlan>> = {
  find_email: {
    actionKey: "find_email",
    clayToolName: "Work Email",
    resultHeaderPatterns: [/work\s*email/i, /find\s*work\s*email/i],
    // Trace Step 7/9: the wizard quoted ~0.6–1.1/row; the billed
    // actual for the waterfall leg was LeadMagic 0.30 + Findymail
    // validation 0.10, and the full people wizard (with Enrich
    // person) resolved to 0.90/row. 0.9 is the conservative traced
    // figure for the email column run on its own.
    estimatePerRow: 0.9,
    mechanic: "Trace Steps 7–8: 'Find work email' waterfall column (providers cascade, validation inside the waterfall); run via the column / Enrich people wizard's Work email item.",
  },
  enrich_person: {
    actionKey: "enrich_person",
    clayToolName: "Enrich person",
    resultHeaderPatterns: [/enrich\s*person/i],
    // Trace Step 9 usage history: Enrich person billed exactly
    // 0.50/cell on 5 cells.
    estimatePerRow: 0.5,
    mechanic: "Trace Step 7: 'Enrich person' enrichment column, 0.5/row, pre-checked in the Enrich people wizard.",
  },
  enrich_company: {
    actionKey: "enrich_company",
    clayToolName: "Enrich company",
    resultHeaderPatterns: [/enrich\s*company/i],
    // Trace Step 9 usage history: Enrich company billed exactly
    // 0.50/cell on 7 cells. The 'Research company ICP with AI'
    // column is deliberately NOT part of this plan: the save panel
    // advertised it at 0.1/row and usage billed 3.00/cell (30x) —
    // the driver never adds it.
    estimatePerRow: 0.5,
    mechanic: "Trace Steps 3+9: 'Enrich company' enrichment column, 0.5/row. Research-ICP column excluded on purpose (advertised 0.1, billed 3.00/cell).",
  },
};

export function columnPlanFor(actionKey: RouterActionKey): ClayColumnPlan | null {
  return CLAY_COLUMN_PLANS[actionKey] ?? null;
}

// ---- The run plan as data -------------------------------------------

export interface DriverStep {
  id: string;
  title: string;
  mechanic: string;
}

export type DriverPlanResult =
  | { ok: true; column: ClayColumnPlan; steps: DriverStep[]; estimateNative: number }
  | { ok: false; reason: ClayDriverReason; detail: string };

export function buildDriverPlan(pkg: ClayJobPackage): DriverPlanResult {
  const column = columnPlanFor(pkg.actionKey);
  if (!column) {
    return {
      ok: false,
      reason: "action_not_supported",
      detail: `The Clay driver has no column plan for action "${pkg.actionKey}" (supported: ${Object.keys(CLAY_COLUMN_PLANS).join(", ")})`,
    };
  }
  if (pkg.rows.length === 0) {
    return { ok: false, reason: "package_not_ready", detail: "The package carries no rows" };
  }
  const table = pkg.ephemeralTable.name;
  const steps: DriverStep[] = [
    { id: "precheck_session", title: "Confirm the Clay session is alive", mechanic: "worker/clay-session.ts classification of the dedicated profile (login wall = expired, signed-in shell = alive) — never run on an unseen session" },
    { id: "read_balance_before", title: "Read the Clay credit balance", mechanic: "Billing menu line 'N / 2K credits available' (trace Step 9 / save-walk billing check), parsed by extractClayCredits" },
    { id: "spend_guard", title: "Refuse the job if the estimate exceeds the balance", mechanic: `estimate = ${column.estimatePerRow} credits/row (traced) x ${pkg.rows.length} rows` },
    { id: "create_table", title: `Create the ephemeral table "${table}" from the package rows`, mechanic: "Clay Import data flow (trace Step 0.5: 'Import data — Add a list from your CRM or a CSV file') fed with the package CSV; renamed to the job name via the table-name menu (trace Step 5)" },
    { id: "set_manual", title: "Turn auto-run OFF on the ephemeral table", mechanic: "Trace Step 4: run-mode toggle -> 'Turn off auto-run?' confirm, so nothing runs twice or unplanned" },
    { id: "add_column", title: `Add the "${column.clayToolName}" column and run it on all rows`, mechanic: column.mechanic },
    { id: "poll_run", title: "Poll the column run to completion", mechanic: "Trace Steps 3/7 + save-walk: cells move 'Queued...' -> % progress -> '100% of table completed'; bounded wait, timeout is a failure with a reason" },
    { id: "harvest", title: "Harvest the results (CSV export)", mechanic: "Trace Step 9: Tools -> Export tab -> 'Download CSV'; rows mapped back by identity (LinkedIn / email / domain+name), never by position alone" },
    { id: "delete_table", title: `DELETE the ephemeral table "${table}" and verify it is gone`, mechanic: "AUD-253: customer data must not remain in Clay; table-name menu -> Delete (trace Step 5), absence verified in the workbook" },
    { id: "read_balance_after", title: "Read the balance again — the delta is the job's Clay spend", mechanic: "Same billing line as read_balance_before; an unreadable after-balance reports the spend as unmeasured, never estimated" },
    { id: "post_results", title: "Post the results back to the platform", mechanic: "POST /api/worker/jobs/<id>/clay-results -> applyWorkerReport (the same write-back API-vendor jobs use: results land in the customer's table, charges post, the job completes)" },
  ];
  return { ok: true, column, steps, estimateNative: Math.round(column.estimatePerRow * pkg.rows.length * 100) / 100 };
}

// ---- Spend guard ------------------------------------------------------

export type SpendGuardResult =
  | { ok: true; estimateNative: number }
  | { ok: false; reason: "balance_unreadable" | "spend_guard_refused"; detail: string };

export function checkSpendGuard(args: { plan: ClayColumnPlan; rowCount: number; balanceNative: number | null }): SpendGuardResult {
  const estimateNative = Math.round(args.plan.estimatePerRow * args.rowCount * 100) / 100;
  if (args.balanceNative == null) {
    return { ok: false, reason: "balance_unreadable", detail: "The Clay credit balance could not be read, so the spend guard cannot clear this job" };
  }
  if (estimateNative > args.balanceNative) {
    return {
      ok: false,
      reason: "spend_guard_refused",
      detail: `Estimated Clay cost ${estimateNative} credits (${args.plan.estimatePerRow}/row x ${args.rowCount}) exceeds the session balance ${args.balanceNative}`,
    };
  }
  return { ok: true, estimateNative };
}

// ---- CSV (the ephemeral table's import + the harvest export) ---------

export function csvEscape(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function packageToCsv(pkg: ClayJobPackage): string {
  const header = pkg.columns.join(",");
  const lines = pkg.rows.map((row) => pkg.columns.map((c) => csvEscape(row[c] ?? "")).join(","));
  return [header, ...lines].join("\n") + "\n";
}

// Minimal RFC-4180 parser (quoted fields, embedded commas/newlines).
export function parseCsv(text: string): Array<Record<string, string>> {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field); field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field !== "" || row.length > 0) { row.push(field); rows.push(row); }
  if (rows.length === 0) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((cells) => {
    const out: Record<string, string> = {};
    headers.forEach((h, idx) => { out[h] = (cells[idx] ?? "").trim(); });
    return out;
  });
}

// ---- Harvest mapping ---------------------------------------------------

function normLinkedin(raw: string | undefined): string {
  return (raw ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");
}
function normText(raw: string | undefined): string {
  return (raw ?? "").trim().toLowerCase();
}

// AUD-253 write-back identity, the same family the platform dedupes
// on: email OR LinkedIn URL OR (company domain + name). Computed
// identically for package rows and Clay export rows so the two sides
// meet even though Clay's export headers differ in case/spacing —
// the caller passes both sides through the same field resolver.
export function identityKeyOf(row: Record<string, string>, get: (row: Record<string, string>, field: string) => string): string | null {
  const linkedin = normLinkedin(get(row, "linkedinUrl"));
  if (linkedin) return `linkedin:${linkedin}`;
  const email = normText(get(row, "email"));
  if (email) return `email:${email}`;
  const domain = normText(get(row, "domain"));
  const name = normText(get(row, "fullName")) || normText(get(row, "company"));
  if (domain && name) return `domain-name:${domain}|${name}`;
  if (domain) return `domain:${domain}`;
  if (name) return `name:${name}`;
  return null;
}

// Package rows use the package's exact field names.
export const packageField = (row: Record<string, string>, field: string): string => row[field] ?? "";
// Clay export rows: headers are Clay's ("LinkedIn URL", "Company
// Domain", "Full Name", "Email", ...). Resolve by normalised header.
const CLAY_HEADER_ALIASES: Record<string, string[]> = {
  linkedinUrl: ["linkedinurl", "linkedin", "linkedinprofile", "socialprofileurl"],
  email: ["email", "emailaddress", "workemail"],
  domain: ["domain", "companydomain", "websitedomain"],
  fullName: ["fullname", "name", "person"],
  company: ["company", "companyname"],
};
export function clayField(row: Record<string, string>, field: string): string {
  const aliases = CLAY_HEADER_ALIASES[field] ?? [field.toLowerCase()];
  for (const key of Object.keys(row)) {
    const norm = key.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (aliases.includes(norm)) return row[key] ?? "";
  }
  return "";
}

export function resolveResultColumn(headers: string[], plan: ClayColumnPlan): string | null {
  for (const h of headers) {
    if (plan.resultHeaderPatterns.some((re) => re.test(h))) return h;
  }
  return null;
}

const EMAIL_RE = /[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+/;
// Cell states that mean "no result yet / no result", never data.
const EMPTY_CELL = /^(|queued\.{0,3}|running\.{0,3}|loading\.{0,3}|pending\.{0,3}|—|-{1,2}|n\/a)$/i;

export interface HarvestedRow {
  rowKey: string;
  status: "found" | "not_found";
  value: string | null;
  payload: Record<string, unknown>;
  clayCell: string;
}

export interface HarvestOutcome {
  harvested: HarvestedRow[];
  missingRowKeys: string[]; // package rows absent from the export (partial)
  unmatchedClayRows: number; // export rows matching no package row (integrity failure)
}

export function mapHarvest(pkg: ClayJobPackage, plan: ClayColumnPlan, clayRows: Array<Record<string, string>>): HarvestOutcome {
  const headers = clayRows.length > 0 ? Object.keys(clayRows[0]) : [];
  const resultColumn = resolveResultColumn(headers, plan);
  const pkgByIdentity = new Map<string, { rowKey: string; row: Record<string, string> }>();
  for (const row of pkg.rows) {
    const key = identityKeyOf(row, packageField);
    if (key) pkgByIdentity.set(key, { rowKey: row.rowKey, row });
  }
  const harvested: HarvestedRow[] = [];
  const seen = new Set<string>();
  let unmatchedClayRows = 0;
  for (const clayRow of clayRows) {
    const key = identityKeyOf(clayRow, clayField);
    const target = key ? pkgByIdentity.get(key) : undefined;
    if (!target || seen.has(target.rowKey)) { unmatchedClayRows++; continue; }
    seen.add(target.rowKey);
    const cell = resultColumn ? (clayRow[resultColumn] ?? "") : "";
    harvested.push(interpretCell(pkg.actionKey, target.rowKey, cell, clayRow, pkg.columns));
  }
  const missingRowKeys = pkg.rows.filter((r) => !seen.has(r.rowKey)).map((r) => r.rowKey);
  return { harvested, missingRowKeys, unmatchedClayRows };
}

function interpretCell(
  actionKey: RouterActionKey,
  rowKey: string,
  cell: string,
  clayRow: Record<string, string>,
  pkgColumns: string[],
): HarvestedRow {
  const raw = (cell ?? "").trim();
  if (actionKey === "find_email") {
    const m = raw.match(EMAIL_RE);
    if (m) return { rowKey, status: "found", value: m[0], payload: { email: m[0] }, clayCell: raw };
    return { rowKey, status: "not_found", value: null, payload: {}, clayCell: raw };
  }
  // Enrich actions: the result is the set of columns Clay added
  // beyond the package's own inputs (the enrichment's outputs), plus
  // the action column's own cell when it carries content.
  const outputs: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(clayRow)) {
    if (pkgColumns.includes(k)) continue;
    if (typeof v === "string" && v.trim() !== "" && !EMPTY_CELL.test(v.trim())) outputs[k] = v;
  }
  const hasCell = raw !== "" && !EMPTY_CELL.test(raw) && !/^⚠/.test(raw);
  if (Object.keys(outputs).length === 0 && !hasCell) {
    return { rowKey, status: "not_found", value: null, payload: {}, clayCell: raw };
  }
  const payload: Record<string, unknown> = { ...outputs };
  if (hasCell && !Object.values(outputs).includes(raw)) payload.result = raw;
  const value =
    (typeof payload.email === "string" && payload.email) ||
    (typeof payload.headline === "string" && payload.headline) ||
    (typeof payload.Headline === "string" && payload.Headline) ||
    (hasCell ? raw : null) ||
    (Object.values(payload).find((v) => typeof v === "string") as string | undefined) ||
    null;
  return { rowKey, status: "found", value, payload, clayCell: raw };
}

// ---- The report --------------------------------------------------------

export interface DriverAccountRef {
  id: string;
  accountKey: string;
}

export function rowInputFromPackageRow(row: Record<string, string>): RowInput {
  const { rowKey: _rowKey, ...fields } = row;
  return fields as RowInput;
}

// Build the WorkerReport the clay-results endpoint applies through
// applyWorkerReport — the identical shape (and charge reasons) the
// engine's own reports carry, so results land in the customer's
// table through the normal write-back.
export function buildDriverReport(args: {
  pkg: ClayJobPackage;
  workerId: string;
  account: DriverAccountRef;
  tableName: string | null;
  harvested: HarvestedRow[];
  incomplete: Array<{ rowKey: string; reason: string }>;
  spendNative: number | null; // null = unmeasured (after-balance unreadable)
  tableDeleted: boolean;
  durationMs: number;
}): WorkerReport {
  const { pkg } = args;
  const def = ACTIONS[pkg.actionKey as keyof typeof ACTIONS];
  const unitPrice = pkg.isSample ? 0 : (def?.credits ?? 0);
  const positionByKey = new Map(pkg.rows.map((r, i) => [r.rowKey, i]));
  const resultStatus = pkg.actionKey === "find_email" ? "found" : "done";

  const rows: WorkerReport["rows"] = [];
  const charges: WorkerReport["charges"] = [];
  const cacheWrites: WorkerReport["cacheWrites"] = [];
  const foundRows = args.harvested.filter((h) => h.status === "found");
  const costPerFound = args.spendNative != null && foundRows.length > 0
    ? Math.round(((args.spendNative * CLAY_NATIVE_TO_USD) / foundRows.length) * 10000) / 10000
    : 0;

  for (const h of args.harvested) {
    if (h.status === "found") {
      const result: Record<string, unknown> = {
        status: resultStatus,
        value: h.value,
        payload: h.payload,
        supplier: CLAY_VENDOR_NAME,
        demo: false,
        costUsd: 0,
      };
      rows.push({ rowKey: h.rowKey, status: "found", result, vendorUsed: args.account.accountKey, customerCharge: unitPrice });
      if (unitPrice > 0) {
        const pkgRow = pkg.rows[positionByKey.get(h.rowKey) ?? 0];
        charges.push({
          rowKey: h.rowKey,
          amount: unitPrice,
          reason: `${def?.label ?? pkg.actionKey} - row ${(positionByKey.get(h.rowKey) ?? 0) + 1}${runReasonSuffix(args.tableName, rowEntityName(pkg.actionKey, pkgRow as Record<string, any>))}`,
        });
      }
      const pkgRow = pkg.rows.find((r) => r.rowKey === h.rowKey);
      if (pkgRow) {
        cacheWrites.push({ cacheKey: cacheKeyFor(pkg.actionKey, rowInputFromPackageRow(pkgRow)), result, supplier: CLAY_VENDOR_NAME, costUsd: costPerFound });
      }
    } else {
      rows.push({
        rowKey: h.rowKey,
        status: "not_found",
        result: { status: "not_found", value: null, payload: {}, supplier: CLAY_VENDOR_NAME, demo: false, costUsd: 0 },
        vendorUsed: args.account.accountKey,
        customerCharge: 0,
      });
    }
  }
  for (const inc of args.incomplete) {
    rows.push({
      rowKey: inc.rowKey,
      status: "not_found",
      result: { status: "not_found", value: null, payload: {}, supplier: CLAY_VENDOR_NAME, demo: false, costUsd: 0, driverIncomplete: true, failureReason: inc.reason },
      vendorUsed: args.account.accountKey,
      customerCharge: 0,
    });
  }

  const steps: WorkerReport["steps"] = [{
    rowKey: null,
    step: 90,
    vendor: CLAY_VENDOR_NAME,
    accountId: args.account.id,
    accountKey: args.account.accountKey,
    tier: 2,
    actionKey: pkg.actionKey,
    outcome: "hit",
    fallbackReason: [
      args.tableDeleted ? "" : "clay_table_delete_failed",
      args.spendNative == null ? "clay_spend_unmeasured" : "",
    ].filter(Boolean).join(";"),
    costNative: args.spendNative ?? 0,
  }];

  return {
    workerId: args.workerId,
    found: foundRows.length,
    total: pkg.rows.length,
    waitingExternal: false,
    durationMs: args.durationMs,
    rowsPerSec: args.durationMs > 0 ? Math.round((pkg.rows.length / (args.durationMs / 1000)) * 100) / 100 : 0,
    rows,
    steps,
    spends: args.spendNative != null && args.spendNative > 0
      ? [{ accountId: args.account.id, accountKey: args.account.accountKey, pool: "paid" as const, native: args.spendNative }]
      : [],
    charges,
    badResults: [],
    disabled: [],
    cacheWrites,
    reservations: [],
  };
}
