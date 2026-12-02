"use client";
import Link from "next/link";
import { LoadingLine } from "@/components/ui/EmptyState";
import Badge from "@/components/ui/Badge";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ACTIONS, COLUMN_ACTIONS, UPGRADES, creditWord, fmtCredits, type ActionKey } from "@/lib/pricing";
import { REPORT_REASONS, isDeliveredResult, reportReasonLabel, resultChargeCredits, type ReportReasonKey } from "@/lib/report-shared";
import {
  STANDARD_FIELDS, STANDARD_FIELDS_BY_KEY, isStandardFieldEmpty,
  type StandardFieldState,
} from "@/lib/standard-input-defs";
import { FieldEditor, stateFor } from "./settings/StandardFieldEditors";
import { resolveTableKind } from "@/lib/table-kind";
import { aiWriteFieldLabel, parseAiWriteConfig, STANDARD_LEAD_FIELDS, type AiWriteConfig } from "@/lib/ai-write-config";
import { parseHttpApiConfig, HTTP_API_METHODS, type HttpApiConfig } from "@/lib/http-api-config";
import { useToasts } from "./Toasts";
import FlowCanvas from "./FlowCanvas";
import { usePopoverDismiss } from "./usePopoverDismiss";
import { BALANCE_UPDATED_EVENT } from "@/lib/shell-data";

export interface RowData { id: string; position: number; data: Record<string, any> }
interface ColDef { id: string; actionKey: string; label: string; config?: string }
// LAND-44: a saved function (Clay's "Save as function") as the API
// returns it — a named, workspace-scoped copy of a column's action +
// config, applied from the Tools panel's Functions tab.
interface SavedFn { id: string; name: string; actionKey: string; config: string }

const BASE_ORDER = ["company", "domain", "industry", "size", "location", "type", "description", "person", "title", "seniority", "linkedin"];
const BASE_LABELS: Record<string, string> = {
  company: "Company", domain: "Domain", industry: "Industry", size: "Size", location: "Location",
  type: "Type", description: "Description", person: "Name", title: "Title", seniority: "Seniority", linkedin: "LinkedIn URL",
};
const TOOLS_TABS = ["For you", "Sources", "Enrich", "Signals", "Functions", "Exports"] as const;

// Provider grouping for the Enrich tab's "Browse by provider" section -
// provider names come from the action descriptions in lib/pricing.ts.
const PROVIDER_GROUPS: Array<[string, ActionKey[]]> = [
  ["Icypeas", ["find_email"]],
  ["LeadMagic", ["find_email"]],
  ["MillionVerifier", ["verify_email"]],
  ["People Data Labs", ["enrich_person", "enrich_company"]],
  ["Companies House", ["enrich_company"]],
];

// Gated/unavailable chip - ONE spec everywhere (same as the gated chips
// on Find People): pale yellow, ⚡ and a lock. (AUD-078: the Sculptor
// "Coming soon" chip was pale pink/red; this is the shared replacement.)
function LockedChip({ label }: { label: string }) {
  return <Badge variant="gated">{label}</Badge>;
}

// Compact dropdown-menu system, matched to Clay's column menus
// (clay2/table/column-menu-*.jpg): left-aligned 13px labels, ~28px
// rows, a small icon at the left edge, tight panel padding.
const MENU_ITEM = "menu-item"; /* FIX WAVE F: shared menu-item token (28px rows) */
const MENU_ITEM_DANGER = "menu-item text-[#b3261e]";
const MENU_PANEL = "menu-panel"; /* FIX WAVE F: shared overlay shell token */

function MenuIcon({ name }: { name: "rename" | "edit" | "run" | "left" | "right" | "duplicate" | "function" | "sortAsc" | "sortDesc" | "filter" | "pin" | "hide" | "delete" | "copy" | "cut" | "paste" | "insertRow" | "flag" }) {
  const paths: Record<string, React.ReactNode> = {
    rename: (<><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" /></>),
    run: (<path d="M8 5v14l11-7z" />),
    edit: (<><path d="M4 7h8M16 7h4M4 17h4M12 17h8" /><circle cx="14" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></>),
    left: (<><path d="M19 12H5" /><path d="M11 18l-6-6 6-6" /></>),
    right: (<><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></>),
    duplicate: (<><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>),
    function: (<><path d="M16 4.6c-.7-.9-1.7-1.3-2.7-1-1.2.3-2 1.5-2 2.9V20" /><path d="M8 10.2h6.5" /></>),
    sortAsc: (<><path d="M6 3v18" /><path d="M3 18l3 3 3-3" /><path d="M12 8h9M12 16h6" /></>),
    sortDesc: (<><path d="M6 21V3" /><path d="M3 6l3-3 3 3" /><path d="M12 8h9M12 16h6" /></>),
    filter: (<><path d="M3 5h18l-7 8v5l-4 2v-7L3 5z" /></>),
    pin: (<><path d="M12 21s-6.5-5.3-6.5-10.3a6.5 6.5 0 0 1 13 0C18.5 15.7 12 21 12 21z" /><circle cx="12" cy="10.6" r="2.3" /></>),
    hide: (<><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="2.6" /><path d="M3 3l18 18" /></>),
    delete: (<><path d="M3 6h18" /><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /></>),
    copy: (<><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>),
    cut: (<><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M20 4L8.12 15.88" /><path d="M14.47 14.48L20 20" /><path d="M8.12 8.12L12 12" /></>),
    paste: (<><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><rect x="8" y="2" width="8" height="4" rx="1" /></>),
    insertRow: (<><path d="M3 5h18" /><path d="M3 10h18" /><path d="M12 13v6" /><path d="M9 16h6" /></>),
    flag: (<><path d="M4 22V3" /><path d="M4 4.5c4-2 8 2 12 0v9c-4 2-8-2-12 0" /></>),
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0 text-ink-soft" aria-hidden="true">{paths[name]}</svg>
  );
}

// AUD-222: year-like values must never render with a thousands comma
// (Clay rendered an Enrich-company Founded as "1,946" — a number column
// applying digit grouping to a year). No renderer here groups numbers
// today (cells render String(v)), but a vendor — or a pasted value —
// may supply a year pre-formatted with a grouping comma, so strip it at
// render time. Only the 4-digit-year shape ("1,946") is touched; every
// other value passes through unchanged.
function yearText(v: unknown): string {
  // AUD-315: an object value must never render as "[object Object]" —
  // a result-like object yields its string value, anything else
  // renders empty (the cell shows "-" via the caller).
  if (v !== null && typeof v === "object") {
    const val = (v as { value?: unknown }).value;
    return typeof val === "string" ? val : "";
  }
  const s = String(v ?? "");
  const m = /^(\d),(\d{3})$/.exec(s);
  return m ? `${m[1]}${m[2]}` : s;
}

function StatusPill({ result, running, progress }: { result?: any; running?: boolean; progress?: number }) {
  if (running) return <span className="pill pill-yellow">Running · {progress ?? 0}%</span>;
  if (!result) return <span className="pill pill-grey">Not run</span>;
  // SP-13 (AUD-266, 1 Dec 2026): a SIMULATED result must never wear a
  // truth-claim pill. "Verified" / "Invalid" on a demo verify and
  // "Enriched" on a demo enrich (which returns no data at all) all
  // read as real outcomes — they are not. Demo results get the grey
  // "Sample" pill instead; the SAMPLE badge + the table legend explain
  // what "sample" means. A demo find keeps "Found" (the cell shows the
  // address the demo returned, marked SAMPLE) — the claim there is
  // "an address was returned", not "this address is real".
  let pill: React.ReactNode = null;
  if (result.demo && (result.status === "verified" || result.status === "invalid" || result.status === "done")) {
    pill = <span className="pill pill-grey">Sample</span>;
  } else if (result.status === "done" && result.supplier === "HTTP API") pill = <span className="pill pill-green">✓ Done</span>;
  else if (result.status === "found") pill = <span className="pill pill-green">✓ Found</span>;
  else if (result.status === "verified") pill = <span className="pill pill-green">✓ Verified</span>;
  else if (result.status === "done") pill = <span className="pill pill-green">✓ Enriched</span>;
  else if (result.status === "written") pill = <span className="pill pill-green">✓ Written</span>;
  else if (result.status === "fallback") pill = <span className="pill pill-yellow">Fallback</span>;
  else if (result.status === "skipped") pill = <span className="pill pill-grey">Skipped</span>;
  else if (result.status === "failed") pill = <span className="pill pill-red">Failed</span>;
  else if (result.status === "invalid") pill = <span className="pill pill-red">Invalid</span>;
  else pill = <span className="pill pill-red">Not found</span>;
  // SP-13: a demo enrich returns no value at all — an empty cell next
  // to "Enriched" was the misleading state. Say so in the cell.
  const valueText = result.value
    ? yearText(result.value)
    : result.demo && result.status === "done"
      ? "No data — sample result"
      : "";
  return (
    <span className="flex max-w-[260px] items-center gap-1.5 whitespace-nowrap">
      {valueText && <span className="truncate">{valueText}</span>}
      {pill}
      {result.cached && <span className="pill pill-cache">CACHE</span>}
      {result.sandbox && <span className="tag-beta">SANDBOX</span>}
      {result.demo && <span className="tag-beta" title="Sample result — a simulated example, not a real lookup. No supplier was called.">SAMPLE</span>}
      {result.reported && (
        <span className="pill pill-grey" title={`You reported this result as bad data (${reportReasonLabel(result.reported.reason)})${result.reported.refundedCredits > 0 ? ` — ${fmtCredits(result.reported.refundedCredits)} credits credited back` : ""}`}>Reported</span>
      )}
    </span>
  );
}

// Persisted column view state (DataTable.columnState JSON): the base
// (data) columns have no DB rows of their own, so their list, labels and
// arrangement live here; action-column labels live on the TableColumn row
// itself and only arrangement is kept here.
//   base:   explicit base-column list (null = derive from row data)
//   order:  unified column order - base keys and "col:<columnId>"
//   hidden: column ids currently hidden
//   pinned: column ids pinned to the front
interface ColumnState {
  base: Array<{ key: string; label: string }> | null;
  order: string[];
  hidden: string[];
  pinned: string[];
}
const EMPTY_COLUMN_STATE: ColumnState = { base: null, order: [], hidden: [], pinned: [] };

function parseColumnState(raw: unknown): ColumnState {
  if (!raw || typeof raw !== "object") return EMPTY_COLUMN_STATE;
  const r = raw as Partial<ColumnState>;
  return {
    base: Array.isArray(r.base) ? r.base.filter((b) => b && typeof b.key === "string") : null,
    order: Array.isArray(r.order) ? r.order.filter((x) => typeof x === "string") : [],
    hidden: Array.isArray(r.hidden) ? r.hidden.filter((x) => typeof x === "string") : [],
    pinned: Array.isArray(r.pinned) ? r.pinned.filter((x) => typeof x === "string") : [],
  };
}

// LAND-33 (AUD-333): saved views. A view is a named snapshot of the
// grid's display state — column layout (the persisted ColumnState),
// sort, the filter-builder conditions and the status filter. Views are
// stored server-side on the DataTable record (views JSON: { active,
// list }); "Default view" is the always-present first entry and cannot
// be deleted. Switching away from a view writes the live state back
// into it first, so a view remembers how it was left.
interface ViewSnapshot {
  colState: ColumnState;
  sortSpec: { key: string; dir: 1 | -1 } | null;
  rowFilters: Array<{ id: string; colId: string; op: "contains" | "equals" | "starts" | "empty" | "not_empty"; value: string }>;
  statusFilter: "all" | "with" | "without";
}
interface SavedView { id: string; name: string; state: ViewSnapshot }
interface SavedViews { active: string; list: SavedView[] }

function parseViewSnapshot(raw: unknown, fallbackColState: ColumnState): ViewSnapshot {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<ViewSnapshot>;
  return {
    colState: parseColumnState(r.colState ?? fallbackColState),
    sortSpec: r.sortSpec && typeof r.sortSpec.key === "string" ? { key: r.sortSpec.key, dir: r.sortSpec.dir === -1 ? -1 : 1 } : null,
    rowFilters: Array.isArray(r.rowFilters)
      ? r.rowFilters.filter((f) => f && typeof f.colId === "string").map((f) => ({
          id: typeof f.id === "string" ? f.id : `f-${f.colId}`,
          colId: f.colId,
          op: (["contains", "equals", "starts", "empty", "not_empty"].includes(f.op) ? f.op : "contains") as ViewSnapshot["rowFilters"][number]["op"],
          value: typeof f.value === "string" ? f.value : "",
        }))
      : [],
    statusFilter: r.statusFilter === "with" || r.statusFilter === "without" ? r.statusFilter : "all",
  };
}

function parseSavedViews(raw: unknown, fallbackColState: ColumnState): SavedViews {
  const seed: SavedViews = {
    active: "default",
    list: [{ id: "default", name: "Default view", state: { colState: fallbackColState, sortSpec: null, rowFilters: [], statusFilter: "all" } }],
  };
  if (!raw || typeof raw !== "object") return seed;
  const r = raw as { active?: unknown; list?: unknown };
  if (!Array.isArray(r.list) || r.list.length === 0) return seed;
  const list: SavedView[] = [];
  for (const item of r.list) {
    if (!item || typeof item !== "object") continue;
    const v = item as { id?: unknown; name?: unknown; state?: unknown };
    if (typeof v.id !== "string" || !v.id || typeof v.name !== "string" || !v.name.trim()) continue;
    list.push({ id: v.id, name: v.name, state: parseViewSnapshot(v.state, fallbackColState) });
  }
  if (!list.some((v) => v.id === "default")) list.unshift(seed.list[0]);
  const active = typeof r.active === "string" && list.some((v) => v.id === r.active) ? r.active : "default";
  return { active, list };
}

// AUD-271 price change (owner decision, 1 Dec 2026): a zero-price
// action renders as "Free" wherever a per-row price is shown — never
// "0 credits", and with no "/ row" tail. Write with AI is the free
// action today; every other action keeps its credit wording.
function priceText(credits: number): string {
  return credits === 0 ? "Free" : `${fmtCredits(credits)} ${creditWord(credits)}`;
}
function pricePerRowText(credits: number): string {
  return credits === 0 ? "Free" : `${fmtCredits(credits)} ${creditWord(credits)} / row`;
}

// AUD-271: the Write with AI setup — written ONCE per column. The
// brief, the output shape, what a row must have, an optional fallback
// and example, and exactly which context the writing may use (the
// workspace Knowledge Hub + the row's company website, fetched by us).
// Every draft is checked against the row's facts before it lands.
function AiWriteConfigModal({ tableId, col, baseKeys, onClose, onSaved }: {
  tableId: string;
  col: ColDef;
  baseKeys: string[];
  onClose: () => void;
  onSaved: (config: AiWriteConfig, autoRun?: { ran?: number; charged?: number } | null) => void;
}) {
  const [cfg, setCfg] = useState<AiWriteConfig>(() => parseAiWriteConfig(col.config));
  const [hub, setHub] = useState<{ sections: Array<{ title: string; hasContent: boolean }>; files: Array<{ name: string; hasContent: boolean }> } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/settings/ai-context")
      .then((r) => r.json())
      .then((j) => setHub({ sections: j.sections ?? [], files: j.files ?? [] }))
      .catch(() => setHub({ sections: [], files: [] }));
  }, []);
  const sectionHas = (title: string) => hub?.sections.find((s) => s.title === title)?.hasContent ?? false;
  const readableFiles = hub?.files.filter((f) => f.hasContent).length ?? 0;
  const fieldOptions: Array<{ key: string; label: string }> = [
    ...STANDARD_LEAD_FIELDS.map((k) => ({ key: k, label: aiWriteFieldLabel(k).replace(/^./, (c) => c.toUpperCase()) })),
    ...baseKeys.filter((k) => !STANDARD_LEAD_FIELDS.includes(k)).map((k) => ({ key: k, label: BASE_LABELS[k] ?? k })),
  ];
  const toggleField = (key: string) =>
    setCfg((c) => ({ ...c, requiredFields: c.requiredFields.includes(key) ? c.requiredFields.filter((f) => f !== key) : [...c.requiredFields, key] }));

  async function save() {
    setSaving(true);
    setError("");
    const res = await fetch(`/api/tables/${tableId}/columns`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ columnId: col.id, config: cfg }),
    });
    const j = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) { setError(j.error || "Could not save the setup."); return; }
    onSaved(cfg, j.autoRun ?? null);
  }

  const hubRow = (label: string, status: string, on: boolean, set: (v: boolean) => void) => (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <div>
        <div className="font-medium">{label}</div>
        <div className="text-xs text-ink-soft">{status}</div>
      </div>
      <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-accent" : "bg-line"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
        <div className="text-lg font-bold">Write with AI — set up this column</div>
        <p className="mt-1 text-sm text-ink-soft">
          Set it up once. Every row is then written from your brief, your Knowledge Hub and that row&apos;s own facts — nothing is invented: each draft is checked against the row&apos;s facts before it lands, and a draft that adds a number or a claim is rewritten or replaced with a brief-only version.
        </p>
        <div className="mt-4 space-y-4 text-sm">
          <label className="block">
            <span className="font-semibold">Brief</span>
            <span className="mt-0.5 block text-xs text-ink-soft">What to say: your offer, the angle, the call to action, the tone.</span>
            <textarea value={cfg.brief} onChange={(e) => setCfg({ ...cfg, brief: e.target.value })} rows={5}
              placeholder="Example: Introduce our lunch service for offices in Amsterdam. Lead with one hot lunch a day, no ordering admin for the office manager. Ask for a 15-minute call next week. Friendly and plain, no hype."
              className="mt-1.5 w-full rounded-md border border-line bg-white px-2.5 py-2 outline-none" />
            {!cfg.brief.trim() && <span className="mt-1 block text-xs text-[#b3261e]">A brief is required before this column can run.</span>}
          </label>

          <div>
            <span className="font-semibold">Write</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {([["email", "Full email", "Subject line + body, up to about 120 words."], ["snippet", "Snippet", "1–3 sentences to drop into an email."]] as const).map(([mode, label, sub]) => (
                <button key={mode} type="button" onClick={() => setCfg({ ...cfg, mode })}
                  className={`rounded-lg border px-3 py-2 text-left ${cfg.mode === mode ? "border-accent bg-cream" : "border-line bg-white"}`}>
                  <div className="font-medium">{label}</div>
                  <div className="text-xs text-ink-soft">{sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="font-semibold">Rows must have</span>
            <span className="mt-0.5 block text-xs text-ink-soft">A row missing one of these is skipped and charged nothing — or gets the fallback text below.</span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {fieldOptions.map((f) => (
                <button key={f.key} type="button" onClick={() => toggleField(f.key)}
                  className={`rounded-md border border-line px-2.5 py-1 text-xs font-medium ${cfg.requiredFields.includes(f.key) ? "bg-ink text-white" : "bg-white"}`}>
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="font-semibold">Fallback text (optional)</span>
            <span className="mt-0.5 block text-xs text-ink-soft">Used for rows missing a required field, marked as fallback in the cell. Leave empty to skip those rows instead.</span>
            <input value={cfg.fallbackText} onChange={(e) => setCfg({ ...cfg, fallbackText: e.target.value })}
              placeholder="We help teams like yours — happy to share how it works on a short call."
              className="mt-1.5 w-full rounded-md border border-line bg-white px-2.5 py-1.5 outline-none" />
          </label>

          <label className="block">
            <span className="font-semibold">Example email (optional)</span>
            <span className="mt-0.5 block text-xs text-ink-soft">Paste an email you like. The writing mirrors its structure and tone — never its facts.</span>
            <textarea value={cfg.exampleEmail} onChange={(e) => setCfg({ ...cfg, exampleEmail: e.target.value })} rows={4}
              className="mt-1.5 w-full rounded-md border border-line bg-white px-2.5 py-2 outline-none" />
          </label>

          <div>
            <span className="font-semibold">Context the writing may use</span>
            <div className="mt-1 divide-y divide-line">
              {hubRow("Company Description", hub === null ? "Loading your Knowledge Hub…" : sectionHas("Company Description") ? "From your Knowledge Hub" : "Not written yet — the writing goes without it", cfg.useCompanyDescription, (v) => setCfg({ ...cfg, useCompanyDescription: v }))}
              {hubRow("Ideal Customer Profile", hub === null ? "Loading your Knowledge Hub…" : sectionHas("Ideal Customer Profile") ? "From your Knowledge Hub" : "Not written yet — the writing goes without it", cfg.useIcp, (v) => setCfg({ ...cfg, useIcp: v }))}
              {hubRow("Buyer Personas", hub === null ? "Loading your Knowledge Hub…" : sectionHas("Buyer Personas") ? "From your Knowledge Hub" : "Not written yet — the writing goes without it", cfg.usePersonas, (v) => setCfg({ ...cfg, usePersonas: v }))}
              {hubRow("Attached files", hub === null ? "Loading your Knowledge Hub…" : readableFiles > 0 ? `${readableFiles} ${readableFiles === 1 ? "file" : "files"} with readable text — tone guides and messaging you uploaded` : "No readable files attached", cfg.useFiles, (v) => setCfg({ ...cfg, useFiles: v }))}
              {hubRow("Company website facts", "Our fetcher reads each row's company homepage and uses the company's own words as facts. The writer never browses on its own.", cfg.useWebsiteFacts, (v) => setCfg({ ...cfg, useWebsiteFacts: v }))}
            </div>
          </div>

          <div className="rounded-lg bg-cream px-3.5 py-2.5">
            Free — Write with AI costs no credits. Rows are written fresh or a saved result is reused; either way nothing is charged, and skipped and fallback rows are free too.
          </div>
          {error && <div className="rounded-lg border border-[#b3261e] bg-[#fdecea] px-3.5 py-2.5">{error}</div>}
        </div>
        <div className="mt-5 flex gap-2">
          <button onClick={save} disabled={saving} className="flex-1 rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent-dark disabled:opacity-50">
            {saving ? "Saving…" : "Save setup"}
          </button>
          <button onClick={onClose} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Cancel</button>
        </div>
      </div>
    </div>
  );
}

// LAND-45: the HTTP API column setup — written ONCE per column. The
// user points the column at their own endpoint and puts their own
// key in a header; {{field}} placeholders carry a row's own values
// into the URL, headers and body. Same modal shell as the Write
// with AI setup — no new design language. (Clay names "HTTP API" in
// its Enrich catalog; the config dialog itself was never captured,
// so this shape is our own — see lib/http-api-config.ts.)
function HttpApiConfigModal({ tableId, col, baseKeys, onClose, onSaved }: {
  tableId: string;
  col: ColDef;
  baseKeys: string[];
  onClose: () => void;
  onSaved: (config: HttpApiConfig, autoRun?: { ran?: number; charged?: number } | null) => void;
}) {
  const [cfg, setCfg] = useState<HttpApiConfig>(() => parseHttpApiConfig(col.config));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setSaving(true);
    setError("");
    const res = await fetch(`/api/tables/${tableId}/columns`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ columnId: col.id, config: cfg }),
    });
    const j = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) { setError(j.error || "Could not save the setup."); return; }
    onSaved(cfg, j.autoRun ?? null);
  }

  const setHeader = (i: number, patch: Partial<{ name: string; value: string }>) =>
    setCfg((c) => ({ ...c, headers: c.headers.map((h, j) => (j === i ? { ...h, ...patch } : h)) }));

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
        <div className="text-lg font-bold">HTTP API — set up this column</div>
        <p className="mt-1 text-sm text-ink-soft">
          Set it up once. For every row, BeeBlast calls your endpoint and stores the answer in this column.
          Use a row&apos;s own values anywhere in the URL, headers or body with placeholders like {"{{domain}}"} or {"{{email}}"}.
        </p>
        <div className="mt-4 space-y-4 text-sm">
          <div>
            <span className="font-semibold">Method</span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {HTTP_API_METHODS.map((m) => (
                <button key={m} type="button" onClick={() => setCfg({ ...cfg, method: m })}
                  className={`rounded-md border border-line px-2.5 py-1 text-xs font-medium ${cfg.method === m ? "bg-ink text-white" : "bg-white"}`}>
                  {m}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="font-semibold">Endpoint URL</span>
            <input value={cfg.url} onChange={(e) => setCfg({ ...cfg, url: e.target.value })}
              placeholder="https://api.example.com/v1/company/{{domain}}"
              className="mt-1.5 w-full rounded-md border border-line bg-white px-2.5 py-2 outline-none" />
            {!cfg.url.trim() && <span className="mt-1 block text-xs text-[#b3261e]">An endpoint URL is required before this column can run.</span>}
            {baseKeys.length > 0 && (
              <span className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-ink-soft">Insert a field:</span>
                {baseKeys.map((k) => (
                  <button key={k} type="button" onClick={() => setCfg((c) => ({ ...c, url: `${c.url}{{${k}}}` }))}
                    className="rounded-md border border-line bg-white px-2 py-0.5 text-xs font-medium">
                    {BASE_LABELS[k] ?? k}
                  </button>
                ))}
              </span>
            )}
          </label>

          <div>
            <span className="font-semibold">Headers</span>
            <span className="mt-0.5 block text-xs text-ink-soft">
              Your API key usually goes here — for example <span className="font-mono">Authorization: Bearer …</span> The key is stored with this column,
              used only to call your endpoint, and never shown to anyone outside your workspace.
            </span>
            <div className="mt-1.5 space-y-1.5">
              {cfg.headers.map((h, i) => (
                <div key={i} className="flex gap-1.5">
                  <input value={h.name} onChange={(e) => setHeader(i, { name: e.target.value })} placeholder="Header name"
                    className="w-2/5 rounded-md border border-line bg-white px-2.5 py-1.5 outline-none" />
                  <input value={h.value} onChange={(e) => setHeader(i, { value: e.target.value })} placeholder="Value"
                    className="flex-1 rounded-md border border-line bg-white px-2.5 py-1.5 outline-none" />
                  <button type="button" aria-label="Remove header" onClick={() => setCfg((c) => ({ ...c, headers: c.headers.filter((_, j) => j !== i) }))}
                    className="rounded-md border border-line bg-white px-2.5 py-1.5 font-medium">✕</button>
                </div>
              ))}
              <button type="button" onClick={() => setCfg((c) => ({ ...c, headers: [...c.headers, { name: "", value: "" }] }))}
                className="rounded-md border border-line bg-white px-2.5 py-1 text-xs font-medium">+ Add header</button>
            </div>
          </div>

          {cfg.method !== "GET" && (
            <label className="block">
              <span className="font-semibold">Request body (optional)</span>
              <span className="mt-0.5 block text-xs text-ink-soft">Sent with every call, with the same placeholders. Sent as JSON unless you set a Content-Type header.</span>
              <textarea value={cfg.body} onChange={(e) => setCfg({ ...cfg, body: e.target.value })} rows={3}
                placeholder={'{"domain": "{{domain}}"}'}
                className="mt-1.5 w-full rounded-md border border-line bg-white px-2.5 py-2 font-mono text-xs outline-none" />
            </label>
          )}

          <label className="block">
            <span className="font-semibold">Response value (optional)</span>
            <span className="mt-0.5 block text-xs text-ink-soft">Leave empty to store the whole response. To pull one value out of a JSON response, give its dot path — for example <span className="font-mono">data.email</span>.</span>
            <input value={cfg.responsePath} onChange={(e) => setCfg({ ...cfg, responsePath: e.target.value })}
              placeholder="data.email"
              className="mt-1.5 w-full rounded-md border border-line bg-white px-2.5 py-1.5 outline-none" />
          </label>

          <div className="rounded-lg bg-cream px-3.5 py-2.5">
            Free — the call runs against your own endpoint with your own key, so BeeBlast charges no credits for this column, whether a call succeeds or fails.
          </div>
          {error && <div className="rounded-lg border border-[#b3261e] bg-[#fdecea] px-3.5 py-2.5">{error}</div>}
        </div>
        <div className="mt-5 flex gap-2">
          <button onClick={save} disabled={saving} className="flex-1 rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent-dark disabled:opacity-50">
            {saving ? "Saving…" : "Save setup"}
          </button>
          <button onClick={onClose} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Cancel</button>
        </div>
      </div>
    </div>
  );
}

// AUD-271 gate W-02: the full text behind a Write with AI cell. The
// grid cell only fits a truncated preview, so this is where the user
// actually reads (and copies) the email or snippet written for them.
// Skipped and failed cells show their plain reason here instead.
// Same modal shell as the column setup — no new design language.
const AI_FAILED_REASONS: Record<string, string> = {
  no_brief: "This column had no brief when it ran — write the brief first, then run it again. Nothing was charged.",
  ai_not_configured: "Write with AI is not set up on this deployment yet. Nothing was charged.",
  insufficient_credits: "There were not enough credits to write this row. Nothing was charged for it.",
};

function AiCellDetailModal({ row, col, onClose, onCopy }: {
  row: RowData;
  col: ColDef;
  onClose: () => void;
  onCopy: (text: string) => void;
}) {
  const result = row.data[`col_${col.id}`];
  const payload = (result?.payload ?? {}) as { text?: string; mode?: string; missing?: string[]; reason?: string; error?: string; fallback?: boolean; fabrication?: boolean };
  const text = String(payload.text ?? result?.value ?? "");
  const leadLine = [row.data.person ?? row.data.fullName, row.data.title, row.data.company]
    .filter((v) => typeof v === "string" && v.trim())
    .join(" · ");
  // Full emails are stored as one text whose first line is the
  // subject; split it out so the reader sees subject and body the
  // way they will be sent.
  let subject = "";
  let body = text;
  if (result?.status === "written" && payload.mode !== "snippet") {
    const nl = text.indexOf("\n");
    const first = nl >= 0 ? text.slice(0, nl) : text;
    if (/^subject:/i.test(first)) {
      subject = first.replace(/^subject:\s*/i, "");
      body = (nl >= 0 ? text.slice(nl + 1) : "").replace(/^\n+/, "");
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
        <div className="text-lg font-bold">{col.label}</div>
        {leadLine && <p className="mt-0.5 text-sm text-ink-soft">{leadLine}</p>}
        <div className="mt-2 flex items-center gap-1.5">
          {result?.status === "written" && <span className="pill pill-green">✓ Written</span>}
          {result?.status === "fallback" && <span className="pill pill-yellow">Fallback</span>}
          {result?.status === "skipped" && <span className="pill pill-grey">Skipped</span>}
          {result?.status === "failed" && <span className="pill pill-red">Failed</span>}
          {result?.cached && <span className="pill pill-cache">CACHE</span>}
          {result?.sandbox && <span className="tag-beta">SANDBOX</span>}
          {result?.demo && <span className="tag-beta" title="Sample result — a simulated example, not a real lookup. No supplier was called.">SAMPLE</span>}
        </div>

        {result?.status === "written" && (
          <div className="mt-4 space-y-3 text-sm">
            {subject && (
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Subject</div>
                <div className="mt-1 font-medium">{subject}</div>
              </div>
            )}
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{payload.mode === "snippet" ? "Snippet" : "Body"}</div>
              <p className="mt-1 whitespace-pre-wrap">{body}</p>
            </div>
          </div>
        )}

        {result?.status === "fallback" && (
          <div className="mt-4 text-sm">
            <p className="whitespace-pre-wrap">{text}</p>
            <p className="mt-3 rounded-lg bg-cream px-3.5 py-2.5">
              {payload.fabrication
                ? "The first draft for this row added facts that are not in the row's data, so this brief-only version was used instead. This row was not charged."
                : Array.isArray(payload.missing) && payload.missing.length > 0
                  ? `This row is missing ${payload.missing.map((f) => aiWriteFieldLabel(f)).join(", ")}, so the fallback text from the column setup was used. This row was not charged.`
                  : "The fallback text from the column setup was used for this row. This row was not charged."}
            </p>
          </div>
        )}

        {result?.status === "skipped" && (
          <p className="mt-4 text-sm">{payload.reason ?? result?.value ?? "This row was skipped. It was not charged."}</p>
        )}

        {result?.status === "failed" && (
          <p className="mt-4 text-sm">{AI_FAILED_REASONS[String(payload.error ?? "")] ?? payload.error ?? "The writing failed for this row. Nothing was charged."}</p>
        )}

        <div className="mt-5 flex gap-2">
          {(result?.status === "written" || result?.status === "fallback") && text && (
            <button onClick={() => onCopy(text)} className="flex-1 rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent-dark">
              Copy
            </button>
          )}
          <button onClick={onClose} className="flex-1 rounded-md border border-line bg-white px-4 py-2 font-medium">Close</button>
        </div>
      </div>
    </div>
  );
}

export default function TableView({
  table, initialRows, initialColumns, initialColumnState, initialViews,
}: {
  table: {
    id: string; name: string; sourceType: string; sandboxOf?: string;
    // LAND-32: Clay's per-table Auto-run settings (run-mode popover).
    runMode?: string;
    keepExistingResults?: boolean;
    hubspot?: { listName: string; lastSyncAt: string | null; lastSyncUpdated: number | null; lastSyncCreated: number | null };
    hubspotConnected?: boolean;
    // AUD-317: set when this table was created from a Find and still
    // carries its stored setup — the menus offer "Find setup".
    findKind?: "people" | "companies" | null;
  };
  initialRows: RowData[];
  initialColumns: ColDef[];
  initialColumnState?: unknown;
  // LAND-33 (AUD-333): the table's saved views ({ active, list }) as
  // stored on the DataTable record; null when never saved.
  initialViews?: unknown;
}) {
  const router = useRouter();
  const { push } = useToasts();
  const [rows, setRows] = useState(initialRows);
  const [columns, setColumns] = useState(initialColumns);
  const [colState, setColState] = useState<ColumnState>(() => parseColumnState(initialColumnState));
  // LAND-33 (AUD-333): saved views (server-stored on the table record).
  const [savedViews, setSavedViews] = useState<SavedViews>(() => parseSavedViews(initialViews, parseColumnState(initialColumnState)));
  const [creatingView, setCreatingView] = useState(false);
  const [viewNameDraft, setViewNameDraft] = useState("");
  // Column-header menu (one at a time) + inline header rename.
  const [colMenuId, setColMenuId] = useState<string | null>(null);
  const [renamingColId, setRenamingColId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");
  // Row filters (AUD-155 filter builder): one condition per row, ANDed.
  // A filter set from a column-header menu lands here as a "contains"
  // condition on that column, ready to type a value.
  type RowFilterOp = "contains" | "equals" | "starts" | "empty" | "not_empty";
  type RowFilter = { id: string; colId: string; op: RowFilterOp; value: string };
  // SP-11: view state (search, status filter, filter builder, sort)
  // survives leaving the table and coming back — kept in localStorage
  // per table and restored on mount. Clay behaviour for this is
  // UNREFERENCED; localStorage is the honest local choice, not a
  // Clay claim.
  const VIEW_STATE_KEY = `beeblast:tableview:${table.id}`;
  type SavedViewState = { q?: string; status?: "all" | "with" | "without"; filters?: RowFilter[]; sort?: { key: string; dir: 1 | -1 } | null };
  function loadViewState(): SavedViewState {
    try { return JSON.parse(localStorage.getItem(VIEW_STATE_KEY) ?? "{}") as SavedViewState; } catch { return {}; }
  }
  const [rowFilters, setRowFilters] = useState<RowFilter[]>([]);
  // Builder draft: the column / operator / value the panel is composing.
  const [filterColId, setFilterColId] = useState<string>("");
  const [filterOp, setFilterOp] = useState<RowFilterOp>("contains");
  const [filterValue, setFilterValue] = useState("");
  const [colVisOpen, setColVisOpen] = useState(false);
  // "Edit column" dialog: label editing plus the column's real facts.
  const [editColId, setEditColId] = useState<string | null>(null);
  const [editColText, setEditColText] = useState("");
  const [toolsOpen, setToolsOpen] = useState(false);
  const [toolsTab, setToolsTab] = useState<(typeof TOOLS_TABS)[number]>("For you");
  const [runningCell, setRunningCell] = useState<{ col: string; row: string; progress: number } | null>(null);
  const [runningCol, setRunningCol] = useState<string | null>(null);
  const stopRef = useRef(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  // AUD-287 Slice 3: save this table into the store (brief §3.2). The
  // kind decides the shelf — a mixed or unshaped import resolves
  // "unknown" and offers no save rather than guessing. The name menu
  // saves the whole table (or the selection, when one exists); the
  // selection bar saves the selection. Both quote the same plan first.
  const storeKind = useMemo(
    () => resolveTableKind(table.sourceType, rows.map((r) => r.data)),
    [table.sourceType, rows],
  );
  const storeNoun = storeKind === "person" ? "People" : storeKind === "company" ? "Companies" : null;
  const [storeSavePlan, setStoreSavePlan] = useState<null | {
    kind: string; noun: string; total: number; added: number; alreadyOwned: number; unkeyed: number;
    scope: "all" | "selected"; rowIds?: string[];
  }>(null);
  const [storeSaveBusy, setStoreSaveBusy] = useState(false);
  async function openStoreSave(scope: "all" | "selected") {
    if (!storeNoun) return;
    const rowIds = scope === "selected" ? [...selected] : undefined;
    setStoreSaveBusy(true);
    const res = await fetch(`/api/tables/${table.id}/save-to-store`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rowIds, preview: true }),
    });
    const j = await res.json().catch(() => ({}));
    setStoreSaveBusy(false);
    if (!res.ok) {
      push("Couldn't save to the store", j.message ?? "Something went wrong.");
      return;
    }
    setStoreSavePlan({ ...j, scope, rowIds });
  }
  async function confirmStoreSave() {
    if (!storeSavePlan) return;
    setStoreSaveBusy(true);
    const res = await fetch(`/api/tables/${table.id}/save-to-store`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rowIds: storeSavePlan.rowIds }),
    });
    const j = await res.json().catch(() => ({}));
    setStoreSaveBusy(false);
    setStoreSavePlan(null);
    if (!res.ok) {
      push("Couldn't save to the store", j.message ?? "Something went wrong.");
      return;
    }
    const noun = j.noun as string;
    push(
      j.added > 0 ? `${j.added} saved to ${noun}` : `Nothing new — all ${j.total} already in ${noun}`,
      j.added > 0
        ? `${j.alreadyOwned > 0 ? `${j.alreadyOwned} already in ${noun} — refreshed · ` : ""}Free.`
        : "Saving is free either way.",
    );
  }
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  // BF-07: the table's real history — destructive actions beside jobs.
  const [activity, setActivity] = useState<any[]>([]);
  // Tools panel (F6): working search, sub-tabs, favorites, enrich sections.
  const [toolsQuery, setToolsQuery] = useState("");
  const [toolsSubTab, setToolsSubTab] = useState<"Suggested" | "Favorites" | "Created by you">("Suggested");
  const [enrichSection, setEnrichSection] = useState<"popular" | "provider" | "connections" | "favorites" | "all">("popular");
  const [favorites, setFavorites] = useState<string[]>([]);
  // Sandbox Mode (Clay flow): a sandbox COPY of the table. When this table
  // IS a copy (table.sandboxOf set), every run here is a sandbox run -
  // free, cache bypassed, results marked SANDBOX - and the chrome offers
  // Review changes / Publish / Exit Sandbox instead of the enter button.
  const isSandboxCopy = !!table.sandboxOf;
  const [sandbox, setSandbox] = useState(isSandboxCopy);
  const [sandboxWelcome, setSandboxWelcome] = useState(false);
  const [sandboxBusy, setSandboxBusy] = useState(false);
  // LAND-32: Clay's Auto-run — the run-mode popover's two toggles
  // (Auto-run + Keep existing results), persisted per table through
  // PATCH /api/tables/[id]. Turning Auto-run OFF goes through Clay's
  // confirmation dialog ("Turn off auto-run?"); turning it on applies
  // at once, like Clay's popover checkbox.
  const [runMode, setRunModeState] = useState<"manual" | "automatic">(table.runMode === "automatic" ? "automatic" : "manual");
  const [keepExisting, setKeepExisting] = useState<boolean>(table.keepExistingResults !== false);
  const [turnOffAutoRun, setTurnOffAutoRun] = useState(false);
  const [runModeBusy, setRunModeBusy] = useState(false);
  async function saveRunSettings(next: { runMode?: "manual" | "automatic"; keepExistingResults?: boolean }): Promise<boolean> {
    if (runModeBusy) return false;
    setRunModeBusy(true);
    try {
      const res = await fetch(`/api/tables/${table.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!res.ok) { push("Could not save run settings", ""); return false; }
      if (next.runMode) setRunModeState(next.runMode);
      if (typeof next.keepExistingResults === "boolean") setKeepExisting(next.keepExistingResults);
      return true;
    } catch {
      push("Could not save run settings", "");
      return false;
    } finally {
      setRunModeBusy(false);
    }
  }
  // HubSpot sync-back state (AUD-276: every table can sync — the
  // button shows whenever the workspace has a HubSpot connection; the
  // last-sync line is live state written by the sync route, never
  // placeholder text).
  const [hsSyncBusy, setHsSyncBusy] = useState(false);
  const [hsLastSync, setHsLastSync] = useState<{ at: string; updated: number; created: number } | null>(
    table.hubspot?.lastSyncAt
      ? {
          at: table.hubspot.lastSyncAt,
          updated: table.hubspot.lastSyncUpdated ?? 0,
          created: table.hubspot.lastSyncCreated ?? 0,
        }
      : null,
  );

  async function syncToHubSpot() {
    setHsSyncBusy(true);
    const res = await fetch(`/api/tables/${table.id}/hubspot-sync`, { method: "POST" });
    const j = await res.json().catch(() => ({}));
    setHsSyncBusy(false);
    if (!res.ok) { push("HubSpot sync failed", j.error || ""); return; }
    setHsLastSync({ at: j.syncedAt, updated: j.updated, created: j.created ?? 0 });
    // The toast states the REAL counts the route reports — created,
    // updated, unchanged ("nothing to send") kept separate, and every
    // skip with its reason.
    const parts: string[] = [];
    if (j.created) parts.push(`${j.created} contact${j.created === 1 ? "" : "s"} created in HubSpot.`);
    if (j.updated) parts.push(`${j.updated} contact${j.updated === 1 ? "" : "s"} updated in HubSpot.`);
    if (j.unchanged && !j.created && !j.updated) parts.push("Nothing to send — already up to date.");
    else if (j.unchanged) parts.push(`${j.unchanged} already up to date.`);
    if (j.skippedNoEmail) parts.push(`${j.skippedNoEmail} skipped — no email.`);
    if (j.skippedDuplicate) parts.push(`${j.skippedDuplicate} skipped — duplicate${j.skippedDuplicate === 1 ? "" : "s"}.`);
    if (j.unmatched) parts.push(`${j.unmatched} not found in HubSpot.`);
    if (j.noResult) parts.push(`${j.noResult} row${j.noResult === 1 ? "" : "s"} had nothing to sync yet.`);
    if (j.errors?.length) parts.push(`${j.errors.length} could not be synced.`);
    if (parts.length === 0) parts.push("No rows to sync.");
    push("Synced to HubSpot", parts.join(" "));
  }
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewChanges, setReviewChanges] = useState<Array<{ kind: string; summary: string }> | null>(null);
  // Toolbar (F7): filter / sort / search + Sculptor + bottom-bar tabs + gear.
  // SP-11: search, status filter and sort restore from the saved view state.
  const [rowQuery, setRowQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "with" | "without">("all");
  // Generic sort: a base key (e.g. "company") or a "col:<columnId>" action
  // column, ascending or descending. The toolbar sort menu and the
  // column-header menu both write here.
  const [sortSpec, setSortSpec] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  // AUD-283 + AUD-286: the saved view state is restored in a mount-only
  // effect, NOT in the useState initializers. The initializers run during
  // server rendering (where localStorage throws, so the server renders
  // defaults) AND during client hydration (where localStorage answers, so
  // the client rendered the saved state) — that SSR/client split is the
  // React hydration error #418 seen on table reload. Restoring after
  // mount keeps the first render identical on both sides. AUD-283 is the
  // same fix for the filter bar: it now reopens on mount exactly like
  // the search bar does when a saved filter-builder condition exists.
  // The persist effect below must not run before this restore, or it
  // would overwrite the saved state with defaults — the ref guards it.
  const viewRestoredRef = useRef(false);
  useEffect(() => {
    const saved = loadViewState();
    if (saved.q) { setRowQuery(saved.q); setSearchOpen(true); }
    if (saved.status) setStatusFilter(saved.status);
    if (saved.filters && saved.filters.length > 0) { setRowFilters(saved.filters); setFilterOpen(true); }
    if (saved.sort) setSortSpec(saved.sort);
    viewRestoredRef.current = true;
    // Mount-only: the table id is the key, and the component remounts
    // per table.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // SP-11: persist the view state on every change, so leaving the table
  // and coming back restores the search, filters and sort exactly.
  useEffect(() => {
    if (!viewRestoredRef.current) return;
    try {
      localStorage.setItem(VIEW_STATE_KEY, JSON.stringify({ q: rowQuery, status: statusFilter, filters: rowFilters, sort: sortSpec }));
    } catch { /* private mode — view state just does not survive */ }
  }, [rowQuery, statusFilter, rowFilters, sortSpec]);
  // LAND-44: keep the Tools panel's Functions tab current — reload the
  // workspace's saved functions every time the panel opens.
  async function refreshFunctions() {
    try {
      const res = await fetch("/api/functions");
      const j = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(j.functions)) setSavedFunctions(j.functions as SavedFn[]);
    } catch { /* the tab keeps its last list / empty state */ }
  }
  useEffect(() => {
    if (toolsOpen) void refreshFunctions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolsOpen]);
  const [sculptorOpen, setSculptorOpen] = useState(false);
  // Sculptor chat: the input genuinely matches typed text to the SAME
  // add-column actions the suggestion cards run (Build), or answers with
  // statistics computed from this table's real rows (Analyze). Nothing is
  // faked - an unmatched request says so.
  const [sculptorMode, setSculptorMode] = useState<"build" | "analyze">("build");
  const [sculptorQuery, setSculptorQuery] = useState("");
  const [sculptorChat, setSculptorChat] = useState<Array<{ role: "user" | "sculptor"; text: string; actions?: ActionKey[] }>>([]);
  // One shared state for every dropdown menu in the table chrome (Workbook,
  // table name, Sort, table switcher, Table settings): opening one closes
  // the others by construction. usePopoverDismiss (below, once all state
  // exists) adds Escape + outside-click close for the menus, the row menu
  // and the filter/search bar.
  type TableMenu = "wb" | "name" | "sort" | "switch" | "gear" | "runmode" | "views";
  const [menu, setMenuState] = useState<TableMenu | null>(null);
  const wbOpen = menu === "wb";
  const switchOpen = menu === "switch";
  const nameMenuOpen = menu === "name";
  const sortOpen = menu === "sort";
  const gearOpen = menu === "gear";
  const viewsOpen = menu === "views";
  function toggleMenu(m: TableMenu) {
    setRowMenuId(null);
    setColMenuId(null);
    setCellMenu(null);
    setColVisOpen(false);
    setFilterOpen(false);
    setSearchOpen(false);
    setMenuState((cur) => (cur === m ? null : m));
  }
  function toggleBar(which: "filter" | "search") {
    setMenuState(null);
    setRowMenuId(null);
    setColMenuId(null);
    setCellMenu(null);
    setColVisOpen(false);
    if (which === "filter") setFilterOpen((v) => !v);
    else setSearchOpen((v) => !v);
  }
  function closeMenus() {
    setMenuState(null);
    setRowMenuId(null);
    setColMenuId(null);
    setCellMenu(null);
    setColVisOpen(false);
    setFilterOpen(false);
    setSearchOpen(false);
    setRunSubmenuFor(null);
  }
  // LAND-33 (AUD-333): saved-view actions. The live grid state is the
  // truth while you look at the table; a view's stored snapshot is
  // refreshed from it whenever you leave that view (switch or create),
  // and applied when you enter the view.
  function snapshotLive(): ViewSnapshot {
    return { colState, sortSpec, rowFilters, statusFilter };
  }
  async function persistViews(next: SavedViews) {
    const res = await fetch(`/api/tables/${table.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ views: next }),
    });
    if (!res.ok) push("Could not save the view", "");
  }
  function applyViewSnapshot(s: ViewSnapshot) {
    void saveColState(s.colState);
    setSortSpec(s.sortSpec);
    setRowFilters(s.rowFilters);
    setStatusFilter(s.statusFilter);
  }
  function switchView(id: string) {
    setMenuState(null);
    setCreatingView(false);
    if (id === savedViews.active) return;
    const list = savedViews.list.map((v) => (v.id === savedViews.active ? { ...v, state: snapshotLive() } : v));
    const target = list.find((v) => v.id === id);
    if (!target) return;
    const next: SavedViews = { list, active: id };
    setSavedViews(next);
    applyViewSnapshot(target.state);
    void persistViews(next);
  }
  function createView() {
    const name = viewNameDraft.trim() || `View ${savedViews.list.length}`;
    const id = `view-${Date.now().toString(36)}`;
    const list = savedViews.list.map((v) => (v.id === savedViews.active ? { ...v, state: snapshotLive() } : v));
    const next: SavedViews = { list: [...list, { id, name, state: snapshotLive() }], active: id };
    setSavedViews(next);
    setCreatingView(false);
    setViewNameDraft("");
    setMenuState(null);
    void persistViews(next);
    push("View created", name);
  }
  function deleteView(id: string) {
    if (id === "default") return;
    const list = savedViews.list.filter((v) => v.id !== id);
    if (savedViews.active === id) {
      const fallback = list.find((v) => v.id === "default");
      const next: SavedViews = { list, active: "default" };
      setSavedViews(next);
      if (fallback) applyViewSnapshot(fallback.state);
      void persistViews(next);
    } else {
      const next: SavedViews = { list, active: savedViews.active };
      setSavedViews(next);
      void persistViews(next);
    }
    setMenuState(null);
    push("View deleted", "");
  }
  const [bottomTab, setBottomTab] = useState<"table" | "overview">("table");
  const [tablesList, setTablesList] = useState<Array<{ id: string; name: string; favorite: boolean }>>([]);
  const [dragId, setDragId] = useState<string | null>(null);
  // Credit system (F11): live balance + cost-preview confirmation before a run.
  const [balance, setBalance] = useState<number | null>(null);
  const [runConfirm, setRunConfirm] = useState<{ col: ColDef; pending: number; reruns: number; est: number; cached: number; total: number; scope: string; singleRow?: RowData; rowRun?: { row: RowData; items: Array<{ col: ColDef; est: number; cached: number }> }; mode?: "normal" | "first" | "force"; rowIds?: string[]; firstN?: number } | null>(null);
  // LAND-38: the Run column submenu (Clay's "Run column ▸") — which
  // column's submenu is open inside its header menu, the rows-to-run
  // count being chosen, and the submenu's estimate line (the audit's
  // "loading line": it reads "Checking rows…" first, then the figures).
  const [runSubmenuFor, setRunSubmenuFor] = useState<string | null>(null);
  const [runFirstN, setRunFirstN] = useState<string>("10");
  const [runSubEst, setRunSubEst] = useState<{ pending: number; est: number } | null>(null);
  // AUD-276: the in-table result line — the most recent COMPLETED run
  // on this table, in the run's real numbers (results and charges as
  // the run route returned them, never the pre-run estimate). Set by
  // every run entry point when its run finishes; the next completed
  // run replaces it. The user stays in the table — Usage is a place
  // visited on purpose, never a landing page after a run.
  const [lastRun, setLastRun] = useState<{ label: string; found: number; invalid: number; total: number; charged: number; sandbox: boolean } | null>(null);
  function recordRun(label: string, results: Array<{ status?: string } | undefined>, chargedTotal: number, isSandbox: boolean) {
    if (results.length === 0) return;
    const found = results.filter((r) => r && (r.status === "found" || r.status === "verified" || r.status === "done")).length;
    // AUD-285: "invalid" is its own outcome — it was counted as "not
    // found", which contradicts the cell's red Invalid pill. Count it
    // separately so the banner and the cells agree.
    const invalid = results.filter((r) => r && r.status === "invalid").length;
    setLastRun({ label, found, invalid, total: results.length, charged: chargedTotal, sandbox: isSandbox });
  }
  // AUD-312: a run started from the store (People/Companies shelf)
  // lands here with its summary stashed in sessionStorage by
  // StoreView — the table shows the same "Last run" line an in-table
  // run records via recordRun. One-shot: the key is consumed on
  // mount, so a later reload behaves exactly like an in-table run's
  // line (shown after the run, replaced by the next run, not
  // persisted across reloads).
  useEffect(() => {
    const key = `beeblast:tableview:lastrun:${table.id}`;
    let raw: string | null = null;
    try { raw = sessionStorage.getItem(key); sessionStorage.removeItem(key); } catch { /* storage unavailable */ }
    if (!raw) return;
    try {
      const v = JSON.parse(raw) as unknown;
      if (v && typeof v === "object") {
        const o = v as Record<string, any>;
        if (typeof o.label === "string" && Number.isFinite(o.found) && Number.isFinite(o.invalid) && Number.isFinite(o.total) && Number.isFinite(o.charged)) {
          setLastRun({ label: o.label, found: o.found, invalid: o.invalid, total: o.total, charged: o.charged, sandbox: o.sandbox === true });
        }
      }
    } catch { /* malformed stash — the table just opens without the line */ }
    // Mount-only: the table id is the key, and the component remounts
    // per table.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // SP-01: in-app dialogs for Delete column / Delete row / Delete table /
  // Rename table. The old handlers called the browser's native
  // confirm()/prompt(), which embedded and automated browsing contexts
  // silently dismiss - the menu closed, nothing happened, and the
  // controls read as dead. The dialogs below follow the run-confirm
  // shell and the Delete-account modal's shape instead.
  type TableDialog =
    | { kind: "delete-column"; col: UniCol }
    | { kind: "delete-row"; row: RowData }
    | { kind: "delete-table" }
    | { kind: "rename-table" }
    | { kind: "save-function"; col: UniCol }
    | { kind: "report-result"; row: RowData; col: ColDef }
    | null;
  const [tableDialog, setTableDialog] = useState<TableDialog>(null);
  const [tableDialogBusy, setTableDialogBusy] = useState(false);
  const [deleteTableName, setDeleteTableName] = useState("");
  const [renameDraft, setRenameDraft] = useState("");
  // LAND-44: the name field of the Save-as-function dialog (prefilled
  // with the column's label) and the workspace's saved functions,
  // loaded when the Tools panel opens.
  const [saveFnName, setSaveFnName] = useState("");
  const [savedFunctions, setSavedFunctions] = useState<SavedFn[]>([]);
  // LAND-49: the Report dialog's fields (reason + optional note).
  const [reportReason, setReportReason] = useState<ReportReasonKey>("wrong_person");
  const [reportNote, setReportNote] = useState("");
  // The busy STATE above drives the buttons' disabled look, but state
  // updates land after the current task - two confirm clicks dispatched
  // back-to-back would both read busy=false and fire twice (the second
  // delete then 404s and shows a spurious error next to the success
  // toast). This ref is the synchronous in-flight guard; the performers
  // below take it before their first await.
  const tableDialogBusyRef = useRef(false);
  function beginTableDialogAction(): boolean {
    if (tableDialogBusyRef.current) return false;
    tableDialogBusyRef.current = true;
    setTableDialogBusy(true);
    return true;
  }
  function endTableDialogAction() {
    tableDialogBusyRef.current = false;
    setTableDialogBusy(false);
  }
  // AUD-271: the Write with AI setup modal (brief etc.) and the
  // background job's progress while a writing run is in flight.
  const [aiConfigCol, setAiConfigCol] = useState<ColDef | null>(null);
  const [httpConfigCol, setHttpConfigCol] = useState<ColDef | null>(null);
  const [aiJob, setAiJob] = useState<{ colId: string; found: number; total: number } | null>(null);
  // AUD-271 gate W-02: the full text behind a Write with AI cell,
  // opened by clicking the cell (the grid only shows a truncated
  // preview of what was written).
  const [cellDetail, setCellDetail] = useState<{ rowId: string; colId: string } | null>(null);

  async function refreshBalance() {
    try {
      const res = await fetch("/api/workspace");
      const j = await res.json();
      if (res.ok && typeof j.balance === "number") {
        setBalance(j.balance);
        // OBS-3: this chip is not the sidebar — publish the fresh
        // balance so the shell shows the new value at once instead of
        // waiting for a reload. Every run path in this file funnels
        // through here, so one dispatch covers them all.
        window.dispatchEvent(new CustomEvent(BALANCE_UPDATED_EVENT, { detail: { balance: j.balance } }));
      }
    } catch { /* balance stays as-is */ }
  }

  // AUD-271 gate W-01: refetch the table's rows and swap them into the
  // grid. Router-run results are written into the rows by the job
  // itself (platform runner / worker), not returned to this component,
  // and router.refresh() does not reset the rows state — without this
  // the grid kept showing "Not run" until a manual reload even though
  // the run had finished and charged.
  async function refreshRows() {
    try {
      const res = await fetch(`/api/tables/${table.id}/rows`);
      const j = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(j.rows)) setRows(j.rows);
    } catch { /* rows stay as-is */ }
  }

  useEffect(() => {
    try {
      setFavorites(JSON.parse(localStorage.getItem("quarry:fav-actions") ?? "[]"));
    } catch { /* storage unavailable */ }
    fetch("/api/tables").then((r) => r.json()).then((j) => {
      setTablesList((j.tables ?? []).map((t: any) => ({ id: t.id, name: t.name, favorite: t.favorite })));
    }).catch(() => {});
    refreshBalance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Enter Sandbox Mode: first entry shows Clay's welcome modal; Continue
  // creates the sandbox copy server-side and navigates into it.
  function requestSandbox() {
    let seen = false;
    try { seen = localStorage.getItem(`quarry:sandbox-welcomed:${table.id}`) === "1"; } catch { /* ignore */ }
    if (seen) void enterSandbox();
    else setSandboxWelcome(true);
  }

  async function enterSandbox() {
    setSandboxBusy(true);
    try { localStorage.setItem(`quarry:sandbox-welcomed:${table.id}`, "1"); } catch { /* ignore */ }
    const res = await fetch(`/api/tables/${table.id}/sandbox`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create" }),
    });
    const j = await res.json().catch(() => ({}));
    setSandboxBusy(false);
    setSandboxWelcome(false);
    if (!res.ok || !j.sandboxId) { push("Could not start Sandbox Mode", j.error || ""); return; }
    router.push(`/app/tables/${j.sandboxId}`);
  }

  async function openReview() {
    setReviewOpen(true);
    setReviewChanges(null);
    const res = await fetch(`/api/tables/${table.id}/sandbox`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "review" }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.ok) setReviewChanges(j.changes ?? []);
    else { push("Could not load changes", j.error || ""); setReviewOpen(false); }
  }

  async function publishSandbox() {
    setSandboxBusy(true);
    const res = await fetch(`/api/tables/${table.id}/sandbox`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "publish" }),
    });
    const j = await res.json().catch(() => ({}));
    setSandboxBusy(false);
    if (!res.ok) { push("Publish failed", j.error || ""); return; }
    push("Sandbox changes published", "The full table now matches the sandbox copy.");
    router.push(`/app/tables/${j.tableId}`);
    router.refresh();
  }

  async function exitSandbox() {
    setSandboxBusy(true);
    const res = await fetch(`/api/tables/${table.id}/sandbox`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "exit" }),
    });
    const j = await res.json().catch(() => ({}));
    setSandboxBusy(false);
    if (!res.ok) { push("Could not exit Sandbox Mode", j.error || ""); return; }
    push("Sandbox discarded", "The sandbox copy was deleted; the full table is unchanged.");
    router.push(`/app/tables/${j.tableId}`);
    router.refresh();
  }

  function toggleFavoriteAction(key: string) {
    setFavorites((favs) => {
      const next = favs.includes(key) ? favs.filter((k) => k !== key) : [...favs, key];
      try { localStorage.setItem("quarry:fav-actions", JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }

  function reorderRows(targetId: string) {
    if (!dragId || dragId === targetId) return;
    setRows((rs) => {
      const from = rs.findIndex((r) => r.id === dragId);
      const to = rs.findIndex((r) => r.id === targetId);
      if (from < 0 || to < 0) return rs;
      const next = [...rs];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setDragId(null);
  }

  // Row CRUD: inline cell editing (double-click a cell), add-row, and
  // delete from the row menu - all wired to /api/tables/[id]/rows.
  const [editingCell, setEditingCell] = useState<{ rowId: string; key: string } | null>(null);
  const [editText, setEditText] = useState("");
  const [rowMenuId, setRowMenuId] = useState<string | null>(null);
  // AUD-220: cell right-click menu (Clay's cell context menu) - the cell
  // it was opened on plus the cursor position (clamped to the viewport).
  const [cellMenu, setCellMenu] = useState<{ rowId: string; colId: string | null; baseKey: string | null; x: number; y: number } | null>(null);

  const renumber = (rs: RowData[]): RowData[] => rs.map((r, i) => ({ ...r, position: i }));

  function startEdit(row: RowData, key: string) {
    setEditingCell({ rowId: row.id, key });
    setEditText(String(row.data[key] ?? ""));
  }

  async function commitEdit() {
    if (!editingCell) return;
    const { rowId, key } = editingCell;
    setEditingCell(null);
    const row = rows.find((r) => r.id === rowId);
    if (!row || String(row.data[key] ?? "") === editText) return;
    const res = await fetch(`/api/tables/${table.id}/rows`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rowId, data: { [key]: editText } }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { push("Could not save the edit", j.error || ""); return; }
    setRows((rs) => rs.map((r) => (r.id === rowId ? { ...r, data: j.row.data } : r)));
  }

  // LAND-32: an Automatic table runs a new row's cells on the server;
  // the response says what ran — toast it and pull the results in, so
  // an automatic charge is never silent.
  function noteAutoRun(j: { autoRun?: { ran?: number; charged?: number; queued?: boolean; stopped?: string } | null }) {
    const a = j.autoRun;
    if (!a || !(a.ran && a.ran > 0)) return;
    push(
      "Auto-run",
      a.queued
        ? `${a.ran} ${a.ran === 1 ? "cell" : "cells"} set running in the background — you are charged only for results that land${a.stopped === "insufficient_credits" ? " · stopped early: out of credits" : ""}.`
        : `${a.ran} ${a.ran === 1 ? "cell" : "cells"} ran automatically — ${a.charged && a.charged > 0 ? `charged ${fmtCredits(a.charged)} ${creditWord(a.charged)}` : "free"}${a.stopped === "insufficient_credits" ? " · stopped early: out of credits" : ""}.`,
    );
    refreshBalance();
    void refreshRows();
    router.refresh();
  }

  async function addRow() {
    const res = await fetch(`/api/tables/${table.id}/rows`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: {} }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.row) { push("Could not add a row", j.error || ""); return; }
    const newRow: RowData = { id: j.row.id, position: j.row.position, data: j.row.data };
    setRows((rs) => renumber([...rs, newRow]));
    if (baseKeys.length > 0) startEdit(newRow, baseKeys[0]);
    noteAutoRun(j);
  }

  // SP-01: the row menu and the cell menu open the in-app confirm
  // dialog; this performer runs only after the user confirms there.
  // The busy guard makes a double-click on Confirm fire one DELETE.
  function requestDeleteRow(row: RowData) {
    setRowMenuId(null);
    setTableDialog({ kind: "delete-row", row });
  }

  async function deleteRow(row: RowData) {
    if (!beginTableDialogAction()) return;
    const label = row.data.person || row.data.company || `Row ${row.position + 1}`;
    try {
      const res = await fetch(`/api/tables/${table.id}/rows`, {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rowId: row.id }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { push("Could not delete the row", j.error || ""); return; }
      setTableDialog(null);
      setRows((rs) => renumber(rs.filter((r) => r.id !== row.id)));
      setSelected((s) => { const n = new Set(s); n.delete(row.id); return n; });
      // BF-07: the delete is undoable — the toast carries Undo, and the
      // event stays in History so it can be undone from there too.
      push("Row deleted", label, j.eventId ? { label: "Undo", onClick: () => void restoreRow(j.eventId) } : undefined);
    } catch {
      push("Could not delete the row", "");
    } finally {
      endTableDialogAction();
    }
  }

  // BF-07: restore a deleted row from its History event, then re-read
  // the rows so positions and run results are exactly as stored.
  async function restoreRow(eventId: string) {
    const res = await fetch(`/api/tables/${table.id}/rows/restore`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.row) { push("Could not restore the row", j.error || ""); return; }
    const rres = await fetch(`/api/tables/${table.id}/rows`);
    const rj = await rres.json().catch(() => ({}));
    if (rres.ok && Array.isArray(rj.rows)) {
      setRows(rj.rows.map((r: any) => ({ id: r.id, position: r.position, data: r.data })));
    }
    push("Row restored", j.row.data?.person || j.row.data?.company || "");
    if (historyOpen) void refreshActivity();
  }

  async function refreshActivity() {
    const res = await fetch(`/api/tables/${table.id}/activity`);
    const j = await res.json().catch(() => ({}));
    setActivity(j.events ?? []);
  }

  // AUD-220: cell context menu — Clay's cell right-click menu
  // (40-cell-right-click-menu.jpg): Run 1 cell / Cut / Copy / Paste /
  // Insert row / Delete 1 row. Cut / Copy / Paste apply to base
  // (editable) cells; action cells offer Run 1 cell + Copy of the result.
  // LAND-49 (AUD-372): the menu now also carries the Report action on
  // delivered results — the feedback channel AUD-220 found missing.
  // Ours is Clay's "Leave Feedback" slot with the decided consequence
  // Clay doesn't publish: the result is credited back and the report
  // feeds the internal vendor quality record (see the report dialog).
  function openCellMenu(e: React.MouseEvent, row: RowData, colId: string | null, baseKey: string | null) {
    e.preventDefault();
    e.stopPropagation();
    setMenuState(null);
    setRowMenuId(null);
    setColMenuId(null);
    const w = 224, h = 200; // panel size upper bound; clamp inside the viewport
    setCellMenu({
      rowId: row.id, colId, baseKey,
      x: Math.max(8, Math.min(e.clientX, window.innerWidth - w - 8)),
      y: Math.max(8, Math.min(e.clientY, window.innerHeight - h - 8)),
    });
  }

  function cellMenuText(row: RowData, colId: string | null, baseKey: string | null): string {
    if (colId) {
      const v = row.data[`col_${colId}`];
      if (v?.value) return String(v.value);
      if (!v) return "Not run";
      return v.status === "found" ? "Found" : v.status === "verified" ? "Verified" : v.status === "done" ? "Enriched" : v.status === "written" ? "Written" : v.status === "fallback" ? "Fallback text" : v.status === "skipped" ? "Skipped" : v.status === "failed" ? "Failed" : v.status === "invalid" ? "Invalid" : "Not found";
    }
    if (baseKey) return String(row.data[baseKey] ?? "");
    return "";
  }

  async function copyCellText(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      push("Copied", text.length > 60 ? `${text.slice(0, 60)}…` : text || "Empty cell");
      return true;
    } catch {
      push("Could not copy", "Your browser blocked clipboard access.");
      return false;
    }
  }

  async function patchCellValue(row: RowData, key: string, value: string): Promise<boolean> {
    const res = await fetch(`/api/tables/${table.id}/rows`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rowId: row.id, data: { [key]: value } }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { push("Could not save the edit", j.error || ""); return false; }
    setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, data: j.row.data } : r)));
    return true;
  }

  async function cutCell(row: RowData, key: string) {
    const text = String(row.data[key] ?? "");
    if (!text) return;
    if (await copyCellText(text)) await patchCellValue(row, key, "");
  }

  async function pasteCell(row: RowData, key: string) {
    let text: string;
    try {
      text = await navigator.clipboard.readText();
    } catch {
      push("Could not read the clipboard", "Your browser blocked clipboard access.");
      return;
    }
    if (!text) return;
    await patchCellValue(row, key, text);
  }

  async function insertRowBelow(row: RowData) {
    const res = await fetch(`/api/tables/${table.id}/rows`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: {}, position: row.position + 1 }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.row) { push("Could not add a row", j.error || ""); return; }
    const newRow: RowData = { id: j.row.id, position: j.row.position, data: j.row.data };
    setRows((rs) => { const next = [...rs]; next.splice(row.position + 1, 0, newRow); return renumber(next); });
    if (baseKeys.length > 0) startEdit(newRow, baseKeys[0]);
    noteAutoRun(j);
  }

  // AUD-255: ask the preview endpoint how many of the rows about to run
  // resolve from LookupCache, so the modal quotes the cached price for
  // those rows instead of the full per-row price. Returns null when the
  // action has no cached price or the preview fails — callers fall back
  // to the full-price estimate (the old behaviour), never block the modal.
  async function previewCache(col: ColDef, rowsToRun: RowData[]): Promise<{ cached: number; est: number } | null> {
    const def = ACTIONS[col.actionKey as ActionKey];
    if (def.cachedCredits === undefined) return null;
    try {
      const res = await fetch(`/api/tables/${table.id}/run-preview`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ columnId: col.id, rowIds: rowsToRun.map((r) => r.id) }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || typeof j.est !== "number") return null;
      return { cached: j.cached ?? 0, est: j.est };
    } catch { return null; }
  }

  // Run ONE cell through the same cost-preview modal and per-row route as
  // a column run (AUD-154 scope rules, AUD-221 name split, cache + ledger
  // all live in the route - a single cell is just a one-row scope).
  // AUD-271: a Write with AI column with no brief cannot run — send
  // the user to the brief instead of quoting a run that would write
  // nothing (and charge nothing).
  function aiBriefMissing(col: ColDef): boolean {
    return col.actionKey === "ai_write" && !parseAiWriteConfig(col.config).brief.trim();
  }

  // LAND-45: an HTTP API column with no endpoint URL cannot run —
  // send the user to the setup instead of quoting a run that would
  // fail every row (the aiBriefMissing rule, same shape).
  function httpSetupMissing(col: ColDef): boolean {
    return col.actionKey === "http_api" && !parseHttpApiConfig(col.config).url.trim();
  }

  // True when the run was intercepted by a setup gate (the caller
  // must not continue to the run confirm).
  function setupGate(col: ColDef): boolean {
    if (aiBriefMissing(col)) {
      setAiConfigCol(col);
      push("Write the brief first", "This column needs a brief — what to say, the angle and the call to action — before it can write.");
      return true;
    }
    if (httpSetupMissing(col)) {
      setHttpConfigCol(col);
      push("Add the endpoint first", "This column needs an endpoint URL — where to call, with your key in a header — before it can run.");
      return true;
    }
    return false;
  }

  async function requestRunCell(col: ColDef, row: RowData) {
    if (runningCol) return;
    if (setupGate(col)) return;
    const def = ACTIONS[col.actionKey as ActionKey];
    let est = sandbox ? 0 : def.credits;
    let cached = 0;
    if (!sandbox) {
      const p = await previewCache(col, [row]);
      if (p) { est = p.est; cached = p.cached; }
    }
    setRunConfirm({ col, pending: 1, reruns: 0, est, cached, total: 1, scope: "1 row", singleRow: row });
  }

  async function runSingleCell(col: ColDef, row: RowData, collect?: Array<{ result?: { status?: string }; charged: number }>) {
    if (runningCol) return;
    // AUD-271: Write with AI cells run through the background job path.
    if (col.actionKey === "ai_write") { await runAiColumn(col, [row.id]); return; }
    // LAND-52 (AUD-387): data-action cells run as a 1-row RouterJob;
    // sandbox copies and HTTP API cells keep the per-row path below.
    if (!sandbox && col.actionKey !== "http_api") { await runRoutedSingleCell(col, row, collect); return; }
    stopRef.current = false;
    setRunningCol(col.id);
    for (let p = 0; p <= 90; p += 30) {
      setRunningCell({ col: col.id, row: row.id, progress: p });
      await new Promise((r) => setTimeout(r, 60));
    }
    const res = await fetch(`/api/tables/${table.id}/run`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ columnId: col.id, rowId: row.id, sandbox }),
    });
    const j = await res.json().catch(() => ({}));
    setRunningCell(null);
    setRunningCol(null);
    if (res.status === 402) {
      push("Out of credits - stopped safely", "Only completed rows were charged; your balance never goes negative. Top up credits from the wallet in the left sidebar or the Usage page, then run again.");
      refreshBalance();
      return;
    }
    if (!res.ok) { push("Run failed", j.error || ""); return; }
    setRows((rs) => rs.map((r) => r.id === row.id ? { ...r, data: { ...r.data, [`col_${col.id}`]: j.result } } : r));
    // AUD-276 result line: a row run collects its cells and records
    // ONE line at the end; a lone cell records its own line.
    if (collect) collect.push({ result: j.result, charged: j.charged ?? 0 });
    else recordRun(col.label, [j.result], j.charged ?? 0, sandbox);
    refreshBalance();
    push(
      `Ran 1 cell in “${col.label}”`,
      sandbox
        ? "SANDBOX - no credits charged, cache not used."
        : `Charged ${fmtCredits(j.charged ?? 0)} ${creditWord(j.charged ?? 0)}${j.result?.cached ? " · from CACHE" : ""}.`,
    );
    router.refresh();
  }

  // AUD-266 SP-09b: run every action cell in ONE row that still needs a
  // run, behind a single confirm dialog with one total (same per-cell
  // prices, cache preview and ledger as a single-cell run). One pending
  // cell reuses the single-cell dialog; zero pending cells is a toast.
  async function requestRunRow(row: RowData) {
    if (runningCol) return;
    const pendingCols = columns.filter((col) => cellNeedsRun(row, col.id));
    if (pendingCols.length === 0) {
      push("Row already complete", "Every action cell in this row already has a result - nothing left to run.");
      return;
    }
    if (pendingCols.length === 1) { await requestRunCell(pendingCols[0], row); return; }
    const items: Array<{ col: ColDef; est: number; cached: number }> = [];
    for (const col of pendingCols) {
      const def = ACTIONS[col.actionKey as ActionKey];
      let est = sandbox ? 0 : def.credits;
      let cached = 0;
      if (!sandbox) {
        const p = await previewCache(col, [row]);
        if (p) { est = p.est; cached = p.cached; }
      }
      items.push({ col, est, cached });
    }
    const totalEst = items.reduce((s, i) => s + i.est, 0);
    const totalCached = items.reduce((s, i) => s + i.cached, 0);
    setRunConfirm({ col: items[0].col, pending: items.length, reruns: 0, est: totalEst, cached: totalCached, total: items.length, scope: "1 row", rowRun: { row, items } });
  }

  async function runRowCells(row: RowData, cols: ColDef[]) {
    // Runs the row's pending cells one by one through the per-cell route
    // (same price, cache and ledger per cell); runSingleCell toasts per
    // cell, and the balance refreshes at the end. AUD-276: the cells
    // collect into ONE result line for the whole row run.
    const collected: Array<{ result?: { status?: string }; charged: number }> = [];
    for (const col of cols) {
      if (stopRef.current) break;
      await runSingleCell(col, row, collected);
    }
    recordRun("Row run", collected.map((c) => c.result), collected.reduce((s, c) => s + c.charged, 0), sandbox);
    refreshBalance();
  }

  // SP-01: both Rename entry points (table-name menu + Table settings)
  // open the in-app rename dialog with the current name prefilled; the
  // old window.prompt() was silently dismissed in embedded contexts
  // and read as a dead control.
  function requestRenameTable() {
    setMenuState(null);
    setRenameDraft(table.name);
    setTableDialog({ kind: "rename-table" });
  }

  async function renameTable() {
    const name = renameDraft.trim();
    if (!name || name === table.name) { setTableDialog(null); return; }
    if (!beginTableDialogAction()) return;
    try {
      const res = await fetch(`/api/tables/${table.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) { const j = await res.json().catch(() => ({})); push("Could not rename the table", j.error || ""); return; }
      setTablesList((ts) => ts.map((t) => (t.id === table.id ? { ...t, name } : t)));
      setTableDialog(null);
      push("Table renamed", name);
      router.refresh();
    } catch {
      push("Could not rename the table", "");
    } finally {
      endTableDialogAction();
    }
  }

  async function toggleTableFavorite() {
    setMenuState(null);
    const current = tablesList.find((t) => t.id === table.id);
    const next = !(current?.favorite ?? false);
    await fetch(`/api/tables/${table.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ favorite: next }),
    });
    setTablesList((ts) => ts.map((t) => (t.id === table.id ? { ...t, favorite: next } : t)));
    push(next ? "Added to Favorites" : "Removed from Favorites", table.name);
  }

  // SP-01: Delete table opens the strongest confirm (type the table
  // name, the Delete-account pattern); this performer runs only from
  // that dialog, after the typed name matches.
  function requestDeleteTable() {
    setMenuState(null);
    setDeleteTableName("");
    setTableDialog({ kind: "delete-table" });
  }

  async function deleteTable() {
    if (!beginTableDialogAction()) return;
    try {
      const res = await fetch(`/api/tables/${table.id}`, { method: "DELETE" });
      if (!res.ok) { const j = await res.json().catch(() => ({})); push("Could not delete the table", j.error || ""); return; }
      setTableDialog(null);
      push("Table deleted", table.name);
      router.push("/app");
      router.refresh();
    } catch {
      push("Could not delete the table", "");
    } finally {
      endTableDialogAction();
    }
  }

  async function addTable() {
    const res = await fetch("/api/tables", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Untitled table", sourceType: "import" }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.ok && j.table?.id) router.push(`/app/tables/${j.table.id}`);
    else push("Create table failed", j.error || "");
  }

  // Base columns derived from row data (hidden "_" keys, e.g. the sandbox
  // origin marker, are never columns). Once the user arranges columns,
  // colState.base is the explicit list and wins over derivation.
  // AUD-315: a base column is a plain scalar (store-shared.ts: "base
  // fields are plain strings"). A key whose value is an object in any
  // row — e.g. the store's internal `results` object staged into a row
  // before this fix — is never a column, derived or explicit: its cells
  // would render "[object Object]". The row data itself is untouched.
  const objectValuedKeys = useMemo(() => {
    const s = new Set<string>();
    rows.forEach((r) => Object.keys(r.data).forEach((k) => {
      if (!k.startsWith("col_") && !k.startsWith("_") && r.data[k] !== null && typeof r.data[k] === "object") s.add(k);
    }));
    return s;
  }, [rows]);
  const dataBaseKeys = useMemo(() => {
    const keys = new Set<string>();
    rows.forEach((r) => Object.keys(r.data).forEach((k) => { if (!k.startsWith("col_") && !k.startsWith("_") && !objectValuedKeys.has(k)) keys.add(k); }));
    const known = BASE_ORDER.filter((k) => keys.has(k));
    const extra = [...keys].filter((k) => !BASE_ORDER.includes(k));
    return [...known, ...extra];
  }, [rows, objectValuedKeys]);
  const baseKeys = useMemo(
    () => (colState.base ? colState.base.map((b) => b.key).filter((k) => !objectValuedKeys.has(k)) : dataBaseKeys),
    [colState.base, dataBaseKeys, objectValuedKeys],
  );
  const labelForBase = (k: string): string =>
    colState.base?.find((b) => b.key === k)?.label ?? BASE_LABELS[k] ?? k;

  // Unified column list (base + action) in the user's arranged order,
  // pinned columns first. Every header action works on this list.
  type UniCol = { id: string; kind: "base" | "action"; baseKey?: string; col?: ColDef; label: string };
  const uniCols = useMemo<UniCol[]>(() => {
    const all: UniCol[] = [
      ...baseKeys.map((k): UniCol => ({ id: k, kind: "base", baseKey: k, label: labelForBase(k) })),
      ...columns.map((c): UniCol => ({ id: `col:${c.id}`, kind: "action", col: c, label: c.label })),
    ];
    const byId = new Map(all.map((c) => [c.id, c]));
    const ordered: UniCol[] = [];
    for (const id of colState.order) {
      const c = byId.get(id);
      if (c) { ordered.push(c); byId.delete(id); }
    }
    ordered.push(...byId.values());
    return [
      ...ordered.filter((c) => colState.pinned.includes(c.id)),
      ...ordered.filter((c) => !colState.pinned.includes(c.id)),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseKeys, columns, colState.order, colState.pinned, colState.base]);
  const visibleCols = useMemo(
    () => uniCols.filter((c) => !colState.hidden.includes(c.id)),
    [uniCols, colState.hidden],
  );

  // SP-22(b): the toolbar sort menu offers only the sorts this table can
  // actually do — "Company A–Z" only when a Company column exists,
  // "Name A–Z" only when a Name column exists. The label comes from the
  // column itself, so a renamed column stays truthful. (Clay sorts
  // per-column via the column menu — that mechanism difference is noted,
  // not rebuilt; this menu just stops promising sorts the table has not got.)
  const sortOptions = useMemo(() => {
    const out: Array<{ key: string; label: string }> = [];
    const companyCol = uniCols.find((c) => c.baseKey === "company");
    if (companyCol) out.push({ key: "company", label: `${companyCol.label} A–Z` });
    const personCol = uniCols.find((c) => c.baseKey === "person");
    if (personCol) out.push({ key: "person", label: `${personCol.label} A–Z` });
    return out;
  }, [uniCols]);

  function colCellText(r: RowData, c: UniCol): string {
    if (c.kind === "base") {
      const v = r.data[c.baseKey!];
      return v === undefined || v === null ? "" : yearText(v);
    }
    const res = r.data[`col_${c.col!.id}`];
    if (!res) return "";
    return yearText(res.value ?? res.status ?? "");
  }

  async function saveColState(next: ColumnState) {
    setColState(next);
    const res = await fetch(`/api/tables/${table.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ columnState: next }),
    });
    if (!res.ok) push("Could not save the column layout", "");
  }

  // Materialise the current arrangement into an explicit state so an
  // operation can edit it (used by every column-menu action).
  function explicitState(): ColumnState {
    return {
      base: colState.base ?? dataBaseKeys.map((k) => ({ key: k, label: BASE_LABELS[k] ?? k })),
      order: uniCols.map((c) => c.id),
      hidden: [...colState.hidden],
      pinned: [...colState.pinned],
    };
  }

  const totalCells = rows.length * Math.max(columns.length, 1);
  const doneCells = useMemo(() => {
    let n = 0;
    rows.forEach((r) => columns.forEach((c) => { if (r.data[`col_${c.id}`]) n++; }));
    return n;
  }, [rows, columns]);
  const pct = columns.length === 0 ? 0 : Math.round((doneCells / totalCells) * 100);
  // LAND-26 (external audit, P0): per-column status for the Clay-style
  // status row under the headers — computed from the table's real rows.
  // "Filled" uses the same counting as the footer's completion % above:
  // a base cell counts when it holds a value; an action cell counts when
  // it holds any stored result (a "not found" result is a completed run,
  // exactly as the footer counts it).
  const colStatuses = useMemo(() => {
    const total = rows.length;
    const map = new Map<string, { filled: number; total: number; pct: number; state: "full" | "partial" | "none" }>();
    for (const c of uniCols) {
      let filled = 0;
      if (c.kind === "action") {
        const key = `col_${c.col!.id}`;
        for (const r of rows) if (r.data[key]) filled++;
      } else {
        const key = c.baseKey!;
        for (const r of rows) {
          const v = r.data[key];
          if (v !== undefined && v !== null && v !== "") filled++;
        }
      }
      map.set(c.id, {
        filled,
        total,
        pct: total === 0 ? 0 : Math.round((filled / total) * 100),
        state: total > 0 && filled === total ? "full" : filled === 0 ? "none" : "partial",
      });
    }
    return map;
  }, [rows, uniCols]);
  // SP-13: the table holds a simulated result when any action cell was
  // produced by the Demo adapter (no supplier called). The legend under
  // the toolbar explains SAMPLE only then — live tables stay clean.
  const hasDemoResult = useMemo(
    () => columns.some((c) => rows.some((r) => (r.data[`col_${c.id}`] as any)?.demo)),
    [rows, columns],
  );
  // SW-09 (AUD-266): the Tools entry point carries the starting per-row
  // price of the columns inside it, on the control itself — the cheapest
  // PAID column action (Write with AI is free and says so in the panel).
  const toolsMinPaid = Math.min(
    ...COLUMN_ACTIONS.map((k) => ACTIONS[k]).filter((a) => a.sellable && a.credits > 0).map((a) => a.credits),
  );
  // SW-17 (AUD-266): a companies table has company rows and no people —
  // Sculptor must not suggest people-only actions on it, nor suggest
  // Enrich company for firmographics the table already carries as base
  // columns (size + industry). People actions stay on people tables.
  const isCompanyTable = baseKeys.includes("company") && !baseKeys.includes("person");
  const PEOPLE_ONLY_ACTIONS: ActionKey[] = ["find_email", "enrich_person"];
  const sculptorSuggestions = COLUMN_ACTIONS
    .filter((k) => !columns.some((c) => c.actionKey === k))
    .filter((k) => !(isCompanyTable && PEOPLE_ONLY_ACTIONS.includes(k)))
    .filter((k) => !(isCompanyTable && k === "enrich_company" && baseKeys.includes("size") && baseKeys.includes("industry")));

  // ---- Column-header menu actions (AUD-064): every item does its real
  // action on the table and persists it. ----
  function startRenameCol(c: UniCol) {
    setColMenuId(null);
    setRenamingColId(c.id);
    setRenameText(c.label);
  }

  async function commitRenameCol(c: UniCol) {
    const label = renameText.trim();
    setRenamingColId(null);
    if (!label || label === c.label) return;
    await applyRename(c, label);
  }

  async function applyRename(c: UniCol, label: string) {
    if (c.kind === "action") {
      const res = await fetch(`/api/tables/${table.id}/columns`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ columnId: c.col!.id, label }),
      });
      if (!res.ok) { push("Rename failed", ""); return; }
      setColumns((cs) => cs.map((x) => (x.id === c.col!.id ? { ...x, label } : x)));
    } else {
      const st = explicitState();
      st.base = st.base!.map((b) => (b.key === c.baseKey ? { ...b, label } : b));
      await saveColState(st);
    }
    push("Column renamed", label);
  }

  async function insertColumn(c: UniCol, side: "left" | "right") {
    setColMenuId(null);
    const key = `custom_${Date.now().toString(36)}`;
    const st = explicitState();
    st.base = [...st.base!, { key, label: "New column" }];
    const at = st.order.indexOf(c.id) + (side === "right" ? 1 : 0);
    st.order.splice(Math.max(0, at), 0, key);
    await saveColState(st);
    setRenamingColId(key);
    setRenameText("New column");
  }

  async function duplicateColumn(c: UniCol) {
    setColMenuId(null);
    const st = explicitState();
    const at = st.order.indexOf(c.id);
    if (c.kind === "action") {
      const res = await fetch(`/api/tables/${table.id}/columns`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ duplicateColumnId: c.col!.id }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.column) { push("Duplicate failed", j.error || ""); return; }
      setColumns((cs) => [...cs, { id: j.column.id, actionKey: j.column.actionKey, label: j.column.label }]);
      st.order.splice(at + 1, 0, `col:${j.column.id}`);
      await saveColState(st);
      // Results were copied server-side; reload so the copy shows them.
      router.refresh();
    } else {
      const newKey = `custom_${Date.now().toString(36)}`;
      const res = await fetch(`/api/tables/${table.id}/columns`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ duplicateBaseKey: c.baseKey, newKey }),
      });
      if (!res.ok) { push("Duplicate failed", ""); return; }
      st.base = [...st.base!, { key: newKey, label: `${c.label} copy` }];
      st.order.splice(at + 1, 0, newKey);
      await saveColState(st);
      setRows((rs) => rs.map((r) => (r.data[c.baseKey!] !== undefined ? { ...r, data: { ...r.data, [newKey]: r.data[c.baseKey!] } } : r)));
    }
    push("Column duplicated", c.label);
  }

  // LAND-44: Clay's "Save as function" (column menu, after Duplicate).
  // Only action columns carry a runnable configuration in our model,
  // so the item exists for them only. The dialog names the function
  // (prefilled with the column's label); the POST copies the column's
  // action + config server-side. Saving is free.
  function requestSaveAsFunction(c: UniCol) {
    setColMenuId(null);
    setSaveFnName(c.label);
    setTableDialog({ kind: "save-function", col: c });
  }

  async function saveAsFunction() {
    if (!tableDialog || tableDialog.kind !== "save-function") return;
    if (!beginTableDialogAction()) return;
    const c = tableDialog.col;
    try {
      const res = await fetch("/api/functions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId: table.id, columnId: c.col!.id, name: saveFnName.trim() || c.label }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.function) { push("Save as function failed", j.error || ""); return; }
      setSavedFunctions((fs) => [...fs.filter((f) => f.id !== j.function.id), j.function as SavedFn]);
      setTableDialog(null);
      push("Saved as function", `“${j.function.name}” — add it to any table from Tools → Functions.`);
    } catch {
      push("Save as function failed", "");
    } finally {
      endTableDialogAction();
    }
  }

  // LAND-49 (AUD-372): the Report action — Clay's "Leave Feedback"
  // slot in the cell menu, with our decided consequence: the result is
  // credited back exactly once and the report feeds the internal
  // vendor quality record (POST /api/tables/[id]/report). The dialog
  // states the credit figure up front, computed by the same helper
  // the server refunds with (lib/report-shared.ts).
  function requestReportResult(row: RowData, col: ColDef) {
    setReportReason("wrong_person");
    setReportNote("");
    setTableDialog({ kind: "report-result", row, col });
  }

  async function submitReport() {
    if (!tableDialog || tableDialog.kind !== "report-result") return;
    if (!beginTableDialogAction()) return;
    const { row, col } = tableDialog;
    try {
      const res = await fetch(`/api/tables/${table.id}/report`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ columnId: col.id, rowId: row.id, reason: reportReason, note: reportNote.trim() || undefined }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { push("Report failed", j.error || ""); return; }
      if (j.result) {
        setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, data: { ...r.data, [`col_${col.id}`]: j.result } } : r)));
      }
      if (typeof j.balance === "number") {
        window.dispatchEvent(new CustomEvent(BALANCE_UPDATED_EVENT, { detail: { balance: j.balance } }));
      }
      setTableDialog(null);
      if (j.alreadyReported) push("Already reported", "This result was already reported — it is credited back only once.");
      else if (j.refunded > 0) push("Result reported", `${fmtCredits(j.refunded)} ${creditWord(j.refunded)} credited back to your balance.`);
      else push("Result reported", "Thanks — this goes into our quality checks.");
    } catch {
      push("Report failed", "");
    } finally {
      endTableDialogAction();
    }
  }

  // SP-01: the column menu opens the in-app confirm dialog; this
  // performer runs only after the user confirms there. The busy guard
  // makes a double-click on Confirm fire one DELETE.
  function requestDeleteColumn(c: UniCol) {
    setColMenuId(null);
    setTableDialog({ kind: "delete-column", col: c });
  }

  async function deleteColumn(c: UniCol) {
    if (!beginTableDialogAction()) return;
    try {
      const res = await fetch(`/api/tables/${table.id}/columns`, {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(c.kind === "action" ? { columnId: c.col!.id } : { baseKey: c.baseKey }),
      });
      if (!res.ok) { const j = await res.json().catch(() => ({})); push("Could not delete the column", j.error || ""); return; }
      const st = explicitState();
      st.order = st.order.filter((x) => x !== c.id);
      st.hidden = st.hidden.filter((x) => x !== c.id);
      st.pinned = st.pinned.filter((x) => x !== c.id);
      if (c.kind === "action") {
        setColumns((cs) => cs.filter((x) => x.id !== c.col!.id));
        setRows((rs) => rs.map((r) => { const d = { ...r.data }; delete d[`col_${c.col!.id}`]; return { ...r, data: d }; }));
      } else {
        st.base = st.base!.filter((b) => b.key !== c.baseKey);
        setRows((rs) => rs.map((r) => { const d = { ...r.data }; delete d[c.baseKey!]; return { ...r, data: d }; }));
      }
      await saveColState(st);
      setTableDialog(null);
      push("Column deleted", c.label);
    } catch {
      push("Could not delete the column", "");
    } finally {
      endTableDialogAction();
    }
  }

  async function togglePinColumn(c: UniCol) {
    setColMenuId(null);
    const st = explicitState();
    // LAND-26: explicitState() snapshots the VISUAL order, in which a
    // pinned column already sits at the front. Saving that on unpin
    // baked the pinned position into the arrangement, so "Unpin" never
    // restored the column's place. Keep the persisted arrangement
    // instead — it is the order the pin was applied to; ids it does not
    // know yet (a column added since) keep their visual place at the end.
    const persisted = colState.order.filter((id) => st.order.includes(id));
    st.order = [...persisted, ...st.order.filter((id) => !persisted.includes(id))];
    st.pinned = st.pinned.includes(c.id) ? st.pinned.filter((x) => x !== c.id) : [...st.pinned, c.id];
    await saveColState(st);
  }

  async function hideColumn(c: UniCol) {
    setColMenuId(null);
    const st = explicitState();
    if (!st.hidden.includes(c.id)) st.hidden = [...st.hidden, c.id];
    await saveColState(st);
  }

  async function showColumn(id: string) {
    const st = explicitState();
    st.hidden = st.hidden.filter((x) => x !== id);
    await saveColState(st);
  }

  function sortByColumn(c: UniCol, dir: 1 | -1) {
    setColMenuId(null);
    setSortSpec({ key: c.kind === "base" ? c.baseKey! : `col:${c.col!.id}`, dir });
  }

  function filterByColumn(c: UniCol) {
    setColMenuId(null);
    // Pre-select the column in the filter builder and open the panel so
    // the user can type the value (AUD-155).
    setFilterColId(c.id);
    setFilterOp("contains");
    setFilterValue("");
    setFilterOpen(true);
  }

  // AUD-155: add the builder's draft as one more AND condition. A
  // value-taking operator with an empty value adds nothing.
  function addRowFilter() {
    const colId = filterColId || uniCols[0]?.id;
    if (!colId) return;
    if ((filterOp === "contains" || filterOp === "equals" || filterOp === "starts") && !filterValue.trim()) return;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setRowFilters((fs) => [...fs, { id, colId, op: filterOp, value: filterValue }]);
    setFilterValue("");
  }

  // Toolbar view of the rows (search / filter / sort) - `rows` itself stays
  // untouched so runs and selections always see the full table.
  const displayRows = useMemo(() => {
    let out = [...rows];
    if (rowQuery) {
      const q = rowQuery.toLowerCase();
      out = out.filter((r) => baseKeys.some((k) => String(r.data[k] ?? "").toLowerCase().includes(q)));
    }
    if (statusFilter !== "all") {
      out = out.filter((r) => {
        const has = columns.some((c) => r.data[`col_${c.id}`]);
        return statusFilter === "with" ? has : !has;
      });
    }
    if (rowFilters.length) {
      for (const f of rowFilters) {
        const c = uniCols.find((x) => x.id === f.colId);
        if (!c) continue;
        const q = f.value.toLowerCase();
        out = out.filter((r) => {
          const text = colCellText(r, c).toLowerCase();
          if (f.op === "empty") return text === "";
          if (f.op === "not_empty") return text !== "";
          if (f.op === "equals") return text === q;
          if (f.op === "starts") return text.startsWith(q);
          return text.includes(q);
        });
      }
    }
    if (sortSpec) {
      const c = uniCols.find((x) => x.id === sortSpec.key || (x.kind === "action" && `col:${x.col!.id}` === sortSpec.key) || x.baseKey === sortSpec.key);
      if (c) {
        out.sort((a, b) => sortSpec.dir * colCellText(a, c).localeCompare(colCellText(b, c), undefined, { numeric: true }));
      }
    }
    return out;
  }, [rows, rowQuery, statusFilter, sortSpec, baseKeys, columns, rowFilters, uniCols]);

  // AUD-154 (D2): the run scope is the rows the user actually means.
  // A selection wins (run only the ticked rows); otherwise the run covers
  // exactly the rows currently visible after search / filter / sort - never
  // the whole table when the user narrowed it down.
  const runScopeRows = useMemo(
    () => (selected.size > 0 ? rows.filter((r) => selected.has(r.id)) : displayRows),
    [rows, selected, displayRows],
  );
  const runScopeLabel =
    selected.size > 0
      ? `${selected.size} selected ${selected.size === 1 ? "row" : "rows"}`
      : displayRows.length < rows.length
        ? `${displayRows.length} visible ${displayRows.length === 1 ? "row" : "rows"} (search / filter applied)`
        : `all ${rows.length} rows`;

  // Tools panel lists, filtered by the panel search box.
  const matchesQuery = (k: ActionKey) => {
    if (!toolsQuery) return true;
    const a = ACTIONS[k];
    const q = toolsQuery.toLowerCase();
    return a.label.toLowerCase().includes(q) || a.typeLine.toLowerCase().includes(q) || a.description.toLowerCase().includes(q);
  };
  const suggestedActions = COLUMN_ACTIONS.filter(matchesQuery);
  const favoriteActions = COLUMN_ACTIONS.filter((k) => favorites.includes(k) && matchesQuery(k));
  const createdActions = COLUMN_ACTIONS.filter((k) => columns.some((c) => c.actionKey === k) && matchesQuery(k));

  async function addColumn(actionKey: ActionKey, opts?: { keepToolsOpen?: boolean }) {
    const def = ACTIONS[actionKey];
    if (!def.sellable) { push(def.label, "This action is not available yet."); return; }
    const res = await fetch(`/api/tables/${table.id}/columns`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actionKey }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { push("Add column failed", j.error || ""); return; }
    const newCol: ColDef = { id: j.column.id, actionKey, label: def.label, config: j.column.config ?? "{}" };
    setColumns((c) => [...c, newCol]);
    // AUD-271: a Write with AI column is set up once, before it can
    // run — open its brief straight away (Claygent's in-flow builder).
    if (actionKey === "ai_write") setAiConfigCol(newCol);
    // LAND-45: same for an HTTP API column — open its endpoint setup
    // straight away; without a URL it cannot run.
    if (actionKey === "http_api") setHttpConfigCol(newCol);
    // AUD-250: close the Tools panel after a successful add. It used to
    // stay open and cover the new column's ▶ run button — the toast tells
    // the user to press ▶, but the panel sits on top of it, and a click
    // meant for the table could land on a panel item and add a DUPLICATE
    // column (probe7). Sculptor suggestion cards pass keepToolsOpen: they
    // open the panel deliberately after adding.
    if (!opts?.keepToolsOpen) setToolsOpen(false);
    // LAND-32: on an Automatic table the new column's cells already
    // ran on the server — the toast says so instead of pointing at ▶.
    if (j.autoRun && j.autoRun.ran > 0) {
      push(
        `Added column “${def.label}”`,
        `Auto-run: ${j.autoRun.ran} ${j.autoRun.ran === 1 ? "cell" : "cells"} ran — ${j.autoRun.charged > 0 ? `charged ${fmtCredits(j.autoRun.charged)} ${creditWord(j.autoRun.charged)}` : "free"}${j.autoRun.stopped === "insufficient_credits" ? " · stopped early: out of credits" : ""}.`,
      );
      refreshBalance();
      void refreshRows();
      router.refresh();
      return;
    }
    push(`Added column “${def.label}”`, def.credits === 0 ? "Free. Press ▶ at the top of the column to run it." : `${fmtCredits(def.credits)} ${creditWord(def.credits)}/row. Press ▶ at the top of the column to run it.`);
  }

  // LAND-44: apply a saved function to this table. Goes through the
  // same columns route as a manual add ({ functionId }), so the new
  // column is an ordinary column — same Auto-run behaviour, same
  // prices when it runs. Unlike a fresh Write with AI add, the config
  // modal does not open: the setup comes with the function.
  async function applyFunction(fn: SavedFn) {
    const def = ACTIONS[fn.actionKey as ActionKey];
    if (!def) { push("Add column failed", "This function points at an action that no longer exists."); return; }
    if (!def.sellable) { push(def.label, "This action is not available yet."); return; }
    const res = await fetch(`/api/tables/${table.id}/columns`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ functionId: fn.id }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.column) { push("Add column failed", j.error || ""); return; }
    const newCol: ColDef = { id: j.column.id, actionKey: j.column.actionKey, label: j.column.label, config: j.column.config ?? "{}" };
    setColumns((cs) => [...cs, newCol]);
    setToolsOpen(false);
    if (j.autoRun && j.autoRun.ran > 0) {
      push(
        `Added column “${newCol.label}”`,
        `Auto-run: ${j.autoRun.ran} ${j.autoRun.ran === 1 ? "cell" : "cells"} ran — ${j.autoRun.charged > 0 ? `charged ${fmtCredits(j.autoRun.charged)} ${creditWord(j.autoRun.charged)}` : "free"}${j.autoRun.stopped === "insufficient_credits" ? " · stopped early: out of credits" : ""}.`,
      );
      refreshBalance();
      void refreshRows();
      router.refresh();
      return;
    }
    push(`Added column “${newCol.label}”`, def.credits === 0 ? "Free. Press ▶ at the top of the column to run it." : `${fmtCredits(def.credits)} ${creditWord(def.credits)}/row. Press ▶ at the top of the column to run it.`);
  }

  async function removeFunction(fn: SavedFn) {
    const res = await fetch("/api/functions", {
      method: "DELETE", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: fn.id }),
    });
    if (!res.ok) { const j = await res.json().catch(() => ({})); push("Could not remove the function", j.error || ""); return; }
    setSavedFunctions((fs) => fs.filter((f) => f.id !== fn.id));
    push("Function removed", fn.name);
  }

  // AUD-146: a cell whose last run came back "not_found" is NOT a finished
  // result - its input may have changed since (e.g. an email was found
  // after a verify ran too early), so it counts as still needing a run and
  // can be re-run. A stored result with any other status is final.
  function cellNeedsRun(r: RowData, colId: string) {
    const v = r.data[`col_${colId}`];
    // AUD-271: a failed Write with AI cell can be re-run too (the
    // failure charged 0 — e.g. the AI leg was not configured yet).
    return !v || v.status === "not_found" || v.status === "failed";
  }

  // Cost preview first (F11): per-row price + estimated total for the rows
  // that still need running, shown before anything is charged. AUD-154:
  // the counts cover the RUN SCOPE only (selected rows, else visible rows).
  // AUD-255: the estimate prices cached rows at the cached price (from the
  // preview endpoint, same keys as the run route) instead of full price.
  async function requestRun(col: ColDef) {
    if (runningCol) return;
    if (setupGate(col)) return;
    const pendingRows = runScopeRows.filter((r) => cellNeedsRun(r, col.id));
    const pending = pendingRows.length;
    if (pending === 0) {
      push("Column already complete", "Every row in scope already has a result - nothing left to run.");
      return;
    }
    const def = ACTIONS[col.actionKey as ActionKey];
    const reruns = runScopeRows.filter((r) => r.data[`col_${col.id}`]?.status === "not_found").length;
    let est = sandbox ? 0 : pending * def.credits;
    let cached = 0;
    if (!sandbox) {
      const p = await previewCache(col, pendingRows);
      if (p) { est = p.est; cached = p.cached; }
    }
    setRunConfirm({ col, pending, reruns, est, cached, total: runScopeRows.length, scope: runScopeLabel });
  }

  // LAND-38: Clay's Run column submenu — "choose number of rows to
  // run" (external audit Step 7). The run covers the FIRST N rows of
  // the current view (top-down, as the user sees them); inside that
  // window the normal rule applies — only cells that still need a run
  // (empty / not found / failed) are run and quoted, via the same
  // AUD-255 preview as a full run, so the quote is the charge.
  async function requestRunFirst(col: ColDef, n: number) {
    if (runningCol) return;
    if (setupGate(col)) return;
    const firstRows = displayRows.slice(0, Math.max(1, Math.min(n, displayRows.length)));
    const pendingRows = firstRows.filter((r) => cellNeedsRun(r, col.id));
    if (pendingRows.length === 0) {
      push("Nothing to run in the first rows", `Every one of the first ${firstRows.length} rows already has a result. To re-run them anyway, use “Force run all rows” in the same menu.`);
      return;
    }
    const def = ACTIONS[col.actionKey as ActionKey];
    const reruns = pendingRows.filter((r) => r.data[`col_${col.id}`]?.status === "not_found").length;
    let est = sandbox ? 0 : pendingRows.length * def.credits;
    let cached = 0;
    if (!sandbox) {
      const p = await previewCache(col, pendingRows);
      if (p) { est = p.est; cached = p.cached; }
    }
    setRunConfirm({ col, pending: pendingRows.length, reruns, est, cached, total: firstRows.length, scope: `First ${firstRows.length} rows`, mode: "first", rowIds: pendingRows.map((r) => r.id), firstN: firstRows.length });
  }

  // LAND-38: Clay's "Force run all N rows" (external audit Step 7).
  // EVERY row in the current scope runs — filled cells included — and
  // each runs FRESH (the engine bypasses the saved-result cache), so
  // the honest quote is scope × the full per-row price with no cached
  // split. The dialog states the Keep-existing-results override
  // plainly before anything is charged; the override is this run only.
  async function requestForceRun(col: ColDef) {
    if (runningCol) return;
    if (setupGate(col)) return;
    const scopeRows = [...runScopeRows];
    if (scopeRows.length === 0) {
      push("Nothing to run", "There are no rows in the current scope.");
      return;
    }
    const def = ACTIONS[col.actionKey as ActionKey];
    const est = sandbox ? 0 : scopeRows.length * def.credits;
    setRunConfirm({ col, pending: scopeRows.length, reruns: 0, est, cached: 0, total: scopeRows.length, scope: runScopeLabel, mode: "force", rowIds: scopeRows.map((r) => r.id) });
  }

  // LAND-38: the submenu's estimate line for the rows-to-run count
  // currently typed — pending count within the first N view rows and
  // the AUD-255 quoted maximum for exactly those rows.
  async function refreshRunSubEst(col: ColDef, n: number) {
    const firstRows = displayRows.slice(0, Math.max(1, Math.min(n, displayRows.length)));
    const pendingRows = firstRows.filter((r) => cellNeedsRun(r, col.id));
    // Nothing pending: no preview call (the endpoint refuses an empty
    // row list, and the line can only read "nothing to run").
    if (pendingRows.length === 0) { setRunSubEst({ pending: 0, est: 0 }); return; }
    if (sandbox) { setRunSubEst({ pending: pendingRows.length, est: 0 }); return; }
    const def = ACTIONS[col.actionKey as ActionKey];
    if (def.credits === 0) { setRunSubEst({ pending: pendingRows.length, est: 0 }); return; }
    const p = await previewCache(col, pendingRows);
    setRunSubEst(p ? { pending: pendingRows.length, est: p.est } : { pending: pendingRows.length, est: pendingRows.length * def.credits });
  }

  // AUD-271: Write with AI runs as ONE background RouterJob (the
  // platform writes platform-side and results land in the column when
  // the job completes) — create it, then poll until it is done and
  // refresh the table. The completion toast states the job's real
  // found count and its exact charged total.
  async function runAiColumn(col: ColDef, onlyRowIds?: string[]) {
    if (runningCol) return;
    const scope = onlyRowIds
      ? rows.filter((r) => onlyRowIds.includes(r.id))
      : runScopeRows.filter((r) => cellNeedsRun(r, col.id));
    if (scope.length === 0) {
      push("Column already complete", "Every row in scope already has a result - nothing left to run.");
      return;
    }
    setRunningCol(col.id);
    setAiJob({ colId: col.id, found: 0, total: scope.length });
    try {
      const res = await fetch("/api/router-jobs", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId: table.id, columnId: col.id, rowIds: scope.map((r) => r.id), sample: sandbox }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.status === 402) {
        push("Out of credits - stopped safely", "Only completed rows were charged; your balance never goes negative. Top up credits from the wallet in the left sidebar or the Usage page, then run again.");
        return;
      }
      if (!res.ok || !j.jobId) { push("Run failed", j.error || ""); return; }
      const jobId = j.jobId as string;
      // Poll the job until it finishes (writing a full column takes a
      // few seconds; cap the wait so a stuck job never traps the UI).
      // W-01: as the written count moves, pull the fresh rows into the
      // grid so cells fill in live; one last pull at the end covers
      // the skipped / fallback / failed cells, which never move the
      // found count but must still render.
      let job: any = null;
      let seenFound = -1;
      for (let i = 0; i < 160; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        const g = await fetch(`/api/router-jobs?tableId=${table.id}`).then((x) => x.json()).catch(() => ({}));
        job = (g.jobs ?? []).find((x: any) => x.id === jobId) ?? null;
        if (job) {
          setAiJob({ colId: col.id, found: job.foundRows ?? 0, total: job.totalRows ?? scope.length });
          if ((job.foundRows ?? 0) !== seenFound) {
            seenFound = job.foundRows ?? 0;
            void refreshRows();
          }
        }
        if (job && (job.status === "done" || job.status === "failed")) break;
      }
      await refreshRows();
      refreshBalance();
      if (!job) {
        push("Still writing", "The run is taking longer than expected — refresh the table in a moment to see the results.");
      } else if (job.status === "failed") {
        push("Run failed", job.error || "");
      } else if (job.error) {
        push("Nothing was written", job.error);
      } else {
        push(
          `Completed column “${col.label}”`,
          sandbox
            ? `${job.foundRows}/${job.totalRows} rows written · SANDBOX - no credits charged.`
            : (job.charged ?? 0) > 0
              ? `${job.foundRows}/${job.totalRows} rows written · charged ${fmtCredits(job.charged ?? 0)} ${creditWord(job.charged ?? 0)}. Rows missing a required field were skipped for free.`
              : `${job.foundRows}/${job.totalRows} rows written · Free — no credits charged.`,
        );
        // AUD-276: the in-table result line. The normal runColumn path
        // records it; this ai_write path never did, so a completed
        // Write run left no line under the toolbar. The counts are the
        // job's own aggregates (foundRows / totalRows / charged) — the
        // same numbers the toast above states.
        recordRun(
          col.label,
          Array.from({ length: job.totalRows ?? scope.length }, (_, i) => ({ status: i < (job.foundRows ?? 0) ? "found" : "not_found" })),
          job.charged ?? 0,
          sandbox,
        );
      }
    } finally {
      setAiJob(null);
      setRunningCol(null);
      router.refresh();
    }
  }

  // LAND-52 (AUD-387): data actions run as ONE background RouterJob —
  // the worker executes the real vendor chain and the results land in
  // the table as the job completes. Same polling shape as runAiColumn:
  // progress rides the aiJob state (cells show running + %), rows
  // refresh as completions land, and the completion state is read
  // back from the job itself (its rows + charged total), never from
  // the pre-run estimate. Returns null when creation failed (the
  // toast has already been shown).
  async function runRoutedJob(col: ColDef, rowIds: string[], force?: boolean): Promise<{
    job: any;
    rows: Array<{ rowKey: string; status: string; result: any; customerCharge: number }>;
    timedOut: boolean;
  } | null> {
    setRunningCol(col.id);
    setAiJob({ colId: col.id, found: 0, total: rowIds.length });
    try {
      const res = await fetch("/api/router-jobs", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId: table.id, columnId: col.id, rowIds, sample: false, ...(force ? { force: true } : {}) }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.status === 402) {
        push("Out of credits - stopped safely", "Only completed rows were charged; your balance never goes negative. Top up credits from the wallet in the left sidebar or the Usage page, then run again.");
        return null;
      }
      if (!res.ok || !j.jobId) { push("Run failed", j.error || ""); return null; }
      const jobId = j.jobId as string;
      let job: any = null;
      let seenCompleted = -1;
      let timedOut = true;
      for (let i = 0; i < 160; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        const g = await fetch(`/api/router-jobs?tableId=${table.id}`).then((x) => x.json()).catch(() => ({}));
        job = (g.jobs ?? []).find((x: any) => x.id === jobId) ?? null;
        if (job) {
          const completed = job.completed ?? job.foundRows ?? 0;
          setAiJob({ colId: col.id, found: completed, total: job.totalRows ?? rowIds.length });
          if (completed !== seenCompleted) {
            seenCompleted = completed;
            void refreshRows();
          }
          if (job.status === "done" || job.status === "failed" || job.status === "waiting_external") { timedOut = false; break; }
        }
      }
      await refreshRows();
      refreshBalance();
      let detailRows: Array<{ rowKey: string; status: string; result: any; customerCharge: number }> = [];
      if (job) {
        const d = await fetch(`/api/router-jobs?jobId=${jobId}`).then((x) => x.json()).catch(() => ({}));
        if (d.job) job = { ...d.job };
        detailRows = Array.isArray(d.rows) ? d.rows : [];
      }
      return { job, rows: detailRows, timedOut };
    } finally {
      setAiJob(null);
      setRunningCol(null);
      router.refresh();
    }
  }

  // LAND-52: a data-action column run — one job for the scope rows.
  async function runRoutedColumn(col: ColDef, opts?: { rowIds?: string[]; force?: boolean }) {
    const scopeAll = opts?.rowIds ? displayRows.filter((r) => opts.rowIds!.includes(r.id)) : [...runScopeRows];
    const scopeRows = opts?.force ? scopeAll : scopeAll.filter((r) => cellNeedsRun(r, col.id));
    if (scopeRows.length === 0) {
      push("Column already complete", "Every row in scope already has a result - nothing left to run.");
      return;
    }
    const out = await runRoutedJob(col, scopeRows.map((r) => r.id), opts?.force);
    if (!out) return;
    const { job, rows, timedOut } = out;
    if (timedOut || !job) {
      push("Still running", "The run is taking longer than expected — the results land in the table when it completes. Refresh the table in a moment to see them.");
      return;
    }
    if (job.status === "failed") { push("Run failed", job.error || ""); return; }
    if (job.status === "waiting_external") {
      push("Waiting on an external source", "No connected supplier could answer these rows yet — the run completes when one can. Nothing was charged for the unfinished rows.");
      return;
    }
    const results = rows.map((r) => r.result);
    const foundN = results.filter((r) => r && (r.status === "found" || r.status === "verified" || r.status === "done")).length;
    const invalidN = results.filter((r) => r && r.status === "invalid").length;
    const cachedN = rows.filter((r) => r.status === "cached").length;
    recordRun(col.label, results, job.charged ?? 0, false);
    push(
      `Completed column “${col.label}”`,
      `${foundN}/${rows.length} rows found${invalidN ? ` · ${invalidN} invalid` : ""} · charged ${fmtCredits(job.charged ?? 0)} ${creditWord(job.charged ?? 0)}${cachedN ? ` · ${cachedN} rows from CACHE` : ""}.`,
    );
  }

  // LAND-52: a data-action single-cell run — a 1-row job.
  async function runRoutedSingleCell(col: ColDef, row: RowData, collect?: Array<{ result?: { status?: string }; charged: number }>) {
    const out = await runRoutedJob(col, [row.id]);
    if (!out) { if (collect) collect.push({ charged: 0 }); return; }
    const { job, rows, timedOut } = out;
    if (timedOut || !job) {
      push("Still running", "The run is taking longer than expected — the result lands in the cell when it completes. Refresh the table in a moment to see it.");
      if (collect) collect.push({ charged: 0 });
      return;
    }
    if (job.status === "failed") {
      push("Run failed", job.error || "");
      if (collect) collect.push({ charged: 0 });
      return;
    }
    const detail = rows.find((r) => r.rowKey === row.id);
    const result = detail?.result ?? { status: "not_found" };
    const charged = detail?.customerCharge ?? 0;
    setRows((rs) => rs.map((r) => r.id === row.id ? { ...r, data: { ...r.data, [`col_${col.id}`]: result } } : r));
    if (collect) collect.push({ result, charged });
    else recordRun(col.label, [result], charged, false);
    push(
      `Ran 1 cell in “${col.label}”`,
      `Charged ${fmtCredits(charged)} ${creditWord(charged)}${result?.cached ? " · from CACHE" : ""}.`,
    );
    router.refresh();
  }

  async function runColumn(col: ColDef, opts?: { rowIds?: string[]; force?: boolean }) {
    if (runningCol) return;
    // AUD-271: Write with AI columns run through the background job path.
    // LAND-38: a first-N / force run hands its exact row list through.
    if (col.actionKey === "ai_write") { await runAiColumn(col, opts?.rowIds); return; }
    // LAND-52 (AUD-387): data actions run as one RouterJob. Sandbox
    // copies and HTTP API columns keep the per-row path below
    // (samples stay free and instant; the API column is the user's
    // own endpoint, platform-side by design).
    if (!sandbox && col.actionKey !== "http_api") { await runRoutedColumn(col, opts); return; }
    stopRef.current = false;
    setRunningCol(col.id);
    // AUD-154: run only the scope the dialog previewed - never the whole table.
    // LAND-38: first-N / force runs carry the dialog's explicit row list
    // (kept in view order); a normal run keeps the AUD-154 scope.
    const scopeRows = opts?.rowIds ? displayRows.filter((r) => opts.rowIds!.includes(r.id)) : [...runScopeRows];
    let charged = 0, cachedCount = 0, done = 0;
    const ranResults: Array<{ status?: string } | undefined> = [];
    for (const row of scopeRows) {
      if (stopRef.current) break;
      // LAND-38: ONE skip rule for the quote and the execution —
      // cellNeedsRun (no result / not_found / failed; AUD-146's
      // not_found re-run included). The old inline rule skipped
      // "failed" cells the quote had counted as pending, so the quoted
      // rows and the run rows could differ. A force run skips nothing.
      if (!opts?.force && !cellNeedsRun(row, col.id)) { done++; continue; }
      // Progressive per-cell progress (Clay shows % in the cell while running)
      for (let p = 0; p <= 90; p += 30) {
        setRunningCell({ col: col.id, row: row.id, progress: p });
        await new Promise((r) => setTimeout(r, 60));
      }
      const res = await fetch(`/api/tables/${table.id}/run`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ columnId: col.id, rowId: row.id, sandbox, ...(opts?.force ? { force: true } : {}) }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.status === 402) {
        push("Out of credits - stopped safely", "Only completed rows were charged; your balance never goes negative. Top up credits from the wallet in the left sidebar or the Usage page, then run again.");
        break;
      }
      if (!res.ok) { push("Run failed", j.error || ""); break; }
      charged += j.charged ?? 0;
      ranResults.push(j.result);
      if (j.result?.cached) cachedCount++;
      done++;
      setRows((rs) => rs.map((r) => r.id === row.id ? { ...r, data: { ...r.data, [`col_${col.id}`]: j.result } } : r));
    }
    setRunningCell(null);
    setRunningCol(null);
    recordRun(col.label, ranResults, charged, sandbox);
    refreshBalance();
    push(
      `Completed column “${col.label}”`,
      sandbox
        ? `${done}/${scopeRows.length} rows · SANDBOX - no credits charged, cache not used.`
        : `${done}/${scopeRows.length} rows · charged ${fmtCredits(charged)} ${creditWord(charged)}${cachedCount ? ` · ${cachedCount} rows from CACHE` : ""}.`,
    );
    router.refresh();
  }

  async function openHistory() {
    // AUD-332: open FIRST, load second. The old shape awaited two
    // sequential fetches before setHistoryOpen, so on the live site the
    // panel took seconds to appear and the button read as dead (the
    // alignment button sweep filed it as a dead control). The panel now
    // opens on the click; jobs + activity load in parallel into it.
    setHistoryOpen(true);
    setHistoryLoading(true);
    const jobsP = fetch(`/api/jobs?tableId=${table.id}`).then((r) => r.json()).catch(() => ({}));
    const actP = fetch(`/api/tables/${table.id}/activity`).then((r) => r.json()).catch(() => ({}));
    const [j, a] = await Promise.all([jobsP, actP]);
    setHistory(j.jobs ?? []);
    setActivity(a.events ?? []);
    setHistoryLoading(false);
  }

  function toggleRow(id: string) {
    setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  // SP-14: in-flight guard — the Place button must die while the order POST
  // is out, or a double-click places the same order twice before the first
  // response closes the dialog. Cancel/backdrop/Escape are locked too while
  // placing, so the dialog cannot be dismissed mid-flight.
  const [placingUpgrade, setPlacingUpgrade] = useState(false);
  const [upgradeType, setUpgradeType] = useState<"call" | "meeting" | null>(null);
  // Shared menu behaviour: outside click / Escape closes whichever of the
  // dropdown menus, the row menu or the filter/search bar is open - they
  // are mutually exclusive, so exactly one group is active at a time.
  const activeMenuGroup = menu ?? (cellMenu !== null ? "cellmenu" : colMenuId !== null ? "colmenu" : colVisOpen ? "colvis" : rowMenuId !== null ? "row" : filterOpen || searchOpen ? "toolbar" : null);
  usePopoverDismiss(activeMenuGroup !== null, closeMenus, activeMenuGroup);
  // Escape closes the topmost panel/modal first, one per press.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (tableDialog) { if (!tableDialogBusy) setTableDialog(null); }
      else if (turnOffAutoRun) setTurnOffAutoRun(false);
      else if (runConfirm) setRunConfirm(null);
      else if (cellDetail) setCellDetail(null);
      else if (aiConfigCol) setAiConfigCol(null);
      else if (httpConfigCol) setHttpConfigCol(null);
      else if (upgradeType && !placingUpgrade) setUpgradeType(null);
      else if (sandboxWelcome) setSandboxWelcome(false);
      else if (reviewOpen) setReviewOpen(false);
      else if (toolsOpen) setToolsOpen(false);
      else if (sculptorOpen) setSculptorOpen(false);
      else if (historyOpen) setHistoryOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [tableDialog, tableDialogBusy, turnOffAutoRun, runConfirm, cellDetail, aiConfigCol, httpConfigCol, upgradeType, placingUpgrade, toolsOpen, sculptorOpen, historyOpen, sandboxWelcome, reviewOpen]);
  const [rejections, setRejections] = useState<Array<{ person: string; reason: string }>>([]);
  // Hub-input Slice 3: the booking dialog is the registry confirm /
  // gap-fill screen (brief §4.3). It re-reads the Hub on every open
  // via /api/upgrades/prepare and re-runs the match whenever an edit
  // is committed, so the fields it asks for always belong to the
  // vendor the order would route to now. Edits live in bkDraft until
  // Place — closing the dialog writes nothing (brief §4.4).
  const [bkFields, setBkFields] = useState<Record<string, StandardFieldState> | null>(null);
  const [bkRequired, setBkRequired] = useState<string[]>([]);
  const [bkUnroutable, setBkUnroutable] = useState<string | null>(null);
  const [bkReturning, setBkReturning] = useState(false);
  const [bkDraft, setBkDraft] = useState<Record<string, unknown>>({});
  const [bkLoading, setBkLoading] = useState(false);
  const bkSeq = useRef(0);

  async function prepareUpgrade(type: "call" | "meeting", draft: Record<string, unknown>) {
    const seq = ++bkSeq.current;
    setBkLoading(true);
    try {
      const res = await fetch("/api/upgrades/prepare", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, fieldValues: draft }),
      });
      const j = await res.json().catch(() => ({}));
      if (seq !== bkSeq.current) return; // a newer prepare superseded this one
      if (!res.ok) { setBkUnroutable(j.error || "Something went wrong preparing this booking."); return; }
      setBkFields((j.fields ?? {}) as Record<string, StandardFieldState>);
      setBkRequired(Array.isArray(j.required) ? j.required : []);
      setBkUnroutable(j.unroutable ? String(j.message ?? "No booking partner can take this booking yet.") : null);
      setBkReturning(!!j.returning);
    } catch {
      if (seq === bkSeq.current) setBkUnroutable("Something went wrong preparing this booking.");
    } finally {
      if (seq === bkSeq.current) setBkLoading(false);
    }
  }

  function openUpgrade(type: "call" | "meeting") {
    setRejections([]);
    setBkFields(null);
    setBkRequired([]);
    setBkUnroutable(null);
    setBkReturning(false);
    setBkDraft({});
    setUpgradeType(type);
    void prepareUpgrade(type, {});
  }

  // An editor committed a value: record it in the draft and re-run
  // the match — an edit to a targeting field can change the routed
  // vendor and therefore the question set (brief §4.1 step 3).
  function commitBkField(key: string, value: unknown) {
    if (!upgradeType) return;
    const next = { ...bkDraft, [key]: value };
    setBkDraft(next);
    void prepareUpgrade(upgradeType, next);
  }

  // The fields as the server will see them: saved states with the
  // dialog's committed edits merged over them.
  const bkEffective = useMemo(() => {
    if (!bkFields) return null;
    const out: Record<string, StandardFieldState> = {};
    for (const f of STANDARD_FIELDS) {
      const s = stateFor(bkFields, f);
      out[f.key] = Object.prototype.hasOwnProperty.call(bkDraft, f.key) ? { ...s, value: bkDraft[f.key] } : s;
    }
    return out;
  }, [bkFields, bkDraft]);
  const bkMissingNow = useMemo(() => {
    if (!bkEffective) return [];
    return bkRequired.filter((k) => {
      const f = STANDARD_FIELDS_BY_KEY[k];
      return f ? isStandardFieldEmpty(f, bkEffective[k]?.value) : false;
    });
  }, [bkEffective, bkRequired]);

  async function submitUpgrade() {
    if (!upgradeType || placingUpgrade) return;
    setPlacingUpgrade(true);
    try {
    const def = UPGRADES[upgradeType];
    const res = await fetch("/api/upgrades", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tableId: table.id, rowIds: [...selected], type: upgradeType, fieldValues: bkDraft }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.status === 402) { push("Out of credits", `Need ${fmtCredits(def.credits * selected.size)} ${creditWord(def.credits * selected.size)} for ${selected.size} ${selected.size === 1 ? "person" : "people"}.`); return; }
    if (res.status === 422 && j.code === "missing_fields") {
      // The server's count is the truth (SP-06): refresh the groups
      // from it and keep the dialog open on the gap-fill.
      push("A few details are still needed", j.error || "");
      void prepareUpgrade(upgradeType, bkDraft);
      return;
    }
    if (res.status === 422 && j.code === "no_vendor") {
      setBkUnroutable(j.error || "No booking partner can take this booking yet.");
      return;
    }
    if (!res.ok && !j.orders) {
      setRejections(j.rejected ?? []);
      push("Upgrade order failed", j.error || "");
      return;
    }
    const made = j.orders?.length ?? 0;
    const savedLabels = (Array.isArray(j.savedBack) ? j.savedBack : [])
      .map((k: string) => STANDARD_FIELDS_BY_KEY[k]?.label ?? k);
    push(
      `Placed ${def.label} × ${made}`,
      // AUD-183: per-product charge timing, matching the Terms — a booked
      // call is charged when booked (invitation sent and accepted); a held
      // meeting only when held and qualified. Never collapse the two.
      `${def.key === "call" ? "Nothing charged - credits are deducted when the call is booked (invitation sent and accepted)." : "Nothing charged - credits are deducted only when the meeting is held and qualifies."}${savedLabels.length > 0 ? ` ${savedLabels.join(", ")} saved to your Knowledge Hub.` : ""}${(j.rejected?.length ?? 0) > 0 ? ` ${j.rejected.length} contacts could not be added - see the reasons in the order.` : ""}`,
    );
    setRejections(j.rejected ?? []);
    if (made > 0) { setSelected(new Set()); setUpgradeType(null); router.refresh(); }
    } finally {
      setPlacingUpgrade(false);
    }
  }

  function sculptorSend() {
    const q = sculptorQuery.trim();
    if (!q) return;
    setSculptorQuery("");
    const ql = q.toLowerCase();
    if (sculptorMode === "analyze") {
      // Real numbers computed from this table's rows - nothing generated.
      const key = baseKeys.includes("industry") ? "industry" : baseKeys[0];
      const counts = new Map<string, number>();
      if (key) for (const r of rows) {
        const v = String(r.data[key] ?? "").trim();
        if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
      }
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
      const text = key && top.length > 0
        ? `${rows.length} rows · ${pct}% of enrichment cells filled. ${labelForBase(key)}: ${top.map(([v, n]) => `${v} (${n})`).join(", ")}.`
        : `${rows.length} rows · ${pct}% of enrichment cells filled. Add rows or columns to analyse more.`;
      setSculptorChat((c) => [...c, { role: "user", text: q }, { role: "sculptor", text }]);
      return;
    }
    const words = ql.split(/[^a-z0-9]+/).filter((w) => w.length > 2);
    const matches = COLUMN_ACTIONS.filter((k) => !columns.some((c) => c.actionKey === k)).filter((k) => {
      const a = ACTIONS[k];
      const hay = `${a.label} ${a.typeLine} ${a.description}`.toLowerCase();
      return words.some((w) => hay.includes(w));
    });
    setSculptorChat((c) => [
      ...c,
      { role: "user", text: q },
      matches.length > 0
        ? { role: "sculptor" as const, text: `These column actions match “${q}” - add one to run it on this table:`, actions: matches }
        : { role: "sculptor" as const, text: "No column action matches that yet. Sculptor here can add the enrichment columns listed below - try “email”, “verify”, “company” or “person”." },
    ]);
  }

  function exportCsv(verifiedOnly: boolean) {
    const header = visibleCols.map((c) => c.label);
    const lines = [header.join(",")];
    for (const r of rows) {
      if (verifiedOnly) {
        const ok = columns.some((c) => r.data[`col_${c.id}`]?.status === "verified");
        if (!ok) continue;
      }
      const cells = visibleCols.map((c) => colCellText(r, c));
      lines.push(cells.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","));
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${table.name.replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    push("CSV exported", verifiedOnly ? "Only rows with a verified email are included." : `${rows.length} rows.`);
  }

  return (
    <div className="tv">
      {/* Breadcrumb - reference table view: Home / workbook ▾ / table ▾.
          AUD-291(b): the row wraps at narrow widths — the header buttons
          (Sandbox Mode / Ask AI / Tools) used to overflow past the 420px
          viewport inside an overflow-x-clip shell, unreachable by scroll. */}
      <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
        <Link href="/app" className="hover:underline">Home</Link> <span>/</span>
        <span className="relative" data-popover="wb">
          <button onClick={() => toggleMenu("wb")} className="rounded-md px-1.5 py-0.5 hover:bg-cream-dark">
            Workbook ▾
          </button>
          {wbOpen && (
            <span className="absolute left-0 top-7 z-50 block w-64 rounded-3xl bg-white p-2 shadow-2xl ring-1 ring-line">
              <span className="block px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-ink-soft">Tables in this workbook</span>
              {tablesList.length === 0 && <span className="block px-3 py-2 text-sm">No tables</span>}
              {tablesList.map((t) => (
                <Link key={t.id} href={`/app/tables/${t.id}`} onClick={() => setMenuState(null)}
                  className={`block rounded-md px-3 py-2 text-sm hover:bg-cream ${t.id === table.id ? "font-semibold" : ""}`}>
                  {t.name}{t.id === table.id ? " · current" : ""}
                </Link>
              ))}
            </span>
          )}
        </span> <span>/</span>
        <span className="relative" data-popover="name">
          <button onClick={() => toggleMenu("name")} className="rounded-md px-1.5 py-0.5 font-semibold text-ink hover:bg-cream-dark">
            {table.name} ▾
          </button>
          {nameMenuOpen && (
            <span className="absolute left-0 top-7 z-50 block w-48 rounded-3xl bg-white p-1.5 shadow-2xl ring-1 ring-line">
              {table.findKind && (
                <Link href={`/app/find/${table.findKind}?table=${table.id}`} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-cream">Find setup</Link>
              )}
              {storeKind === "company" && (
                <Link href={`/app/find/people?fromTable=${table.id}`} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-cream">Find people</Link>
              )}
              <button onClick={requestRenameTable} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-cream">Rename table</button>
              <button onClick={toggleTableFavorite} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-cream">Toggle favorite</button>
              {storeNoun && (
                <button onClick={() => { setMenuState(null); void openStoreSave(selected.size > 0 ? "selected" : "all"); }} disabled={storeSaveBusy} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-cream disabled:opacity-50">
                  Save to {storeNoun}{selected.size > 0 ? ` · ${selected.size} selected` : ""}
                </button>
              )}
              <button onClick={requestDeleteTable} className="block w-full rounded-md px-3 py-2 text-left text-sm text-[#b3261e] hover:bg-cream">Delete table</button>
            </span>
          )}
        </span>
        {table.sourceType === "demo" && <span className="tag-beta" title="Sample data — the rows in this table are examples, and results marked SAMPLE are simulated, not real lookups.">Sample data</span>}
        {isSandboxCopy && <span className="tag-beta">SANDBOX</span>}
        <span className="ml-auto flex min-w-0 flex-wrap justify-end gap-2">
          {isSandboxCopy ? (
            <>
              <button onClick={openReview} className="rounded-md border border-line bg-white px-2.5 py-1 text-xs font-medium hover:bg-[#f7f7f5]">Review changes</button>
              <button onClick={publishSandbox} disabled={sandboxBusy} className="rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-white hover:bg-accent-dark disabled:opacity-50">Publish</button>
              <button onClick={exitSandbox} disabled={sandboxBusy} className="rounded-md border border-line bg-white px-2.5 py-1 text-xs font-medium hover:bg-[#f7f7f5]">Exit Sandbox</button>
            </>
          ) : (
            <button
              onClick={requestSandbox}
              title="Work on a sandbox copy of this table - the full table is not touched until you publish"
              className="rounded-md border border-line bg-white px-2.5 py-1 text-xs font-medium hover:bg-[#f7f7f5]"
            >
              Sandbox Mode
            </button>
          )}
          {!isSandboxCopy && (
            table.hubspotConnected ? (
              <>
                <button
                  onClick={syncToHubSpot}
                  disabled={hsSyncBusy}
                  title={table.hubspot?.listName ? `Imported from the HubSpot list “${table.hubspot.listName}” — sync its results back. Syncing is free.` : "Push this table's rows to your HubSpot contacts — matches update, new rows are created. Syncing is free."}
                  className="rounded-md bg-[#e8590c] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#d9480f] disabled:opacity-50"
                >
                  {hsSyncBusy ? "Syncing…" : `Sync to HubSpot · ${rows.length} ${rows.length === 1 ? "row" : "rows"} · Free`}
                </button>
                {hsLastSync && (
                  <span className="hidden self-center text-xs text-ink-soft md:inline">
                    Last synced {new Date(hsLastSync.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · {hsLastSync.updated} updated{hsLastSync.created ? ` · ${hsLastSync.created} created` : ""}
                  </span>
                )}
              </>
            ) : (
              <Link
                href="/app/settings/connections?connect=hubspot"
                title="Connect HubSpot — then this table's rows can sync to your contacts. Syncing is free."
                className="flex items-center gap-1.5 rounded-md border border-line bg-white px-2.5 py-1 text-xs font-medium text-ink hover:bg-[#f7f7f5]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logos/hubspot.svg" alt="" className="h-3.5 w-3.5" />
                Connect HubSpot
              </Link>
            )
          )}
          <button onClick={() => setSculptorOpen(true)} title="Ask AI — add columns to this table or ask about its rows" className="rounded-md border border-line bg-white px-2.5 py-1 text-xs font-medium hover:bg-[#f7f7f5]">Ask AI</button>
          <button
            onClick={() => { setToolsOpen(true); if (columns.length === 0) setToolsTab("Enrich"); }}
            title={`Add columns to this table — paid columns run from ${pricePerRowText(toolsMinPaid)}; Write with AI is free`}
            className="rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-white hover:bg-accent-dark"
          >
            {columns.length === 0 ? `Add a column · from ${fmtCredits(toolsMinPaid)} credits/row` : `Tools · from ${fmtCredits(toolsMinPaid)} credits/row`}
          </button>
        </span>
      </div>

      {/* Toolbar - Clay shot 02 */}
      <div className="relative mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="relative" data-popover="runmode">
          <button
            onClick={() => toggleMenu("runmode")}
            title={runMode === "automatic" ? "Run mode — Auto-run is on: new rows run automatically" : "Run mode — columns run only when you press ▶"}
            className="rounded-md border border-line bg-white px-2.5 py-1 hover:bg-[#f7f7f5]"
          >↻ {runMode === "automatic" ? "Automatic" : "Manual"} ▾</button>
          {menu === "runmode" && (
            <span className={`absolute left-0 top-9 z-50 block w-80 ${MENU_PANEL}`}>
              {/* LAND-32: Clay's Auto-run popover, verbatim from the
                  live traces (people save walk Step 7): two toggles.
                  Auto-run unchecked → Clay's "Turn off auto-run?"
                  dialog; checked → applies at once. */}
              <label className="flex cursor-pointer items-start gap-2.5 rounded-md px-3 py-2 hover:bg-cream">
                <input
                  type="checkbox"
                  checked={runMode === "automatic"}
                  disabled={isSandboxCopy || runModeBusy}
                  onChange={(e) => {
                    if (e.target.checked) {
                      void saveRunSettings({ runMode: "automatic" }).then((ok) => {
                        if (ok) push("Auto-run on", "New rows will run automatically — charged at the usual per-row prices.");
                      });
                    } else {
                      setMenuState(null);
                      setTurnOffAutoRun(true);
                    }
                  }}
                  className="mt-0.5 shrink-0"
                />
                <span className="text-sm font-medium">
                  Auto-run
                  <span className="block text-xs font-normal text-ink-soft">Automatically run cells in this table when their dependencies change or when new records are added.</span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-md px-3 py-2 hover:bg-cream">
                <input
                  type="checkbox"
                  checked={keepExisting}
                  disabled={isSandboxCopy || runModeBusy}
                  onChange={(e) => { void saveRunSettings({ keepExistingResults: e.target.checked }); }}
                  className="mt-0.5 shrink-0"
                />
                <span className="text-sm font-medium">
                  Keep existing results
                  <span className="block text-xs font-normal text-ink-soft">Only errored, empty, or new cells will run.</span>
                </span>
              </label>
              {isSandboxCopy && (
                <span className="block px-3 py-2 text-xs text-ink-soft">Sandbox copies don&apos;t run automatically — runs here are free tests.</span>
              )}
            </span>
          )}
        </span>
        {(selected.size > 0 || displayRows.length < rows.length) && (
          <span title="Pressing ▶ on a column runs only these rows" className="rounded-md border border-line bg-white px-2.5 py-1 text-xs text-ink-soft">▶ runs: {runScopeLabel}</span>
        )}
        {/* LAND-33 (AUD-333): the view pill is a real menu — switch
            between the table's saved views (active marked), create a
            view from the current grid state, delete a non-default
            view. It was a static span before: present like Clay's,
            but it opened nothing. */}
        <span className="relative" data-popover="views">
          <button
            onClick={() => { if (viewsOpen) setCreatingView(false); toggleMenu("views"); }}
            title="Switch view"
            className="rounded-md border border-line bg-white px-2.5 py-1 hover:bg-[#f7f7f5]"
          >
            {savedViews.list.find((v) => v.id === savedViews.active)?.name ?? "Default view"} ⌄
          </button>
          {viewsOpen && (
            <span className={`absolute left-0 top-9 z-50 block w-60 ${MENU_PANEL}`}>
              <span className="block px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-soft">Views</span>
              {savedViews.list.map((v) => (
                <span key={v.id} className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-[13px] hover:bg-cream">
                  <button onClick={() => switchView(v.id)} className={`min-w-0 flex-1 truncate text-left ${v.id === savedViews.active ? "font-semibold" : ""}`}>
                    {v.name}{v.id === savedViews.active ? " ✓" : ""}
                  </button>
                  {v.id !== "default" && (
                    <button onClick={() => deleteView(v.id)} title={`Delete ${v.name}`} className="shrink-0 px-1 text-xs text-ink-soft hover:text-ink">✕</button>
                  )}
                </span>
              ))}
              <span className="mt-1 block border-t border-line pt-1">
                {creatingView ? (
                  <span className="flex items-center gap-1.5 px-2.5 py-1">
                    <input
                      autoFocus
                      value={viewNameDraft}
                      onChange={(e) => setViewNameDraft(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") createView(); }}
                      placeholder="View name…"
                      aria-label="New view name"
                      className="min-w-0 flex-1 rounded-md border border-line bg-white px-2 py-1 text-[13px] outline-none"
                    />
                    <button onClick={createView} className="shrink-0 rounded-md bg-ink px-2 py-1 text-xs font-medium text-white">Save</button>
                  </span>
                ) : (
                  <button onClick={() => setCreatingView(true)} className={MENU_ITEM}>+ Create view</button>
                )}
              </span>
            </span>
          )}
        </span>
        <span className="relative" data-popover="colvis">
          <button
            onClick={() => { setMenuState(null); setRowMenuId(null); setColMenuId(null); setFilterOpen(false); setSearchOpen(false); setColVisOpen((v) => !v); }}
            title="Show or hide columns"
            className="rounded-md border border-line bg-white px-2.5 py-1 hover:bg-[#f7f7f5]"
          >
            {visibleCols.length}/{uniCols.length} columns
          </button>
          {colVisOpen && (
            <span className={`absolute left-0 top-9 z-50 block max-h-80 w-60 overflow-y-auto ${MENU_PANEL}`}>
              <span className="block px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-soft">Columns</span>
              {uniCols.map((c) => {
                const hidden = colState.hidden.includes(c.id);
                return (
                  <span key={c.id} className="flex items-center gap-2 rounded-lg px-2.5 py-1 text-[13px] hover:bg-cream">
                    <span className={`min-w-0 flex-1 truncate ${hidden ? "text-ink-soft" : ""}`}>{c.label}{colState.pinned.includes(c.id) ? " · pinned" : ""}</span>
                    <button onClick={() => (hidden ? showColumn(c.id) : hideColumn(c))} className="shrink-0 text-xs font-medium text-accent">
                      {hidden ? "Show" : "Hide"}
                    </button>
                  </span>
                );
              })}
            </span>
          )}
        </span>
        <span className="rounded-md border border-line bg-white px-2.5 py-1">{displayRows.length}/{rows.length} rows</span>
        <span className="ml-auto flex gap-1.5">
          <button data-popover="toolbar" onClick={() => toggleBar("filter")} title="Filter rows"
            className={`flex h-8 w-8 items-center justify-center rounded-md border border-line ${filterOpen || statusFilter !== "all" || rowFilters.length > 0 ? "bg-ink text-white" : "bg-white"}`}>⧩</button>
          <span className="relative" data-popover="sort">
            <button onClick={() => toggleMenu("sort")} title="Sort rows"
              className={`flex h-8 w-8 items-center justify-center rounded-md border border-line ${sortOpen || sortSpec !== null ? "bg-ink text-white" : "bg-white"}`}>⇅</button>
            {sortOpen && (
              <span className={`absolute right-0 top-10 z-50 block w-48 ${MENU_PANEL}`}>
                <button onClick={() => { setSortSpec(null); setMenuState(null); }}
                  className={`${MENU_ITEM} ${sortSpec === null ? "font-semibold" : ""}`}>
                  Default order{sortSpec === null ? " ✓" : ""}
                </button>
                {sortOptions.map(({ key, label }) => (
                  <button key={key} onClick={() => { setSortSpec({ key, dir: 1 }); setMenuState(null); }}
                    className={`${MENU_ITEM} ${sortSpec?.key === key && sortSpec.dir === 1 ? "font-semibold" : ""}`}>
                    {label}{sortSpec?.key === key && sortSpec.dir === 1 ? " ✓" : ""}
                  </button>
                ))}
              </span>
            )}
          </span>
          <button data-popover="toolbar" onClick={() => toggleBar("search")} title="Search rows"
            className={`flex h-8 w-8 items-center justify-center rounded-md border border-line ${searchOpen ? "bg-ink text-white" : "bg-white"}`}>🔍</button>
        </span>
      </div>
      {(filterOpen || searchOpen) && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm" data-popover="toolbar">
          {searchOpen && (
            <input autoFocus value={rowQuery} onChange={(e) => setRowQuery(e.target.value)} placeholder="Search rows…"
              className="w-56 rounded-md border border-line bg-white px-2.5 py-1.5 text-sm outline-none" />
          )}
          {filterOpen && (
            <>
              <span className="text-xs font-bold uppercase tracking-wider text-ink-soft">Filter</span>
              {([["all", "All rows"], ["with", "With results"], ["without", "Without results"]] as const).map(([k, label]) => (
                <button key={k} onClick={() => setStatusFilter(k)}
                  className={`rounded-md border border-line px-2.5 py-1 text-xs font-medium ${statusFilter === k ? "bg-ink text-white" : "bg-white"}`}>
                  {label}
                </button>
              ))}
              {/* AUD-155 filter builder: column + operator + value, one
                  condition per click; conditions AND together and filter
                  the visible rows immediately. */}
              <span className="flex flex-wrap items-center gap-1.5">
                <select
                  value={filterColId || uniCols[0]?.id || ""}
                  onChange={(e) => setFilterColId(e.target.value)}
                  aria-label="Filter column"
                  className="rounded-md border border-line bg-white px-2 py-1.5 text-sm outline-none"
                >
                  {uniCols.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
                <select
                  value={filterOp}
                  onChange={(e) => setFilterOp(e.target.value as RowFilterOp)}
                  aria-label="Filter operator"
                  className="rounded-md border border-line bg-white px-2 py-1.5 text-sm outline-none"
                >
                  <option value="contains">contains</option>
                  <option value="equals">equals</option>
                  <option value="starts">starts with</option>
                  <option value="empty">is empty</option>
                  <option value="not_empty">is not empty</option>
                </select>
                {filterOp !== "empty" && filterOp !== "not_empty" && (
                  <input
                    value={filterValue}
                    onChange={(e) => setFilterValue(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") addRowFilter(); }}
                    placeholder="Filter value…"
                    aria-label="Filter value"
                    className="w-44 rounded-md border border-line bg-white px-2.5 py-1.5 text-sm outline-none"
                  />
                )}
                <button
                  onClick={addRowFilter}
                  disabled={uniCols.length === 0}
                  className="rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                >
                  Add filter
                </button>
              </span>
              {rowFilters.map((f) => {
                const c = uniCols.find((x) => x.id === f.colId);
                if (!c) return null;
                const opLabel = f.op === "contains" ? "contains" : f.op === "equals" ? "equals" : f.op === "starts" ? "starts with" : f.op === "empty" ? "is empty" : "is not empty";
                return (
                  <span key={f.id} className="flex items-center gap-1.5 rounded-md border border-line bg-cream px-2 py-1 text-xs">
                    <span><b>{c.label}</b> {opLabel}{f.op !== "empty" && f.op !== "not_empty" ? ` “${f.value}”` : ""}</span>
                    <button onClick={() => setRowFilters((fs) => fs.filter((x) => x.id !== f.id))} aria-label={`Remove filter on ${c.label}`} className="font-bold text-ink-soft">✕</button>
                  </span>
                );
              })}
            </>
          )}
          {(rowQuery || statusFilter !== "all" || rowFilters.length > 0) && (
            <button onClick={() => { setRowQuery(""); setStatusFilter("all"); setRowFilters([]); }} className="text-xs font-medium text-accent">Clear</button>
          )}
          <span className="ml-auto text-xs text-ink-soft">{displayRows.length} of {rows.length} rows shown</span>
        </div>
      )}


      {/* AUD-276: the last completed run on this table, in its real
          numbers — found / not found counted from the results the run
          returned, charged summed from its actual charges. Replaced
          by the next completed run; never a link, never a detour. */}
      {/* SP-13: the SAMPLE legend — the only place on the page that
          says what SAMPLE means. Shown only while the table holds a
          simulated result; it names the simulation plainly so a
          "Sample" pill or an "Invalid" that never happened is never
          read as a real outcome. */}
      {hasDemoResult && (
        <div className="mt-3 rounded-lg border border-[#d9a514] bg-[#fdf3d7] px-3 py-2 text-xs text-ink">
          <span className="font-semibold">Sample results:</span> results marked SAMPLE are simulated examples, not real lookups — no supplier was called and no address was checked. Connect a supplier account in Admin → Vendors for live results.
        </div>
      )}
      {lastRun && (
        <div className="mt-3 flex flex-wrap items-center gap-x-2 rounded-lg border border-line bg-[#f9f8f6] px-3 py-2 text-xs text-ink-soft">
          <span className="font-semibold text-ink">Last run{lastRun.sandbox ? " (sandbox)" : ""} — {lastRun.label}:</span>
          <span>found {lastRun.found} of {lastRun.total}{lastRun.invalid > 0 ? ` · invalid ${lastRun.invalid}` : ""} · not found {lastRun.total - lastRun.found - lastRun.invalid} · charged {fmtCredits(lastRun.charged)} {creditWord(lastRun.charged)}</span>
        </div>
      )}

      {/* Selection / upgrade bar */}
      {selected.size > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-ink px-3 py-2.5 text-white">
          <span className="text-sm font-semibold">{selected.size} {selected.size === 1 ? "person" : "people"} selected</span>
          <span className="text-xs text-white/70">Turn the selected people into a booked call or a held meeting - charged in credits:</span>
          <button onClick={() => openUpgrade("call")} className="rounded-md bg-white px-3 py-1.5 text-sm font-medium text-ink">
            Book discovery call - {fmtCredits(UPGRADES.call.credits)} credits/person
          </button>
          <button onClick={() => openUpgrade("meeting")} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white">
            Book held meeting - {fmtCredits(UPGRADES.meeting.credits)} credits/person
          </button>
          {storeNoun && (
            <button onClick={() => void openStoreSave("selected")} disabled={storeSaveBusy} className="rounded-md bg-white px-3 py-1.5 text-sm font-medium text-ink disabled:opacity-50">
              Save to {storeNoun}
            </button>
          )}
          <button onClick={() => setSelected(new Set())} className="text-sm text-white/70 underline">Clear selection</button>
        </div>
      )}

      {/* Grid (or the workbook Overview tab). LAND-30: the Overview is
          Clay's flow canvas — sources feeding tables across the whole
          workspace, with the settings panel for the selected table.
          The four stat tiles are gone; their numbers live on in the
          panel (Source / Rows / Enrichment columns / % filled). */}
      {bottomTab === "overview" ? (
        <FlowCanvas currentTableId={table.id} onBackToTable={() => setBottomTab("table")} />
      ) : (
      <div className="mt-3 overflow-x-auto border-y border-line bg-white">
        <table className="w-full min-w-[900px] text-[13px]">
          <thead>
            <tr className="border-b border-line text-left">
              <th className="w-10 px-3 py-2 text-xs text-ink-soft">%</th>
              <th className="w-10 px-2 py-2"></th>
              {visibleCols.map((c) => (
                <th key={c.id} className={`relative px-3 py-2 ${colMenuId === c.id ? "bg-[#efede8]" : ""}`}>
                  {renamingColId === c.id ? (
                    <input
                      autoFocus
                      onFocus={(e) => e.target.select()}
                      value={renameText}
                      onChange={(e) => setRenameText(e.target.value)}
                      onBlur={() => commitRenameCol(c)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                        if (e.key === "Escape") setRenamingColId(null);
                      }}
                      className="w-full min-w-[110px] rounded-lg border border-accent bg-white px-2 py-1 text-[13px] outline-none"
                    />
                  ) : (
                    <span className="flex items-center gap-2">
                      <button
                        data-popover="colmenu"
                        onClick={() => { setMenuState(null); setRowMenuId(null); setColVisOpen(false); setFilterOpen(false); setSearchOpen(false); setRunSubmenuFor(null); setColMenuId((m) => (m === c.id ? null : c.id)); }}
                        title={`${c.label} - column menu`}
                        className="truncate text-left text-[13px] font-medium text-ink-soft hover:text-ink"
                      >
                        {colState.pinned.includes(c.id) ? "📌 " : ""}{c.label}
                        {c.kind === "action" ? ` · ${priceText(ACTIONS[c.col!.actionKey as ActionKey]?.credits ?? 0)}` : ""}
                      </button>
                      {c.kind === "action" && (
                        <button
                          onClick={() => requestRun(c.col!)}
                          disabled={runningCol === c.col!.id}
                          title={`Run column · ${pricePerRowText(ACTIONS[c.col!.actionKey as ActionKey]?.credits ?? 0)} · ${runScopeLabel}`}
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-accent text-[10px] text-white disabled:opacity-50"
                        >▶</button>
                      )}
                    </span>
                  )}
                  {colMenuId === c.id && (
                    <span data-popover="colmenu" className={`absolute left-2 top-full z-50 block max-h-[70vh] w-56 overflow-y-auto text-left ${MENU_PANEL}`}>
                      <button onClick={() => startRenameCol(c)} className={MENU_ITEM}><MenuIcon name="rename" />Rename column</button>
                      <button onClick={() => { setColMenuId(null); setEditColId(c.id); setEditColText(c.label); }} className={MENU_ITEM}><MenuIcon name="edit" />Edit column</button>
                      {c.kind === "action" && (
                        <>
                          <button
                            onClick={() => {
                              const opening = runSubmenuFor !== c.id;
                              setRunSubmenuFor(opening ? c.id : null);
                              if (opening) {
                                setRunSubEst(null);
                                const n0 = Math.max(1, Math.min(parseInt(runFirstN, 10) || 10, displayRows.length || 1));
                                void refreshRunSubEst(c.col!, n0);
                              }
                            }}
                            title="Choose how many rows to run, or force run all rows"
                            className={MENU_ITEM}
                          >
                            <MenuIcon name="run" />Run column
                            <span className="ml-auto text-xs text-ink-soft">▸</span>
                          </button>
                          {runSubmenuFor === c.id && (
                            <span className="block border-y border-line bg-[#faf9f6] px-2.5 py-2">
                              <span className="block text-xs font-medium text-ink-soft">Rows to run</span>
                              <span className="mt-1 flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min={1}
                                  max={displayRows.length}
                                  value={runFirstN}
                                  onChange={(e) => {
                                    setRunFirstN(e.target.value);
                                    const n = parseInt(e.target.value, 10);
                                    if (Number.isFinite(n) && n >= 1) { setRunSubEst(null); void refreshRunSubEst(c.col!, n); }
                                  }}
                                  className="w-16 rounded-md border border-line bg-white px-2 py-1 text-[13px] outline-none focus:border-accent"
                                  aria-label="Number of rows to run"
                                />
                                <button
                                  onClick={() => {
                                    const n = Math.max(1, Math.min(parseInt(runFirstN, 10) || 0, displayRows.length));
                                    if (!(n >= 1)) return;
                                    setColMenuId(null); setRunSubmenuFor(null);
                                    void requestRunFirst(c.col!, n);
                                  }}
                                  className="rounded-md bg-accent px-2.5 py-1 text-[13px] font-medium text-white hover:bg-accent-dark"
                                >Run</button>
                              </span>
                              <span className="mt-1.5 block text-xs leading-snug text-ink-soft">
                                {runSubEst === null
                                  ? "Checking rows…"
                                  : runSubEst.pending === 0
                                    ? `The first ${Math.min(parseInt(runFirstN, 10) || 0, displayRows.length)} rows already have results — nothing to run.`
                                    : sandbox
                                      ? `${runSubEst.pending} to run · Sandbox — free.`
                                      : (ACTIONS[c.col!.actionKey as ActionKey]?.credits ?? 0) === 0
                                        ? `${runSubEst.pending} to run · Free — no credits charged.`
                                        : `${runSubEst.pending} to run · up to ${fmtCredits(runSubEst.est)} ${creditWord(runSubEst.est)}`}
                              </span>
                              <button
                                onClick={() => { setColMenuId(null); setRunSubmenuFor(null); void requestForceRun(c.col!); }}
                                className="mt-2 block w-full rounded-md border border-line bg-white px-2.5 py-1.5 text-left text-[13px] font-medium hover:bg-[#efede8]"
                              >
                                Force run all {runScopeRows.length} {runScopeRows.length === 1 ? "row" : "rows"}
                              </button>
                            </span>
                          )}
                        </>
                      )}
                      <button onClick={() => insertColumn(c, "left")} className={MENU_ITEM}><MenuIcon name="left" />Insert column left</button>
                      <button onClick={() => insertColumn(c, "right")} className={MENU_ITEM}><MenuIcon name="right" />Insert column right</button>
                      <button onClick={() => duplicateColumn(c)} className={MENU_ITEM}><MenuIcon name="duplicate" />Duplicate</button>
                      {c.kind === "action" && (
                        <button onClick={() => requestSaveAsFunction(c)} className={MENU_ITEM}><MenuIcon name="function" />Save as function</button>
                      )}
                      <button onClick={() => sortByColumn(c, 1)} className={MENU_ITEM}><MenuIcon name="sortAsc" />Sort A → Z</button>
                      <button onClick={() => sortByColumn(c, -1)} className={MENU_ITEM}><MenuIcon name="sortDesc" />Sort Z → A</button>
                      <button onClick={() => filterByColumn(c)} className={MENU_ITEM}><MenuIcon name="filter" />Filter on this column</button>
                      <button onClick={() => togglePinColumn(c)} className={MENU_ITEM}><MenuIcon name="pin" />{colState.pinned.includes(c.id) ? "Unpin" : "Pin"}</button>
                      <button onClick={() => hideColumn(c)} className={MENU_ITEM}><MenuIcon name="hide" />Hide</button>
                      <button onClick={() => requestDeleteColumn(c)} className={MENU_ITEM_DANGER}><MenuIcon name="delete" />Delete</button>
                    </span>
                  )}
                </th>
              ))}
              <th className="w-12 px-2 py-2">
                <button
                  onClick={() => { setToolsOpen(true); setToolsTab("Enrich"); }}
                  title={`Add column · paid columns from ${pricePerRowText(toolsMinPaid)}`}
                  aria-label="Add column"
                  className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-base font-bold text-white"
                >+</button>
              </th>
            </tr>
            {/* LAND-26: per-column status row — Clay table-view.jpg shows
                "✓ Up to date" / "0%" / "✓" under each header. Ours states
                the same truth per column from colStatuses: full = "✓ Up
                to date", partial = the filled %, an action column with
                no results yet = "Not run", an empty base column = "0%". */}
            <tr className="border-b border-line text-left">
              <th className="px-3 py-1"></th>
              <th className="px-2 py-1"></th>
              {visibleCols.map((c) => {
                const s = colStatuses.get(c.id);
                return (
                  <th key={c.id} data-status-for={c.id} className="px-3 py-1 text-[11px] font-normal text-ink-soft">
                    {!s ? "" : s.state === "full" ? (
                      <span className="whitespace-nowrap"><span className="font-semibold text-accent">✓</span> Up to date</span>
                    ) : s.state === "none" && c.kind === "action" ? (
                      "Not run"
                    ) : (
                      `${s.pct}%`
                    )}
                  </th>
                );
              })}
              <th className="w-12 px-2 py-1"></th>
            </tr>
          </thead>
          <tbody>
            {/* Group header row - Clay shot 02 */}
            <tr className="border-b border-line bg-white">
              <td colSpan={visibleCols.length + 3} className="px-3 py-2">
                <span className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-accent">✓ Up to date</span>
                  <span className="rounded-md bg-[#efede8] px-2 py-0.5 font-medium">{rows.length} rows</span>
                  <span className="text-ink-soft">Source: {table.sourceType === "demo" ? "Sample data" : table.sourceType}</span>
                  {sandbox && <span className="tag-beta">SANDBOX MODE</span>}
                </span>
              </td>
            </tr>
            {displayRows.length === 0 && (
              <tr><td colSpan={visibleCols.length + 3} className="py-16 text-center text-ink-soft">
                {rows.length === 0 ? "No rows yet" : "No results"}
              </td></tr>
            )}
            {displayRows.map((r, rowIdx) => (
              <tr key={r.id}
                draggable
                onDragStart={() => setDragId(r.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => reorderRows(r.id)}
                className="group h-8 border-b border-line/60 hover:bg-[#f9f8f6]">
                <td className="px-3 py-1.5 text-xs text-ink-soft">{r.position + 1}</td>
                <td className="px-2 py-1.5">
                  <span className="relative flex items-center gap-1">
                    <span title="Drag to reorder" className="cursor-grab text-ink-soft">⠿</span>
                    <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggleRow(r.id)} className="accent-[#0a7a44]" />
                    <button
                      data-popover="row"
                      onClick={() => { setMenuState(null); setFilterOpen(false); setSearchOpen(false); setColMenuId(null); setColVisOpen(false); setRowMenuId((m) => (m === r.id ? null : r.id)); }}
                      title="Row actions"
                      className={`rounded px-0.5 text-ink-soft hover:text-ink ${rowMenuId === r.id ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
                    >⋯</button>
                    {rowMenuId === r.id && (
                      <span data-popover="row" className={`absolute left-8 z-50 block w-44 ${MENU_PANEL} ${rowIdx >= displayRows.length - 2 ? "bottom-6" : "top-6"}`}>
                        <button onClick={() => { setRowMenuId(null); if (baseKeys.length > 0) startEdit(r, baseKeys[0]); }}
                          className={MENU_ITEM}><MenuIcon name="edit" />Edit row</button>
                        {(() => {
                          // AUD-266 SP-09b: run every action cell in this row
                          // that still needs one - one confirm, one total.
                          const pendingCols = columns.filter((col) => cellNeedsRun(r, col.id));
                          if (pendingCols.length === 0) return null;
                          return (
                            <button onClick={() => { setRowMenuId(null); void requestRunRow(r); }} className={MENU_ITEM}>
                              <MenuIcon name="run" />Run this row
                              <span className="ml-auto text-xs text-ink-soft">{pendingCols.length} {pendingCols.length === 1 ? "cell" : "cells"}</span>
                            </button>
                          );
                        })()}
                        <button onClick={() => requestDeleteRow(r)}
                          className={MENU_ITEM_DANGER}><MenuIcon name="delete" />Delete row</button>
                      </span>
                    )}
                  </span>
                </td>
                {visibleCols.map((c) => {
                  if (c.kind === "action") {
                    // AUD-266 SP-09a: a cell that still needs a run is itself
                    // the run button - clicking "Not run" opens the same
                    // cost-preview dialog as the right-click "Run 1 cell".
                    // Finished cells stay plain text (nothing to run).
                    const needsRun = cellNeedsRun(r, c.col!.id);
                    const pill = (
                      <StatusPill
                        result={r.data[`col_${c.col!.id}`]}
                        running={(runningCell?.col === c.col!.id && runningCell?.row === r.id) || (aiJob?.colId === c.col!.id && !r.data[`col_${c.col!.id}`])}
                        progress={aiJob?.colId === c.col!.id ? (aiJob.total > 0 ? Math.round((aiJob.found / aiJob.total) * 100) : 0) : runningCell?.progress}
                      />
                    );
                    return (
                      <td key={c.id} onContextMenu={(e) => openCellMenu(e, r, c.col!.id, null)}
                        onClick={c.col!.actionKey === "ai_write" && r.data[`col_${c.col!.id}`] ? () => setCellDetail({ rowId: r.id, colId: c.col!.id }) : undefined}
                        title={c.col!.actionKey === "ai_write" && r.data[`col_${c.col!.id}`] ? "View the full text" : undefined}
                        className={`whitespace-nowrap px-3 py-1.5 ${c.col!.actionKey === "ai_write" && r.data[`col_${c.col!.id}`] ? "cursor-pointer" : ""}`}>
                        {needsRun ? (
                          <button
                            onClick={() => void requestRunCell(c.col!, r)}
                            title={`Run this cell · ${pricePerRowText(ACTIONS[c.col!.actionKey as ActionKey]?.credits ?? 0)}`}
                            className="cursor-pointer rounded-md hover:ring-1 hover:ring-accent"
                          >{pill}</button>
                        ) : pill}
                      </td>
                    );
                  }
                  const k = c.baseKey!;
                  const v = r.data[k];
                  // A cell renders ONLY its own row's value for its own key:
                  // empty stays empty ("-"), never a neighbour's value.
                  const text = v === undefined || v === null || v === "" ? "-" : yearText(v);
                  return editingCell?.rowId === r.id && editingCell.key === k ? (
                    <td key={k} className="px-1 py-0.5">
                      <input
                        autoFocus
                        onFocus={(e) => e.target.select()}
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        onBlur={commitEdit}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                          if (e.key === "Escape") setEditingCell(null);
                        }}
                        className="w-full min-w-[120px] rounded-lg border border-accent bg-white px-2 py-1 text-[13px] outline-none"
                      />
                    </td>
                  ) : (
                    <td key={k} onDoubleClick={() => startEdit(r, k)} onContextMenu={(e) => openCellMenu(e, r, null, k)} title="Double-click to edit"
                      className="max-w-[220px] px-3 py-1.5">
                      {/* BF-06: on a sample table the per-result SAMPLE badge
                          sits in the far-right action column — off-screen at
                          1600px. The first cell carries a SAMPLE tag too, so
                          the marker is visible without horizontal scrolling. */}
                      <span className="flex items-center gap-1.5">
                        <span className="min-w-0 truncate">{text}</span>
                        {table.sourceType === "demo" && c.id === visibleCols[0]?.id && (
                          <span className="tag-beta shrink-0" title="Sample result — a simulated example, not a real lookup. No supplier was called.">SAMPLE</span>
                        )}
                      </span>
                    </td>
                  );
                })}
                <td></td>
              </tr>
            ))}
            <tr className="border-b border-line/60">
              <td colSpan={visibleCols.length + 3} className="px-3 py-1.5">
                <button onClick={addRow} className="rounded-full px-3 py-1 text-[13px] font-medium text-ink-soft ring-1 ring-line hover:bg-cream hover:text-ink">
                  + Add row
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      )}

      {/* Bottom bar - Clay shot 02: table tabs left · % completed · Stop · History · gear right.
          AUD-291: sticky only from sm up. At phone widths the bar wraps to
          ~130px tall; stuck to the viewport bottom it covered the last
          table rows (their checkboxes sat under the bar — a real click hit
          the bar, not the checkbox) and its right group overflowed past
          the edge, leaving the gear unreachable. In flow at narrow widths
          it can never overlay a row. */}
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line bg-white py-2 text-sm sm:sticky sm:bottom-0 sm:z-10">
        <span className="flex items-center gap-1">
          <button onClick={() => setBottomTab("overview")}
            className={`rounded-md px-3 py-1.5 font-medium ${bottomTab === "overview" ? "bg-ink text-white" : "border border-line bg-white"}`}>
            Overview
          </button>
          <span className="relative" data-popover="switch">
            <button onClick={() => { setBottomTab("table"); toggleMenu("switch"); }} className={`rounded-md px-3 py-1.5 font-medium ${bottomTab === "table" ? "bg-ink text-white" : "border border-line bg-white"}`}>
              {table.name} ▾
            </button>
            {switchOpen && (
              <span className="absolute bottom-10 left-0 z-50 block w-64 rounded-3xl bg-white p-2 shadow-2xl ring-1 ring-line">
                <span className="block px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-ink-soft">Switch table</span>
                {tablesList.map((t) => (
                  <Link key={t.id} href={`/app/tables/${t.id}`} onClick={() => setMenuState(null)}
                    className={`block rounded-md px-3 py-2 text-sm hover:bg-cream ${t.id === table.id ? "font-semibold" : ""}`}>
                    {t.name}{t.id === table.id ? " · current" : ""}
                  </Link>
                ))}
              </span>
            )}
          </span>
          <button onClick={addTable} title="Add a new table" className="whitespace-nowrap rounded-md border border-line bg-white px-3 py-1.5 font-medium hover:bg-[#f7f7f5]">+ Add</button>
        </span>
        <span className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2.5">
          {/* AUD-316: Clay's footer reads "0% of table completed" (one percentage,
              no bar — clay2/table/table-view.jpg); the counts wording + progress
              bar were ours, not Clay's. pct is 0 when there are no columns. */}
          <span className="text-ink-soft">{pct}% of table completed</span>
          <button
            onClick={() => { stopRef.current = true; push("Stopped", "The column run will stop after the current row."); }}
            disabled={!runningCol}
            className="rounded-md border border-line bg-white px-3.5 py-1.5 font-medium disabled:opacity-50"
          >Stop</button>
          <button onClick={openHistory} className="rounded-md border border-line bg-white px-3.5 py-1.5 font-medium">History</button>
          <span className="relative" data-popover="gear">
            <button onClick={() => toggleMenu("gear")} title="Table settings"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-white">⚙</button>
            {gearOpen && (
              <span className="absolute bottom-10 right-0 z-50 block w-52 rounded-3xl bg-white p-1.5 shadow-2xl ring-1 ring-line">
                <span className="block px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-ink-soft">Table settings</span>
                {table.findKind && (
                  <Link href={`/app/find/${table.findKind}?table=${table.id}`} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-cream">Find setup</Link>
                )}
                {storeKind === "company" && (
                  <Link href={`/app/find/people?fromTable=${table.id}`} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-cream">Find people</Link>
                )}
                <button onClick={requestRenameTable} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-cream">Rename table</button>
                <button onClick={toggleTableFavorite} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-cream">
                  {tablesList.find((t) => t.id === table.id)?.favorite ? "Remove from favorites" : "Add to favorites"}
                </button>
                {storeNoun && (
                  <button onClick={() => { setMenuState(null); void openStoreSave(selected.size > 0 ? "selected" : "all"); }} disabled={storeSaveBusy} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-cream disabled:opacity-50">
                    Save to {storeNoun}{selected.size > 0 ? ` · ${selected.size} selected` : ""}
                  </button>
                )}
                {!isSandboxCopy && (
                  <button onClick={() => { setMenuState(null); requestSandbox(); }} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-cream">
                    Sandbox Mode
                  </button>
                )}
                <button onClick={requestDeleteTable} className="block w-full rounded-md px-3 py-2 text-left text-sm text-[#b3261e] hover:bg-cream">Delete table</button>
              </span>
            )}
          </span>
        </span>
      </div>

      {/* Edit column - label editing plus the column's real facts */}
      {editColId && (() => {
        const c = uniCols.find((x) => x.id === editColId);
        if (!c) return null;
        return (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-ink/40" onClick={() => setEditColId(null)} />
            <div className="relative w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
              <div className="text-lg font-bold">Edit column</div>
              <label className="mt-4 block text-sm">
                <span className="font-semibold">Column name</span>
                <input autoFocus value={editColText} onChange={(e) => setEditColText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { const l = editColText.trim(); setEditColId(null); if (l && l !== c.label) void applyRename(c, l); } }}
                  className="mt-1 w-full rounded-md border border-line bg-white px-2.5 py-1.5 outline-none" />
              </label>
              <div className="mt-3 space-y-1.5 text-sm">
                <div className="flex justify-between"><span className="text-ink-soft">Type</span><b>{c.kind === "base" ? "Text" : ACTIONS[c.col!.actionKey as ActionKey]?.typeLine ?? "Action"}</b></div>
                {c.kind === "action" && (
                  <div className="flex justify-between"><span className="text-ink-soft">Price</span><b>{pricePerRowText(ACTIONS[c.col!.actionKey as ActionKey]?.credits ?? 0)}</b></div>
                )}
                <div className="flex justify-between"><span className="text-ink-soft">Filled cells</span><b>{rows.filter((r) => colCellText(r, c) !== "").length} of {rows.length}</b></div>
              </div>
              {c.kind === "action" && c.col!.actionKey === "ai_write" && (
                <div className="mt-3 rounded-lg border border-line px-3.5 py-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">Writing brief</span>
                    <button onClick={() => { setEditColId(null); setAiConfigCol(c.col!); }} className="rounded-md border border-line bg-white px-3 py-1.5 font-medium">Edit brief &amp; settings</button>
                  </div>
                  <p className="mt-1 text-ink-soft">
                    {parseAiWriteConfig(c.col!.config).brief.trim()
                      ? parseAiWriteConfig(c.col!.config).brief.trim().slice(0, 160)
                      : "No brief yet — this column cannot run until you write one."}
                  </p>
                </div>
              )}
              {c.kind === "action" && c.col!.actionKey === "http_api" && (
                <div className="mt-3 rounded-lg border border-line px-3.5 py-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">Endpoint</span>
                    <button onClick={() => { setEditColId(null); setHttpConfigCol(c.col!); }} className="rounded-md border border-line bg-white px-3 py-1.5 font-medium">Edit endpoint &amp; settings</button>
                  </div>
                  <p className="mt-1 break-all text-ink-soft">
                    {parseHttpApiConfig(c.col!.config).url.trim()
                      ? `${parseHttpApiConfig(c.col!.config).method} ${parseHttpApiConfig(c.col!.config).url.trim().slice(0, 160)}`
                      : "No endpoint yet — this column cannot run until you add one."}
                  </p>
                </div>
              )}
              <div className="mt-5 flex gap-2">
                <button
                  onClick={() => { const l = editColText.trim(); setEditColId(null); if (l && l !== c.label) void applyRename(c, l); }}
                  className="flex-1 rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent-dark"
                >
                  Save
                </button>
                {c.kind === "action" && (
                  <button onClick={() => { setEditColId(null); requestRun(c.col!); }} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Run column</button>
                )}
                <button onClick={() => setEditColId(null)} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Cancel</button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Sandbox welcome - Clay's first-entry modal for Sandbox Mode */}
      {sandboxWelcome && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setSandboxWelcome(false)} />
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="text-base font-semibold">Welcome to sandbox mode</div>
            <p className="mt-1 text-sm text-ink-soft">Safely test on a sample set of your data in sandbox mode!</p>
            <ol className="mt-4 list-decimal space-y-2.5 pl-5 text-sm">
              <li><b>Customize</b> which rows to test by selecting individual rows from the “All data” tab.</li>
              <li><b>Build</b> your workflow on your test data without impacting your full table.</li>
              <li><b>Review</b> the details of your edits anytime by clicking “Review changes”.</li>
              <li><b>Publish</b> your changes to your full table when you&apos;re ready!</li>
            </ol>
            <div className="mt-5 flex items-center gap-2">
              <button onClick={enterSandbox} disabled={sandboxBusy} className="rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent-dark disabled:opacity-50">
                {sandboxBusy ? "Creating your sandbox…" : "Continue"}
              </button>
              <button onClick={() => setSandboxWelcome(false)} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Sandbox Review changes - the real diff between copy and original */}
      {reviewOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setReviewOpen(false)} />
          <div className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="text-base font-semibold">Review changes</div>
            <p className="mt-1 text-sm text-ink-soft">Differences between this sandbox copy and the full table. Publishing replaces the full table&apos;s rows with the sandbox rows.</p>
            <div className="mt-4">
              {reviewChanges === null ? (
                <LoadingLine />
              ) : reviewChanges.length === 0 ? (
                <div className="py-8 text-center text-sm text-ink-soft">No changes yet - edit the sandbox copy and they will show up here.</div>
              ) : (
                <ul className="space-y-1.5 text-sm">
                  {reviewChanges.map((ch, i) => (
                    <li key={i} className="flex items-center gap-2 rounded-lg bg-[#f9f8f6] px-3 py-2 ring-1 ring-line">
                      <span className={`pill ${ch.kind === "added" ? "pill-green" : ch.kind === "removed" ? "pill-red" : "pill-yellow"}`}>{ch.kind}</span>
                      {ch.summary}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="mt-5 flex gap-2">
              <button onClick={() => { setReviewOpen(false); void publishSandbox(); }} disabled={sandboxBusy} className="flex-1 rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent-dark disabled:opacity-50">Publish changes</button>
              <button onClick={() => setReviewOpen(false)} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* AUD-220: cell right-click menu (Clay's cell context menu). Fixed
          at the cursor, clamped to the viewport; outside click / Escape
          dismisses it via the shared popover group "cellmenu". */}
      {cellMenu && (() => {
        const row = rows.find((r) => r.id === cellMenu.rowId);
        if (!row) return null;
        const col = cellMenu.colId ? columns.find((c) => c.id === cellMenu.colId) ?? null : null;
        const needsRun = col ? cellNeedsRun(row, col.id) : false;
        const cellResult = col ? row.data[`col_${col.id}`] : null;
        return (
          <div data-popover="cellmenu" className={`fixed z-[90] w-56 ${MENU_PANEL}`} style={{ left: cellMenu.x, top: cellMenu.y }}>
            {col && needsRun && (
              <button onClick={() => { setCellMenu(null); requestRunCell(col, row); }} className={MENU_ITEM}><MenuIcon name="run" />Run 1 cell</button>
            )}
            {col && isDeliveredResult(cellResult) && (
              cellResult.reported ? (
                <button disabled className={`${MENU_ITEM} cursor-default opacity-60`}><MenuIcon name="flag" />Result reported</button>
              ) : (
                <button onClick={() => { setCellMenu(null); requestReportResult(row, col); }} className={MENU_ITEM}><MenuIcon name="flag" />Report result</button>
              )
            )}
            {cellMenu.baseKey && (
              <button onClick={() => { setCellMenu(null); void cutCell(row, cellMenu.baseKey!); }} className={MENU_ITEM}><MenuIcon name="cut" />Cut</button>
            )}
            <button onClick={() => { setCellMenu(null); void copyCellText(cellMenuText(row, cellMenu.colId, cellMenu.baseKey)); }} className={MENU_ITEM}><MenuIcon name="copy" />Copy</button>
            {cellMenu.baseKey && (
              <button onClick={() => { setCellMenu(null); void pasteCell(row, cellMenu.baseKey!); }} className={MENU_ITEM}><MenuIcon name="paste" />Paste</button>
            )}
            <button onClick={() => { setCellMenu(null); void insertRowBelow(row); }} className={MENU_ITEM}><MenuIcon name="insertRow" />Insert row</button>
            <button onClick={() => { setCellMenu(null); requestDeleteRow(row); }} className={MENU_ITEM_DANGER}><MenuIcon name="delete" />Delete 1 row</button>
          </div>
        );
      })()}

      {/* SP-01: in-app dialogs for Delete column / Delete row / Delete
          table / Rename table - same shell as the run-confirm below;
          the destructive ones follow the Delete-account modal (plain
          wording, red confirm, busy state) with Cancel carrying the
          focus, except Delete table, where the deliberate act is
          typing the table's name. They replace the native
          confirm()/prompt() calls that read as dead controls. */}
      {tableDialog && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => { if (!tableDialogBusy) setTableDialog(null); }} />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            {tableDialog.kind === "delete-column" && (
              <>
                <div className="text-lg font-bold">Delete the “{tableDialog.col.label}” column?</div>
                <p className="mt-2 text-sm text-ink-soft">Its values will be removed from every row. This cannot be undone.</p>
                <div className="mt-5 flex gap-2">
                  <button onClick={() => void deleteColumn(tableDialog.col)} disabled={tableDialogBusy} className="flex-1 rounded-md bg-[#e0245e] px-4 py-2 font-medium text-white hover:bg-[#c81e52] disabled:opacity-50">
                    {tableDialogBusy ? "Deleting…" : "Delete column"}
                  </button>
                  <button autoFocus onClick={() => setTableDialog(null)} disabled={tableDialogBusy} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Cancel</button>
                </div>
              </>
            )}
            {tableDialog.kind === "delete-row" && (
              <>
                <div className="text-lg font-bold">Delete this row?</div>
                <p className="mt-2 text-sm text-ink-soft">“{tableDialog.row.data.person || tableDialog.row.data.company || `Row ${tableDialog.row.position + 1}`}” will be removed from the table. You can undo this from the notification or from History.</p>
                <div className="mt-5 flex gap-2">
                  <button onClick={() => void deleteRow(tableDialog.row)} disabled={tableDialogBusy} className="flex-1 rounded-md bg-[#e0245e] px-4 py-2 font-medium text-white hover:bg-[#c81e52] disabled:opacity-50">
                    {tableDialogBusy ? "Deleting…" : "Delete row"}
                  </button>
                  <button autoFocus onClick={() => setTableDialog(null)} disabled={tableDialogBusy} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Cancel</button>
                </div>
              </>
            )}
            {tableDialog.kind === "delete-table" && (
              <>
                <div className="text-lg font-bold">Delete “{table.name}”?</div>
                <p className="mt-2 text-sm text-ink-soft">
                  This permanently deletes the table and its {rows.length} {rows.length === 1 ? "row" : "rows"}. This cannot be undone.
                </p>
                <label className="mt-4 block text-sm">
                  <span className="font-semibold">Type the table name to confirm</span>
                  <input autoFocus value={deleteTableName} onChange={(e) => setDeleteTableName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && deleteTableName.trim().toLowerCase() === table.name.toLowerCase()) void deleteTable(); }}
                    placeholder={table.name}
                    className="mt-1 w-full rounded-md border border-line bg-white px-2.5 py-1.5 outline-none" />
                </label>
                <div className="mt-5 flex gap-2">
                  <button onClick={() => void deleteTable()} disabled={tableDialogBusy || deleteTableName.trim().toLowerCase() !== table.name.toLowerCase()} className="flex-1 rounded-md bg-[#e0245e] px-4 py-2 font-medium text-white hover:bg-[#c81e52] disabled:cursor-not-allowed disabled:opacity-40">
                    {tableDialogBusy ? "Deleting…" : "Delete table"}
                  </button>
                  <button onClick={() => setTableDialog(null)} disabled={tableDialogBusy} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Cancel</button>
                </div>
              </>
            )}
            {tableDialog.kind === "rename-table" && (
              <>
                <div className="text-lg font-bold">Rename table</div>
                <label className="mt-4 block text-sm">
                  <span className="font-semibold">Table name</span>
                  <input autoFocus onFocus={(e) => e.target.select()} value={renameDraft} onChange={(e) => setRenameDraft(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") void renameTable(); }}
                    className="mt-1 w-full rounded-md border border-line bg-white px-2.5 py-1.5 outline-none" />
                </label>
                <div className="mt-5 flex gap-2">
                  <button onClick={() => void renameTable()} disabled={tableDialogBusy || !renameDraft.trim() || renameDraft.trim() === table.name} className="flex-1 rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent-dark disabled:opacity-50">
                    {tableDialogBusy ? "Saving…" : "Save"}
                  </button>
                  <button onClick={() => setTableDialog(null)} disabled={tableDialogBusy} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Cancel</button>
                </div>
              </>
            )}
            {tableDialog.kind === "save-function" && (
              <>
                <div className="text-lg font-bold">Save as function</div>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  Save the “{tableDialog.col.label}” column&apos;s setup as a reusable function. You can add it to any table from Tools → Functions — it runs and charges exactly like this column. Saving is free.
                </p>
                <label className="mt-4 block text-sm">
                  <span className="font-semibold">Function name</span>
                  <input autoFocus onFocus={(e) => e.target.select()} value={saveFnName} onChange={(e) => setSaveFnName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") void saveAsFunction(); }}
                    className="mt-1 w-full rounded-md border border-line bg-white px-2.5 py-1.5 outline-none" />
                </label>
                <div className="mt-5 flex gap-2">
                  <button onClick={() => void saveAsFunction()} disabled={tableDialogBusy || !saveFnName.trim()} className="flex-1 rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent-dark disabled:opacity-50">
                    {tableDialogBusy ? "Saving…" : "Save function"}
                  </button>
                  <button onClick={() => setTableDialog(null)} disabled={tableDialogBusy} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Cancel</button>
                </div>
              </>
            )}
            {tableDialog.kind === "report-result" && (() => {
              const res = tableDialog.row.data[`col_${tableDialog.col.id}`];
              const charge = resultChargeCredits(tableDialog.col.actionKey, res);
              return (
                <>
                  <div className="text-lg font-bold">Report this result</div>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    {res?.value ? <>“{yearText(res.value)}” — </> : null}
                    tell us what&apos;s wrong with it. Bad data is on us:{" "}
                    {charge > 0 ? (
                      <>reporting it credits back the <b>{fmtCredits(charge)} {creditWord(charge)}</b> it cost, and your report goes into our quality checks.</>
                    ) : (
                      <>your report goes into our quality checks. This result was free, so there&apos;s nothing to credit back.</>
                    )}
                  </p>
                  <div className="mt-4 space-y-2">
                    {REPORT_REASONS.map((r) => (
                      <label key={r.key} className="flex cursor-pointer items-center gap-2 text-sm">
                        <input type="radio" name="report-reason" checked={reportReason === r.key} onChange={() => setReportReason(r.key)} className="h-3.5 w-3.5 shrink-0 accent-[#0177f1]" />
                        {r.label}
                      </label>
                    ))}
                  </div>
                  <label className="mt-4 block text-sm">
                    <span className="font-semibold">Anything else? (optional)</span>
                    <textarea value={reportNote} onChange={(e) => setReportNote(e.target.value)} rows={2} maxLength={500}
                      placeholder="e.g. Left the company in March"
                      className="mt-1 w-full rounded-md border border-line bg-white px-2.5 py-1.5 outline-none" />
                  </label>
                  <div className="mt-5 flex gap-2">
                    <button onClick={() => void submitReport()} disabled={tableDialogBusy} className="flex-1 rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent-dark disabled:opacity-50">
                      {tableDialogBusy ? "Reporting…" : charge > 0 ? "Report & credit back" : "Report result"}
                    </button>
                    <button autoFocus onClick={() => setTableDialog(null)} disabled={tableDialogBusy} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Cancel</button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* AUD-287 Slice 3: save-to-store confirm — the plan, quoted
          (SP-06). Already-owned rows are refreshed with the table's
          newer results, never duplicated; unkeyed rows are counted out
          loud, never silent. Saving is always free. */}
      {storeSavePlan && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => { if (!storeSaveBusy) setStoreSavePlan(null); }} />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="text-lg font-bold">Save to {storeSavePlan.noun}?</div>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {storeSavePlan.total} {storeSavePlan.total === 1 ? "row" : "rows"} · {storeSavePlan.added} new
              {storeSavePlan.alreadyOwned > 0 ? ` · ${storeSavePlan.alreadyOwned} already in ${storeSavePlan.noun} — their saved data will be refreshed` : ""} · Free
            </p>
            {storeSavePlan.unkeyed > 0 && (
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {storeSavePlan.unkeyed} {storeSavePlan.unkeyed === 1 ? "row has" : "rows have"} no email, LinkedIn or company domain — {storeSavePlan.unkeyed === 1 ? "it" : "they"} can&apos;t be recognised as duplicates later.
              </p>
            )}
            <div className="mt-5 flex gap-2">
              <button onClick={() => void confirmStoreSave()} disabled={storeSaveBusy} className="flex-1 rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent-dark disabled:opacity-50">
                {storeSaveBusy ? "Saving…" : `Save to ${storeSavePlan.noun}`}
              </button>
              <button autoFocus onClick={() => setStoreSavePlan(null)} disabled={storeSaveBusy} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* AUD-271 gate W-02: the full text behind a Write with AI cell */}
      {cellDetail && (() => {
        const row = rows.find((r) => r.id === cellDetail.rowId);
        const col = columns.find((c) => c.id === cellDetail.colId);
        if (!row || !col) return null;
        return (
          <AiCellDetailModal
            row={row}
            col={col}
            onClose={() => setCellDetail(null)}
            onCopy={(t) => void copyCellText(t)}
          />
        );
      })()}

      {/* AUD-271: Write with AI setup (brief, context toggles, facts) */}
      {aiConfigCol && (
        <AiWriteConfigModal
          tableId={table.id}
          col={aiConfigCol}
          baseKeys={baseKeys}
          onClose={() => setAiConfigCol(null)}
          onSaved={(config, autoRun) => {
            const saved = JSON.stringify(config);
            setColumns((cs) => cs.map((c) => (c.id === aiConfigCol.id ? { ...c, config: saved } : c)));
            setAiConfigCol(null);
            // LAND-32: on an Automatic table a changed setup re-runs
            // the column on the server — say so, and pull the new
            // texts in when they've had a moment to land.
            if (autoRun && autoRun.ran && autoRun.ran > 0) {
              push("Writing setup saved", `Auto-run: re-writing ${autoRun.ran} ${autoRun.ran === 1 ? "cell" : "cells"} with the new setup — free.`);
              window.setTimeout(() => { void refreshRows(); }, 5000);
            } else {
              push("Writing setup saved", config.brief.trim() ? "Press ▶ at the top of the column to write the rows." : "Add a brief before running this column.");
            }
          }}
        />
      )}

      {/* LAND-45: HTTP API setup (endpoint, headers/key, body, response path) */}
      {httpConfigCol && (
        <HttpApiConfigModal
          tableId={table.id}
          col={httpConfigCol}
          baseKeys={baseKeys}
          onClose={() => setHttpConfigCol(null)}
          onSaved={(config, autoRun) => {
            const saved = JSON.stringify(config);
            setColumns((cs) => cs.map((c) => (c.id === httpConfigCol.id ? { ...c, config: saved } : c)));
            setHttpConfigCol(null);
            if (autoRun && autoRun.ran && autoRun.ran > 0) {
              push("Endpoint setup saved", `Auto-run: re-calling ${autoRun.ran} ${autoRun.ran === 1 ? "cell" : "cells"} with the new setup — free.`);
              window.setTimeout(() => { void refreshRows(); }, 5000);
            } else {
              push("Endpoint setup saved", config.url.trim() ? "Press ▶ at the top of the column to call your endpoint for the rows." : "Add an endpoint URL before running this column.");
            }
          }}
        />
      )}

      {/* Cost preview - shown before any column run charges credits (F11) */}
      {turnOffAutoRun && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setTurnOffAutoRun(false)} />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            {/* LAND-32: Clay's dialog, verbatim from the live traces. */}
            <div className="text-lg font-bold">Turn off auto-run?</div>
            <div className="mt-3 text-sm">When auto-run is off:</div>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              <li>New rows won&apos;t run automatically.</li>
              <li>Columns won&apos;t re-run when configurations change.</li>
            </ul>
            <div className="mt-5 flex gap-2">
              <button
                onClick={async () => {
                  const ok = await saveRunSettings({ runMode: "manual" });
                  if (ok) {
                    setTurnOffAutoRun(false);
                    push("Auto-run off", "Columns now run only when you press ▶.");
                  }
                }}
                disabled={runModeBusy}
                className="flex-1 rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent-dark"
              >Turn off auto-run</button>
              <button onClick={() => setTurnOffAutoRun(false)} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Cancel</button>
            </div>
          </div>
        </div>
      )}
      {runConfirm && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setRunConfirm(null)} />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="text-lg font-bold">{runConfirm.rowRun ? "Run this row?" : runConfirm.mode === "force" ? <>Force run “{runConfirm.col.label}”?</> : <>Run “{runConfirm.col.label}”?</>}</div>
            {(() => {
              const def = ACTIONS[runConfirm.col.actionKey as ActionKey];
              const overBalance = !sandbox && balance !== null && runConfirm.est > balance;
              // AUD-266 SP-09b: one row, several pending cells - one dialog
              // listing each column at its decided per-row price, one total.
              if (runConfirm.rowRun) {
                const items = runConfirm.rowRun.items;
                return (
                  <>
                    <div className="mt-4 space-y-2 text-sm">
                      {items.map(({ col }) => {
                        const d = ACTIONS[col.actionKey as ActionKey];
                        return (
                          <div key={col.id} className="flex justify-between"><span className="text-ink-soft">{col.label}</span><b>{fmtCredits(d.credits)} {creditWord(d.credits)}</b></div>
                        );
                      })}
                      <div className="flex justify-between"><span className="text-ink-soft">Scope</span><b>{runConfirm.scope}</b></div>
                      <div className="flex justify-between border-t border-line pt-2"><span className="text-ink-soft">Total</span><b>{fmtCredits(runConfirm.est)} {creditWord(runConfirm.est)}</b></div>
                      <div className="flex justify-between"><span className="text-ink-soft">Your balance</span><b>{balance === null ? "…" : `${fmtCredits(balance)} ${creditWord(balance)}`}</b></div>
                    </div>
                    {!sandbox && runConfirm.est > 0 && (
                      <p className="mt-2 text-xs text-ink-soft">Rows that come back “Not found” cost nothing — this is the most you will pay.</p>
                    )}
                    {sandbox && (
                      <div className="mt-3 rounded-lg border border-[#d9a514] bg-[#fdf3d7] px-3.5 py-2.5 text-sm">
                        SANDBOX MODE is on - this run is free, bypasses the cache, and results are marked SANDBOX.
                      </div>
                    )}
                    {overBalance && (
                      <div className="mt-3 rounded-lg border border-[#d9a514] bg-[#fdf3d7] px-3.5 py-2.5 text-sm">
                        ⚠ The estimate exceeds your balance. The run will <b>stop gracefully</b> when credits run out -
                        you are only charged for completed rows and the balance never goes negative.
                        Top up from the wallet (left sidebar) or the Usage page to run everything.
                      </div>
                    )}
                    <div className="mt-5 flex gap-2">
                      <button
                        onClick={() => { const c = runConfirm; setRunConfirm(null); if (c.rowRun) void runRowCells(c.rowRun.row, c.rowRun.items.map((i) => i.col)); }}
                        className="flex-1 rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent-dark"
                      >
                        {sandbox ? "Run (sandbox - free)" : `Run - ${fmtCredits(runConfirm.est)} ${creditWord(runConfirm.est)}`}
                      </button>
                      <button onClick={() => setRunConfirm(null)} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Cancel</button>
                    </div>
                  </>
                );
              }
              return (
                <>
                  <div className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-ink-soft">Price per row</span><b>{priceText(def.credits)}</b></div>
                    {def.cachedCredits !== undefined && runConfirm.mode !== "force" && (
                      <>
                        <div className="flex justify-between"><span className="text-ink-soft">Cached rows</span><b>{fmtCredits(def.cachedCredits)} {creditWord(def.cachedCredits)}</b></div>
                        <p className="-mt-1 text-xs text-ink-soft">A cached row was found before for the same {(def.key === "find_company" || def.key === "enrich_company") ? "company" : "person"}, so it costs the cached price instead of the full {fmtCredits(def.credits)} {creditWord(def.credits)} per row.</p>
                      </>
                    )}
                    <div className="flex justify-between"><span className="text-ink-soft">Rows to run</span><b>{runConfirm.pending} of {runConfirm.total}</b></div>
                    <div className="flex justify-between"><span className="text-ink-soft">Scope</span><b>{runConfirm.scope}</b></div>
                    {runConfirm.reruns > 0 && (
                      <div className="flex justify-between"><span className="text-ink-soft">Re-running “Not found” rows</span><b>{runConfirm.reruns}</b></div>
                    )}
                    {sandbox ? (
                      <div className="flex justify-between border-t border-line pt-2"><span className="text-ink-soft">Total</span><b>0 {creditWord(0)}</b></div>
                    ) : def.credits === 0 ? (
                      <div className="flex justify-between border-t border-line pt-2"><span className="text-ink-soft">Total</span><b>Free</b></div>
                    ) : runConfirm.cached > 0 && def.cachedCredits !== undefined ? (
                      <div className="flex justify-between border-t border-line pt-2"><span className="text-ink-soft">{runConfirm.pending - runConfirm.cached} × {fmtCredits(def.credits)} {creditWord(def.credits)} + {runConfirm.cached} × {fmtCredits(def.cachedCredits)} {creditWord(def.cachedCredits)} (cached)</span><b>{fmtCredits(runConfirm.est)} {creditWord(runConfirm.est)}</b></div>
                    ) : (
                      <div className="flex justify-between border-t border-line pt-2"><span className="text-ink-soft">{runConfirm.pending} × {fmtCredits(def.credits)} {creditWord(def.credits)}</span><b>{fmtCredits(runConfirm.est)} {creditWord(runConfirm.est)}</b></div>
                    )}
                    <div className="flex justify-between"><span className="text-ink-soft">Your balance</span><b>{balance === null ? "…" : `${fmtCredits(balance)} ${creditWord(balance)}`}</b></div>
                  </div>
                  {!sandbox && def.credits > 0 && runConfirm.mode !== "force" && (
                    <p className="mt-2 text-xs text-ink-soft">Rows that come back “Not found” cost nothing — this is the most you will pay.</p>
                  )}
                  {runConfirm.mode === "force" && !sandbox && (
                    <div className="mt-3 rounded-lg border border-[#d9a514] bg-[#fdf3d7] px-3.5 py-2.5 text-sm">
                      Force run re-runs <b>every row in scope — including rows that already have a result</b>.
                      Results are replaced, each row is fetched fresh (saved results are not reused) and charged
                      at the full per-row price, and the table’s “Keep existing results” setting is ignored for
                      this run only. Rows that come back “Not found” — or “Invalid” on a verify — still cost
                      nothing, so this total is the most you will pay.
                    </div>
                  )}
                  {sandbox && (
                    <div className="mt-3 rounded-lg border border-[#d9a514] bg-[#fdf3d7] px-3.5 py-2.5 text-sm">
                      SANDBOX MODE is on - this run is free, bypasses the cache, and results are marked SANDBOX.
                    </div>
                  )}
                  {runConfirm.col.actionKey === "ai_write" && !sandbox && (
                    <div className="mt-3 rounded-lg bg-cream px-3.5 py-2.5 text-sm">
                      Write with AI is free — this run charges no credits at all. Rows that are written fresh, rows served from a saved result, and rows that are skipped or get the fallback text are all free.
                    </div>
                  )}
                  {runConfirm.col.actionKey === "http_api" && !sandbox && (
                    <div className="mt-3 rounded-lg bg-cream px-3.5 py-2.5 text-sm">
                      HTTP API is free — each row calls your own endpoint with your own key, so this run charges no credits at all, whether a call succeeds or fails.
                    </div>
                  )}
                  {overBalance && (
                    <div className="mt-3 rounded-lg border border-[#d9a514] bg-[#fdf3d7] px-3.5 py-2.5 text-sm">
                      ⚠ The estimate exceeds your balance. The run will <b>stop gracefully</b> when credits run out -
                      you are only charged for completed rows and the balance never goes negative.
                      Top up from the wallet (left sidebar) or the Usage page to run everything.
                    </div>
                  )}
                  <div className="mt-5 flex gap-2">
                    <button
                      onClick={() => { const c = runConfirm; setRunConfirm(null); if (c.singleRow) runSingleCell(c.col, c.singleRow); else if (c.mode === "first" || c.mode === "force") void runColumn(c.col, { rowIds: c.rowIds, force: c.mode === "force" }); else runColumn(c.col); }}
                      className="flex-1 rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent-dark"
                    >
                      {sandbox ? "Run (sandbox - free)" : runConfirm.mode === "force" ? (def.credits === 0 ? "Force run - Free" : `Force run - ${fmtCredits(runConfirm.est)} ${creditWord(runConfirm.est)}`) : def.credits === 0 ? "Run - Free" : `Run - ${fmtCredits(runConfirm.est)} ${creditWord(runConfirm.est)}`}
                    </button>
                    <button onClick={() => setRunConfirm(null)} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Cancel</button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Upgrade dialog — the registry confirm / gap-fill screen
          (hub-input Slice 3, brief §4.3): saved details for
          confirm/edit, ONLY the routed vendor's missing fields as
          questions, the price block, the cancellation line, and a
          Place button whose label is computed from the same missing
          count the server enforces. */}
      {upgradeType && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => { if (!placingUpgrade) setUpgradeType(null); }} />
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
            <div className="text-lg font-bold">Check the details for this booking</div>
            <p className="mt-1 text-sm text-ink-soft">
              {UPGRADES[upgradeType].label} · {selected.size} {selected.size === 1 ? "person" : "people"} from this list · Our booking team does the outreach — you never contact the supplier.
            </p>
            <p className="mt-2 rounded-lg bg-cream px-3 py-2 text-sm font-medium">
              {upgradeType === "call"
                ? "Nothing is charged to place this order - credits are deducted when the call is booked (invitation sent and accepted). If your balance is below the order price then, top up first. You can cancel within 20 minutes of placing the order."
                : "Nothing is charged to place this order - credits are deducted only when the meeting is held and qualifies. If your balance is below the order price then, top up first. You can cancel within 20 minutes of placing the order."}
            </p>
            {/* SP-16: show the actual balance against the order price, and
                warn plainly when the order cannot be paid. Placing is still
                allowed (no hold) - the warning says to top up before the
                charge lands, it does not block the order. */}
            <div className="mt-2 flex justify-between text-sm"><span className="text-ink-soft">Your balance</span><b>{balance === null ? "…" : `${fmtCredits(balance)} ${creditWord(balance)}`}</b></div>
            <div className="mt-1 flex justify-between text-sm"><span className="text-ink-soft">Order price</span><b>{fmtCredits(UPGRADES[upgradeType].credits * selected.size)} {creditWord(UPGRADES[upgradeType].credits * selected.size)}</b></div>
            {balance !== null && balance < UPGRADES[upgradeType].credits * selected.size && (
              <div className="mt-3 rounded-lg border border-[#d9a514] bg-[#fdf3d7] px-3.5 py-2.5 text-sm">
                ⚠ Your balance ({fmtCredits(balance)} credits) is below the order price ({fmtCredits(UPGRADES[upgradeType].credits * selected.size)} credits). This order can&apos;t be paid until you top up — place it now and top up before the {upgradeType === "call" ? "call is booked" : "meeting is held"}.
              </div>
            )}
            {bkLoading && bkFields === null && (
              <p className="mt-4 text-sm text-ink-soft">Loading your saved details…</p>
            )}
            {bkUnroutable !== null && (
              <div className="mt-4 rounded-lg border border-[#d9a514] bg-[#fdf3d7] px-3.5 py-2.5 text-sm">
                {bkUnroutable}
              </div>
            )}
            {bkEffective !== null && bkUnroutable === null && (() => {
              const savedKeys = bkRequired.filter((k) => !bkMissingNow.includes(k));
              return (
                <>
                  {savedKeys.length > 0 && (
                    <div className="mt-4">
                      <div className="text-sm font-semibold">Your saved details</div>
                      <p className="mt-0.5 text-xs text-ink-soft">These are your saved Knowledge Hub details — this booking uses them as shown. Editing a value here saves it back to your Knowledge Hub when you place the order.</p>
                      <div className="mt-2.5 space-y-3">
                        {savedKeys.map((k) => {
                          const f = STANDARD_FIELDS_BY_KEY[k];
                          return f ? <FieldEditor key={k} def={f} state={bkEffective[k]} onSave={commitBkField} /> : null;
                        })}
                      </div>
                    </div>
                  )}
                  {bkMissingNow.length > 0 && (
                    <div className="mt-4">
                      <div className="text-sm font-semibold">{bkMissingNow.length} {bkMissingNow.length === 1 ? "detail" : "details"} needed for this booking</div>
                      {bkReturning && <p className="mt-0.5 text-xs text-ink-soft">This booking needs a few more details than your last one.</p>}
                      <p className="mt-0.5 text-xs text-ink-soft">Add them once — they&apos;re saved to your Knowledge Hub and you won&apos;t be asked again.</p>
                      <div className="mt-2.5 space-y-3">
                        {bkMissingNow.map((k) => {
                          const f = STANDARD_FIELDS_BY_KEY[k];
                          return f ? (
                            <div key={k}>
                              <FieldEditor def={f} state={bkEffective[k]} onSave={commitBkField} />
                              <p className="mt-0.5 text-xs text-ink-soft">{f.why}</p>
                            </div>
                          ) : null;
                        })}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
            {rejections.length > 0 && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm">
                <div className="font-bold text-red-800">These contacts could not be added:</div>
                <ul className="mt-1 list-disc pl-5 text-red-800">
                  {rejections.map((r, i) => <li key={i}><b>{r.person}</b> - {r.reason}</li>)}
                </ul>
              </div>
            )}
            <div className="mt-5 flex gap-2">
              {bkUnroutable === null && (
                <button onClick={submitUpgrade} disabled={placingUpgrade || bkLoading || bkEffective === null || bkMissingNow.length > 0} className="flex-1 rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent-dark disabled:opacity-50">
                  {placingUpgrade ? "Placing…" : bkMissingNow.length > 0
                    ? `Add ${bkMissingNow.length} ${bkMissingNow.length === 1 ? "detail" : "details"} to place`
                    : `Place order · ${selected.size} ${selected.size === 1 ? "person" : "people"} · ${fmtCredits(UPGRADES[upgradeType].credits)} credits per ${upgradeType === "call" ? "booked call" : "held meeting"} · nothing charged now`}
                </button>
              )}
              <button onClick={() => setUpgradeType(null)} disabled={placingUpgrade} className="rounded-md border border-line bg-white px-4 py-2 font-medium disabled:opacity-50">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* History panel — BF-07: a real history, not a jobs list. Activity
          (deletes and restores, with Undo on a deleted row) sits above
          the run Jobs, newest first. */}
      {historyOpen && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-ink/30" onClick={() => setHistoryOpen(false)} />
          <div className="absolute right-0 top-0 flex h-full w-96 flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="font-bold">History</div>
              <button onClick={() => setHistoryOpen(false)} className="rounded-md border border-line bg-white px-3 py-1 text-sm">Close</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-ink-soft">Activity</div>
              {historyLoading && activity.length === 0 && history.length === 0 && (
                <div className="py-6 text-center text-sm text-ink-soft">Loading…</div>
              )}
              {activity.length === 0 ? (
                <div className="py-6 text-center text-sm text-ink-soft">No changes yet — deleted rows show up here, with Undo.</div>
              ) : (
                <ul className="mt-2 space-y-2">
                  {activity.map((a) => (
                    <li key={a.id} className="rounded-lg border border-line bg-[#f9f8f6] p-3.5">
                      <div className="flex items-center justify-between gap-2 text-sm font-semibold">
                        <span>{a.label}</span>
                        {a.kind === "row_deleted" && (a.restored ? (
                          <span className="pill pill-grey shrink-0">Restored</span>
                        ) : (
                          <button onClick={() => void restoreRow(a.id)} className="shrink-0 rounded-md bg-ink px-2.5 py-1 text-xs font-semibold text-white">Undo</button>
                        ))}
                      </div>
                      <div className="mt-1 text-xs text-ink-soft">
                        {new Date(a.createdAt).toLocaleString("en-GB")}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-5 text-xs font-bold uppercase tracking-wider text-ink-soft">Jobs</div>
              {history.length === 0 ? (
                <div className="py-6 text-center text-sm text-ink-soft">No runs yet</div>
              ) : (
                <ul className="mt-2 space-y-2">
                  {history.map((j) => (
                    <li key={j.id} className="rounded-lg border border-line bg-[#f9f8f6] p-3.5">
                      <div className="flex items-center justify-between text-sm font-semibold">
                        <span>{j.type}</span>
                        <span className={`pill ${j.status === "done" ? "pill-green" : j.status === "failed" ? "pill-red" : j.status === "running" ? "pill-yellow" : "pill-grey"}`}>{j.status}</span>
                      </div>
                      <div className="mt-1 text-xs text-ink-soft">
                        {j.vendor ? `Vendor: ${j.vendor} · ` : ""}{new Date(j.createdAt).toLocaleString("en-GB")}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tools panel - Clay add-column panel */}
      {toolsOpen && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-transparent" onClick={() => setToolsOpen(false)} />
          <div className="animate-slide-in absolute right-0 top-0 flex h-full w-[35vw] min-w-[400px] max-w-[600px] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="font-bold">Tools</div>
              <button onClick={() => setToolsOpen(false)} className="rounded-md border border-line bg-white px-3 py-1 text-sm">Close</button>
            </div>
            <div className="border-b border-line px-5 py-3">
              <input
                value={toolsQuery}
                onChange={(e) => setToolsQuery(e.target.value)}
                placeholder="Search providers, enrichments, owners…"
                className="w-full rounded-md border border-line bg-white px-2.5 py-1.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/15"
              />
              <div className="mt-3 flex gap-4 overflow-x-auto">
                {TOOLS_TABS.map((t) => (
                  <button key={t} onClick={() => setToolsTab(t)}
                    className={`whitespace-nowrap border-b-2 px-1 py-1.5 text-sm ${toolsTab === t ? "border-accent font-semibold text-ink" : "border-transparent font-medium text-ink-soft hover:text-ink"}`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {toolsTab === "For you" && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      ["New in BeeBlast", "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"],
                      ["Build with AI", "M15 4V2m0 20v-2m7-13h2M2 7h2m14.5-3.5L20 2M4 20l1.5-1.5M19 15l-1.2 4.2L14 12l4.2-1.2L19 15zM7 10l.9 2.6L10.5 13.5 7.9 14.4 7 17l-.9-2.6L3.5 13.5l2.6-.9L7 10z"],
                      ["CRM connections", "M9 15l6-6M11 5l1.5-1.5a4.24 4.24 0 0 1 6 6L17 11M13 19l-1.5 1.5a4.24 4.24 0 0 1-6-6L7 13"],
                      ["Find emails", "M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5"],
                      ["Use cases", "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"],
                      ["Templates", "M4 4h16v16H4zM4 9h16M9 9v11"],
                    ] as Array<[string, string]>).map(([t, d]) => (
                      <button key={t} onClick={() => setToolsTab("Enrich")} className="flex items-center gap-2.5 rounded-lg border border-line bg-[#f9f8f6] px-3.5 py-3 text-left text-sm font-medium hover:bg-[#f0efec]">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-accent" aria-hidden="true"><path d={d} /></svg>
                        {t}
                      </button>
                    ))}
                  </div>
                  <div className="mt-5 inline-flex gap-1 rounded-full bg-[#f0f0ea] p-0.5 text-sm">
                    {(["Suggested", "Favorites", "Created by you"] as const).map((t) => (
                      <button key={t} onClick={() => setToolsSubTab(t)}
                        className={`rounded-full px-3 py-1 font-medium ${toolsSubTab === t ? "bg-white text-ink shadow-sm" : "text-ink-soft"}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                  {toolsSubTab === "Suggested" && (
                    <ActionList actions={suggestedActions} onAdd={addColumn} favorites={favorites} onToggleFav={toggleFavoriteAction} emptyText="No enrichments match your search." />
                  )}
                  {toolsSubTab === "Favorites" && (
                    <ActionList actions={favoriteActions} onAdd={addColumn} favorites={favorites} onToggleFav={toggleFavoriteAction} emptyText="No favorites yet - tap ☆ on an enrichment to pin it here." />
                  )}
                  {toolsSubTab === "Created by you" && (
                    <ActionList actions={createdActions} onAdd={addColumn} favorites={favorites} onToggleFav={toggleFavoriteAction} emptyText="No columns added yet - actions you add to this table appear here." />
                  )}
                </>
              )}
              {toolsTab === "Sources" && (
                <>
                  <p className="text-sm text-ink-soft">Sources add rows to a table. Searching is free — you pay only for the columns you run on a table.</p>
                  <div className="mt-3 space-y-1">
                    <Link href="/app/find/companies" className="block rounded-md px-3 py-2.5 hover:bg-[#f4f4f2]">
                      <div className="text-sm font-semibold">Find companies</div>
                      <div className="text-xs text-ink-soft">Source · By BeeBlast - Free</div>
                      {/* BF-02 follow-up: the Sources tab showed no description
                          for the two find actions (their ACTIONS descriptions
                          rendered nowhere). Same business-language line as the
                          panel rows. */}
                      <div className="mt-0.5 text-xs leading-snug text-ink-soft">{ACTIONS.find_company.description}</div>
                    </Link>
                    <Link href="/app/find/people" className="block rounded-md px-3 py-2.5 hover:bg-[#f4f4f2]">
                      <div className="text-sm font-semibold">Find people</div>
                      <div className="text-xs text-ink-soft">Source · By BeeBlast - Free</div>
                      <div className="mt-0.5 text-xs leading-snug text-ink-soft">{ACTIONS.find_people.description}</div>
                    </Link>
                  </div>
                </>
              )}
              {toolsTab === "Enrich" && (
                <>
                  <div className="flex flex-wrap gap-3 text-sm font-medium">
                    {([["popular", "Most popular in BeeBlast"], ["provider", "Browse by provider"], ["connections", "Connections"], ["favorites", "Favorites"]] as const).map(([k, label]) => (
                      <button key={k} onClick={() => setEnrichSection(k)} className={enrichSection === k ? "text-accent" : "text-ink-soft hover:text-ink"}>
                        {label}
                      </button>
                    ))}
                  </div>
                  {enrichSection === "popular" && (
                    <ActionList actions={suggestedActions} onAdd={addColumn} favorites={favorites} onToggleFav={toggleFavoriteAction} emptyText="No enrichments match your search." />
                  )}
                  {enrichSection === "all" && (
                    <ActionList actions={COLUMN_ACTIONS.filter(matchesQuery)} onAdd={addColumn} favorites={favorites} onToggleFav={toggleFavoriteAction} emptyText="No enrichments match your search." />
                  )}
                  {enrichSection === "favorites" && (
                    <ActionList actions={favoriteActions} onAdd={addColumn} favorites={favorites} onToggleFav={toggleFavoriteAction} emptyText="No favorites yet - tap ☆ on an enrichment to pin it here." />
                  )}
                  {enrichSection === "provider" && (
                    <div className="space-y-2">
                      {PROVIDER_GROUPS.map(([provider, keys]) => {
                        const acts = keys.filter(matchesQuery);
                        if (acts.length === 0) return null;
                        return (
                          <div key={provider}>
                            <div className="mt-3 text-xs font-bold uppercase tracking-wider text-ink-soft">{provider}</div>
                            <ActionList actions={acts} onAdd={addColumn} favorites={favorites} onToggleFav={toggleFavoriteAction} />
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {enrichSection === "connections" && (
                    <div className="mt-3 space-y-1">
                      <Link href="/app/find/companies" className="block rounded-md px-3 py-2.5 hover:bg-[#f4f4f2]">
                        <div className="text-sm font-semibold">Find companies</div>
                        <div className="text-xs text-ink-soft">Connected source · By BeeBlast</div>
                        {/* BF-02 follow-up: same description line as the Sources tab. */}
                        <div className="mt-0.5 text-xs leading-snug text-ink-soft">{ACTIONS.find_company.description}</div>
                      </Link>
                      <Link href="/app/find/people" className="block rounded-md px-3 py-2.5 hover:bg-[#f4f4f2]">
                        <div className="text-sm font-semibold">Find people</div>
                        <div className="text-xs text-ink-soft">Connected source · By BeeBlast</div>
                        <div className="mt-0.5 text-xs leading-snug text-ink-soft">{ACTIONS.find_people.description}</div>
                      </Link>
                      <Link href="/app/import" className="block rounded-md px-3 py-2.5 hover:bg-[#f4f4f2]">
                        <div className="text-sm font-semibold">Import data</div>
                        <div className="text-xs text-ink-soft">Connection · CSV file or BeeBlast table</div>
                      </Link>
                      <Link href="/app/settings/api-cli" className="block rounded-md px-3 py-2.5 hover:bg-[#f4f4f2]">
                        <div className="text-sm font-semibold">API and CLI</div>
                        <div className="text-xs text-ink-soft">Connection · workspace API key</div>
                      </Link>
                    </div>
                  )}
                  <button onClick={() => { setEnrichSection("all"); setToolsQuery(""); }} className="mt-3 w-full text-center text-sm font-medium text-ink-soft hover:text-ink">
                    View all enrichments
                  </button>
                </>
              )}
              {toolsTab === "Signals" && (
                <div className="space-y-1">
                  {["Job changes", "Company news", "Website visits"].map((s) => (
                    <div key={s} className="flex items-center gap-2 rounded-2xl px-3 py-2.5 opacity-70">
                      <span className="flex-1 text-sm font-semibold">{s}</span>
                      <span className="tag-upgrade">Upgrade</span>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-3.5 w-3.5" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
                    </div>
                  ))}
                  <p className="px-3 pt-2 text-xs text-ink-soft">Signals are gated on paid plans - see Pricing.</p>
                </div>
              )}
              {toolsTab === "Functions" && (
                <div>
                  <p className="text-sm text-ink-soft">Column setups you saved with “Save as function” in a column&apos;s menu. Adding one puts a column with that setup on this table — it runs and charges exactly like the original column.</p>
                  {(() => {
                    const q = toolsQuery.trim().toLowerCase();
                    const list = savedFunctions.filter((fn) => {
                      if (!q) return true;
                      const a = ACTIONS[fn.actionKey as ActionKey];
                      return fn.name.toLowerCase().includes(q) || (a ? a.label.toLowerCase().includes(q) : false);
                    });
                    if (list.length === 0) {
                      return (
                        <div className="mt-4 py-8 text-center text-sm text-ink-soft">
                          {savedFunctions.length === 0
                            ? "No saved functions yet — open a column's menu and choose “Save as function” to save its setup here."
                            : "No functions match your search."}
                        </div>
                      );
                    }
                    return (
                      <div className="mt-4 space-y-1">
                        {list.map((fn) => {
                          const a = ACTIONS[fn.actionKey as ActionKey];
                          if (!a) return null;
                          return (
                            <div key={fn.id} className="flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 hover:bg-cream">
                              <button onClick={() => void applyFunction(fn)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-sm font-semibold">{fn.name}</span>
                                  <span className="block truncate text-xs text-ink-soft">{a.typeLine}</span>
                                  <span className="mt-0.5 block text-xs leading-snug text-ink-soft">
                                    {a.label} · {a.credits === 0 ? "Free" : `${fmtCredits(a.credits)} ${creditWord(a.credits)}/row`}
                                  </span>
                                </span>
                              </button>
                              <button
                                onClick={() => void removeFunction(fn)}
                                title={`Remove function “${fn.name}”`}
                                aria-label={`Remove function ${fn.name}`}
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-soft hover:bg-[#efede8] hover:text-ink"
                              >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-3.5 w-3.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}
              {toolsTab === "Exports" && (
                <div className="space-y-2">
                  <button onClick={() => exportCsv(false)} className="block w-full rounded-2xl bg-cream px-4 py-3 text-left text-sm font-semibold ring-1 ring-line hover:bg-cream-dark">
                    Export to CSV - all rows
                  </button>
                  <button onClick={() => exportCsv(true)} className="block w-full rounded-2xl bg-cream px-4 py-3 text-left text-sm font-semibold ring-1 ring-line hover:bg-cream-dark">
                    Export verified emails only
                  </button>
                  <p className="px-1 pt-1 text-xs text-ink-soft">Your export downloads as a CSV file, ready to open in a spreadsheet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sculptor - Clay's left-docked assistant panel. The suggestion
          cards run the table's real add-column actions; the bottom input
          matches typed text to those same actions (Build) or answers
          with statistics computed from this table's rows (Analyze). */}
      {sculptorOpen && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-ink/30" onClick={() => setSculptorOpen(false)} />
          <div className="absolute left-0 top-0 flex h-full w-[35vw] min-w-[400px] max-w-[600px] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="flex items-center gap-2">
                <span className="font-bold">Sculptor</span>
                <span className="tag-beta">Beta</span>
              </div>
              <button onClick={() => setSculptorOpen(false)} className="rounded-md border border-line bg-white px-3 py-1 text-sm">Close</button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <p className="text-sm font-medium">I&apos;m Sculptor, your AI assistant for BeeBlast.</p>
              <p className="mt-1 text-sm text-ink-soft">I can help you build your table, find the right data, or troubleshoot anything in your way.</p>
              <div className="mt-3 rounded-lg bg-[#eef4ff] px-3.5 py-2.5 text-sm text-ink-soft">
                The suggestions below add real enrichment columns to this table ({rows.length} rows, {columns.length} added so far).
              </div>
              <div className="mt-5 text-sm font-semibold">Here are some examples of what I can do</div>
              <div className="mt-3 space-y-2">
                {sculptorSuggestions.map((k) => {
                  const a = ACTIONS[k];
                  const reason: Record<string, string> = {
                    find_email: "Start here: find a work email for every person before anything else can run.",
                    verify_email: "Verify found emails before outreach - dead addresses hurt deliverability and waste upgrade credits.",
                    enrich_person: "Fill in titles, seniority and profiles so you can target the right people.",
                    enrich_company: "Add company details (size, industry, revenue) to segment this list.",
                  };
                  return (
                    <div key={k} className="rounded-lg border border-line bg-[#f9f8f6] p-3.5">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        {a.label}
                        {!a.sellable && <LockedChip label={a.lockedNote ?? "Coming soon"} />}
                        <span className="ml-auto text-sm font-medium">{pricePerRowText(a.credits)}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-ink-soft">{reason[k]}</p>
                      <button
                        onClick={() => { if (a.sellable) { addColumn(k, { keepToolsOpen: true }); setSculptorOpen(false); setToolsOpen(true); setToolsTab("Enrich"); } }}
                        disabled={!a.sellable}
                        className="mt-2.5 rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {a.sellable ? `Add \u201c${a.label}\u201d column` : "Not available yet"}
                      </button>
                    </div>
                  );
                })}
                {sculptorSuggestions.length === 0 && (
                  <div className="py-6 text-center text-sm text-ink-soft">Every enrichment column is already on this table - nothing left to suggest.</div>
                )}
              </div>
              {sculptorChat.length > 0 && (
                <div className="mt-5 space-y-3 border-t border-line pt-4">
                  {sculptorChat.map((m, i) => (
                    <div key={i} className={m.role === "user" ? "text-right" : ""}>
                      <span className={`inline-block max-w-[90%] rounded-2xl px-3.5 py-2 text-left text-sm ${m.role === "user" ? "bg-ink text-white" : "bg-[#f9f8f6] ring-1 ring-line"}`}>{m.text}</span>
                      {m.actions && (
                        <div className="mt-2 space-y-1.5 text-left">
                          {m.actions.map((k) => {
                            const a = ACTIONS[k];
                            return (
                              <div key={k} className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2">
                                <span className="min-w-0 flex-1 truncate text-sm font-medium">{a.label}</span>
                                <span className="shrink-0 text-sm font-medium text-ink-soft">{pricePerRowText(a.credits)}</span>
                                {!a.sellable && <LockedChip label={a.lockedNote ?? "Coming soon"} />}
                                <button
                                  onClick={() => { if (a.sellable) { addColumn(k, { keepToolsOpen: true }); setSculptorOpen(false); setToolsOpen(true); setToolsTab("Enrich"); } }}
                                  disabled={!a.sellable}
                                  className="shrink-0 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  Add column
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="border-t border-line p-4">
              <div className="flex items-center gap-2">
                <input
                  value={sculptorQuery}
                  onChange={(e) => setSculptorQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") sculptorSend(); }}
                  placeholder="Ask questions and add enrichments..."
                  className="min-w-0 flex-1 rounded-md border border-line bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                />
                <span className="flex shrink-0 gap-1 rounded-full bg-[#f0f0ea] p-0.5 text-xs font-medium">
                  {(["build", "analyze"] as const).map((m) => (
                    <button key={m} onClick={() => setSculptorMode(m)}
                      className={`rounded-full px-2.5 py-1 capitalize ${sculptorMode === m ? "bg-white text-ink shadow-sm" : "text-ink-soft"}`}>
                      {m}
                    </button>
                  ))}
                </span>
                <button onClick={sculptorSend} title="Send" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent text-white hover:bg-accent-dark">➤</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ActionList({ actions, onAdd, favorites, onToggleFav, emptyText }: {
  actions: ActionKey[];
  onAdd: (k: ActionKey) => void;
  favorites: string[];
  onToggleFav: (k: string) => void;
  emptyText?: string;
}) {
  if (actions.length === 0) {
    return <div className="mt-4 py-8 text-center text-sm text-ink-soft">{emptyText ?? "No results"}</div>;
  }
  return (
    <div className="mt-4 space-y-1">
      {actions.map((k) => {
        const a = ACTIONS[k];
        const fav = favorites.includes(k);
        return (
          <div
            key={k}
            className={`flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 ${a.sellable ? "hover:bg-cream" : "opacity-60"}`}
          >
            <button
              onClick={() => a.sellable && onAdd(k)}
              disabled={!a.sellable}
              className={`flex min-w-0 flex-1 items-center gap-3 text-left ${a.sellable ? "" : "cursor-not-allowed"}`}
            >
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  {a.label}
                  {!a.sellable && <LockedChip label={a.lockedNote ?? "Coming soon"} />}
                  {!a.sellable && (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-3.5 w-3.5 text-ink-soft" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
                  )}
                </span>
                <span className="block truncate text-xs text-ink-soft">{a.typeLine}</span>
                {/* BF-02 (AUD-266 Slice C part 10): the panel used to show label
                    + typeLine + price only — nothing said what the action does
                    or what the customer gets. The ACTIONS description is now
                    plain business language (no supplier names, no internal
                    terms) and renders here. */}
                <span className="mt-0.5 block text-xs leading-snug text-ink-soft">{a.description}</span>
              </span>
              {a.providers && <span className="rounded-full bg-cream-dark px-2 py-0.5 text-xs">{a.providers}</span>}
              <span className="text-sm font-medium">{pricePerRowText(a.credits)}</span>
            </button>
            <button
              onClick={() => onToggleFav(k)}
              title={fav ? "Remove from favorites" : "Add to favorites"}
              className="shrink-0 rounded-full px-1.5 text-base leading-none hover:bg-cream-dark"
            >
              {fav ? "★" : "☆"}
            </button>
          </div>
        );
      })}
      {/* BF-02: the miss rule was only in the run-confirm dialog, never in
          the panel where the customer chooses the action. Same wording as
          the dialog (TableView run-confirm, ~line 2676). */}
      <p className="px-3 pt-2 text-xs text-ink-soft">Rows that come back “Not found” cost nothing — this is the most you will pay.</p>
    </div>
  );
}
