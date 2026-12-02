"use client";
import Link from "next/link";
import Badge from "@/components/ui/Badge";
import { fieldCls } from "@/components/ui/fields";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { filterPreviewRows, findTableName, selectFindRows, matchQualityOf, PREVIEW_CAP } from "@/lib/demo";
import { isFindSetup, parseTableFilters } from "@/lib/find-setup";
import { identityKeys } from "@/lib/dedupe";
import { canonicalRecord, storeKindForFind, storeNoun } from "@/lib/store-shared";
import { ACTIONS, creditWord, fmtCredits, type ActionKey } from "@/lib/pricing";
import {
  TEXT_OPERATORS, COUNTRY_OPERATORS, COUNT_OPERATORS, TENURES,
  type TextOperator, type CountOperator, type Tenure, type MatchGroupFilter, type TitleChip,
} from "@/lib/demo";


import { useToasts } from "./Toasts";
import FilterCatalog, { type CatalogDraft, type CatalogEntry, type CatalogRail } from "./FilterCatalog";
import { usePopoverDismiss } from "./usePopoverDismiss";
import { MultiTypeahead, SingleTypeahead } from "./Typeahead";
import { COUNTRIES, INDUSTRIES, JOB_TITLES, CITIES, REVENUE_RANGES, FOUNDED_OPTIONS, LANGUAGES, COMPANY_SIZES } from "@/lib/find-fields";
import { icpFindMapping } from "@/lib/icp-find";

// Clay field-map (29 Nov 2026): the 11 confirmed Seniority values, in
// Clay's recorded order — plus "Director", confirmed by the live Clay
// workflow trace (1 Dec 2026, AUD-216): the trial search accepted VP and
// Director as seniority values. Positioned after VP, before Head, per the
// trace's live order.
const SENIORITY = ["Founder", "Owner", "Board member", "Partner", "C-suite", "VP", "Director", "Head", "Manager", "Senior", "Mid-level", "Entry"];
// The Company type value list, shared by the flat form fields and the
// LAND-29 filter catalogue (one list, two surfaces). COMPANY_SIZES
// lives in lib/find-fields.ts (the ICP→Find mapping reads it too).
const COMPANY_TYPES = ["Private company", "Private limited company", "Public company", "Non-profit", "Partnership"];
const LOCATION_TYPES = ["City", "Country", "Metro area", "Postal code", "Region", "State or province"];

// LAND-23 (owner decision 2 Dec 2026 — MIRROR CLAY): the people save
// panel's AI-summary row — Clay's "Summarize LinkedIn profile". Ours is
// the ai_write action (free, AUD-271), created with a summary brief
// and labelled exactly as the panel names it.
const AI_SUMMARY_LABEL = "Summarize LinkedIn profile";
const AI_SUMMARY_BRIEF = "Summarize this person's LinkedIn profile in one or two sentences — their current role, background and experience.";

export type FindVariant = "standard" | "jobs" | "local" | "lookalikes";

const TITLES: Record<FindVariant, { companies: string; people: string }> = {
  standard: { companies: "Find Companies", people: "Find People" },
  jobs: { companies: "Find Jobs", people: "Find People" },
  local: { companies: "Find Local Businesses", people: "Find People" },
  lookalikes: { companies: "Find Company Lookalikes", people: "Find People" },
};

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <label id={`f-${id}`} className="block scroll-mt-4">
      <span className="text-sm font-medium">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

// Same shell as Field but a <div>: the multi-select typeahead carries its
// own buttons (chips, dropdown items), which must not sit inside a
// <label> — a label forwards clicks to its first control.
function FieldDiv({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div id={`f-${id}`} className="block scroll-mt-4">
      <span className="text-sm font-medium">{label}</span>
      <div className="mt-1">{children}</div>
    </div>
  );
}
/* Clay app control spec: 32px tall, 6px radius, white fill, 1px hairline
   border (#E8E6E1 family = border-line), 13px text (via .q-app text-sm). */
/* Field spec unified in components/ui/fields.ts (FIX WAVE F). */
const inputCls = `w-full ${fieldCls}`;

function GatedChip({ label }: { label: string }) {
  return <Badge variant="gated" title="Upgrade required">{label}</Badge>;
}

function ChipIcon({ name }: { name: "industry" | "country" | "size" | "description" }) {
  const common = "h-3 w-3 shrink-0";
  if (name === "industry") {
    return (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={common} aria-hidden="true"><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none" /></svg>);
  }
  if (name === "country") {
    return (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={common} aria-hidden="true"><path d="M12 21s-6.5-5.3-6.5-10.3a6.5 6.5 0 0 1 13 0C18.5 15.7 12 21 12 21z" /><circle cx="12" cy="10.6" r="2.3" /></svg>);
  }
  if (name === "size") {
    return (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className={common} aria-hidden="true"><path d="M9.5 4L7.5 20M16.5 4l-2 16M4.5 9h16M3.5 15h16" /></svg>);
  }
  return (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className={common} aria-hidden="true"><path d="M5 6h14M12 6v13" /></svg>);
}

function QuickChip({ label, target, icon, onAdd }: { label: string; target: string; icon?: "industry" | "country" | "size" | "description"; onAdd?: () => void }) {
  function go() {
    // AUD-232: on Find People a chip click ADDS A NEW row of that field
    // (AND semantics) instead of scrolling to + refocusing the flat field;
    // clicking again adds another row. The companies chips keep the old
    // scroll-and-focus behaviour (no row model there).
    if (onAdd) { onAdd(); return; }
    const el = document.getElementById(`f-${target}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    const input = el.querySelector("input, select, button:not([data-chip-remove])") as HTMLElement | null;
    input?.focus();
  }
  return (
    <button type="button" onClick={go} className="flex items-center gap-1.5 rounded-md border border-line bg-[#f9f8f6] px-2.5 py-1 text-xs font-medium text-ink hover:bg-[#efede8]">
      {icon && <ChipIcon name={icon} />}
      {label}
    </button>
  );
}

/* Clay preview headers carry a tiny column-type glyph before the label. */
function ThIcon({ type }: { type: "text" | "link" }) {
  if (type === "link") {
    return (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="mr-1.5 inline h-3 w-3 align-[-1px]" aria-hidden="true"><path d="M10 14a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 10a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg>);
  }
  return (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="mr-1.5 inline h-3 w-3 align-[-1px]" aria-hidden="true"><path d="M5 6h14M12 6v13" /></svg>);
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"
      className={`h-3 w-3 shrink-0 transition-transform ${open ? "rotate-90" : ""}`} aria-hidden="true">
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

// Grouped criteria (AUD-138, from the 30 Nov Mac 2 Clay capture):
// Find People criteria live in "People match:" groups — a count operator +
// count + tenure qualifier ("≥ 1 current experience is:") wrapping
// field/operator/value chips. Chip fields: Job title (12 operators,
// default "is similar to"), Seniority and Country ("is" only — their
// operator lists were NOT captured, so no dropdown is guessed for them).
// Groups combine with AND (ASSUMPTION — the capture did not record how
// two groups combine). Only Find People is grouped: the capture is
// People-only, so Find Companies keeps the flat form.
//
// AUD-234/235/236/237 (1 Dec 2026): the Country operator list WAS captured
// (is / is not / is empty / isn't empty), and Country rows sit at the TOP
// level of "People match", OUTSIDE the experience group — so country chips
// live in their own top-level state, not in a group. Company industry is
// its own experience-style group ("Company: Industry" chips) with its own
// count/tenure qualifier. Both are still evaluated by filterPreviewRows
// via the same matchGroups shape (see lib/demo).
type ChipField = "title" | "seniority" | "country" | "industry";
const CHIP_LABEL: Record<ChipField, string> = { title: "Job title", seniority: "Seniority", country: "Country", industry: "Company: Industry" };
// Target companies radio group (AUD-238, Clay's 3 values; reuses Tenure).
const TARGET_MODES: Array<{ value: Tenure; label: string }> = [
  { value: "current", label: "Currently work at" },
  { value: "past", label: "Previously worked at" },
  { value: "current or past", label: "Currently or previously worked at" },
];
interface Chip { id: string; field: ChipField; operator: TextOperator; value: string; disabled: boolean }
interface MatchGroup { id: string; op: CountOperator; count: number; tenure: Tenure; disabled: boolean; chips: Chip[] }
const newId = () => `c${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
const newGroup = (chips: Chip[] = []): MatchGroup => ({ id: newId(), op: "≥", count: 1, tenure: "current", disabled: false, chips });

// Small dropdown menu: button + absolutely positioned panel. Dismissal is
// the shared popover pattern (usePopoverDismiss in FindForm, group
// "find-dropdowns"): Escape or a click outside the [data-popover] subtree
// closes it; the toggle button inside the subtree closes it via onToggle.
// One `openMenu` id in the form owns all of them. (SW-05: the old
// fixed-backdrop span never received the clicks meant to dismiss it and
// Escape did nothing, so an open menu could not be closed.)
function Menu({ id, openId, onToggle, button, children, wide }: {
  id: string; openId: string | null; onToggle: (id: string) => void;
  button: React.ReactNode; children: React.ReactNode; wide?: boolean;
}) {
  const open = openId === id;
  return (
    <span className="relative inline-flex" data-popover="find-dropdowns">
      <button type="button" onClick={() => onToggle(id)} aria-expanded={open} aria-haspopup="menu"
        className="flex h-8 items-center gap-1 rounded-md border border-line bg-white px-2.5 text-sm font-medium hover:bg-[#f9f8f6]">
        {button}
      </button>
      {open && (
        <span role="menu" className={`absolute left-0 top-full z-30 mt-1 ${wide ? "w-72" : "w-52"} rounded-lg border border-line bg-white py-1 text-sm shadow-lg`}>
          {children}
        </span>
      )}
    </span>
  );
}

function MenuItem({ label, danger, disabled, onClick }: { label: string; danger?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" role="menuitem" disabled={disabled} onClick={onClick}
      className={`flex w-full items-center px-3 py-1.5 text-left hover:bg-[#f9f8f6] disabled:opacity-40 ${danger ? "text-[#b3261e]" : ""}`}>
      {label}
    </button>
  );
}

// Inline text/number editor used by chip values and the group count:
// commits on blur or Enter, reverts on Escape.
function InlineEdit({ value, type = "text", onCommit, className }: {
  value: string; type?: string; onCommit: (v: string) => void; className?: string;
}) {
  const [v, setV] = useState(value);
  const done = useRef(false);
  const commit = (val: string) => { if (done.current) return; done.current = true; onCommit(val); };
  return (
    <input autoFocus type={type} value={v} onChange={(e) => setV(e.target.value)}
      onBlur={() => commit(v)}
      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit(v); } if (e.key === "Escape") { e.preventDefault(); commit(value); } }}
      className={`h-8 rounded-md border border-line bg-white px-2 text-sm ${className ?? "w-40"}`} />
  );
}

function GripIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0 text-ink-soft" aria-hidden="true">
      <circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" />
      <circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" />
      <circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" />
    </svg>
  );
}

// Collapsible filter group, Clay shots 07/08: chevron + bold label row,
// optional Upgrade pill on the right, body revealed when expanded.
function FilterGroup({ title, pill, forceOpen, children }: {
  title: string;
  pill?: boolean;
  forceOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const isOpen = open || !!forceOpen;
  return (
    <div>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={isOpen}
        className="flex w-full items-center gap-2 py-2 text-left">
        <Chevron open={isOpen} />
        <span className="text-sm font-semibold">{title}</span>
        {pill && (
          <span className="ml-auto flex items-center gap-1 rounded-md bg-[#fdf0cd] px-2 py-0.5 text-[11px] font-semibold text-[#8a6d00]">
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-3 w-3" aria-hidden="true"><path d="M11 4l.95 4.05L16 9l-4.05.95L11 14l-.95-4.05L6 9l4.05-.95L11 4zM18.5 13l.6 2.4L21.5 16l-2.4.6-.6 2.4-.6-2.4-2.4-.6 2.4-.6.6-2.4z" /></svg>
            Upgrade
          </span>
        )}
      </button>
      {isOpen && <div className="space-y-3 pb-2 pt-1">{children}</div>}
    </div>
  );
}

export default function FindForm({ kind, variant = "standard", rerunTableId, fromTableId, toStore, fromStore, fromIcp }: { kind: "companies" | "people"; variant?: FindVariant; rerunTableId?: string; fromTableId?: string; toStore?: boolean; fromStore?: boolean; fromIcp?: boolean }) {
  const router = useRouter();
  const { push } = useToasts();
  const [f, setF] = useState<Record<string, string>>({});
  // Grouped criteria (AUD-138, people only): the primary group (groups[0])
  // is the source of truth for Job title / Seniority — the flat
  // inputs below read their values back from it and write into it.
  const [groups, setGroups] = useState<MatchGroup[]>([]);
  // Country chips live at the TOP level of "People match", OUTSIDE the
  // experience group (AUD-235, Clay field-map). Industry chips live in
  // their own experience-style group (AUD-237, "Company: Industry").
  const [topCountry, setTopCountry] = useState<Chip[]>([]);
  const [industryGroups, setIndustryGroups] = useState<MatchGroup[]>([]);
  // Target companies radio (AUD-238): Currently work at (default) /
  // Previously worked at / Currently or previously worked at.
  const [targetMode, setTargetMode] = useState<Tenure>("current");
  // Provider combobox (AUD-231): only "Clay" in this workspace; more
  // appear when providers connect (no provider surface exists yet).
  const [provider, setProvider] = useState("Clay");
  // Excluded people "+ Add" input (AUD-239): opened by the button inside
  // the collapsible row; the comma-separated value still excludes.
  const [excludedAddOpen, setExcludedAddOpen] = useState(false);
  // AUD-317: re-run mode — this form was opened from a find-created
  // table's "Find setup"; the table's stored setup loads into the form
  // and Apply offers Clay's Add / Replace choice for that table.
  const [rerunTable, setRerunTable] = useState<{ id: string; name: string; rows: number } | null>(null);
  const [applyMode, setApplyMode] = useState<"add" | "replace" | null>(null);
  const [applyMenuOpen, setApplyMenuOpen] = useState(false);
  const [applying, setApplying] = useState(false);
  const rerunLoadedRef = useRef(false);
  // AUD-265 Slice B: the companies→people bridge — a Companies table's
  // "Find people" action opens this form with ?fromTable=<id>; the
  // table's companies load into Target companies once, through the
  // same rows → terms path as "+ Add → Select table" (AUD-318).
  const fromTableLoadedRef = useRef(false);
  // LAND-41: the store bridge — the Companies STORE's "Find people"
  // action opens this form with ?fromStore=1 and the chosen company
  // StoreRecord ids stashed in sessionStorage (the store has no table
  // id to put in the URL); the records load into Target companies once,
  // through the same rows → terms path as the table bridge.
  const fromStoreLoadedRef = useRef(false);
  // LAND-50 (AUD-265 Slice B remainder): the ICP bridge — the Hub's
  // "Find companies/people with this ICP" actions open this form with
  // ?fromIcp=1; the workspace's saved targeting fields load once,
  // mapped by lib/icp-find.ts and restored through the same
  // applyFiltersRecord path as a saved search. The note state drives
  // the banner under the header: what was applied, and — just as
  // important — what the ICP holds that Find has no filter for, so
  // the screen never implies the whole ICP came across.
  const fromIcpLoadedRef = useRef(false);
  const [icpNote, setIcpNote] = useState<{ applied: string[]; unmapped: { label: string; reason: string }[]; empty: boolean } | null>(null);
  // AUD-318: Target companies "+ Add" sources (Select table / Select
  // segment / Enter list of URLs).
  const [targetAddOpen, setTargetAddOpen] = useState(false);
  const [targetAddView, setTargetAddView] = useState<null | "urls" | "table" | "segment">(null);
  const [targetUrlsText, setTargetUrlsText] = useState("");
  const [targetTables, setTargetTables] = useState<Array<{ id: string; name: string; rows: number }>>([]);
  const [targetTablesLoaded, setTargetTablesLoaded] = useState(false);
  const [targetSearches, setTargetSearches] = useState<Array<{ id: string; name: string; filters: string }>>([]);
  const [targetSearchesLoaded, setTargetSearchesLoaded] = useState(false);
  const [targetBusy, setTargetBusy] = useState(false);
  // LAND-34: a Table seed source reads the table's rows before its
  // companies can become the similarity seeds.
  const [seedBusy, setSeedBusy] = useState(false);
  // LAND-30: lineage for the workbook Overview canvas. When companies
  // are loaded into Target companies FROM a table (the bridge's
  // ?fromTable= load, or "+ Add → Select table"), remember which table
  // contributed which term; the saved setup then records sourceTableIds
  // — the tables this find's target companies actually came from — so
  // the canvas can draw the companies → people edge from a real record.
  // Removing a chip prunes a table whose terms are all gone (the
  // filters memo derives the live id set from the terms still present).
  const [termSources, setTermSources] = useState<Record<string, string[]>>({});
  const [excludedAddText, setExcludedAddText] = useState("");
  const [creating, setCreating] = useState(false);
  // AUD-299 (owner directive, 2 Dec): the save flow mirrors Clay's shape —
  // a blue Continue (fixed bottom-right) swaps the criteria column for the
  // save panel in the same column; the panel's footer is Back + Save.
  // `findStage` is which face the left column shows; `saveDestView` is the
  // panel's internal view (the three blocks / the existing-table picker);
  // `destSel` is the destination the footer Save performs — a new table or
  // the saved store. The existing-table destination keeps its own picker
  // plus the AUD-266 confirm dialog, as shipped.
  const [findStage, setFindStage] = useState<"criteria" | "save">("criteria");
  // LAND-51 (owner correction 2 Dec 19:27): the filters key of the last
  // save attempt whose run came back empty. While the current filters
  // still equal that key, the zero state states the RUN's outcome
  // ("No … matched this search. Nothing was saved.") instead of pointing
  // at a next step; any filter change clears it implicitly.
  const [ranEmptyKey, setRanEmptyKey] = useState<string | null>(null);
  const [saveDestView, setSaveDestView] = useState<"menu" | "tables">("menu");
  // LAND-41: opened from a store page's Find button (?toStore=1) — the
  // save panel's destination starts on the saved store, per the owner's
  // 1 Dec store spec (the Find button's save target is that store).
  const [destSel, setDestSel] = useState<"new" | "store">(toStore ? "store" : "new");
  // AUD-294: the save panel's three blocks (Clay's shape, Step 3/6 of
  // the workflow trace). Block 1 — how many: "max" (everything the
  // preview shows) or "custom" + a number field; for people also a
  // per-company cap. Block 3 — enrichments ticked to run on create.
  const [limitMode, setLimitMode] = useState<"max" | "custom">("max");
  const [customCount, setCustomCount] = useState("");
  const [perCompanyInput, setPerCompanyInput] = useState("10");
  // LAND-23 (owner decision 2 Dec 2026 — MIRROR CLAY): on the people
  // panel, Enrich person starts ticked and is locked on (enforced in
  // the effective selection at the block-3 defs, not just here), and
  // the AI summary starts ticked. Companies keeps the AUD-294 default:
  // nothing pre-ticked.
  const [enrichSel, setEnrichSel] = useState<ReadonlySet<string>>(
    () => (kind === "people" ? new Set(["enrich_person", "ai_write"]) : new Set()),
  );
  const [tablesList, setTablesList] = useState<Array<{ id: string; name: string; rows: number; createdAt: string; kind: string }>>([]);
  const [tablesHidden, setTablesHidden] = useState(0);
  const [tablesLoaded, setTablesLoaded] = useState(false);
  const [appendingId, setAppendingId] = useState<string | null>(null);
  // AUD-266 SP-06: the pre-charge confirm for "Save to existing table" —
  // the picker only asks; the dialog below states the exact outcome
  // (new / already there / total) before any credit moves.
  const [appendPreview, setAppendPreview] = useState<{ tableId: string; tableName: string; tableRows: number; total: number; added: number; skipped: number; perRow: number; charged: number; balance: number } | null>(null);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  // AUD-287 Slice 1: the saved-store destination. `storeOwned` aligns
  // with previewRows (true = already in People/Companies) and comes from
  // POST /api/store/check whenever the preview set changes; null means
  // "not checked" — the screen then shows no tags and claims nothing.
  // `storePlan` is the save-preview the destination menu quotes (the
  // same plan the save performs); null = not loaded or the call failed,
  // in which case the menu item shows no counts and never guesses.
  const [storeOwned, setStoreOwned] = useState<boolean[] | null>(null);
  const [storePlan, setStorePlan] = useState<{ total: number; added: number; alreadyOwned: number; unkeyed: number } | null>(null);
  const [storeSaving, setStoreSaving] = useState(false);
  const [criteriaOpen, setCriteriaOpen] = useState(true);
  const [criteriaBodyOpen, setCriteriaBodyOpen] = useState(true);
  const [suggestedHidden, setSuggestedHidden] = useState(false);
  const [queryOpen, setQueryOpen] = useState(false);
  const [criteriaQuery, setCriteriaQuery] = useState("");
  // LAND-29: the "Search filters" box opens Clay's filter catalogue
  // (standard variant only — the other variants' catalogues were never
  // captured, so their box keeps the type-to-hide-fields behaviour).
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<"filters" | "query">("filters");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [editingChip, setEditingChip] = useState<{ groupId: string; chipId: string } | null>(null);
  const [editingCount, setEditingCount] = useState<string | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [saveDesc, setSaveDesc] = useState("");
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [savedSearches, setSavedSearches] = useState<Array<{ id: string; name: string; description: string | null; filters: string }>>([]);
  const [savedLoaded, setSavedLoaded] = useState(false);
  // AUD-293: which saved-search row has its delete armed (first click arms,
  // second click deletes — the same armed two-click pattern as Hub deletes).
  const [deleteArmedId, setDeleteArmedId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [upgradedSearch, setUpgradedSearch] = useState<boolean>(() => {
    try { return window.localStorage.getItem("quarry:upgraded-search") !== "off"; } catch { return true; }
  });
  const toggleMenu = (id: string) => setOpenMenu((cur) => (cur === id ? null : id));
  // SW-05: standard popover dismissal for every menu on this screen (the
  // TableView/AppShell pattern) — Escape or a click outside the menu's
  // [data-popover] group closes it; each toggle lives inside its group, so
  // it still closes its own menu via its onClick. One group per menu
  // family, so opening one menu dismisses the others.
  usePopoverDismiss(openMenu !== null, () => setOpenMenu(null), "find-dropdowns");
  usePopoverDismiss(saveMenuOpen, () => setSaveMenuOpen(false), "find-save-searches");
  usePopoverDismiss(applyMenuOpen, () => setApplyMenuOpen(false), "find-rerun-apply");
  usePopoverDismiss(targetAddOpen, () => setTargetAddOpen(false), "find-target-add");
  usePopoverDismiss(settingsOpen, () => setSettingsOpen(false), "find-search-settings");
  usePopoverDismiss(catalogOpen, () => setCatalogOpen(false), "find-filter-catalog");
  // AUD-299: the save panel is not a popover — like Clay's, it stays until
  // Back or Save, so it has no outside-click/Escape dismissal.
  const openSavePanel = () => {
    setCatalogOpen(false);
    setSaveDestView("menu");
    // LAND-41: a store-opened find (?toStore=1) opens the panel on the
    // store destination every time; any other find keeps AUD-299's
    // new-table default.
    setDestSel(toStore ? "store" : "new");
    setCriteriaOpen(true);
    setFindStage("save");
    void loadStorePlan();
  };
  const closeSavePanel = () => { setFindStage("criteria"); setSaveDestView("menu"); };
  const criteriaSearchRef = useRef<HTMLInputElement>(null);
  function scrollToField(target: string) {
    const el = document.getElementById(`f-${target}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    const input = el.querySelector("input, select, button:not([data-chip-remove])") as HTMLElement | null;
    input?.focus();
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpenMenu(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    try {
      const t = new URLSearchParams(window.location.search).get("title");
      if (t && kind === "people") upsertChip("title", t);
      else if (t) setF((prev) => ({ ...prev, title: t }));
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  // Multi-select typeaheads (companies) store their values in the same
  // comma-separated filter strings the free-text boxes used — the
  // preview/API matching already splits on commas with OR semantics, so
  // the filter behaviour is unchanged.
  const csvValues = (s?: string) => (s ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  const setCsv = (k: string) => (vals: string[]) => setF({ ...f, [k]: vals.join(", ") });

  // --- grouped criteria helpers (people) ---------------------------------
  const pruneEmpty = (gs: MatchGroup[]) => gs.filter((g) => g.chips.length > 0);
  function upsertChip(field: ChipField, value: string, operator?: TextOperator) {
    // AUD-218: do NOT trim the value here. SingleTypeahead is controlled by
    // the chip value, so trimming on every keystroke stripped the space
    // between words as it was typed ("HR Director" -> "HRDirector").
    // Matching trims at match time (matchText / termsOf in lib/demo), so a
    // stored trailing space while typing is harmless; only a whitespace-only
    // value counts as empty.
    //
    // AUD-232 (row model): the flat field edits the MOST RECENTLY ADDED
    // row of that field, never the first chip. A suggested-filter chip
    // click adds a new row; re-typing then fills that row while earlier
    // rows keep their values. (Country / industry have their own
    // top-level / group state — see setCountryValues / setIndustryValues.)
    const v = value;
    const empty = v.trim() === "";
    if (field === "country") {
      setTopCountry((prev) => {
        if (empty) return [];
        const existing = prev.find((c) => c.value === v);
        if (existing) return prev;
        return [{ id: newId(), field: "country", operator: operator ?? "is", value: v, disabled: false }];
      });
      return;
    }
    if (field === "industry") {
      setIndustryGroups((prev) => {
        const base = prev.length > 0 ? prev : [newGroup()];
        const g0 = base[0];
        const chips = g0.chips.filter((c) => c.field !== "industry");
        if (!empty) {
          const last = [...g0.chips].reverse().find((c) => c.field === "industry");
          chips.push({
            id: last?.id ?? newId(), field: "industry",
            operator: operator ?? last?.operator ?? "is",
            value: v, disabled: last?.disabled ?? false,
          });
        }
        return pruneEmpty([{ ...g0, chips }, ...base.slice(1)]);
      });
      return;
    }
    setGroups((prev) => {
      const base = prev.length > 0 ? prev : [newGroup()];
      const g0 = base[0];
      let chips: Chip[];
      if (field === "seniority") {
        // Seniority is multi-value: one chip per selected value.
        chips = g0.chips.filter((c) => !(c.field === "seniority" && c.value === v));
        if (!empty) chips = [...chips, { id: newId(), field, operator: "is", value: v, disabled: false }];
      } else {
        // Title: patch the LAST title row (the one the flat field edits);
        // clearing it removes that row only, never the first chip.
        const others = g0.chips.filter((c) => c.field !== "title");
        const titles = g0.chips.filter((c) => c.field === "title");
        const last = titles[titles.length - 1];
        chips = [...others, ...titles.slice(0, -1)];
        if (!empty) {
          chips = [...chips, {
            id: last?.id ?? newId(), field,
            operator: operator ?? last?.operator ?? "is similar to",
            value: v, disabled: last?.disabled ?? false,
          }];
        }
      }
      return pruneEmpty([{ ...g0, chips }, ...base.slice(1)]);
    });
  }
  function toggleSeniority(value: string) {
    const chips0 = groups[0]?.chips ?? [];
    const has = chips0.some((c) => c.field === "seniority" && c.value === value);
    if (has) {
      setGroups((prev) => pruneEmpty(prev.map((g, i) => (i === 0 ? { ...g, chips: g.chips.filter((c) => !(c.field === "seniority" && c.value === value)) } : g))));
    } else {
      // AUD-232: a chip click may have added an empty seniority row —
      // fill it instead of adding a second row for the same value.
      const emptyChip = chips0.find((c) => c.field === "seniority" && c.value.trim() === "");
      if (emptyChip && groups[0]) patchChip(groups[0].id, emptyChip.id, { value });
      else upsertChip("seniority", value);
    }
  }
  // AUD-232: a suggested-filter chip click ADDS A NEW row of that field
  // (AND semantics). Select-type rows auto-fill Clay's observed starter
  // value (AUD-236 Country → "France", AUD-237 Industry → "Accounting");
  // Job title / Seniority rows start empty for the user to fill.
  function addChipRow(field: ChipField) {
    if (field === "country") {
      setTopCountry((prev) => [...prev, { id: newId(), field: "country", operator: "is", value: "France", disabled: false }]);
      return;
    }
    if (field === "industry") {
      setIndustryGroups((prev) => {
        const base = prev.length > 0 ? prev : [newGroup()];
        const g0 = base[0];
        return [{ ...g0, chips: [...g0.chips, { id: newId(), field: "industry", operator: "is", value: "Accounting", disabled: false }] }, ...base.slice(1)];
      });
      return;
    }
    setGroups((prev) => {
      const base = prev.length > 0 ? prev : [newGroup()];
      const g0 = base[0];
      const chip: Chip = field === "title"
        ? { id: newId(), field, operator: "is similar to", value: "", disabled: false }
        : { id: newId(), field, operator: "is", value: "", disabled: false };
      return [{ ...g0, chips: [...g0.chips, chip] }, ...base.slice(1)];
    });
  }
  const primaryChips = (field: ChipField) => (groups[0]?.chips ?? []).filter((c) => c.field === field);
  // AUD-232: the flat field shows/edits the LAST row of its field (the
  // most recently added), not the first.
  const flatValue = (field: ChipField) => {
    const cs = primaryChips(field);
    return cs[cs.length - 1]?.value ?? "";
  };
  const flatSeniority = () => primaryChips("seniority").map((c) => c.value);
  // Country is a multi-select in Clay (typeahead over the full country
  // list): the flat field edits ALL top-level country chips (AUD-235),
  // keeping chips that are already there (and their disabled state).
  const countryValues = () => topCountry.map((c) => c.value);
  function setCountryValues(next: string[]) {
    setTopCountry((prev) => {
      const existing = new Map(prev.map((c) => [c.value, c]));
      return next.map((v) => existing.get(v) ?? { id: newId(), field: "country" as const, operator: "is" as TextOperator, value: v, disabled: false });
    });
  }
  function patchTopCountry(chipId: string, patch: Partial<Chip>) {
    setTopCountry((prev) => prev.map((c) => (c.id === chipId ? { ...c, ...patch } : c)));
  }
  function removeTopCountry(chipId: string) {
    setTopCountry((prev) => prev.filter((c) => c.id !== chipId));
  }
  // Company industry (AUD-237): the flat typeahead edits ALL industry
  // chips of the industry group, keeping chips already there.
  const industryValues = () => (industryGroups[0]?.chips ?? []).filter((c) => c.field === "industry").map((c) => c.value);
  function setIndustryValues(next: string[]) {
    setIndustryGroups((prev) => {
      const base = prev.length > 0 ? prev : [newGroup()];
      const g0 = base[0];
      const existing = new Map(g0.chips.filter((c) => c.field === "industry").map((c) => [c.value, c]));
      const chips = [
        ...g0.chips.filter((c) => c.field !== "industry"),
        ...next.map((v) => existing.get(v) ?? { id: newId(), field: "industry" as const, operator: "is" as TextOperator, value: v, disabled: false }),
      ];
      return pruneEmpty([{ ...g0, chips }, ...base.slice(1)]);
    });
  }
  function patchIndustryGroup(groupId: string, patch: Partial<MatchGroup>) {
    setIndustryGroups((prev) => prev.map((g) => (g.id === groupId ? { ...g, ...patch } : g)));
  }
  function patchIndustryChip(groupId: string, chipId: string, patch: Partial<Chip>) {
    setIndustryGroups((prev) => prev.map((g) => (g.id === groupId ? { ...g, chips: g.chips.map((c) => (c.id === chipId ? { ...c, ...patch } : c)) } : g)));
  }
  function removeIndustryChip(groupId: string, chipId: string) {
    setIndustryGroups((prev) => pruneEmpty(prev.map((g) => (g.id === groupId ? { ...g, chips: g.chips.filter((c) => c.id !== chipId) } : g))));
  }
  function duplicateIndustryChip(groupId: string, chipId: string) {
    setIndustryGroups((prev) => prev.map((g) => {
      if (g.id !== groupId) return g;
      const chip = g.chips.find((c) => c.id === chipId);
      if (!chip) return g;
      return { ...g, chips: [...g.chips, { ...chip, id: newId() }] };
    }));
  }
  function moveIndustryChipToNewGroup(groupId: string, chipId: string) {
    setIndustryGroups((prev) => {
      const src = prev.find((g) => g.id === groupId);
      const chip = src?.chips.find((c) => c.id === chipId);
      if (!src || !chip) return prev;
      const rest = pruneEmpty(prev.map((g) => (g.id === groupId ? { ...g, chips: g.chips.filter((c) => c.id !== chipId) } : g)));
      return [...rest, newGroup([{ ...chip }])];
    });
  }
  function duplicateIndustryGroup(groupId: string) {
    setIndustryGroups((prev) => {
      const src = prev.find((g) => g.id === groupId);
      if (!src) return prev;
      return [...prev, { ...src, id: newId(), chips: src.chips.map((c) => ({ ...c, id: newId() })) }];
    });
  }
  function removeIndustryGroup(groupId: string) {
    setIndustryGroups((prev) => prev.filter((g) => g.id !== groupId));
  }
  // Target companies (AUD-238): the chips' remove-list.
  function removeTargetUrl(v: string) {
    setF((prev) => ({ ...prev, targetCompanies: csvValues(prev.targetCompanies).filter((x) => x !== v).join(", ") }));
  }
  // AUD-318: one pasted/typed value → the term the matcher looks for.
  // A company page URL keeps its company slug (linkedin.com/company/x →
  // "x"); any other URL or domain reduces to its host; a plain company
  // name is kept as typed.
  function normalizeTargetTerm(raw: string): string {
    const s = raw.trim();
    if (!s) return "";
    const looksUrl = /^(https?:\/\/|www\.)/i.test(s) || /linkedin\.com/i.test(s) || /^[^\s]+\.[a-z]{2,}([/?#].*)?$/i.test(s);
    if (!looksUrl) return s;
    const bare = s.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "");
    const li = bare.match(/linkedin\.com\/company\/([^/?#]+)/);
    if (li) return li[1].replace(/-/g, " ").trim();
    return bare.split(/[/?#]/)[0].trim();
  }
  // LAND-30: remember that a table contributed these target terms, so
  // the saved setup can record the lineage (see termSources above).
  // Terms are keyed by their normalized, lowercased form — the same
  // form the chip list carries.
  function noteTableTerms(rawTerms: string[], tableId: string) {
    setTermSources((prev) => {
      const next = { ...prev };
      for (const raw of rawTerms) {
        const term = normalizeTargetTerm(raw).toLowerCase();
        if (!term) continue;
        const cur = next[term] ?? [];
        if (!cur.includes(tableId)) next[term] = [...cur, tableId];
      }
      return next;
    });
  }
  // Merge terms from any "+ Add" source into the target list, deduped
  // case-insensitively against what is already there. Returns how many
  // were actually new.
  function addTargetTerms(rawTerms: string[]): number {
    const fresh: string[] = [];
    const seen = new Set(csvValues(f.targetCompanies).map((v) => v.toLowerCase()));
    for (const raw of rawTerms) {
      const term = normalizeTargetTerm(raw);
      if (!term || seen.has(term.toLowerCase())) continue;
      seen.add(term.toLowerCase());
      fresh.push(term);
    }
    if (fresh.length > 0) {
      setF((prev) => ({ ...prev, targetCompanies: [...csvValues(prev.targetCompanies), ...fresh].join(", ") }));
    }
    return fresh.length;
  }
  function commitTargetUrls() {
    const added = addTargetTerms(targetUrlsText.split(/[\n,]+/));
    setTargetUrlsText("");
    setTargetAddView(null);
    if (added === 0) push("Nothing new to add", "Those companies are already in Target companies.");
  }
  async function loadTargetTables() {
    const res = await fetch("/api/tables");
    const data = (await res.json().catch(() => ({}))) as { tables?: Array<{ id: string; name: string; kind?: string; rows?: number }> };
    if (res.ok && Array.isArray(data.tables)) {
      setTargetTables(data.tables.filter((t) => t.kind === "company").map((t) => ({ id: t.id, name: t.name, rows: t.rows ?? 0 })));
    }
    setTargetTablesLoaded(true);
  }
  async function loadTargetSearches() {
    const res = await fetch("/api/find/saved-searches?kind=companies");
    const data = (await res.json().catch(() => ({}))) as { searches?: Array<{ id: string; name: string; filters: string }> };
    if (res.ok && Array.isArray(data.searches)) setTargetSearches(data.searches);
    setTargetSearchesLoaded(true);
  }
  // One rows → target-terms path, shared by "+ Add → Select table"
  // (AUD-318) and the companies-table bridge (AUD-265 Slice B): each
  // row contributes its domain, or its name when it has no domain.
  function targetTermsFromTableRows(rows: Array<{ data: unknown }>): string[] {
    const terms: string[] = [];
    for (const r of rows) {
      try {
        // The rows route returns each row's data already parsed.
        const d = (typeof r.data === "string" ? JSON.parse(r.data) : r.data) as Record<string, unknown>;
        const term = (typeof d.domain === "string" && d.domain.trim()) || (typeof d.company === "string" && d.company.trim()) || "";
        if (term) terms.push(term);
      } catch { /* skip unreadable rows */ }
    }
    return terms;
  }
  // "Select table": the chosen Companies table's companies become
  // targets — each row contributes its domain, or its name when it has
  // no domain.
  async function pickTargetTable(t: { id: string; name: string }) {
    setTargetBusy(true);
    try {
      const res = await fetch(`/api/tables/${t.id}/rows`);
      const data = (await res.json().catch(() => ({}))) as { rows?: Array<{ data: unknown }> };
      if (!res.ok || !Array.isArray(data.rows)) { push("Could not read that table", "Its companies could not be loaded."); return; }
      const terms = targetTermsFromTableRows(data.rows);
      noteTableTerms(terms, t.id);
      const added = addTargetTerms(terms);
      setTargetAddView(null);
      if (added === 0) push("Nothing new to add", `Every company in “${t.name}” is already in Target companies.`);
    } catch {
      push("Could not read that table", "Check your connection and try again.");
    } finally {
      setTargetBusy(false);
    }
  }
  // "Select segment": our segments are saved Companies searches — the
  // search's companies, resolved with the same selection the Find
  // preview uses, become targets. (The old Segments page only re-listed
  // tables and was removed; nothing is resurrected here.)
  function pickTargetSegment(s: { id: string; name: string; filters: string }) {
    let parsed: Record<string, string | string[] | undefined> = {};
    try { parsed = JSON.parse(s.filters || "{}") as Record<string, string | string[] | undefined>; } catch { parsed = {}; }
    const rows = filterPreviewRows("companies", parsed, Number.MAX_SAFE_INTEGER);
    const added = addTargetTerms(rows.map((r) => r.domain || r.company).filter(Boolean));
    setTargetAddView(null);
    if (added === 0) push("Nothing new to add", `The companies in “${s.name}” are already in Target companies, or it matches none.`);
  }
  // LAND-34: lookalikes seed sources (Clay's Similarity "Starting
  // companies"). Whichever source is picked, the resolved seed companies
  // land in f.seedTerms (domains or names, the rows→terms conventions
  // above), which is the one record the evaluator reads — so the
  // preview, a saved search and /api/find all score the same seeds.
  function setSeedSource(src: "table" | "segment" | "urls") {
    setF((prev) => ({ ...prev, seedSource: src }));
    if (src === "table" && !targetTablesLoaded) void loadTargetTables();
    if (src === "segment" && !targetSearchesLoaded) void loadTargetSearches();
  }
  async function pickSeedTable(t: { id: string; name: string }) {
    setSeedBusy(true);
    try {
      const res = await fetch(`/api/tables/${t.id}/rows`);
      const data = (await res.json().catch(() => ({}))) as { rows?: Array<{ data: unknown }> };
      if (!res.ok || !Array.isArray(data.rows)) { push("Could not read that table", "Its companies could not be loaded."); return; }
      const terms = [...new Set(targetTermsFromTableRows(data.rows))].slice(0, 15000);
      setF((prev) => ({ ...prev, seedSource: "table", seedTableId: t.id, seedTableName: t.name, seedSegmentId: "", seedSegmentName: "", seedTerms: terms.join(", ") }));
      if (terms.length === 0) push("No companies in that table", "Pick a table with company rows to start from.");
    } catch {
      push("Could not read that table", "Check your connection and try again.");
    } finally {
      setSeedBusy(false);
    }
  }
  // A segment is a saved Companies search (the AUD-318 mapping): the
  // search's companies, resolved with the same selection the Find
  // preview uses, become the seeds.
  function pickSeedSegment(s: { id: string; name: string; filters: string }) {
    let parsed: Record<string, string | string[] | undefined> = {};
    try { parsed = JSON.parse(s.filters || "{}") as Record<string, string | string[] | undefined>; } catch { parsed = {}; }
    const rows = filterPreviewRows("companies", parsed, Number.MAX_SAFE_INTEGER);
    const terms = [...new Set(rows.map((r) => r.domain || r.company).filter(Boolean))].slice(0, 15000);
    setF((prev) => ({ ...prev, seedSource: "segment", seedSegmentId: s.id, seedSegmentName: s.name, seedTableId: "", seedTableName: "", seedTerms: terms.join(", ") }));
    if (terms.length === 0) push("That search matches no companies", "Its companies would be the starting set, and it has none.");
  }
  // List of URLs: up to 10 companies (Clay's cap), each entry reduced
  // the AUD-318 way — a LinkedIn company URL to its slug, any other URL
  // or domain to its host, a plain company name kept as typed.
  function editSeedUrls(text: string) {
    const terms: string[] = [];
    const seen = new Set<string>();
    for (const raw of text.split(/[\n,]+/)) {
      const t = normalizeTargetTerm(raw);
      if (t && !seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); terms.push(t); }
    }
    setF((prev) => ({ ...prev, seedSource: "urls", seedUrls: text, seedTerms: terms.slice(0, 10).join(", "), seedCompany: "", seedDomain: "" }));
  }
  // Excluded people (AUD-239): commit the "+ Add" input into the
  // comma-separated exclusion value (the value itself still excludes).
  function commitExcludedAdd() {
    const vals = excludedAddText.split(",").map((x) => x.trim()).filter(Boolean);
    if (vals.length > 0) {
      setF((prev) => {
        const cur = csvValues(prev.excludedPeople);
        const next = [...cur, ...vals.filter((v) => !cur.includes(v))];
        return { ...prev, excludedPeople: next.join(", ") };
      });
    }
    setExcludedAddText("");
  }
  function removeExcludedPerson(v: string) {
    setF((prev) => ({ ...prev, excludedPeople: csvValues(prev.excludedPeople).filter((x) => x !== v).join(", ") }));
  }
  function patchGroup(groupId: string, patch: Partial<MatchGroup>) {
    setGroups((prev) => prev.map((g) => (g.id === groupId ? { ...g, ...patch } : g)));
  }
  function patchChip(groupId: string, chipId: string, patch: Partial<Chip>) {
    setGroups((prev) => prev.map((g) => (g.id === groupId ? { ...g, chips: g.chips.map((c) => (c.id === chipId ? { ...c, ...patch } : c)) } : g)));
  }
  function removeChip(groupId: string, chipId: string) {
    setGroups((prev) => pruneEmpty(prev.map((g) => (g.id === groupId ? { ...g, chips: g.chips.filter((c) => c.id !== chipId) } : g))));
  }
  function duplicateChip(groupId: string, chipId: string) {
    setGroups((prev) => prev.map((g) => {
      if (g.id !== groupId) return g;
      const chip = g.chips.find((c) => c.id === chipId);
      if (!chip) return g;
      return { ...g, chips: [...g.chips, { ...chip, id: newId() }] };
    }));
  }
  function moveChipToNewGroup(groupId: string, chipId: string) {
    setGroups((prev) => {
      const src = prev.find((g) => g.id === groupId);
      const chip = src?.chips.find((c) => c.id === chipId);
      if (!src || !chip) return prev;
      const rest = pruneEmpty(prev.map((g) => (g.id === groupId ? { ...g, chips: g.chips.filter((c) => c.id !== chipId) } : g)));
      return [...rest, newGroup([{ ...chip }])];
    });
  }
  function duplicateGroup(groupId: string) {
    setGroups((prev) => {
      const src = prev.find((g) => g.id === groupId);
      if (!src) return prev;
      return [...prev, { ...src, id: newId(), chips: src.chips.map((c) => ({ ...c, id: newId() })) }];
    });
  }
  function removeGroup(groupId: string) {
    setGroups((prev) => prev.filter((g) => g.id !== groupId));
  }
  function clearAll() {
    setGroups([]);
    setTopCountry([]);
    setIndustryGroups([]);
    setTargetMode("current");
    setExcludedAddOpen(false);
    setExcludedAddText("");
    setF({});
    setClearConfirmOpen(false);
  }
  async function loadSavedSearches() {
    if (savedLoaded) return;
    const res = await fetch(`/api/find/saved-searches?kind=${kind}`);
    const j = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(j.searches)) { setSavedSearches(j.searches); setSavedLoaded(true); }
  }
  function loadSavedSearch(row: { filters: string }) {
    let saved: Record<string, unknown>;
    try { saved = JSON.parse(row.filters) as Record<string, unknown>; }
    catch { push("Could not load search", "The saved filters could not be read."); return; }
    if (applyFiltersRecord(saved)) {
      setSaveMenuOpen(false);
      push("Search loaded", "The saved filters are back in the Criteria panel.");
    } else {
      push("Could not load search", "The saved filters could not be read.");
    }
  }
  // AUD-317: the restoration half of loadSavedSearch, shared with the
  // table-setup re-run load below — one mechanism restores a filters
  // record into the form, wherever the record came from (a saved search
  // or a find-created table's stored setup).
  function applyFiltersRecord(saved: Record<string, unknown>): boolean {
    try {
      const mg = Array.isArray(saved.matchGroups) ? (saved.matchGroups as unknown as MatchGroupFilter[]) : null;
      let next: MatchGroup[] = [];
      let nextIndustry: MatchGroup[] = [];
      let nextTop: Chip[] = [];
      if (mg && mg.length > 0) {
        // Country chips live at the TOP level of "People match" (AUD-235)
        // and industry chips in their own group (AUD-237) — restore each
        // to its own state, not back inside the experience group.
        const people: MatchGroup[] = [];
        const industry: MatchGroup[] = [];
        const top: Chip[] = [];
        const pushCountry = (c: unknown) => {
          if (typeof c === "string" && c.trim()) top.push({ id: newId(), field: "country", operator: "is", value: c.trim(), disabled: false });
          else if (c && typeof c === "object" && typeof (c as TitleChip).value === "string" && (c as TitleChip).value.trim()) {
            top.push({ id: newId(), field: "country", operator: (c as TitleChip).operator ?? "is", value: (c as TitleChip).value, disabled: false });
          }
        };
        mg.forEach((g) => {
          const chips: Chip[] = [
            ...(g.titleChips ?? []).map((c) => ({ id: newId(), field: "title" as const, operator: c.operator, value: c.value, disabled: false })),
            ...(g.seniority ?? []).map((v) => ({ id: newId(), field: "seniority" as const, operator: "is" as TextOperator, value: v, disabled: false })),
          ];
          if (chips.length > 0) people.push({ id: newId(), op: g.op, count: g.count, tenure: g.tenure, disabled: false, chips });
          (g.countryChips ?? []).forEach(pushCountry);
          const ic = (g as unknown as { industryChips?: unknown }).industryChips;
          if (Array.isArray(ic) && ic.length > 0) {
            const ichips: Chip[] = ic.map((c) => {
              if (typeof c === "string") return { id: newId(), field: "industry" as const, operator: "is" as TextOperator, value: c, disabled: false };
              return { id: newId(), field: "industry" as const, operator: (c as TitleChip).operator ?? "is", value: (c as TitleChip).value, disabled: false };
            });
            industry.push({ id: newId(), op: g.op, count: g.count, tenure: g.tenure, disabled: false, chips: ichips });
          }
        });
        // Top-level country chips saved outside the groups.
        if (Array.isArray(saved.countryChips)) (saved.countryChips as unknown[]).forEach(pushCountry);
        if (typeof saved.targetCompaniesMode === "string" && (TENURES as string[]).includes(saved.targetCompaniesMode)) {
          setTargetMode(saved.targetCompaniesMode as Tenure);
        }
        next = people;
        nextIndustry = industry;
        nextTop = top;
      } else {
        const chips: Chip[] = [];
        if (typeof saved.title === "string" && saved.title.trim()) chips.push({ id: newId(), field: "title", operator: "is similar to", value: saved.title.trim(), disabled: false });
        if (Array.isArray(saved.seniority)) (saved.seniority as string[]).forEach((v) => chips.push({ id: newId(), field: "seniority", operator: "is", value: v, disabled: false }));
        const top: Chip[] = [];
        if (typeof saved.country === "string" && saved.country.trim()) {
          saved.country.split(",").map((x) => x.trim()).filter(Boolean).forEach((v) => top.push({ id: newId(), field: "country", operator: "is", value: v, disabled: false }));
        }
        if (Array.isArray(saved.countryChips)) (saved.countryChips as unknown[]).forEach((c) => {
          if (typeof c === "string" && c.trim()) top.push({ id: newId(), field: "country", operator: "is", value: c.trim(), disabled: false });
          else if (c && typeof c === "object" && typeof (c as TitleChip).value === "string") top.push({ id: newId(), field: "country", operator: (c as TitleChip).operator ?? "is", value: (c as TitleChip).value, disabled: false });
        });
        if (typeof saved.targetCompaniesMode === "string" && (TENURES as string[]).includes(saved.targetCompaniesMode)) {
          setTargetMode(saved.targetCompaniesMode as Tenure);
        }
        if (chips.length > 0) next = [newGroup(chips)];
        nextIndustry = [];
        nextTop = top;
      }
      // The people-legacy keys (title / seniority / country) are
      // consumed by the group conversion above and must not ALSO land
      // in the flat record — for PEOPLE. For COMPANIES those same keys
      // ARE flat filters (the companies record the form writes carries
      // them at top level), so stripping them there silently dropped a
      // restored search's country and job title; LAND-50's ICP bridge
      // surfaced it. Strip by kind.
      const { matchGroups: _mg, titleChips: _tc, countryChips: _cc, targetCompaniesMode: _tcm, sourceTableIds: savedSourceIds, ...restAll } = saved;
      let rest = restAll;
      if (kind === "people") {
        const { seniority: _s, title: _t, country: _c, ...peopleRest } = restAll;
        rest = peopleRest;
      }
      // LAND-30: restore the lineage record with the setup. The stored
      // record names the tables, not which term came from which, so
      // every restored target term is associated with every restored
      // table — the filters memo then keeps an id only while at least
      // one target term remains, and a re-run writes the set back.
      if (Array.isArray(savedSourceIds)) {
        const ids = savedSourceIds.filter((x): x is string => typeof x === "string" && x.trim() !== "");
        if (ids.length > 0) {
          const tc = typeof rest.targetCompanies === "string" ? rest.targetCompanies : "";
          const restored: Record<string, string[]> = {};
          for (const term of csvValues(tc)) restored[term.toLowerCase()] = ids;
          setTermSources(restored);
        }
      }
      setGroups(next);
      setIndustryGroups(nextIndustry);
      setTopCountry(nextTop);
      setF(Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v === "string")) as Record<string, string>);
      return true;
    } catch {
      return false;
    }
  }
  // AUD-317: re-run mode loads the table's stored setup once, through
  // the same restoration a saved search uses. A table of the other
  // kind, or one with no find setup, leaves the form in its normal
  // state with a plain-words toast — never a half-loaded setup.
  useEffect(() => {
    if (!rerunTableId || rerunLoadedRef.current) return;
    rerunLoadedRef.current = true;
    void (async () => {
      try {
        const res = await fetch(`/api/tables/${rerunTableId}`);
        const data = (await res.json().catch(() => ({}))) as { table?: { id: string; name: string; sourceType: string; filters: string; rows: number } };
        const t = data.table;
        if (!res.ok || !t) { push("Could not open that setup", "The table could not be loaded."); return; }
        if (t.sourceType !== kind) { push("Different kind of table", "That table was not created from this find."); return; }
        const saved = parseTableFilters(t.filters);
        if (!isFindSetup(saved) || !applyFiltersRecord(saved)) {
          push("No saved setup", "That table was not created from a find, so it has no setup to reopen.");
          return;
        }
        // Result limits ride in the record (AUD-317); tables created
        // before they were stored keep the form's defaults.
        if (typeof saved.resultLimit === "number" && saved.resultLimit > 0) {
          setLimitMode("custom");
          setCustomCount(String(Math.floor(saved.resultLimit)));
        }
        if (kind === "people" && typeof saved.peoplePerCompany === "number" && saved.peoplePerCompany > 0) {
          setPerCompanyInput(String(Math.floor(saved.peoplePerCompany)));
        }
        setRerunTable({ id: t.id, name: t.name, rows: t.rows ?? 0 });
      } catch {
        push("Could not open that setup", "Check your connection and try again.");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rerunTableId]);

  // AUD-265 Slice B: bridge load — the source Companies table's
  // companies become Target companies chips, exactly as if the user
  // had picked the table under "+ Add → Select table". The employment
  // radio keeps its default ("Currently work at"). A re-run setup
  // (?table=) wins if both were ever present — the menus never send
  // both. Failure reuses the Select-table wording; success needs no
  // toast — the chips are the feedback.
  useEffect(() => {
    if (!fromTableId || kind !== "people" || rerunTableId || fromTableLoadedRef.current) return;
    fromTableLoadedRef.current = true;
    void (async () => {
      try {
        const res = await fetch(`/api/tables/${fromTableId}/rows`);
        const data = (await res.json().catch(() => ({}))) as { rows?: Array<{ data: unknown }> };
        if (!res.ok || !Array.isArray(data.rows)) { push("Could not read that table", "Its companies could not be loaded."); return; }
        const terms = targetTermsFromTableRows(data.rows);
        noteTableTerms(terms, fromTableId);
        addTargetTerms(terms);
      } catch {
        push("Could not read that table", "Check your connection and try again.");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromTableId]);

  // LAND-41: store bridge load — the Companies store's chosen records
  // (the selection, or the whole shelf when the store page stashed
  // every id) become Target companies chips, exactly as the table
  // bridge does it. The stash is one-shot: it is removed as it is
  // read, so a reload of the find page is a plain Find People. With
  // no stash (a direct ?fromStore=1 visit) the whole shelf loads —
  // the param itself states the intent. No table lineage is recorded:
  // the source is the store, not a table. A re-run setup (?table=) or
  // the table bridge wins if both were ever present.
  useEffect(() => {
    if (!fromStore || kind !== "people" || rerunTableId || fromTableId || fromStoreLoadedRef.current) return;
    fromStoreLoadedRef.current = true;
    void (async () => {
      let wanted: Set<string> | null = null;
      try {
        const raw = sessionStorage.getItem("beeblast:find-people-from-store");
        sessionStorage.removeItem("beeblast:find-people-from-store");
        const ids = raw ? (JSON.parse(raw) as unknown) : null;
        if (Array.isArray(ids)) wanted = new Set(ids.filter((v): v is string => typeof v === "string"));
      } catch { /* storage unavailable — the whole shelf loads */ }
      try {
        const res = await fetch("/api/store/records?kind=company");
        const data = (await res.json().catch(() => ({}))) as { records?: Array<{ id: string; data: Record<string, unknown> }> };
        if (!res.ok || !Array.isArray(data.records)) { push("Could not read your Companies store", "Its companies could not be loaded."); return; }
        const rows = data.records.filter((r) => !wanted || wanted.has(r.id)).map((r) => ({ data: r.data }));
        const terms = targetTermsFromTableRows(rows);
        addTargetTerms(terms);
      } catch {
        push("Could not read your Companies store", "Check your connection and try again.");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromStore]);

  // LAND-50: ICP bridge load — fetch the workspace's standardized
  // fields, map the targeting set onto this Find's filters
  // (lib/icp-find.ts — only evaluator-honoured equivalents, in the
  // shapes the evaluator matches), and restore them through the one
  // restoration path. The other bridges win if both were ever present
  // (the Hub never sends both). An empty ICP applies nothing and the
  // banner says so — no fake filters.
  useEffect(() => {
    if (!fromIcp || rerunTableId || fromTableId || fromStore || fromIcpLoadedRef.current) return;
    fromIcpLoadedRef.current = true;
    void (async () => {
      try {
        const res = await fetch("/api/settings/ai-context");
        const data = (await res.json().catch(() => ({}))) as { fields?: Record<string, { value: unknown }> };
        if (!res.ok || !data.fields) { push("Could not read your ICP", "Your Knowledge Hub targeting could not be loaded."); return; }
        const mapping = icpFindMapping(data.fields, kind);
        if (mapping.record) applyFiltersRecord(mapping.record);
        setIcpNote({ applied: mapping.applied, unmapped: mapping.unmapped, empty: mapping.empty });
      } catch {
        push("Could not read your ICP", "Check your connection and try again.");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromIcp]);

  async function saveCurrentSearch() {
    if (!saveName.trim()) { setSaveError("Give the search a name."); return; }
    setSaveBusy(true);
    setSaveError("");
    const res = await fetch("/api/find/saved-searches", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, name: saveName.trim(), description: saveDesc.trim(), filters }),
    });
    const j = await res.json().catch(() => ({}));
    setSaveBusy(false);
    if (!res.ok) { setSaveError(j.error || "Could not save this search."); return; }
    setSaveDialogOpen(false);
    setSaveName("");
    setSaveDesc("");
    setSavedLoaded(false);
    await loadSavedSearches();
    push("Search saved", `"${saveName.trim()}" is in Save and view searches.`);
  }

  // AUD-293: delete one of the workspace's saved searches. First click arms
  // the row's button ("Delete?"), second click calls DELETE and drops the
  // row from the list. Loading a search or closing the menu disarms.
  async function deleteSavedSearch(id: string, name: string) {
    if (deleteArmedId !== id) { setDeleteArmedId(id); return; }
    setDeleteArmedId(null);
    const res = await fetch("/api/find/saved-searches", {
      method: "DELETE", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (!res.ok) { push("Could not delete search", "That search may already be gone — reopen the menu to check."); return; }
    setSavedSearches((list) => list.filter((s) => s.id !== id));
    push("Search deleted", `"${name}" is gone from Save and view searches.`);
  }

  const title = TITLES[variant][kind];
  // AUD-217 + SW-20: the created table's name is derived from the search
  // itself (Clay offers NO name field at creation; a chosen name is only
  // possible afterwards via Rename) — findTableName in lib/demo.ts, shared
  // with the /api/find route so every creation path names identically.
  // Falls back to the generic screen title only when no distinguishing
  // filter is set. The page heading keeps `title`.
  // Effective filters: for people the groups govern (matchGroups + the
  // flat unions the query view shows); for companies the flat record.
  // Groups with no enabled chip contribute nothing; disabled groups and
  // disabled chips are excluded entirely.
  const filters = useMemo(() => {
    const { title: _t, country: _c, seniority: _s, ...rest } = f;
    const base = { ...rest, ...(variant !== "standard" ? { variant } : {}) };
    if (kind !== "people") {
      // LAND-34: every lookalikes record composes its seed source (the
      // panel's default is List of URLs, as in Clay's capture) so the
      // evaluator can tell an armed-but-seedless Similarity search from
      // a criteria search. Records saved before LAND-34 carry the old
      // Seed company / Seed domain fields instead of seedTerms — those
      // become the URL source's terms, so a restored search scopes to
      // the seeds its owner always meant.
      const legacySeedTerms = (f.seedTerms ?? "").trim() === "" && ((f.seedCompany ?? "").trim() !== "" || (f.seedDomain ?? "").trim() !== "")
        ? [f.seedCompany, f.seedDomain].map((x) => (x ?? "").trim()).filter(Boolean).join(", ")
        : "";
      return {
        ...f,
        ...(variant !== "standard" ? { variant } : {}),
        ...(variant === "lookalikes" ? { seedSource: f.seedSource ?? "urls", ...(legacySeedTerms ? { seedTerms: legacySeedTerms } : {}) } : {}),
      };
    }
    const enabled = groups.filter((g) => !g.disabled);
    const enabledIndustry = industryGroups.filter((g) => !g.disabled);
    // Empty-value chips are no-ops: a row added by a chip click (AUD-232)
    // has no value until the user fills it, and must not filter anything
    // out (notably an empty seniority chip would otherwise match nothing).
    const live = (c: Chip) => c.value.trim() !== "" && !c.disabled;
    const matchGroups: MatchGroupFilter[] = [
      ...enabled.map((g) => ({
        op: g.op, count: g.count, tenure: g.tenure,
        titleChips: g.chips.filter((c) => c.field === "title" && live(c)).map((c) => ({ operator: c.operator, value: c.value })),
        seniority: g.chips.filter((c) => c.field === "seniority" && live(c)).map((c) => c.value),
        countryChips: [] as string[],
        industryChips: [] as TitleChip[],
      })),
      ...enabledIndustry.map((g) => ({
        op: g.op, count: g.count, tenure: g.tenure,
        titleChips: [],
        seniority: [],
        countryChips: [] as string[],
        industryChips: g.chips.filter((c) => c.field === "industry" && live(c)).map((c) => ({ operator: c.operator, value: c.value })),
      })),
    ]
      .filter((g) => g.titleChips.length + g.seniority.length + g.countryChips.length + g.industryChips.length > 0);
    // Top-level country rows (AUD-235): operator + value per chip.
    const topCountryChips: TitleChip[] = topCountry.filter((c) => live(c)).map((c) => ({ operator: c.operator, value: c.value }));
    // LAND-30: the lineage record — the tables whose contributed terms
    // are still in Target companies. Always present on a people record
    // (possibly empty, which on a re-run explicitly clears a stale set).
    const sourceTableIds = [...new Set(csvValues(f.targetCompanies).flatMap((t) => termSources[t.toLowerCase()] ?? []))];
    return {
      ...base,
      seniority: enabled.flatMap((g) => g.chips.filter((c) => c.field === "seniority" && live(c)).map((c) => c.value)),
      ...(matchGroups.length > 0 ? { matchGroups } : {}),
      ...(topCountryChips.length > 0 ? { countryChips: topCountryChips } : {}),
      ...(f.targetCompanies?.trim() ? { targetCompaniesMode: targetMode } : {}),
      sourceTableIds,
    };
  }, [f, groups, industryGroups, topCountry, targetMode, kind, variant, termSources]);
  // LAND-51: true while the zero state belongs to a search that has
  // actually been RUN (a save attempt) and came back empty on the
  // filters still on screen.
  const ranEmpty = ranEmptyKey !== null && ranEmptyKey === JSON.stringify(filters);
  // LAND-34: lookalikes panel derivations — the seed source the panel
  // shows (List of URLs until one is picked, as in Clay's capture), the
  // effective seed terms (a pre-LAND-34 record's Seed company / Seed
  // domain fields count until they are replaced), the URL box text and
  // the match-quality slider position.
  const seedSourceShown = ((f.seedSource ?? "").trim() !== "" ? f.seedSource : "urls") as "table" | "segment" | "urls";
  const seedTermsShown = csvValues(f.seedTerms).length > 0
    ? csvValues(f.seedTerms)
    : [f.seedCompany, f.seedDomain].map((x) => (x ?? "").trim()).filter(Boolean);
  const seedUrlsShown = f.seedUrls ?? seedTermsShown.join(", ");
  const MATCH_QUALITY_INDEX = ["broader", "balanced", "precise"];
  const matchQualityShown = matchQualityOf(f.matchQuality);
  // A restored lookalikes record can name a Table or Segment source
  // before either list has loaded — load the list so the picker can
  // show the saved choice.
  useEffect(() => {
    if (kind !== "companies" || variant !== "lookalikes") return;
    if (seedSourceShown === "table" && !targetTablesLoaded) void loadTargetTables();
    if (seedSourceShown === "segment" && !targetSearchesLoaded) void loadTargetSearches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, variant, seedSourceShown, targetTablesLoaded, targetSearchesLoaded]);
  // --- LAND-29: the filter catalogue's entries ----------------------------
  // Every entry reads and writes the SAME state the fixed fields use
  // (groups / industryGroups / topCountry / the flat f record), so the
  // catalogue and the form can never disagree. Only filters the find
  // evaluator honestly honours appear here (Step-0 inventory:
  // quarry-shots/land29-catalog/STEP0-INVENTORY.md) — the Job openings
  // rail is absent because no job-openings filter can be honoured.
  // LAND-43: Annual revenue, Year founded, LinkedIn URL and Excluded
  // companies were the four form fields filterPreviewRows never read;
  // the evaluator now honours all four (lib/demo.ts), so they appear
  // here too, reading and writing the same f keys as the form fields.
  type DraftChips = Extract<CatalogDraft, { kind: "chips" }>["chips"];
  const chipsToDraft = (chips: Chip[]): DraftChips =>
    chips.map((c) => ({ id: c.id, operator: c.operator, value: c.value, disabled: c.disabled }));
  const draftToChips = (draft: DraftChips, field: ChipField): Chip[] =>
    draft.filter((c) => c.value.trim() !== "").map((c) => ({
      id: c.id, field, operator: (c.operator || "is") as TextOperator, value: c.value, disabled: c.disabled ?? false,
    }));
  // Replace one field's chips in the PRIMARY group of a group list,
  // keeping the group's qualifier and its other fields' chips.
  const replaceChipsIn = (list: MatchGroup[], field: ChipField, chips: Chip[]): MatchGroup[] => {
    const base = list.length > 0 ? list : [newGroup()];
    const g0 = base[0];
    const others = g0.chips.filter((c) => c.field !== field);
    return pruneEmpty([{ ...g0, chips: [...others, ...chips] }, ...base.slice(1)]);
  };
  const groupChips = (list: MatchGroup[], field: ChipField): Chip[] =>
    (list[0]?.chips ?? []).filter((c) => c.field === field);
  const hasLiveChip = (list: MatchGroup[], field: ChipField): boolean =>
    groupChips(list, field).some((c) => c.value.trim() !== "");

  const catalogRails: CatalogRail[] = kind === "people"
    ? [{ id: "people", label: "People" }, { id: "company", label: "Company" }]
    : [{ id: "company", label: "Company" }];

  // A flat free-text filter (companies): one f key, "contains" semantics
  // in the evaluator, no operator choice to offer.
  const flatTextEntry = (id: string, label: string, group: string, key: string, placeholder: string, options?: string[]): CatalogEntry => ({
    id, label, breadcrumb: "Company", group, rail: "company", glyph: "text", editorKind: "text",
    placeholder, options,
    applied: (f[key] ?? "").trim() !== "",
    readDraft: () => ({ kind: "text", value: f[key] ?? "" }),
    commit: (d) => { if (d.kind === "text") setF((prev) => ({ ...prev, [key]: d.value })); },
    clear: () => setF((prev) => ({ ...prev, [key]: "" })),
  });
  // A flat multi-value filter (companies): one f key stored
  // comma-separated, "is any of" in the evaluator.
  const flatValuesEntry = (id: string, label: string, group: string, key: string, options: string[]): CatalogEntry => ({
    id, label, breadcrumb: "Company", group, rail: "company", glyph: "select", editorKind: "values",
    options,
    applied: csvValues(f[key]).length > 0,
    readDraft: () => ({ kind: "values", values: csvValues(f[key]), operator: "" }),
    commit: (d) => { if (d.kind === "values") setCsv(key)(d.values); },
    clear: () => setCsv(key)([]),
  });
  // A flat single-select filter (companies + people size): one f key,
  // exact match in the evaluator.
  const flatSingleEntry = (id: string, label: string, group: string, key: string, options: string[], anyLabel: string): CatalogEntry => ({
    id, label, breadcrumb: "Company", group, rail: "company", glyph: "select", editorKind: "single",
    options, anyLabel,
    applied: (f[key] ?? "") !== "",
    readDraft: () => ({ kind: "single", value: f[key] ?? "" }),
    commit: (d) => { if (d.kind === "single") setF((prev) => ({ ...prev, [key]: d.value })); },
    clear: () => setF((prev) => ({ ...prev, [key]: "" })),
  });

  const catalogEntries: CatalogEntry[] = kind === "people" ? [
    {
      id: "title", label: "Job title", breadcrumb: "People › Experience", group: "Popular", rail: "people",
      glyph: "text", editorKind: "chips", operators: TEXT_OPERATORS, defaultOperator: "is similar to",
      options: JOB_TITLES, placeholder: "Software engineer, etc.",
      applied: hasLiveChip(groups, "title"),
      readDraft: () => ({ kind: "chips", chips: chipsToDraft(groupChips(groups, "title")) }),
      commit: (d) => { if (d.kind === "chips") setGroups((prev) => replaceChipsIn(prev, "title", draftToChips(d.chips, "title"))); },
      clear: () => setGroups((prev) => replaceChipsIn(prev, "title", [])),
    },
    {
      id: "seniority", label: "Seniority", breadcrumb: "People › Experience", group: "Popular", rail: "people",
      glyph: "select", editorKind: "values", options: SENIORITY,
      applied: hasLiveChip(groups, "seniority"),
      readDraft: () => ({ kind: "values", values: groupChips(groups, "seniority").map((c) => c.value), operator: "" }),
      commit: (d) => {
        if (d.kind !== "values") return;
        const existing = groupChips(groups, "seniority");
        setGroups((prev) => replaceChipsIn(prev, "seniority", d.values.map((v) => {
          const ex = existing.find((c) => c.value === v);
          return { id: ex?.id ?? newId(), field: "seniority" as ChipField, operator: "is" as TextOperator, value: v, disabled: ex?.disabled ?? false };
        })));
      },
      clear: () => setGroups((prev) => replaceChipsIn(prev, "seniority", [])),
    },
    {
      id: "country", label: "Country", breadcrumb: "People › Location", group: "Popular", rail: "people",
      glyph: "select", editorKind: "values", options: COUNTRIES, operators: COUNTRY_OPERATORS,
      applied: topCountry.some((c) => c.value.trim() !== ""),
      readDraft: () => ({ kind: "values", values: topCountry.map((c) => c.value), operator: topCountry[0]?.operator ?? "is" }),
      commit: (d) => {
        if (d.kind !== "values") return;
        setTopCountry(d.values.map((v) => {
          const ex = topCountry.find((c) => c.value === v);
          return { id: ex?.id ?? newId(), field: "country" as const, operator: d.operator as TextOperator, value: v, disabled: ex?.disabled ?? false };
        }));
      },
      clear: () => setTopCountry([]),
    },
    {
      id: "industry", label: "Company industry", breadcrumb: "Company", group: "Popular", rail: "company",
      glyph: "text", editorKind: "chips", operators: TEXT_OPERATORS, defaultOperator: "is",
      options: INDUSTRIES, placeholder: "e.g. Accounting",
      applied: hasLiveChip(industryGroups, "industry"),
      readDraft: () => ({ kind: "chips", chips: chipsToDraft(groupChips(industryGroups, "industry")) }),
      commit: (d) => { if (d.kind === "chips") setIndustryGroups((prev) => replaceChipsIn(prev, "industry", draftToChips(d.chips, "industry"))); },
      clear: () => setIndustryGroups((prev) => replaceChipsIn(prev, "industry", [])),
    },
    {
      id: "languages", label: "Languages", breadcrumb: "People", group: "People", rail: "people",
      glyph: "text", editorKind: "values", options: LANGUAGES,
      applied: csvValues(f.languages).length > 0,
      readDraft: () => ({ kind: "values", values: csvValues(f.languages), operator: "" }),
      commit: (d) => { if (d.kind === "values") setCsv("languages")(d.values); },
      clear: () => setCsv("languages")([]),
    },
    {
      id: "excluded", label: "Excluded people", breadcrumb: "People", group: "People", rail: "people",
      glyph: "text", editorKind: "chips", placeholder: "e.g. Jane Smith",
      applied: csvValues(f.excludedPeople).length > 0,
      readDraft: () => ({
        kind: "chips",
        chips: csvValues(f.excludedPeople).map((v, i) => ({ id: `ex${i}`, operator: "", value: v })),
      }),
      commit: (d) => {
        if (d.kind !== "chips") return;
        const vals = d.chips.map((c) => c.value.trim()).filter(Boolean);
        setF((prev) => ({ ...prev, excludedPeople: vals.join(", ") }));
      },
      clear: () => setF((prev) => ({ ...prev, excludedPeople: "" })),
    },
    flatSingleEntry("size", "Company size", "Company", "size", COMPANY_SIZES, "Any size"),
    {
      id: "target", label: "Target companies", breadcrumb: "Company", group: "Company", rail: "company",
      glyph: "text", editorKind: "target", modes: TARGET_MODES,
      applied: (f.targetCompanies ?? "").trim() !== "",
      readDraft: () => ({ kind: "target", text: csvValues(f.targetCompanies).join("\n"), mode: targetMode }),
      commit: (d) => {
        if (d.kind !== "target") return;
        const seen = new Set<string>();
        const terms: string[] = [];
        for (const raw of d.text.split(/[\n,]+/)) {
          const t = normalizeTargetTerm(raw);
          if (t && !seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); terms.push(t); }
        }
        setF((prev) => ({ ...prev, targetCompanies: terms.join(", ") }));
        setTargetMode(d.mode as Tenure);
      },
      clear: () => setF((prev) => ({ ...prev, targetCompanies: "" })),
    },
  ] : [
    flatValuesEntry("industry", "Industry", "Popular", "industry", INDUSTRIES),
    flatValuesEntry("country", "Country", "Popular", "country", COUNTRIES),
    flatTextEntry("location", "Location", "Popular", "location", "e.g. Manchester", CITIES),
    flatSingleEntry("size", "Company size", "Popular", "size", COMPANY_SIZES, "Any size"),
    flatTextEntry("description", "Description", "Popular", "description", "Keywords in the company description"),
    flatSingleEntry("type", "Company type", "Company", "type", COMPANY_TYPES, "Any type"),
    flatTextEntry("companyName", "Company name", "Company", "companyName", "e.g. Tata Consultancy Services"),
    flatTextEntry("domain", "Domain", "Company", "domain", "e.g. acme.co.uk"),
    flatTextEntry("linkedin", "LinkedIn URL", "Company", "linkedin", "e.g. linkedin.com/company/acme"),
    flatSingleEntry("revenue", "Annual revenue", "Company", "revenue", REVENUE_RANGES, "Any revenue"),
    flatSingleEntry("founded", "Year founded", "Company", "founded", FOUNDED_OPTIONS, "Any year"),
    flatTextEntry("excludedCompanies", "Excluded companies", "Company", "excludedCompanies", "Company names or domains, comma-separated"),
    flatTextEntry("title", "Job title", "Company", "title", "e.g. Hiring Manager"),
  ];

  const autoTableName = useMemo(
    () => findTableName(kind, filters as Parameters<typeof findTableName>[1]) ?? title,
    [kind, filters, title],
  );
  // One counting model (SW-02): every count on this screen comes from the
  // preview set itself — `previewMatched` (rows matching the filters,
  // uncapped) and `previewRows` (the capped rows a created table starts
  // with). The old hash-derived "matches" figure (a percentage of a
  // 48.4M/300.6M universe) contradicted the preview counts on the same
  // screen, so it is gone: the screen only states numbers it knows.
  const hasFilters = useMemo(() => {
    if (kind === "people") {
      // Effective filters only: a disabled chip (or a disabled group)
      // does not count — otherwise the count would stay reduced while
      // the preview rows ignore the filter. An empty-value chip (a row
      // just added by a chip click, AUD-232) does not count either.
      const live = (c: Chip) => !c.disabled && c.value.trim() !== "";
      return groups.some((g) => !g.disabled && g.chips.some(live)) ||
        industryGroups.some((g) => !g.disabled && g.chips.some(live)) ||
        topCountry.some(live) ||
        ["languages", "targetCompanies", "excludedPeople", "size"].some((k) => (f[k] ?? "").trim() !== "");
    }
    return Object.entries(f).some(([, v]) => typeof v === "string" && v.trim() !== "");
  }, [f, groups, industryGroups, topCountry, kind]);
  // Preview rows are the sample dataset filtered by the selected criteria -
  // the visible subset changes as filters change (and can be empty).
  const previewRows = useMemo(
    () => filterPreviewRows(kind, filters),
    [kind, filters],
  );
  // Total matches in the preview set: the same filtered rows before the
  // display cap. Header, footer and the Save control all read these two
  // numbers (previewRows.length shown/created, previewMatched matched),
  // so no surface can contradict another (SW-02).
  const previewMatched = useMemo(
    () => filterPreviewRows(kind, filters, Number.MAX_SAFE_INTEGER).length,
    [kind, filters],
  );
  // AUD-294, save panel block 1 — how many results a new table takes.
  // The counts come from selectFindRows, the same selection /api/find
  // performs, so the number the panel quotes IS the number created.
  // "Max available" takes everything the preview shows (the per-company
  // cap still applies); "Custom" takes the typed number, clamped to
  // what is actually there.
  const perCompanyNum = kind === "people" ? Number.parseInt(perCompanyInput, 10) : NaN;
  const perCompany = Number.isFinite(perCompanyNum) && perCompanyNum > 0 ? perCompanyNum : undefined;
  const customNum = Number.parseInt(customCount, 10);
  const limit = limitMode === "custom" && Number.isFinite(customNum) && customNum > 0 ? Math.min(customNum, PREVIEW_CAP) : undefined;
  const maxCount = useMemo(
    () => selectFindRows(kind, filters, { perCompany }).length,
    [kind, filters, perCompany],
  );
  const saveCount = useMemo(
    () => selectFindRows(kind, filters, { limit, perCompany }).length,
    [kind, filters, limit, perCompany],
  );
  // Save panel block 3 — enrichments that run on create, priced from
  // the decided ACTIONS records. Display order is Clay's (enrich
  // first); execution order puts Find work email before Verify, so a
  // verified address is one the same create just found.
  // LAND-23 (owner decision 2 Dec 2026 — MIRROR CLAY): on the people
  // panel Enrich person is LOCKED ON (Clay: checked + greyed, cannot be
  // unticked) and the AI summary starts ticked. The lock is enforced in
  // the effective selection below, not just the initial state, so no
  // path can untick it. Companies is unchanged: Clay's companies panel
  // leaves Enrich company toggleable (1 Dec re-walk, divergence (a)3),
  // so nothing is locked or pre-ticked there.
  const enrichOptions = kind === "people"
    ? [ACTIONS.enrich_person, ACTIONS.ai_write, ACTIONS.find_email, ACTIONS.verify_email]
    : [ACTIONS.enrich_company];
  const enrichRunOrder = kind === "people" ? ["find_email", "verify_email", "enrich_person", "ai_write"] : ["enrich_company"];
  const enrichSelEff = kind === "people" ? new Set([...enrichSel, "enrich_person"]) : enrichSel;
  const enrichTicked = enrichRunOrder.filter((k) => enrichSelEff.has(k));
  const enrichPerRow = enrichOptions.filter((a) => enrichSelEff.has(a.key)).reduce((s, a) => s + a.credits, 0);
  const enrichTotal = enrichPerRow * saveCount;
  const toggleEnrich = (key: string) => {
    if (kind === "people" && key === "enrich_person") return; // locked on (Mirror Clay)
    setEnrichSel((prev) => { const next = new Set(prev); if (next.has(key)) next.delete(key); else next.add(key); return next; });
  };
  // AUD-294 (was SW-18) built this ladder: the zero-match state named
  // the filters that were empty on their own (SOLO counts) and offered
  // the best SINGLE removal, then the best PAIR when no single removal
  // restored a match. LAND-35 (owner correction, 2 Dec — the aggregator
  // model): the preview is a SAMPLE of the supplier data, so a
  // sample-zero is not a zero. The dead-filter verdicts ("has no
  // companies in the results at all") are GONE — no surface may state
  // them. LAND-51 (owner correction 2 Dec 19:27): the removal buttons
  // no longer carry "in the sample" labels either — the counts are
  // plain counts. A DIMENSION is one removable filter slice of this search;
  // each knows how to clear itself from a candidate filter set and how
  // to clear itself from the real state.
  type ZeroDim = {
    id: string;
    label: string;
    values: string[];
    clear: (c: typeof filters) => typeof filters;
    apply: () => void;
  };
  const zeroMatch = useMemo(() => {
    const empty = {
      single: null as { label: string; count: number; apply: () => void } | null,
      pair: null as { labelA: string; labelB: string; count: number; apply: () => void } | null,
    };
    if (previewMatched !== 0 || !hasFilters) return empty;
    const countOf = (candidate: typeof filters) => filterPreviewRows(kind, candidate, Number.MAX_SAFE_INTEGER).length;
    const dims: ZeroDim[] = [];
    const mg = (filters as { matchGroups?: MatchGroupFilter[] }).matchGroups;
    if (kind === "people" && mg && mg.length > 0) {
      const stripKey = (candidate: typeof filters, key: "titleChips" | "seniority" | "industryChips") => {
        const groups = (candidate as { matchGroups?: MatchGroupFilter[] }).matchGroups;
        if (!groups) return { ...candidate, matchGroups: undefined };
        const next = groups
          .map((g) => ({ ...g, [key]: [] as never[] }))
          .filter((g) => g.titleChips.length + g.seniority.length + g.countryChips.length + g.industryChips.length > 0);
        return { ...candidate, matchGroups: next.length > 0 ? next : undefined };
      };
      if (mg.some((g) => g.titleChips.length > 0)) {
        dims.push({
          id: "title", label: "Job title",
          values: mg.flatMap((g) => g.titleChips.map((c) => c.value)),
          clear: (c) => stripKey(c, "titleChips"),
          apply: () => setGroups((prev) => pruneEmpty(prev.map((g) => ({ ...g, chips: g.chips.filter((c) => c.field !== "title") })))),
        });
      }
      if (mg.some((g) => g.seniority.length > 0)) {
        dims.push({
          id: "seniority", label: "Seniority",
          values: [...new Set(mg.flatMap((g) => g.seniority))],
          clear: (c) => ({ ...stripKey(c, "seniority"), seniority: [] }),
          apply: () => setGroups((prev) => pruneEmpty(prev.map((g) => ({ ...g, chips: g.chips.filter((c) => c.field !== "seniority") })))),
        });
      }
      if (mg.some((g) => g.industryChips.length > 0)) {
        dims.push({
          id: "industry", label: "Company industry",
          values: mg.flatMap((g) => g.industryChips.map((c) => c.value)),
          clear: (c) => stripKey(c, "industryChips"),
          apply: () => setIndustryGroups([]),
        });
      }
    }
    const countryChips = (filters as { countryChips?: TitleChip[] }).countryChips;
    if (countryChips && countryChips.length > 0) {
      dims.push({
        id: "country", label: "Country",
        values: countryChips.map((c) => c.value),
        clear: (c) => ({ ...c, countryChips: undefined }),
        apply: () => setTopCountry([]),
      });
    }
    const FLAT_LABELS: Record<string, string> = {
      languages: "Languages", targetCompanies: "Target companies", excludedPeople: "Excluded people",
      companyIndustry: "Company industry", industry: "Industry", country: "Country", size: "Company size",
      type: "Company type", location: "Location", description: "Description", companyName: "Company name",
      domain: "Domain", title: "Job title",
      // LAND-34: the lookalikes seed set is one dimension ("Starting
      // companies"); match quality is one too (clearing it returns the
      // evaluator to its balanced default).
      seedTerms: "Starting companies", matchQuality: "Match quality",
    };
    // LAND-34: the seed bookkeeping keys describe HOW the seeds were
    // picked, not a filter dimension of their own — removing the
    // Starting companies dimension clears them all together.
    const SEED_BOOKKEEPING = ["seedSource", "seedTableId", "seedTableName", "seedSegmentId", "seedSegmentName", "seedUrls", "seedCompany", "seedDomain"];
    for (const [k, v] of Object.entries(filters)) {
      // targetCompaniesMode is the mode OF the target-companies filter,
      // not a dimension of its own — removing targetCompanies clears it.
      if (typeof v !== "string" || v.trim() === "" || k === "variant" || k === "targetCompaniesMode" || SEED_BOOKKEEPING.includes(k)) continue;
      dims.push({
        id: `flat:${k}`, label: FLAT_LABELS[k] ?? k,
        values: [v],
        clear: k === "seedTerms"
          ? (c) => ({ ...c, seedTerms: undefined, seedSource: undefined })
          : (c) => ({ ...c, [k]: undefined }),
        apply: k === "seedTerms"
          ? () => setF((prev) => {
              const next = { ...prev };
              for (const key of ["seedTerms", "seedTableId", "seedTableName", "seedSegmentId", "seedSegmentName", "seedUrls", "seedCompany", "seedDomain"]) delete next[key];
              // Explicitly disarmed, not deleted: the lookalikes record
              // composes a default seed source, and only an empty one
              // keeps the search a plain criteria search after the
              // seeds are removed. Picking a source again re-arms it.
              next.seedSource = "";
              return next;
            })
          : () => setF((prev) => { const next = { ...prev }; delete next[k]; return next; }),
      });
    }
    if (dims.length === 0) return empty;
    // Single removals: the best one is offered (SW-18).
    let single: { label: string; count: number; apply: () => void } | null = null;
    for (const d of dims) {
      const count = countOf(d.clear({ ...filters }));
      if (count > 0 && (!single || count > single.count)) single = { label: d.label, count, apply: d.apply };
    }
    // Pair ladder: only when no single removal restores a match.
    let pair: { labelA: string; labelB: string; count: number; apply: () => void } | null = null;
    if (!single) {
      for (let i = 0; i < dims.length; i++) {
        for (let j = i + 1; j < dims.length; j++) {
          const a = dims[i], b = dims[j];
          if (a.label === b.label) continue;
          const count = countOf(b.clear(a.clear({ ...filters })));
          if (count > 0 && (!pair || count > pair.count)) {
            pair = { labelA: a.label, labelB: b.label, count, apply: () => { a.apply(); b.apply(); } };
          }
        }
      }
    }
    return { single, pair };
  }, [previewMatched, hasFilters, filters, kind]);
  // A created table starts with the preview rows (filterPreviewRows,
  // capped at 12 — the same call /api/find makes). SP-07 (owner
  // decision, 1 Dec): saving search results is FREE, and SW-01: the
  // Save control itself states the rows it will create + Free,
  // before the click — no credit total anywhere on Find.
  // The </> view: the real query for this tab - the search kind plus every
  // criterion currently in effect (blank fields are not part of the query).
  const query = useMemo(() => {
    const q: Record<string, unknown> = { find: kind };
    if (variant !== "standard") q.variant = variant;
    for (const [k, v] of Object.entries(filters)) {
      if (k === "matchGroups") { q.matchGroups = v; continue; }
      // LAND-30: sourceTableIds is lineage bookkeeping for the Overview
      // canvas, not a search criterion — never show it in the query view.
      if (k === "sourceTableIds") continue;
      if (typeof v === "string" && v.trim() !== "") q[k] = v;
      if (Array.isArray(v) && v.length > 0) q[k] = v;
    }
    return q;
  }, [filters, kind, variant]);

  // "Search filters" in the Criteria panel hides fields whose label doesn't match.
  const showField = (label: string) => !criteriaQuery || label.toLowerCase().includes(criteriaQuery.toLowerCase());

  async function createTable() {
    // AUD-243's persistence rule stands — a search with no matching
    // rows creates no table and no job (the /api/find route answers
    // no_rows) — but LAND-51 (owner correction 2 Dec 19:27) removes the
    // dead end that grew around it: the control is no longer disabled
    // at 0 rows and this function no longer refuses. Save RUNS the
    // search; an empty run is a stated outcome, never a silent nothing.
    setCreating(true);
    const res = await fetch("/api/find", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, name: autoTableName, filters, limit, perCompany }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      setCreating(false);
      if (j.error === "no_rows") {
        setRanEmptyKey(JSON.stringify(filters));
        push(`No ${kind === "people" ? "people" : "companies"} matched this search`, "Nothing was saved.");
      } else {
        push("Could not create table", j.error || "");
      }
      return;
    }
    const rowsSaved = j.rows ?? saveCount;
    // AUD-294, save panel block 3: ticked enrichments run on the new
    // table's rows before navigating, through the same RouterJob door
    // the table itself uses (LAND-52) — same charging, same
    // not-found-costs-nothing rule, no second engine.
    let enrichNote = "";
    if (enrichTicked.length > 0) {
      const outcome = await runEnrichmentsOnCreate(j.tableId as string, enrichTicked);
      enrichNote = outcome.stopped
        ? ` Enrichments stopped partway: ${outcome.stopped} Charged ${fmtCredits(outcome.charged)} ${creditWord(outcome.charged)} for the rows that completed.`
        : ` Enrichments ran on ${rowsSaved} ${rowsSaved === 1 ? "row" : "rows"} — charged ${fmtCredits(outcome.charged)} ${creditWord(outcome.charged)}.`;
    }
    setCreating(false);
    push("Table created", `“${autoTableName}” · ${rowsSaved} ${rowsSaved === 1 ? "row" : "rows"} saved. Saving is free.${enrichNote}`);
    router.push(`/app/tables/${j.tableId}`);
    router.refresh();
  }

  // Run each ticked action over every row of a just-created table:
  // create the action column, then run it as one background RouterJob
  // (LAND-52 — the table's own run door). A 402 stops everything —
  // only completed rows were charged, and the caller says so in the
  // toast.
  async function runEnrichmentsOnCreate(tableId: string, actionKeys: string[]): Promise<{ charged: number; stopped?: string }> {
    let charged = 0;
    try {
      const rr = await fetch(`/api/tables/${tableId}/rows`);
      const rj = await rr.json().catch(() => ({}));
      const rows = (Array.isArray(rj.rows) ? rj.rows : []) as Array<{ id: string }>;
      for (const actionKey of actionKeys) {
        // LAND-23: the AI summary column never runs through the per-row
        // route (it refuses ai_write by design) — it is created with
        // its summary brief, labelled as the panel named it, and run
        // as ONE background job for the whole column, the table's own
        // AI path. It is free, so it adds nothing to `charged`.
        if (actionKey === "ai_write") {
          const cr = await fetch(`/api/tables/${tableId}/columns`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            // LAND-32: this flow runs the column itself below — the
            // column-add auto-run must not run it a second time.
            body: JSON.stringify({ actionKey, config: { brief: AI_SUMMARY_BRIEF, mode: "snippet" }, suppressAutoRun: true }),
          });
          const cj = await cr.json().catch(() => ({}));
          const aiColumnId = cj.column?.id as string | undefined;
          if (!cr.ok || !aiColumnId) return { charged, stopped: `“${AI_SUMMARY_LABEL}” could not be added.` };
          await fetch(`/api/tables/${tableId}/columns`, {
            method: "PATCH", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ columnId: aiColumnId, label: AI_SUMMARY_LABEL }),
          }).catch(() => undefined);
          const jr = await fetch(`/api/router-jobs`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tableId, columnId: aiColumnId, rowIds: rows.map((r) => r.id), sample: false }),
          });
          if (!jr.ok) { const jj = await jr.json().catch(() => ({})); return { charged, stopped: jj.error || `“${AI_SUMMARY_LABEL}” could not start.` }; }
          continue;
        }
        const cr = await fetch(`/api/tables/${tableId}/columns`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          // LAND-32: suppressAutoRun — this flow runs the column itself.
          body: JSON.stringify({ actionKey, suppressAutoRun: true }),
        });
        const cj = await cr.json().catch(() => ({}));
        const columnId = cj.column?.id as string | undefined;
        if (!cr.ok || !columnId) return { charged, stopped: `“${ACTIONS[actionKey as ActionKey].label}” could not be added.` };
        // LAND-52 (AUD-387): ONE RouterJob for the whole column — the
        // worker runs the real vendor chain. Poll it out so the toast
        // below states the job's real charged total, not an estimate.
        const jr = await fetch(`/api/router-jobs`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tableId, columnId, rowIds: rows.map((r) => r.id), sample: false }),
        });
        const jj = await jr.json().catch(() => ({}));
        if (jr.status === 402) return { charged, stopped: "out of credits." };
        if (!jr.ok || !jj.jobId) return { charged, stopped: jj.error || `“${ACTIONS[actionKey as ActionKey].label}” could not start.` };
        const jobId = jj.jobId as string;
        let job: any = null;
        for (let i = 0; i < 160; i++) {
          await new Promise((r) => setTimeout(r, 1500));
          const g = await fetch(`/api/router-jobs?tableId=${tableId}`).then((x) => x.json()).catch(() => ({}));
          job = (g.jobs ?? []).find((x: any) => x.id === jobId) ?? null;
          if (job && (job.status === "done" || job.status === "failed" || job.status === "waiting_external")) break;
        }
        if (!job) return { charged, stopped: `“${ACTIONS[actionKey as ActionKey].label}” is still running — its results land in the table when it completes.` };
        if (job.status === "failed") return { charged, stopped: job.error || `“${ACTIONS[actionKey as ActionKey].label}” failed.` };
        charged += job.charged ?? 0;
      }
    } catch {
      return { charged, stopped: "the enrichment run could not finish." };
    }
    return { charged };
  }

  // AUD-287 Slice 1: already-owned check — fires when the preview rows
  // load, BEFORE any save or run (Flow C2 step 1). The client posts the
  // rows' canonical identity keys (the same computation the save
  // performs server-side); a failed check clears the tags rather than
  // claiming ownership it could not verify.
  const storeKind = storeKindForFind(kind);
  const shelfNoun = storeNoun(storeKind);
  const storeRowsKey = useMemo(
    () => JSON.stringify(previewRows.map((r) => identityKeys(canonicalRecord(storeKind, r), storeKind))),
    [previewRows, storeKind],
  );
  useEffect(() => {
    if (previewRows.length === 0) { setStoreOwned(null); return; }
    let live = true;
    const t = setTimeout(() => {
      void (async () => {
        try {
          const res = await fetch("/api/store/check", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ kind, keySets: JSON.parse(storeRowsKey) as string[][] }),
          });
          const j = await res.json().catch(() => ({}));
          if (live && res.ok && Array.isArray(j.owned)) setStoreOwned(j.owned as boolean[]);
          else if (live) setStoreOwned(null);
        } catch { if (live) setStoreOwned(null); }
      })();
    }, 250);
    return () => { live = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeRowsKey, kind]);
  const storeOwnedCount = storeOwned ? storeOwned.filter(Boolean).length : 0;

  // The destination menu quotes the save BEFORE it happens: the
  // save-preview endpoint runs the same plan function as the save
  // itself, so the quoted counts are the performed counts.
  async function loadStorePlan() {
    try {
      const res = await fetch("/api/store/save-preview", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, filters }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) setStorePlan({ total: j.total, added: j.added, alreadyOwned: j.alreadyOwned, unkeyed: j.unkeyed });
      else setStorePlan(null);
    } catch { setStorePlan(null); }
  }

  // "Save to People" / "Save to Companies": the preview rows land in
  // the saved store, deduped server-side, free. Saving is not a
  // navigation — he stays on the Find screen (Flow C1 step 3). An
  // all-owned save is a plain statement, never a silent no-op
  // (Flow C2 step 3).
  async function saveToStoreAction() {
    const unit = storeKind === "person" ? "people" : "companies";
    // LAND-51: no zero-guard — Save runs the search at 0 rows too; an
    // empty run answers no_rows and is stated plainly (below). The
    // all-owned shortcut requires a non-empty plan: at total 0 it would
    // claim "All 0 already in …", which is not what happened.
    if (storePlan && storePlan.added === 0 && storePlan.total > 0) {
      closeSavePanel();
      push(`All ${storePlan.total} already in ${shelfNoun}`, "Nothing new to save — and saving is free either way.");
      return;
    }
    setStoreSaving(true);
    try {
      const res = await fetch("/api/store/save", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, filters }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (j.error === "no_rows") {
          setRanEmptyKey(JSON.stringify(filters));
          push(`No ${unit} matched this search`, `Nothing was saved to ${shelfNoun}.`);
        } else {
          push("Could not save", j.message || j.error || "Try again.");
        }
        return;
      }
      closeSavePanel();
      const unkeyedNote = j.unkeyed > 0
        ? ` ${j.unkeyed} ${j.unkeyed === 1 ? "record has" : "records have"} no email, LinkedIn or company domain — they can't be recognised as duplicates later.`
        : "";
      if (j.added === 0) {
        push(`All ${j.total} already in ${shelfNoun}`, "Nothing new to save — and saving is free either way." + unkeyedNote);
      } else if (j.alreadyOwned > 0) {
        push(`Saved to ${shelfNoun}`, `${j.added} saved to ${shelfNoun} · ${j.alreadyOwned} already in ${shelfNoun} — skipped, not charged.` + unkeyedNote);
      } else {
        push(`Saved to ${shelfNoun}`, `${j.added} ${unit} saved to ${shelfNoun} · Free.` + unkeyedNote);
      }
      // The saved rows are owned now: drop the stale plan and mark the
      // preview owned in place; the check re-runs on the next change.
      setStorePlan(null);
      setStoreOwned(previewRows.map(() => true));
    } finally {
      setStoreSaving(false);
    }
  }

  // AUD-218: "Save to existing table" — Clay's People Continue offers
  // "Save to new table" / "Save to existing table" (plus "Save to People"
  // and "Save to workflow"). AUD-287 Slice 1 adds the store destination
  // ("Save to People" / "Save to Companies", above); "Save to workflow"
  // still has no target in this app — there is no workflow feature — so
  // it is deliberately not listed. Appending reuses the decided import
  // dedup rule (lib/dedupe.ts) against the destination table.
  // SP-07: saving is free — no charge is quoted or made.
  async function loadTables() {
    if (tablesLoaded) return;
    const res = await fetch("/api/tables");
    const j = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(j.tables)) {
      // AUD-258: the picker lists same-kind tables only (companies →
      // company tables, people → person tables). Unknown-kind tables
      // (empty, or an import whose rows say nothing) are still listed —
      // nothing in them can conflict, and the first append sets their
      // content kind. The API enforces the same rule as a backstop.
      const wantKind = kind === "people" ? "person" : "company";
      const all = j.tables.map((t: { id: string; name: string; createdAt?: string; kind?: string; _count?: { rows?: number } }) => ({ id: t.id, name: t.name, rows: t._count?.rows ?? 0, createdAt: t.createdAt ?? "", kind: typeof t.kind === "string" ? t.kind : "unknown" }));
      const shown = all.filter((t: { kind: string }) => t.kind === wantKind || t.kind === "unknown");
      setTablesList(shown);
      setTablesHidden(all.length - shown.length);
      setTablesLoaded(true);
    }
  }
  // AUD-266 SP-06: the picker never charges. Clicking a table first asks
  // the preview endpoint for the exact outcome — how many of these rows
  // are new to that table, how many are already there, the exact total —
  // and opens the confirm dialog. A failed check charges nothing and
  // leaves the menu usable (no silent fallback to a blind append).
  async function requestAppendPreview(tableId: string) {
    // LAND-51: no zero-guard — the check runs at 0 rows too and an
    // empty run is stated plainly, not refused before it happens.
    setPreviewingId(tableId);
    try {
      const res = await fetch("/api/find/append-preview", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, tableId, filters }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (j.error === "no_rows") {
          setRanEmptyKey(JSON.stringify(filters));
          const tName = tablesList.find((t) => t.id === tableId)?.name;
          push(`No ${kind === "people" ? "people" : "companies"} matched this search`, tName ? `Nothing was added to “${tName}”.` : "Nothing was added.");
        } else {
          push("Could not check this table", j.message || j.error || "Try again.");
        }
        return;
      }
      closeSavePanel();
      setAppendPreview({ tableId: j.tableId, tableName: j.tableName, tableRows: j.tableRows, total: j.total, added: j.added, skipped: j.skipped, perRow: j.perRow, charged: j.charged, balance: j.balance });
    } finally {
      setPreviewingId(null);
    }
  }
  // LAND-32: when the destination table is Automatic, the append /
  // replace routes run the new rows' action columns and report it in
  // `autoRun` — the toast must say so (no silent charging, ever).
  function autoRunNote(autoRun?: { ran?: number; charged?: number; stopped?: string } | null): string {
    if (!autoRun || !(autoRun.ran && autoRun.ran > 0)) return "";
    const charged = autoRun.charged ?? 0;
    return ` Auto-run: ${autoRun.ran} ${autoRun.ran === 1 ? "cell" : "cells"} ran — ${charged > 0 ? `charged ${fmtCredits(charged)} ${creditWord(charged)}` : "free"}${autoRun.stopped === "insufficient_credits" ? " · stopped early: out of credits" : ""}.`;
  }

  // AUD-317: the Apply button of Clay's Add/Replace menu. Add appends
  // through the AUD-218 route (identity dedupe, free) flagged as a
  // re-run so the selection uses the setup's limits and the edited
  // setup is written back; Replace swaps the table's rows for the
  // latest matches in one transaction, also free (SP-07 — a fresh save
  // of the same results charges 0, so Replace charges 0 and deleted
  // rows are never charged for).
  async function executeRerunApply() {
    if (!rerunTable || !applyMode || applying) return;
    setApplying(true);
    try {
      if (applyMode === "add") {
        const res = await fetch("/api/find/append", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind, tableId: rerunTable.id, filters, limit, perCompany, rerun: true }),
        });
        const data = (await res.json().catch(() => ({}))) as { added?: number; skipped?: number; message?: string; error?: string; autoRun?: { ran?: number; charged?: number; stopped?: string } | null };
        if (!res.ok) {
          // LAND-51: an empty re-run is an outcome, not a failure.
          if (data.error === "no_rows") { push("Nothing new to add", "No rows match the latest filters — the table was not changed."); return; }
          push("Could not add the results", data.message || "Something went wrong — the table was not changed."); return;
        }
        if ((data.added ?? 0) > 0) {
          push("Results added", `${data.added} new ${data.added === 1 ? "row" : "rows"} added to “${rerunTable.name}” · ${data.skipped ?? 0} already in the table — skipped · Free.${autoRunNote(data.autoRun)}`);
        } else {
          push("Nothing new to add", `All ${data.skipped ?? 0} matching rows are already in “${rerunTable.name}”.`);
        }
        router.push(`/app/tables/${rerunTable.id}`);
      } else {
        const res = await fetch("/api/find/replace", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind, tableId: rerunTable.id, filters, limit, perCompany }),
        });
        const data = (await res.json().catch(() => ({}))) as { rows?: number; replaced?: number; message?: string; autoRun?: { ran?: number; charged?: number; stopped?: string } | null };
        if (!res.ok) { push("Could not replace the results", data.message || "Something went wrong — the table was not changed."); return; }
        push("Table updated", `“${rerunTable.name}” now holds the ${data.rows ?? 0} ${(data.rows ?? 0) === 1 ? "result" : "results"} matching the latest filters — the ${data.replaced ?? 0} previous ${(data.replaced ?? 0) === 1 ? "row was" : "rows were"} replaced · Free.${autoRunNote(data.autoRun)}`);
        router.push(`/app/tables/${rerunTable.id}`);
      }
    } catch {
      push("Could not apply", "Check your connection and try again — the table was not changed.");
    } finally {
      setApplying(false);
      setApplyMenuOpen(false);
    }
  }
  async function appendToTable(tableId: string, tableName: string) {
    // LAND-51: no zero-guard (see createTable) — the append runs and
    // an empty run is stated plainly.
    setAppendPreview(null);
    setAppendingId(tableId);
    const res = await fetch("/api/find/append", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, tableId, filters }),
    });
    const j = await res.json().catch(() => ({}));
    setAppendingId(null);
    closeSavePanel();
    if (!res.ok) {
      if (j.error === "no_rows") {
        setRanEmptyKey(JSON.stringify(filters));
        push(`No ${kind === "people" ? "people" : "companies"} matched this search`, `Nothing was added to “${tableName}”.`);
      } else {
        push("Could not save rows", j.error || "");
      }
      return;
    }
    if (j.added === 0) {
      push("Already in this table", `All ${j.skipped} ${j.skipped === 1 ? "row is" : "rows are"} already in “${tableName}”. Nothing was added.`);
    } else {
      push("Rows saved", `Added ${j.added} ${j.added === 1 ? "row" : "rows"} to “${tableName}”${j.skipped > 0 ? ` (${j.skipped} duplicate ${j.skipped === 1 ? "row" : "rows"} skipped)` : ""}. Saving is free.${autoRunNote(j.autoRun)}`);
    }
    router.push(`/app/tables/${j.tableId}`);
    router.refresh();
  }

  // ---- "People match:" rendering (AUD-138 + AUD-232/234/235/237) --------
  // One chip row: field button + operator control + value editor + ⋯ menu.
  // ctx selects which state the chip lives in: a people experience group,
  // an industry experience group, or the top-level country rows (AUD-235).
  // Plain functions returning JSX (not components) so they share this
  // component's state directly.
  type ChipCtx =
    | { scope: "people"; groupId: string }
    | { scope: "industry"; groupId: string }
    | { scope: "country" };
  function chipHandlers(ctx: ChipCtx, chip: Chip) {
    const groupId = ctx.scope === "country" ? "" : ctx.groupId;
    return {
      groupId,
      patch: (p: Partial<Chip>) => {
        if (ctx.scope === "country") patchTopCountry(chip.id, p);
        else if (ctx.scope === "industry") patchIndustryChip(groupId, chip.id, p);
        else patchChip(groupId, chip.id, p);
      },
      remove: () => {
        if (ctx.scope === "country") removeTopCountry(chip.id);
        else if (ctx.scope === "industry") removeIndustryChip(groupId, chip.id);
        else removeChip(groupId, chip.id);
      },
      duplicate: () => {
        if (ctx.scope === "country") {
          setTopCountry((prev) => [...prev, { ...chip, id: newId() }]);
        } else if (ctx.scope === "industry") duplicateIndustryChip(groupId, chip.id);
        else duplicateChip(groupId, chip.id);
      },
      moveToNewGroup: () => {
        if (ctx.scope === "industry") moveIndustryChipToNewGroup(groupId, chip.id);
        else if (ctx.scope === "people") moveChipToNewGroup(groupId, chip.id);
        // Country chips stay top-level (AUD-235): no Group action.
      },
    };
  }
  function renderChipRow(chip: Chip, ctx: ChipCtx) {
    const h = chipHandlers(ctx, chip);
    const groupChips = ctx.scope === "people"
      ? groups.find((g) => g.id === ctx.groupId)?.chips ?? []
      : ctx.scope === "industry"
        ? industryGroups.find((g) => g.id === ctx.groupId)?.chips ?? []
        : topCountry;
    const emptyHint = chip.field === "title" ? "Enter a job title" : chip.field === "country" ? "Select a country" : "Select seniority";
    return (
      <div key={chip.id} className={`flex flex-wrap items-center gap-1.5 text-sm ${chip.disabled ? "opacity-50" : ""}`}>
        <GripIcon />
        <button type="button" onClick={() => scrollToField(chip.field)} title="Edit this filter"
          className="flex h-8 items-center rounded-md border border-line bg-white px-2.5 font-medium hover:bg-[#f9f8f6]">
          {CHIP_LABEL[chip.field]}
        </button>
        {chip.field === "title" ? (
          <Menu id={`op-${chip.id}`} openId={openMenu} onToggle={toggleMenu}
            button={<>{chip.operator} ▾</>}>
            {TEXT_OPERATORS.map((op) => (
              <MenuItem key={op} label={op} onClick={() => { h.patch({ operator: op }); setOpenMenu(null); }} />
            ))}
          </Menu>
        ) : chip.field === "country" || chip.field === "industry" ? (
          // AUD-234: the 4-option select-type operator menu (is / is not /
          // is empty / isn't empty), captured from Clay's Country row.
          <Menu id={`op-${chip.id}`} openId={openMenu} onToggle={toggleMenu}
            button={<>{chip.operator} ▾</>}>
            {COUNTRY_OPERATORS.map((op) => (
              <MenuItem key={op} label={op} onClick={() => { h.patch({ operator: op }); setOpenMenu(null); }} />
            ))}
          </Menu>
        ) : (
          <span className="flex h-8 items-center rounded-md border border-line bg-[#f9f8f6] px-2.5 text-ink-soft" title="Operator list for this field was not captured in Clay">is</span>
        )}
        {editingChip?.groupId === h.groupId && editingChip?.chipId === chip.id ? (
          <InlineEdit value={chip.value}
            onCommit={(v) => {
              setEditingChip(null);
              if (v.trim() === "") h.remove();
              else h.patch({ value: v.trim() });
            }} />
        ) : chip.field === "seniority" ? (
          <Menu id={`val-${chip.id}`} openId={openMenu} onToggle={toggleMenu}
            button={<>{chip.value || emptyHint} ▾</>}>
            {SENIORITY.map((s) => (
              <MenuItem key={s} label={s} onClick={() => {
                setOpenMenu(null);
                if (groupChips.some((c) => c.field === "seniority" && c.value === s && c.id !== chip.id)) h.remove();
                else h.patch({ value: s });
              }} />
            ))}
          </Menu>
        ) : chip.field === "industry" ? (
          <SingleTypeahead options={INDUSTRIES} value={chip.value} onChange={(v) => h.patch({ value: v })} placeholder="e.g. Accounting" ariaLabel="Company industry" className="w-48" />
        ) : (
          <button type="button" onClick={() => setEditingChip({ groupId: h.groupId, chipId: chip.id })} title="Click to edit"
            className={`flex h-8 max-w-[180px] items-center truncate rounded-md border border-line bg-white px-2.5 font-medium hover:bg-[#f9f8f6] ${chip.value ? "" : "text-ink-soft"}`}>
            {chip.value || emptyHint}
          </button>
        )}
        <Menu id={`cmenu-${chip.id}`} openId={openMenu} onToggle={toggleMenu} button={<>⋯</>}>
          {ctx.scope !== "country" && (
            <MenuItem label="Group" onClick={() => { h.moveToNewGroup(); setOpenMenu(null); }} />
          )}
          <MenuItem label="Duplicate" onClick={() => { h.duplicate(); setOpenMenu(null); }} />
          <MenuItem label={chip.disabled ? "Enable" : "Disable"} onClick={() => { h.patch({ disabled: !chip.disabled }); setOpenMenu(null); }} />
          <MenuItem label="Delete" danger onClick={() => { h.remove(); setOpenMenu(null); }} />
        </Menu>
      </div>
    );
  }
  function renderGroup(g: MatchGroup, scope: "people" | "industry") {
    const patchG = scope === "people" ? patchGroup : patchIndustryGroup;
    const dupG = scope === "people" ? duplicateGroup : duplicateIndustryGroup;
    const rmG = scope === "people" ? removeGroup : removeIndustryGroup;
    return (
      <div key={g.id} className={`mt-1.5 ${g.disabled ? "opacity-50" : ""}`}>
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          <GripIcon />
          <Menu id={`countop-${g.id}`} openId={openMenu} onToggle={toggleMenu}
            button={<>{g.op} ▾</>}>
            {COUNT_OPERATORS.map((op) => (
              <MenuItem key={op} label={op} onClick={() => { patchG(g.id, { op }); setOpenMenu(null); }} />
            ))}
          </Menu>
          {editingCount === g.id ? (
            <InlineEdit value={String(g.count)} type="number" className="w-16"
              onCommit={(v) => { const n = Math.max(0, Math.min(99, parseInt(v, 10) || 0)); patchG(g.id, { count: n }); setEditingCount(null); }} />
          ) : (
            <button type="button" onClick={() => setEditingCount(g.id)} title={`Count value: ${g.count}. Click to edit`}
              className="flex h-8 items-center rounded-md border border-line bg-white px-2.5 text-sm font-medium hover:bg-[#f9f8f6]">
              {g.count}
            </button>
          )}
          <Menu id={`tenure-${g.id}`} openId={openMenu} onToggle={toggleMenu}
            button={<>{g.tenure} ▾</>}>
            {TENURES.map((t) => (
              <MenuItem key={t} label={t.charAt(0).toUpperCase() + t.slice(1)} onClick={() => { patchG(g.id, { tenure: t }); setOpenMenu(null); }} />
            ))}
          </Menu>
          <span className="text-sm">experience is:</span>
          <Menu id={`gmenu-${g.id}`} openId={openMenu} onToggle={toggleMenu} button={<>⋯</>}>
            <MenuItem label="Add filter" onClick={() => { setOpenMenu(null); criteriaSearchRef.current?.focus(); criteriaSearchRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }); }} />
            <MenuItem label="Duplicate" onClick={() => { dupG(g.id); setOpenMenu(null); }} />
            <MenuItem label={g.disabled ? "Enable" : "Disable"} onClick={() => { patchG(g.id, { disabled: !g.disabled }); setOpenMenu(null); }} />
            <MenuItem label="Delete" danger onClick={() => { rmG(g.id); setOpenMenu(null); }} />
          </Menu>
        </div>
        <div className="ml-5 mt-1.5 space-y-1.5">
          {g.chips.map((chip) => renderChipRow(chip, { scope, groupId: g.id }))}
        </div>
      </div>
    );
  }
  // Target companies (AUD-238) and Excluded people (AUD-239) sections,
  // rendered in Filters mode and in Query mode alike (Clay keeps both
  // below the editor in either mode).
  // Block 1 of the save panel (AUD-294), shared with the AUD-317 re-run
  // panel: same controls, Clay's "Result limits" wording when the panel
  // belongs to a table's reopened setup instead of a fresh save.
  function renderHowMany(rerun: boolean) {
    return (
      <div className="px-1 py-1">
        <div className="font-medium">{rerun ? "Result limits" : "How many results would you like to save?"}</div>
        <label className="mt-2 flex cursor-pointer items-start gap-2">
          <input type="radio" name="find-limit" checked={limitMode === "max"} onChange={() => setLimitMode("max")} className="mt-1 h-3.5 w-3.5 shrink-0 accent-[#0177f1]" />
          <span>
            <span className="block">Max available</span>
            <span className="mt-0.5 block text-xs text-ink-soft">{maxCount} of {previewMatched} total results</span>
          </span>
        </label>
        <label className="mt-2 flex cursor-pointer items-start gap-2">
          <input type="radio" name="find-limit" checked={limitMode === "custom"} onChange={() => setLimitMode("custom")} className="mt-1 h-3.5 w-3.5 shrink-0 accent-[#0177f1]" />
          <span>
            <span className="block">Custom</span>
            <input type="number" min={1} max={previewRows.length} value={customCount} disabled={limitMode !== "custom"}
              onChange={(e) => setCustomCount(e.target.value)}
              placeholder="Number of results" aria-label="Number of results"
              className="mt-1 h-8 w-40 rounded-md border border-line bg-white px-2 text-sm text-ink disabled:opacity-50" />
          </span>
        </label>
        {kind === "people" && (
          <label className="mt-2 flex items-center gap-2 pl-6 text-xs text-ink-soft">
            People per company
            <input type="number" min={1} value={perCompanyInput} onChange={(e) => setPerCompanyInput(e.target.value)} aria-label="People per company"
              className="h-8 w-20 rounded-md border border-line bg-white px-2 text-sm text-ink" />
          </label>
        )}
        {/* LAND-51: the old zero note ("The preview sample shows no rows
            for this combination — … the full search covers all the data,
            not just the sample") is DELETED. It was plumbing, and its
            corpus claim was false as shipped: the search reads the same
            base the preview does (lib/demo.ts previewBase()). At zero,
            Save runs the search and the outcome is stated by the zero
            panel + toast; this block needs no paragraph. */}
        {previewMatched > previewRows.length && (
          <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">{rerun ? `A re-run takes up to ${previewRows.length} rows from one search.` : `A new table takes up to ${previewRows.length} rows from one search.`}</p>
        )}
      </div>
    );
  }
  function renderTargetCompanies() {
    const terms = csvValues(f.targetCompanies);
    const closeTargetAdd = () => { setTargetAddView(null); setTargetAddOpen(false); };
    return (
      <div id="f-targetCompanies" className="scroll-mt-4">
        <span className="text-sm font-medium">Target companies</span>
        <div className="mt-1 space-y-2">
          <div role="radiogroup" aria-label="Target companies" className="space-y-1.5">
            {TARGET_MODES.map((m) => (
              <label key={m.value} className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="radio" name="target-companies-mode" checked={targetMode === m.value}
                  onChange={() => setTargetMode(m.value)} className="h-3.5 w-3.5 accent-[#1a7f37]" />
                {m.label}
              </label>
            ))}
          </div>
          {terms.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {terms.map((v) => (
                <span key={v} className="flex items-center gap-1 rounded bg-[#f4f4f2] py-0.5 pl-2 pr-1 text-xs font-medium">
                  {v}
                  <button type="button" aria-label={`Remove ${v}`} onClick={() => removeTargetUrl(v)}
                    className="flex h-4 w-4 items-center justify-center rounded text-ink-soft hover:bg-[#e8e6e1] hover:text-ink">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" className="h-2.5 w-2.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                  </button>
                </span>
              ))}
            </div>
          )}
          {/* AUD-318: Clay's "+ Add" — the targets come from a table, a
              saved Companies search (our segments), or a pasted list of
              URLs; each source merges into the same chip list above. */}
          {targetAddView === null && (
            <span className="relative block" data-popover="find-target-add">
              <button type="button" onClick={() => setTargetAddOpen((v) => !v)} aria-expanded={targetAddOpen} aria-haspopup="menu"
                className="flex h-9 w-full items-center justify-center rounded-md border border-line bg-white text-sm font-medium hover:bg-[#f9f8f6]">
                + Add
              </button>
              {targetAddOpen && (
                <span role="menu" aria-label="Add target companies from" className="absolute left-0 top-full z-30 mt-1 block w-full rounded-lg border border-line bg-white py-1 text-sm shadow-lg">
                  <button type="button" role="menuitem" onClick={() => { setTargetAddOpen(false); setTargetAddView("table"); void loadTargetTables(); }}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-[#f9f8f6]">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4 6h.01M4 12h.01M4 18h.01" strokeWidth={2.8} /></svg>
                    Select table
                  </button>
                  <button type="button" role="menuitem" onClick={() => { setTargetAddOpen(false); setTargetAddView("segment"); void loadTargetSearches(); }}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-[#f9f8f6]">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden="true"><path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16" /><path d="M15 9h4a2 2 0 0 1 2 2v10" /><path d="M3 21h18" /><path d="M9 7h2M9 11h2M9 15h2" /></svg>
                    Select segment
                  </button>
                  <button type="button" role="menuitem" onClick={() => { setTargetAddOpen(false); setTargetAddView("urls"); }}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-[#f9f8f6]">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden="true"><path d="M10 14a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11.5 5.43" /><path d="M14 10a5 5 0 0 0-7.07 0L4.1 12.83a5 5 0 0 0 7.07 7.07l1.33-1.33" /></svg>
                    Enter list of URLs
                  </button>
                </span>
              )}
            </span>
          )}
          {targetAddView === "urls" && (
            <div className="rounded-lg border border-line bg-white p-2.5">
              <span className="text-sm font-medium">Enter list of URLs</span>
              <textarea aria-label="Company URLs, one per line" value={targetUrlsText} onChange={(e) => setTargetUrlsText(e.target.value)} rows={4}
                placeholder={"One company URL or domain per line\ne.g. clay.com\nlinkedin.com/company/google"}
                className="mt-1.5 w-full rounded-md border border-line bg-white px-2 py-1.5 text-sm outline-none focus:border-accent" />
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={commitTargetUrls} className="flex h-8 items-center rounded-md bg-[#0177f1] px-3.5 text-sm font-medium text-white hover:bg-[#0169d6]">Add</button>
                <button type="button" onClick={() => { setTargetUrlsText(""); closeTargetAdd(); }} className="flex h-8 items-center rounded-md border border-line bg-white px-3 text-sm font-medium hover:bg-[#f9f8f6]">Cancel</button>
              </div>
            </div>
          )}
          {targetAddView === "table" && (
            <div className="rounded-lg border border-line bg-white p-2.5">
              <span className="flex items-center justify-between">
                <span className="text-sm font-medium">Select table</span>
                <button type="button" aria-label="Close" onClick={closeTargetAdd} className="flex h-5 w-5 items-center justify-center rounded text-ink-soft hover:bg-[#f4f4f2] hover:text-ink">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" className="h-3 w-3" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </button>
              </span>
              <span className="mt-0.5 block text-xs text-ink-soft">The table&apos;s companies become your target companies.</span>
              {!targetTablesLoaded ? (
                <span className="mt-2 block text-sm text-ink-soft">Loading…</span>
              ) : targetTables.length === 0 ? (
                <span className="mt-2 block text-sm text-ink-soft">No Companies tables yet. Create one from Find Companies first.</span>
              ) : (
                <div className="mt-1.5">
                  {targetTables.map((t) => (
                    <button key={t.id} type="button" disabled={targetBusy} onClick={() => void pickTargetTable(t)}
                      className="flex w-full items-center justify-between gap-2 rounded px-1 py-1.5 text-left text-sm hover:bg-[#f9f8f6] disabled:opacity-50">
                      <span className="min-w-0 truncate font-medium">{t.name}</span>
                      <span className="shrink-0 text-xs text-ink-soft">{t.rows} {t.rows === 1 ? "row" : "rows"}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {targetAddView === "segment" && (
            <div className="rounded-lg border border-line bg-white p-2.5">
              <span className="flex items-center justify-between">
                <span className="text-sm font-medium">Select segment</span>
                <button type="button" aria-label="Close" onClick={closeTargetAdd} className="flex h-5 w-5 items-center justify-center rounded text-ink-soft hover:bg-[#f4f4f2] hover:text-ink">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" className="h-3 w-3" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </button>
              </span>
              <span className="mt-0.5 block text-xs text-ink-soft">A saved Companies search — its companies become your target companies.</span>
              {!targetSearchesLoaded ? (
                <span className="mt-2 block text-sm text-ink-soft">Loading…</span>
              ) : targetSearches.length === 0 ? (
                <span className="mt-2 block text-sm text-ink-soft">No saved Companies searches yet. Save a search in Find Companies to use it here.</span>
              ) : (
                <div className="mt-1.5">
                  {targetSearches.map((s) => (
                    <button key={s.id} type="button" onClick={() => pickTargetSegment(s)}
                      className="block w-full rounded px-1 py-1.5 text-left text-sm font-medium hover:bg-[#f9f8f6]">
                      {s.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }
  function renderExcludedPeople() {
    return (
      <div id="f-excludedPeople" className="scroll-mt-4">
        <FilterGroup title="Excluded people" pill>
          {csvValues(f.excludedPeople).length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {csvValues(f.excludedPeople).map((v) => (
                <span key={v} className="flex items-center gap-1 rounded bg-[#f4f4f2] py-0.5 pl-2 pr-1 text-xs font-medium">
                  {v}
                  <button type="button" aria-label={`Remove ${v}`} onClick={() => removeExcludedPerson(v)}
                    className="flex h-4 w-4 items-center justify-center rounded text-ink-soft hover:bg-[#e8e6e1] hover:text-ink">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" className="h-2.5 w-2.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                  </button>
                </span>
              ))}
            </div>
          )}
          {!excludedAddOpen ? (
            <button type="button" onClick={() => { setExcludedAddOpen(true); }}
              className="flex h-8 items-center rounded-md border border-line bg-white px-3 text-sm font-medium hover:bg-[#f9f8f6]">
              + Add
            </button>
          ) : (
            <input autoFocus aria-label="Add a person to exclude" value={excludedAddText}
              onChange={(e) => setExcludedAddText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); commitExcludedAdd(); }
                if (e.key === "Escape") { e.preventDefault(); setExcludedAddText(""); setExcludedAddOpen(false); }
              }}
              onBlur={() => { commitExcludedAdd(); setExcludedAddOpen(false); }}
              placeholder="e.g. Jane Smith" className={inputCls} />
          )}
        </FilterGroup>
      </div>
    );
  }

  return (
    <div className="tv pb-16">
      {/* Header - Clay shots 07/08 */}
      <div className="flex items-center gap-3">
        <h1 className="text-lg font-semibold">{title}</h1>
        <span className="ml-auto flex gap-2">
          <Link href="/app/settings/billing" className="flex h-8 items-center rounded-md bg-accent px-3.5 text-sm font-medium text-white hover:bg-accent-dark">Upgrade your plan</Link>
          <Link href="/app/settings/support" className="flex h-8 items-center rounded-md border border-line bg-white px-3.5 text-sm font-medium hover:bg-[#f9f8f6]">Chat</Link>
        </span>
      </div>

      {/* AUD-317: re-run mode names the table this setup belongs to, so
          the screen answers "what am I editing?" before anything runs. */}
      {rerunTable && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-[#f9f8f6] px-3 py-2 text-sm">
          <span>
            Setup for table <span className="font-medium">“{rerunTable.name}”</span>
            <span className="text-ink-soft"> · {rerunTable.rows} {rerunTable.rows === 1 ? "row" : "rows"} in the table now. Edit the setup, then Apply to update this table.</span>
          </span>
          <Link href={`/app/tables/${rerunTable.id}`} className="ml-auto font-medium underline underline-offset-2 hover:text-ink">Open table</Link>
        </div>
      )}

      {/* LAND-50: ICP bridge — the screen states what the Hub's ICP
          contributed and what it could not, so a partial mapping is
          never mistaken for the whole ICP. */}
      {icpNote && (
        <div className="mt-3 rounded-lg border border-line bg-[#f9f8f6] px-3 py-2 text-sm">
          {icpNote.empty ? (
            <span>
              Started from your Knowledge Hub ICP — it has no targeting saved yet, so nothing was pre-filled.{" "}
              <Link href="/app/knowledge-hub" className="font-medium underline underline-offset-2 hover:text-ink">Open the Knowledge Hub</Link>
              {" "}to fill it in.
            </span>
          ) : (
            <>
              <span>
                Started from your Knowledge Hub ICP
                {icpNote.applied.length > 0 && (
                  <span className="text-ink-soft"> · Applied: {icpNote.applied.join(" · ")}</span>
                )}
                {icpNote.applied.length === 0 && (
                  <span className="text-ink-soft"> · None of it maps to a filter on this Find</span>
                )}
                .
              </span>
              {icpNote.unmapped.length > 0 && (
                <span className="mt-1 block text-ink-soft">
                  Not carried into this search: {icpNote.unmapped.map((u) => `${u.label} — ${u.reason}`).join(" ")}
                </span>
              )}
            </>
          )}
        </div>
      )}

      {/* Sub-bar - [Filters ▾] [</>] + preview count. Clay's top bar (AUD-138,
          Mac 2 capture): Clear search · Save and view searches · Search
          settings · Hide setup. */}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <button onClick={() => setCriteriaOpen((v) => !v)} className="flex h-8 items-center rounded-md border border-line bg-white px-2.5 font-medium hover:bg-[#f9f8f6]">
          Filters {criteriaOpen ? "▴" : "▾"}
        </button>
        <button onClick={() => setQueryOpen((v) => !v)} title="Show the current search as a query"
          className={`flex h-8 items-center rounded-md border border-line px-2.5 font-mono text-xs ${queryOpen ? "bg-ink text-white" : "bg-white hover:bg-[#f9f8f6]"}`}>
          {"</>"}
        </button>
        {hasFilters && (
          <button type="button" onClick={() => setClearConfirmOpen(true)} className="flex h-8 items-center gap-1 rounded-md border border-line bg-white px-2.5 font-medium hover:bg-[#f9f8f6]">
            <span aria-hidden>✕</span> Clear search
          </button>
        )}
        {/* Save and view searches — Clay's menu has one item, Save, opening
            the Save search dialog (name * + description). Ours lists saved
            searches in the same menu: that is the "view" half of the button
            (Clay's menu shows no list to capture, so the list lives here). */}
        <span className="relative inline-flex" data-popover="find-save-searches">
          <button type="button" onClick={() => { if (saveMenuOpen) setDeleteArmedId(null); setSaveMenuOpen((v) => !v); if (!saveMenuOpen) void loadSavedSearches(); }} aria-expanded={saveMenuOpen} aria-haspopup="menu"
            className="flex h-8 items-center rounded-md border border-line bg-white px-2.5 font-medium hover:bg-[#f9f8f6]">
            Save and view searches ▾
          </button>
          {saveMenuOpen && (
            <>
              {/* AUD-293 follow-up (verify): at 420px the w-72 menu opened
                  left-aligned from a button sitting mid-row, so it ran to
                  x=479 and the per-row delete × was off-screen and
                  unreachable. Right-align under the button below sm, where
                  the button sits left of centre; left-align from sm up. */}
              <span role="menu" className="absolute left-auto right-0 top-full z-30 mt-1 w-72 max-w-[calc(100vw-1rem)] rounded-lg border border-line bg-white py-1 text-sm shadow-lg sm:left-0 sm:right-auto">
                <button type="button" role="menuitem" onClick={() => { setSaveMenuOpen(false); setSaveDialogOpen(true); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-medium hover:bg-[#f9f8f6]">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" /><path d="M17 21v-8H7v8M7 3v5h8" /></svg>
                  Save
                </button>
                {savedSearches.length > 0 && <span className="mt-1 block border-t border-line px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Saved searches</span>}
                {savedSearches.map((s) => (
                  <span key={s.id} className="flex items-center">
                    <button type="button" role="menuitem" onClick={() => { setDeleteArmedId(null); loadSavedSearch(s); }}
                      className="min-w-0 flex-1 truncate px-3 py-1.5 text-left hover:bg-[#f9f8f6]" title={s.description ?? s.name}>
                      {s.name}
                    </button>
                    <button type="button" aria-label={`Delete saved search "${s.name}"`}
                      onClick={() => void deleteSavedSearch(s.id, s.name)}
                      className={`mr-1 shrink-0 rounded px-1.5 py-0.5 text-xs ${deleteArmedId === s.id ? "bg-red-600 font-semibold text-white" : "text-ink-soft hover:bg-[#f9f8f6] hover:text-[#b3261e]"}`}>
                      {deleteArmedId === s.id ? "Delete?" : "✕"}
                    </button>
                  </span>
                ))}
                {savedSearches.length === 0 && savedLoaded && (
                  <span className="block px-3 py-1.5 text-ink-soft">No saved searches yet.</span>
                )}
              </span>
            </>
          )}
        </span>
        {/* Search settings — Clay's popup has exactly one setting. */}
        <span className="relative inline-flex" data-popover="find-search-settings">
          <button type="button" onClick={() => setSettingsOpen((v) => !v)} aria-expanded={settingsOpen} aria-haspopup="menu"
            className="flex h-8 items-center rounded-md border border-line bg-white px-2.5 font-medium hover:bg-[#f9f8f6]">
            Search settings ▾
          </button>
          {settingsOpen && (
            <>
              <span role="menu" className="absolute left-0 top-full z-30 mt-1 w-80 rounded-lg border border-line bg-white p-3.5 text-sm shadow-lg">
                <span className="flex items-center justify-between gap-3">
                  <span>
                    <span className="block font-medium">Upgraded search is on</span>
                    <span className="mt-0.5 block text-xs text-ink-soft">Custom queries across people, companies, &amp; jobs</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="rounded bg-[#e8e6f5] px-1.5 py-0.5 text-[11px] font-semibold text-[#5b54a6]">Beta</span>
                    <button type="button" role="switch" aria-checked={upgradedSearch} aria-label="Upgraded search"
                      onClick={() => {
                        const next = !upgradedSearch;
                        setUpgradedSearch(next);
                        try { window.localStorage.setItem("quarry:upgraded-search", next ? "on" : "off"); } catch { /* ignore */ }
                      }}
                      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${upgradedSearch ? "bg-accent" : "bg-[#d8d5d0]"}`}>
                      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${upgradedSearch ? "left-[18px]" : "left-0.5"}`} />
                    </button>
                  </span>
                </span>
              </span>
            </>
          )}
        </span>
        {criteriaOpen && (
          <button type="button" onClick={() => setCriteriaOpen(false)} className="flex h-8 items-center rounded-md border border-line bg-white px-2.5 font-medium hover:bg-[#f9f8f6]">
            Hide setup
          </button>
        )}
        {/* LAND-51 (owner correction 2 Dec 19:27): the toolbar no longer
            carries a count. The old "Preview sample · {shown} of
            {matched}" span was plumbing — the user never asked how big
            the preview pool is. The one count story lives in the footer
            below the preview (SW-02): how many rows match. */}
      </div>

      {/* Clear search confirmation — Clay's verbatim text (AUD-138). */}
      {clearConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" role="dialog" aria-modal="true" aria-label="Clear search">
          <div className="w-full max-w-sm rounded-xl border border-line bg-white p-5 shadow-xl">
            <p className="text-sm leading-relaxed">Are you sure you want to clear this search? This cannot be undone.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setClearConfirmOpen(false)} className="flex h-8 items-center rounded-md border border-line bg-white px-3.5 text-sm font-medium hover:bg-[#f9f8f6]">Cancel</button>
              <button type="button" onClick={clearAll} className="flex h-8 items-center rounded-md bg-[#b3261e] px-3.5 text-sm font-medium text-white hover:bg-[#8f1d17]">Clear search</button>
            </div>
          </div>
        </div>
      )}

      {/* Save search dialog — Clay's fields verbatim (AUD-138). */}
      {saveDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" role="dialog" aria-modal="true" aria-label="Save search">
          <div className="w-full max-w-md rounded-xl border border-line bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Save search</h2>
              <button type="button" onClick={() => setSaveDialogOpen(false)} aria-label="Close" className="flex h-7 w-7 items-center justify-center rounded-md text-lg leading-none text-ink-soft hover:bg-[#f9f8f6]">×</button>
            </div>
            <label className="mt-4 block">
              <span className="mb-1 block text-[13px] font-medium">Search name *</span>
              <input value={saveName} onChange={(e) => setSaveName(e.target.value)} maxLength={80} placeholder="e.g. NW hiring managers" className={`w-full ${fieldCls}`} />
            </label>
            <label className="mt-3 block">
              <span className="mb-1 block text-[13px] font-medium">Description</span>
              <textarea value={saveDesc} onChange={(e) => setSaveDesc(e.target.value)} maxLength={500} rows={3} placeholder="What is this search for?" className={`w-full resize-none ${fieldCls}`} />
            </label>
            {saveError && <div className="mt-3 rounded-xl bg-[#fbe7e4] px-3.5 py-2.5 text-sm text-[#b3261e]">{saveError}</div>}
            <div className="mt-5 flex justify-end">
              <button type="button" onClick={() => void saveCurrentSearch()} disabled={saveBusy} className="flex h-8 items-center rounded-md bg-accent px-4 text-sm font-medium text-white hover:bg-accent-dark disabled:opacity-50">
                {saveBusy ? "Saving…" : "Save search"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AUD-266 SP-06: save-to-existing confirm — the exact outcome
          (new / already in the table / total) and the balance, BEFORE any
          credit moves. Cancel is the safe default; the save runs only from
          this dialog. When nothing is new there is nothing to save, so the
          dialog offers only Close and no charge is possible. */}
      {appendPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" role="dialog" aria-modal="true" aria-label={`Save to ${appendPreview.tableName}`}>
          <div className="w-full max-w-sm rounded-xl border border-line bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Save to “{appendPreview.tableName}”?</h2>
              <button type="button" onClick={() => setAppendPreview(null)} aria-label="Close" className="flex h-7 w-7 items-center justify-center rounded-md text-lg leading-none text-ink-soft hover:bg-[#f9f8f6]">×</button>
            </div>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-ink-soft">Rows in this search</dt><dd className="font-medium">{appendPreview.total}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-soft">New to this table</dt><dd className="font-medium">{appendPreview.added}</dd></div>
              {appendPreview.skipped > 0 && (
                <div className="flex justify-between"><dt className="text-ink-soft">Already in this table</dt><dd className="font-medium">{appendPreview.skipped} (skipped, not charged)</dd></div>
              )}
              <div className="flex justify-between"><dt className="text-ink-soft">Charge</dt><dd className="font-medium">{appendPreview.charged === 0 ? "Free — saving costs no credits" : `${fmtCredits(appendPreview.charged)} ${creditWord(appendPreview.charged)} (${fmtCredits(appendPreview.perRow)} credit/row)`}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-soft">Your balance</dt><dd className="font-medium">{fmtCredits(appendPreview.balance)} {creditWord(appendPreview.balance)}</dd></div>
            </dl>
            {appendPreview.added === 0 && (
              <p className="mt-4 rounded-lg bg-[#f9f8f6] px-3 py-2 text-sm text-ink-soft">All {appendPreview.total} {appendPreview.total === 1 ? "row is" : "rows are"} already in “{appendPreview.tableName}”. Nothing to save, no charge.</p>
            )}
            {appendPreview.added > 0 && appendPreview.charged > appendPreview.balance && (
              <p className="mt-4 rounded-lg bg-[#fbe7e4] px-3 py-2 text-sm text-[#b3261e]">This costs {fmtCredits(appendPreview.charged)} {creditWord(appendPreview.charged)} but your balance is {fmtCredits(appendPreview.balance)}. Top up first — nothing is charged.</p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setAppendPreview(null)} className="flex h-8 items-center rounded-md border border-line bg-white px-3.5 text-sm font-medium hover:bg-[#f9f8f6]">Cancel</button>
              {appendPreview.added > 0 ? (
                <button type="button" disabled={appendingId !== null || appendPreview.charged > appendPreview.balance} onClick={() => void appendToTable(appendPreview.tableId, appendPreview.tableName)} className="flex h-8 items-center rounded-md bg-accent px-4 text-sm font-medium text-white hover:bg-accent-dark disabled:opacity-50">
                  {appendingId !== null ? "Saving…" : `Save ${appendPreview.added} ${appendPreview.added === 1 ? "row" : "rows"}`}
                </button>
              ) : (
                <button type="button" onClick={() => setAppendPreview(null)} className="flex h-8 items-center rounded-md bg-accent px-4 text-sm font-medium text-white hover:bg-accent-dark">Close</button>
              )}
            </div>
          </div>
        </div>
      )}

      {queryOpen && (
        <pre className="mt-3 overflow-x-auto rounded-lg bg-ink p-4 text-xs leading-relaxed text-white">{JSON.stringify(query, null, 2)}</pre>
      )}

      {/* AUD-295 (root cause): the criteria + preview row was a fixed
          side-by-side flex at every width, so at 420px the 356px
          shrink-0 criteria panel crushed the preview column to ~8px and
          the footer save control sat off-screen — no footer wrap can fix
          a crushed parent. Below md the row stacks (criteria full-width
          above the preview); from md up it is the side-by-side layout. */}
      <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-stretch md:gap-0">
        {/* Criteria panel - left: white region split from the preview by a
            single hairline, Clay setup-panel layout. AUD-299: while the
            save panel is open it replaces this column outright (same
            container below), exactly as Clay's panel replaces its
            criteria column. */}
        {criteriaOpen && findStage === "criteria" && (
          <div className="w-full shrink-0 border-line md:w-[356px] md:border-r md:pr-4">
            <div className="flex items-center justify-between gap-2">
              <button type="button" onClick={() => setCriteriaBodyOpen((v) => !v)} aria-expanded={criteriaBodyOpen}
                className="flex items-center gap-1.5 text-left">
                <Chevron open={criteriaBodyOpen} />
                <span className="text-sm font-semibold">Criteria</span>
              </button>
              {/* Criteria editor mode (AUD-138, people only — Clay's menu has
                  exactly Filters / Query; the companies modes were not
                  captured, so no dropdown is guessed there). */}
              {kind === "people" && (
                <Menu id="editor-mode" openId={openMenu} onToggle={toggleMenu}
                  button={<><span title="Criteria editor mode">{editorMode === "filters" ? "Filters" : "Query"}</span> ▾</>}>
                  <MenuItem label="Filters" onClick={() => { setEditorMode("filters"); setOpenMenu(null); }} />
                  <MenuItem label="Query" onClick={() => { setEditorMode("query"); setOpenMenu(null); }} />
                </Menu>
              )}
            </div>
            {criteriaBodyOpen && kind === "people" && editorMode === "query" ? (
              <>
                {/* Query mode (AUD-138): Clay shows a code editor with one
                    line, `select from people`, plus Agent skill + Copy query
                    buttons. Agent skill is NOT built — its behaviour was
                    observed, never probed. Target companies / Excluded people
                    stay below the editor, as in Clay.
                    SW-11 deviation from the capture: the editor renders the
                    REAL current query (the same object the </> view shows —
                    find type + every criterion in effect), not Clay's static
                    one-liner, which hid the actual criteria behind a fixed
                    string. Copy copies that real query. */}
                <pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-[#faf9f7] p-3 font-mono text-[13px] leading-relaxed">{JSON.stringify(query, null, 2)}</pre>
                <div className="mt-2 flex gap-2">
                  <button type="button" onClick={() => { void navigator.clipboard?.writeText(JSON.stringify(query, null, 2)); push("Query copied", "The current search, as shown."); }}
                    className="flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-sm font-medium hover:bg-[#f9f8f6]">
                    Copy query
                  </button>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-soft">Query mode is read-only here — build criteria in Filters mode. The criteria below still apply.</p>
                <div className="mt-4 space-y-3">
                  {showField("Target companies") && renderTargetCompanies()}
                  {showField("Excluded people") && renderExcludedPeople()}
                </div>
              </>
            ) : (
              criteriaBodyOpen && (
              <>
            <div className="relative mt-2" data-popover="find-filter-catalog">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="pointer-events-none absolute left-2.5 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-ink-soft" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
              <input
                ref={criteriaSearchRef}
                value={criteriaQuery}
                onChange={(e) => setCriteriaQuery(e.target.value)}
                onFocus={() => { if (variant === "standard") setCatalogOpen(true); }}
                onClick={() => { if (variant === "standard") setCatalogOpen(true); }}
                placeholder="Search filters"
                className={`${inputCls} field-app-icon`}
              />
              {/* LAND-29: Clay's filter catalogue opens from this box
                  (standard variant; see the catalogOpen state note). */}
              {catalogOpen && variant === "standard" && (
                <FilterCatalog entries={catalogEntries} rails={catalogRails} query={criteriaQuery} onQueryChange={setCriteriaQuery} />
              )}
            </div>

            {kind === "companies" && variant === "standard" && (
              <>
                <div className="mt-3.5 flex items-center justify-between">
                  <span className="text-xs font-medium text-ink-soft">Suggested filters</span>
                  <button type="button" onClick={() => setSuggestedHidden((v) => !v)} className="text-xs font-medium text-ink-soft hover:text-ink">
                    {suggestedHidden ? "Show" : "Hide"}
                  </button>
                </div>
                {!suggestedHidden && (
                  <>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <QuickChip label="Industry" target="industry" icon="industry" />
                      <QuickChip label="Country" target="country" icon="country" />
                      <QuickChip label="Company size" target="size" icon="size" />
                      <QuickChip label="Description" target="description" icon="description" />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <GatedChip label="Department headcount ≥ 10" />
                      <GatedChip label="Hiring for ≥ 5 roles" />
                    </div>
                  </>
                )}
              </>
            )}
            {kind === "people" && (
              <>
                {/* Provider combobox (AUD-231, Clay field-map): only "Clay"
                    in this workspace ("Clay's database of people and
                    companies", Recommended); more appear when providers
                    connect. */}
                <div className="mt-3">
                  <span className="text-sm font-medium">Provider</span>
                  <div className="mt-1">
                    <Menu id="provider" openId={openMenu} onToggle={toggleMenu} wide
                      button={<><span>{provider}</span><span className="rounded bg-[#e8f5e9] px-1.5 py-0.5 text-[11px] font-semibold text-[#1a7f37]">Recommended</span> ▾</>}>
                      <button type="button" role="menuitem" onClick={() => { setProvider("Clay"); setOpenMenu(null); }}
                        className="block w-full px-3 py-2 text-left hover:bg-[#f9f8f6]">
                        <span className="flex items-center gap-2 font-medium">Clay <span className="rounded bg-[#e8f5e9] px-1.5 py-0.5 text-[11px] font-semibold text-[#1a7f37]">Recommended</span></span>
                        <span className="mt-0.5 block text-xs text-ink-soft">Clay's database of people and companies</span>
                      </button>
                    </Menu>
                  </div>
                </div>
                <div className="mt-3.5 text-xs font-medium text-ink-soft">Quick filters</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <QuickChip label="Job title" target="title" onAdd={() => addChipRow("title")} />
                  <QuickChip label="Seniority" target="seniority" onAdd={() => addChipRow("seniority")} />
                  <QuickChip label="Country" target="country" onAdd={() => addChipRow("country")} />
                  <QuickChip label="Company: Industry" target="industry" icon="industry" onAdd={() => addChipRow("industry")} />
                </div>
              </>
            )}

            {/* "People match:" groups (AUD-138). One group appears once a
                filter exists; the qualifier row reads "≥ 1 current experience
                is:" and the chips below it are field / operator / value.
                Country rows sit at the TOP level, OUTSIDE the experience
                group (AUD-235); industry has its own experience-style group
                (AUD-237). */}
            {kind === "people" && editorMode === "filters" && (groups.length > 0 || industryGroups.length > 0 || topCountry.length > 0) && (
              <div className="mt-4">
                <div className="text-xs font-semibold">People match:</div>
                {groups.map((g) => renderGroup(g, "people"))}
                {industryGroups.map((g) => renderGroup(g, "industry"))}
                {topCountry.length > 0 && (
                  <div className="mt-1.5 space-y-1.5">
                    {topCountry.map((chip) => renderChipRow(chip, { scope: "country" }))}
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 space-y-3">
              {kind === "companies" && variant === "standard" && (
                <>
                  {/* LAND-29: Job title has no fixed field on this form,
                      but the evaluator honours it and the filter
                      catalogue can set it — render it as a removable
                      chip so an applied catalogue filter is always
                      visible in the setup. */}
                  {showField("Job title") && (f.title ?? "").trim() !== "" && (
                    <div id="f-title" className="scroll-mt-4">
                      <span className="text-sm font-medium">Job title</span>
                      <div className="mt-1">
                        <span className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-line bg-[#f9f8f6] px-2 py-1 text-xs font-medium">
                          <span className="truncate">contains: {f.title}</span>
                          <button type="button" aria-label="Remove job title filter" onClick={() => setF({ ...f, title: "" })} className="shrink-0 text-ink-soft hover:text-ink">×</button>
                        </span>
                      </div>
                    </div>
                  )}
                  {showField("Industry") && (
                    <FieldDiv id="industry" label="Industry">
                      <MultiTypeahead options={INDUSTRIES} values={csvValues(f.industry)} onChange={setCsv("industry")} placeholder="Search industries" ariaLabel="Industry" />
                    </FieldDiv>
                  )}
                  {showField("Country") && (
                    <FieldDiv id="country" label="Country">
                      <MultiTypeahead options={COUNTRIES} values={csvValues(f.country)} onChange={setCsv("country")} placeholder="Search countries" ariaLabel="Country" />
                    </FieldDiv>
                  )}
                  {showField("Company size") && (
                    <Field id="size" label="Company size">
                      <select value={f.size ?? ""} onChange={set("size")} className={inputCls}>
                        <option value="">Any size</option>
                        {["1-10", "11-50", "51-200", "201-500", "501-1000", "1001-5000", "5001+"].map((s) => <option key={s} value={s}>{s} employees</option>)}
                      </select>
                    </Field>
                  )}
                  {showField("Description") && <Field id="description" label="Description"><input value={f.description ?? ""} onChange={set("description")} placeholder="Keywords in the company description" className={inputCls} /></Field>}
                  {showField("Company type") && (
                    <Field id="type" label="Company type">
                      <select value={f.type ?? ""} onChange={set("type")} className={inputCls}>
                        <option value="">Any type</option>
                        {["Private company", "Private limited company", "Public company", "Non-profit", "Partnership"].map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </Field>
                  )}
                  {showField("Annual revenue") && (
                    <Field id="revenue" label="Annual revenue">
                      <select value={f.revenue ?? ""} onChange={set("revenue")} className={inputCls}>
                        <option value="">Any revenue</option>
                        {REVENUE_RANGES.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </Field>
                  )}
                  {showField("Year founded") && (
                    <Field id="founded" label="Year founded">
                      <select value={f.founded ?? ""} onChange={set("founded")} className={inputCls}>
                        <option value="">Any year</option>
                        {FOUNDED_OPTIONS.map((y) => <option key={y} value={y}>{y}</option>)}
                      </select>
                    </Field>
                  )}
                  {showField("Location") && (
                    <Field id="location" label="Location">
                      <div className="flex gap-1.5">
                        <select value={f.locationType ?? "City"} onChange={set("locationType")} className={`w-32 shrink-0 ${fieldCls}`}>
                          {LOCATION_TYPES.map((t) => <option key={t}>{t}</option>)}
                        </select>
                        <SingleTypeahead options={CITIES} value={f.location ?? ""} onChange={(v) => setF({ ...f, location: v })} placeholder="e.g. Manchester" ariaLabel="Location" className="min-w-0 flex-1" />
                      </div>
                    </Field>
                  )}
                </>
              )}

              {kind === "companies" && variant === "jobs" && (
                <>
                  {showField("Job title") && <Field id="title" label="Job title contains"><input value={f.title ?? ""} onChange={set("title")} placeholder="e.g. Hiring Manager" className={inputCls} /></Field>}
                  {showField("Company") && <Field id="company" label="Company"><input value={f.company ?? ""} onChange={set("company")} placeholder="Company name" className={inputCls} /></Field>}
                  {showField("Location") && (
                    <Field id="location" label="Location">
                      <SingleTypeahead options={CITIES} value={f.location ?? ""} onChange={(v) => setF({ ...f, location: v })} placeholder="e.g. Manchester" ariaLabel="Location" />
                    </Field>
                  )}
                  {showField("Posted within") && (
                    <Field id="posted" label="Posted within">
                      <select value={f.posted ?? ""} onChange={set("posted")} className={inputCls}>
                        <option value="">Any time</option>
                        {["Last 7 days", "Last 30 days", "Last 90 days"].map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </Field>
                  )}
                </>
              )}

              {kind === "companies" && variant === "local" && (
                <>
                  {showField("Business category") && <Field id="industry" label="Business category"><input value={f.industry ?? ""} onChange={set("industry")} placeholder="e.g. Cafe, Dental clinic" className={inputCls} /></Field>}
                  {showField("Location") && <Field id="location" label="Location"><input value={f.location ?? ""} onChange={set("location")} placeholder="e.g. Amsterdam" className={inputCls} /></Field>}
                  {showField("Radius") && (
                    <Field id="radius" label="Radius">
                      <select value={f.radius ?? ""} onChange={set("radius")} className={inputCls}>
                        <option value="">Any distance</option>
                        {["Within 1 km", "Within 5 km", "Within 10 km", "Within 25 km"].map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </Field>
                  )}
                  {showField("Country") && (
                    <FieldDiv id="country" label="Country">
                      <MultiTypeahead options={COUNTRIES} values={csvValues(f.country)} onChange={setCsv("country")} placeholder="Search countries" ariaLabel="Country" />
                    </FieldDiv>
                  )}
                </>
              )}

              {kind === "companies" && variant === "lookalikes" && (
                <>
                  {/* LAND-34: Clay's Similarity shape (audit Step 17 +
                      clay2/workflow-trace-20261201/14-find-companies-similarity.jpg):
                      "Starting companies" (Start from Table / Segment /
                      List of URLs) + "Match quality". Clay's per-result
                      price chips are NOT shown — BeeBlast find pricing
                      is decided in lib/pricing.ts and carries no
                      per-result lookalike charge. The old Seed company /
                      Seed domain fields are gone: they were never read
                      by the evaluator, and old records' values ride in
                      as the URL source's terms (see the filters memo). */}
                  {showField("Starting companies") && (
                    <div id="f-seedSource" className="scroll-mt-4">
                      <span className="text-sm font-semibold">Starting companies</span>
                      <div className="mt-2">
                        <span className="text-sm font-medium">Start from</span>
                        <div className="mt-1.5 space-y-2">
                          {([["table", "Table", "Up to 15K companies"], ["segment", "Segment", "Up to 15K companies"], ["urls", "List of URLs", "Up to 10 companies"]] as const).map(([value, label, sub]) => (
                            <label key={value} className="flex cursor-pointer items-start gap-2">
                              <input type="radio" name="seed-source" aria-label={label} checked={seedSourceShown === value} onChange={() => setSeedSource(value)} className="mt-1" />
                              <span>
                                <span className="block text-sm font-medium">{label}</span>
                                <span className="block text-xs text-ink-soft">{sub}</span>
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                      {seedSourceShown === "table" && (
                        <div className="mt-3">
                          <Field id="seedTable" label="Table">
                            <select aria-label="Seed table" value={f.seedTableId ?? ""} onChange={(e) => { const t = targetTables.find((x) => x.id === e.target.value); if (t) void pickSeedTable(t); }} className={inputCls}>
                              <option value="">Select a table</option>
                              {targetTables.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.rows} rows)</option>)}
                            </select>
                          </Field>
                          {seedBusy && <p className="mt-1 text-xs text-ink-soft">Loading its companies…</p>}
                          {!targetTablesLoaded && <p className="mt-1 text-xs text-ink-soft">Loading your tables…</p>}
                          {targetTablesLoaded && targetTables.length === 0 && <p className="mt-1 text-xs text-ink-soft">You have no company tables yet — create one from a Find Companies search first.</p>}
                        </div>
                      )}
                      {seedSourceShown === "segment" && (
                        <div className="mt-3">
                          <Field id="seedSegment" label="Segment">
                            <select aria-label="Seed segment" value={f.seedSegmentId ?? ""} onChange={(e) => { const s = targetSearches.find((x) => x.id === e.target.value); if (s) pickSeedSegment(s); }} className={inputCls}>
                              <option value="">Select a segment</option>
                              {targetSearches.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                          </Field>
                          <p className="mt-1 text-xs text-ink-soft">Segments are your saved Companies searches.</p>
                          {targetSearchesLoaded && targetSearches.length === 0 && <p className="mt-1 text-xs text-ink-soft">None saved yet — save a search from Find Companies and it will appear here.</p>}
                        </div>
                      )}
                      {seedSourceShown === "urls" && (
                        <div id="f-seedUrls" className="mt-3 scroll-mt-4">
                          <span className="text-sm font-medium">Company URLs</span>
                          <p className="mt-0.5 text-xs text-ink-soft">Add LinkedIn URLs or domains.</p>
                          <input aria-label="Company URLs" value={seedUrlsShown} onChange={(e) => editSeedUrls(e.target.value)} placeholder="amazon.com, microsoft.com" className={`${inputCls} mt-1`} />
                        </div>
                      )}
                      {seedTermsShown.length > 0 && (
                        <p className="mt-2 text-xs text-ink-soft">{seedTermsShown.length} starting {seedTermsShown.length === 1 ? "company" : "companies"}</p>
                      )}
                    </div>
                  )}
                  {showField("Match quality") && (
                    <div id="f-matchQuality" className="scroll-mt-4">
                      <span className="text-sm font-semibold">Match quality</span>
                      <div className="mt-2">
                        <span className="text-sm font-medium">Match quality</span>
                        <input type="range" min={0} max={2} step={1} aria-label="Match quality"
                          value={MATCH_QUALITY_INDEX.indexOf(matchQualityShown)}
                          onChange={(e) => setF((prev) => ({ ...prev, matchQuality: MATCH_QUALITY_INDEX[Number(e.target.value)] }))}
                          className="mt-1 w-full accent-[#0177f1]" />
                        <p className="mt-0.5 text-xs text-ink-soft">More precise means fewer matches.</p>
                      </div>
                    </div>
                  )}
                  {/* Flat filters can still narrow a lookalikes search
                      (set from the filter catalogue, or restored with a
                      saved search) — they render as removable chips so
                      no applied filter is ever invisible on this panel. */}
                  {([["industry", "Industry"], ["country", "Country"], ["size", "Company size"], ["type", "Company type"], ["location", "Location"], ["description", "Description"], ["companyName", "Company name"], ["domain", "Domain"], ["title", "Job title"]] as const)
                    .filter(([k]) => (f[k] ?? "").trim() !== "")
                    .map(([k, label]) => (
                      <div key={k} id={`f-${k}`} className="scroll-mt-4">
                        <span className="text-sm font-medium">{label}</span>
                        <div className="mt-1">
                          <span className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-line bg-[#f9f8f6] px-2 py-1 text-xs font-medium">
                            <span className="truncate">{f[k]}</span>
                            <button type="button" aria-label={`Remove ${label} filter`} onClick={() => setF({ ...f, [k]: "" })} className="shrink-0 text-ink-soft hover:text-ink">×</button>
                          </span>
                        </div>
                      </div>
                    ))}
                </>
              )}

              {kind === "people" && (
                <>
                  {/* LAND-29: Company size likewise has no fixed field
                      on Find People; the catalogue can set it, so it
                      renders here as a removable chip. */}
                  {showField("Company size") && (f.size ?? "") !== "" && (
                    <div id="f-size" className="scroll-mt-4">
                      <span className="text-sm font-medium">Company size</span>
                      <div className="mt-1">
                        <span className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-line bg-[#f9f8f6] px-2 py-1 text-xs font-medium">
                          <span className="truncate">is: {f.size} employees</span>
                          <button type="button" aria-label="Remove company size filter" onClick={() => setF({ ...f, size: "" })} className="shrink-0 text-ink-soft hover:text-ink">×</button>
                        </span>
                      </div>
                    </div>
                  )}
                  {showField("Job title") && (
                    <Field id="title" label="Job title">
                      <SingleTypeahead options={JOB_TITLES} value={flatValue("title")} onChange={(v) => upsertChip("title", v)} placeholder="e.g. Hiring Manager, HR Director" ariaLabel="Job title" />
                    </Field>
                  )}
                  {showField("Seniority") && (
                    <div id="f-seniority" className="scroll-mt-4">
                      <span className="text-sm font-medium">Seniority</span>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {SENIORITY.map((s) => (
                          <button key={s} type="button"
                            onClick={() => toggleSeniority(s)}
                            className={`rounded-md border px-2.5 py-1 text-xs font-medium ${flatSeniority().includes(s) ? "border-ink bg-ink text-white" : "border-line bg-white hover:bg-[#f9f8f6]"}`}>
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {showField("Country") && (
                    <FieldDiv id="country" label="Country">
                      <MultiTypeahead options={COUNTRIES} values={countryValues()} onChange={setCountryValues} placeholder="Search countries" ariaLabel="Country" />
                    </FieldDiv>
                  )}
                  {showField("Company: Industry") && (
                    <FieldDiv id="industry" label="Company: Industry">
                      <MultiTypeahead options={INDUSTRIES} values={industryValues()} onChange={setIndustryValues} placeholder="Search industries" ariaLabel="Company industry" />
                    </FieldDiv>
                  )}
                  {showField("Languages") && (
                    <FieldDiv id="languages" label="Languages">
                      <MultiTypeahead options={LANGUAGES} values={csvValues(f.languages)} onChange={setCsv("languages")} placeholder="Search languages" ariaLabel="Languages" />
                    </FieldDiv>
                  )}
                  {showField("Target companies") && renderTargetCompanies()}
                  {showField("Excluded people") && renderExcludedPeople()}
                </>
              )}
            </div>

            {kind === "companies" && variant === "standard" && (
              <div className="mt-2">
                {(showField("Company name") || showField("Domain") || showField("LinkedIn URL")) && (
                  <FilterGroup title="Company identifiers" forceOpen={!!criteriaQuery}>
                    {showField("Company name") && <Field id="companyName" label="Company name"><input value={f.companyName ?? ""} onChange={set("companyName")} placeholder="e.g. Tata Consultancy Services" className={inputCls} /></Field>}
                    {showField("Domain") && <Field id="domain" label="Domain"><input value={f.domain ?? ""} onChange={set("domain")} placeholder="e.g. acme.co.uk" className={inputCls} /></Field>}
                    {showField("LinkedIn URL") && <Field id="linkedin" label="LinkedIn URL"><input value={f.linkedin ?? ""} onChange={set("linkedin")} placeholder="e.g. linkedin.com/company/acme" className={inputCls} /></Field>}
                  </FilterGroup>
                )}
                {showField("Excluded companies") && (
                  <FilterGroup title="Excluded companies" pill forceOpen={!!criteriaQuery}>
                    <input aria-label="Excluded companies" value={f.excludedCompanies ?? ""} onChange={set("excludedCompanies")} placeholder="Company names or domains, comma-separated" className={inputCls} />
                  </FilterGroup>
                )}
              </div>
            )}
              </>
              )
            )}
          </div>
        )}

        {/* AUD-299: the save panel — Clay's three blocks (AUD-294 content,
            unchanged), re-homed from the footer popover into the criteria
            column itself. Same container geometry as the criteria column:
            Clay's panel replaces the left column, the preview stays on
            the right (owner screenshots 55/56). */}
        {criteriaOpen && findStage === "save" && (
          <div className="w-full shrink-0 border-line md:w-[356px] md:border-r md:pr-4" aria-label="Save results">
            {rerunTable ? (
              <>
                {/* AUD-317: a re-run has no destination or enrichment
                    choice — the table already exists. Only the result
                    limits, then Apply (footer) offers Add / Replace. */}
                {renderHowMany(true)}
                <p className="mt-2 border-t border-line px-1 py-2.5 text-xs leading-relaxed text-ink-soft">
                  Applying updates “{rerunTable.name}”. Its name and columns stay as they are — Apply asks whether the new results are added to the table or replace what is in it. Saving search results is free.
                </p>
              </>
            ) : saveDestView === "menu" ? (
              <>
                {/* Block 1 — how many (AUD-294). */}
                {renderHowMany(false)}
                {/* Block 2 — destination (AUD-294/287/218 superset). The
                    new-table and store destinations are radio choices the
                    footer Save performs (Clay's shape); the existing-table
                    destination opens its picker in this same panel. */}
                <div className="mt-2 border-t border-line py-1">
                  <div className="px-1 pb-0.5 pt-2 font-medium">What would you like to do with these results?</div>
                  <label className="flex cursor-pointer items-start gap-2 px-1 py-2 hover:bg-[#f9f8f6]">
                    <input type="radio" name="find-dest" checked={destSel === "store"} onChange={() => setDestSel("store")} className="mt-1 h-3.5 w-3.5 shrink-0 accent-[#0177f1]" />
                    <span>
                      <span className="block font-medium">Save to {shelfNoun}</span>
                      <span className="mt-0.5 block text-xs text-ink-soft">
                        {storePlan
                          ? storePlan.added === 0 && storePlan.total > 0
                            ? `All ${storePlan.total} already in ${shelfNoun} · Free`
                            : storePlan.added === 0
                              ? `Excludes results already in ${shelfNoun} · Free`
                              : `Excludes results already in ${shelfNoun} · ${storePlan.added} new · Free`
                          : `Excludes results already in ${shelfNoun} · Free`}
                      </span>
                    </span>
                  </label>
                  <button type="button" onClick={() => { setSaveDestView("tables"); void loadTables(); }}
                    className="block w-full py-2 pl-[34px] pr-1 text-left hover:bg-[#f9f8f6]">
                    <span className="block font-medium">Save to existing table</span>
                    <span className="mt-0.5 block text-xs text-ink-soft">Appends the rows · skips rows already in the table · Free</span>
                  </button>
                  <label className="flex cursor-pointer items-start gap-2 px-1 py-2 hover:bg-[#f9f8f6]">
                    <input type="radio" name="find-dest" checked={destSel === "new"} onChange={() => setDestSel("new")} className="mt-1 h-3.5 w-3.5 shrink-0 accent-[#0177f1]" />
                    <span>
                      <span className="block font-medium">Save to new table</span>
                      <span className="mt-0.5 block text-xs text-ink-soft">{saveCount} {saveCount === 1 ? "row" : "rows"} · {enrichTotal > 0 ? `${fmtCredits(enrichTotal)} ${creditWord(enrichTotal)} with enrichments` : "Free"}</span>
                    </span>
                  </label>
                </div>
                {/* Alignment item 13 — dedupe transparency (display only):
                    the found / already-owned / new split from the store
                    check. Numbers are storePlan's own — the same figures
                    the destination rows above are built from. LAND-51
                    trimmed the explainer sentence ("Duplicates are
                    matched by email, LinkedIn profile, or company
                    domain + name") — how dedupe matches is plumbing;
                    the counts stay. */}
                {storePlan && (
                  <p className="px-1 pt-1 text-xs text-ink-soft">
                    Dedupe: {storePlan.total} found · {storePlan.alreadyOwned} already in {shelfNoun} · {storePlan.added} new.
                    {storePlan.unkeyed > 0 && <> {storePlan.unkeyed} can&rsquo;t be deduped — no email, LinkedIn or domain.</>}
                  </p>
                )}
                {/* Block 3 — enrichments (AUD-294). LAND-23 (owner
                    decision 2 Dec 2026 — MIRROR CLAY): on the people
                    panel Enrich person is locked on (checked + greyed)
                    and the AI summary starts ticked, exactly as Clay's
                    panel presents them; companies keeps the AUD-294
                    nothing-pre-ticked default. */}
                <div className="mt-2 border-t border-line px-1 py-2.5">
                  <div className="font-medium">Enrich to add more data?</div>
                  <div className="mt-1.5 space-y-1.5">
                    {enrichOptions.map((a) => {
                      const locked = kind === "people" && a.key === "enrich_person";
                      return (
                        <label key={a.key} className={`flex items-center gap-2 ${locked ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>
                          <input type="checkbox" checked={enrichSelEff.has(a.key)} disabled={locked} onChange={() => toggleEnrich(a.key)} className="h-4 w-4 shrink-0 accent-[#0177f1]" />
                          <span className="flex-1">{a.key === "ai_write" ? AI_SUMMARY_LABEL : a.label}</span>
                          <span className="text-xs text-ink-soft">{a.credits > 0 ? `${fmtCredits(a.credits)} ${creditWord(a.credits)} / row` : "Free"}</span>
                        </label>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                    {enrichTicked.length > 0
                      ? <>Total: {fmtCredits(enrichTotal)} {creditWord(enrichTotal)} — {saveCount} {saveCount === 1 ? "row" : "rows"} × {fmtCredits(enrichPerRow)} {creditWord(enrichPerRow)} per row. Charged only for rows that come back with a result.</>
                      : "Nothing ticked — the table is saved on its own, free."}
                  </p>
                  <p className="mt-1 text-xs text-ink-soft">Enrichments run when you save to a new table.</p>
                </div>
              </>
            ) : (
              <>
                <button type="button" onClick={() => setSaveDestView("menu")}
                  className="flex w-full items-center gap-1 px-1 py-2 text-left font-medium hover:bg-[#f9f8f6]">
                  ← Save to existing table
                </button>
                {tablesList.length === 0 && tablesLoaded && (
                  <span className="block px-1 py-2 text-ink-soft">No tables yet.</span>
                )}
                {tablesHidden > 0 && (
                  <span className="block px-1 py-1 text-xs text-ink-soft">Only {kind === "people" ? "People" : "Companies"} tables are listed — saves stay in the same kind of table.</span>
                )}
                {tablesList.map((t) => {
                  const created = t.createdAt ? new Date(t.createdAt) : null;
                  const createdLabel = created && !Number.isNaN(created.getTime())
                    ? created.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
                    : "";
                  return (
                  <button key={t.id} type="button" disabled={appendingId !== null || previewingId !== null} onClick={() => void requestAppendPreview(t.id)}
                    className="flex w-full items-center justify-between gap-2 px-1 py-2 text-left hover:bg-[#f9f8f6] disabled:opacity-50">
                    <span className="min-w-0 truncate font-medium">{t.name}</span>
                    <span className="shrink-0 text-xs text-ink-soft">{appendingId === t.id ? "Saving…" : previewingId === t.id ? "Checking…" : `${t.rows} ${t.rows === 1 ? "row" : "rows"}${createdLabel ? ` · ${createdLabel}` : ""}`}</span>
                  </button>
                  );
                })}
              </>
            )}
          </div>
        )}

        {/* Preview grid - right: no floating box; hairline rows on the white
            canvas, Clay preview-table chrome. */}
        <div className="min-w-0 flex-1 md:pl-4">
          {!criteriaOpen && (
            <button type="button" onClick={() => setCriteriaOpen(true)}
              className="mb-2 flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-sm font-medium hover:bg-[#f9f8f6]">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="h-3.5 w-3.5" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" /></svg>
              Show setup
            </button>
          )}
          {/* AUD-295: the preview table scrolls horizontally at narrow
              widths instead of being clipped with no way to reach the
              right columns. */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                {kind === "companies" ? (
                  <tr className="border-b border-line text-left text-xs text-ink-soft">
                    <th className="w-10 px-3 py-2">#</th>
                    <th className="px-3 py-2"><ThIcon type="text" />Name</th>
                    <th className="px-3 py-2"><ThIcon type="text" />Description</th>
                    <th className="px-3 py-2"><ThIcon type="text" />Primary industry</th>
                    <th className="px-3 py-2"><ThIcon type="text" />Size</th>
                    <th className="px-3 py-2"><ThIcon type="text" />Type</th>
                  </tr>
                ) : (
                  <tr className="border-b border-line text-left text-xs text-ink-soft">
                    <th className="w-10 px-3 py-2">#</th>
                    <th className="px-3 py-2"><ThIcon type="text" />Name</th>
                    <th className="px-3 py-2"><ThIcon type="text" />Experiences</th>
                    <th className="px-3 py-2"><ThIcon type="text" />Location</th>
                    <th className="px-3 py-2"><ThIcon type="link" />LinkedIn URL</th>
                  </tr>
                )}
              </thead>
              <tbody>
                {previewRows.length === 0 && (
                  <tr>
                    <td colSpan={kind === "companies" ? 6 : 5} className="px-4 py-12 text-center">
                      {kind === "companies" && variant === "lookalikes" && seedTermsShown.length === 0 ? (
                        /* LAND-34: Clay's Similarity empty state, verbatim
                           from 14-find-companies-similarity.jpg — shown
                           until starting companies are entered. */
                        <div className="mx-auto max-w-md">
                          <p className="font-medium text-ink">Results will show here</p>
                          <p className="mt-1 text-ink-soft">Once you enter company identifiers, grouped lookalike companies will show here.</p>
                        </div>
                      ) : hasFilters ? (
                        <div className="mx-auto max-w-md">
                          {/* LAND-35's honesty core stands (owner rule
                              2 Dec 11:22): a preview zero never claims an
                              absolute "no companies match" — the preview
                              is a few rows, not the full data. LAND-51
                              (owner correction 2 Dec 19:27) strips the
                              surface framing: no "sample" counts, no
                              paragraph of plumbing. The body names THIS
                              panel's own primary action (button-truth:
                              Continue exists on the criteria stage, Save
                              on the save stage) — or, once the search has
                              actually run empty on these filters
                              (ranEmpty), states the outcome in one line. */}
                          <p className="font-medium text-ink">No {kind === "people" ? "people" : "companies"} in the preview match this combination of filters.</p>
                          <p className="mt-1 text-ink-soft">
                            {ranEmpty
                              ? <>No {kind === "people" ? "people" : "companies"} matched this search. Nothing was saved.</>
                              : findStage === "save"
                                ? <>Press Save to run this search.</>
                                : <>Press Continue to run this search.</>}
                          </p>
                          {(zeroMatch.single || zeroMatch.pair) && (
                            <p className="mt-1 text-ink-soft">Removing a filter brings rows back:</p>
                          )}
                          <div className="mt-3 flex flex-wrap justify-center gap-2">
                            {zeroMatch.single && (
                              <button type="button" onClick={zeroMatch.single.apply}
                                className="flex h-8 items-center rounded-md border border-line bg-white px-3 text-sm font-medium hover:bg-[#f9f8f6]">
                                Remove the {zeroMatch.single.label} filter · {zeroMatch.single.count}
                              </button>
                            )}
                            {!zeroMatch.single && zeroMatch.pair && (
                              <button type="button" onClick={zeroMatch.pair.apply}
                                className="flex h-8 items-center rounded-md border border-line bg-white px-3 text-sm font-medium hover:bg-[#f9f8f6]">
                                Remove {zeroMatch.pair.labelA} and {zeroMatch.pair.labelB} · {zeroMatch.pair.count}
                              </button>
                            )}
                            <button type="button" onClick={clearAll}
                              className="flex h-8 items-center rounded-md border border-line bg-white px-3 text-sm font-medium hover:bg-[#f9f8f6]">
                              Clear all filters
                            </button>
                          </div>
                        </div>
                      ) : (
                        <span className="text-ink-soft">No rows to show.</span>
                      )}
                    </td>
                  </tr>
                )}
                {previewRows.map((r, i) => (
                  kind === "companies" ? (
                    <tr key={i} className="border-b border-line/60 hover:bg-[#f9f8f6]">
                      <td className="whitespace-nowrap px-3 py-2 text-ink-soft">{i + 1}</td>
                      <td className="max-w-[220px] truncate whitespace-nowrap px-3 py-2 font-medium">{r.company}{storeOwned?.[i] && (<span className="ml-2 rounded border border-line bg-[#f9f8f6] px-1.5 py-0.5 align-middle text-[11px] font-medium text-ink-soft">In {shelfNoun}</span>)}</td>
                      <td className="max-w-[260px] truncate whitespace-nowrap px-3 py-2 text-ink-soft">{r.description}</td>
                      <td className="max-w-[180px] truncate whitespace-nowrap px-3 py-2">{r.industry}</td>
                      <td className="max-w-[120px] truncate whitespace-nowrap px-3 py-2">{r.size} employees</td>
                      <td className="max-w-[160px] truncate whitespace-nowrap px-3 py-2">{r.type}</td>
                    </tr>
                  ) : (
                    <tr key={i} className="border-b border-line/60 hover:bg-[#f9f8f6]">
                      <td className="whitespace-nowrap px-3 py-2 text-ink-soft">{i + 1}</td>
                      <td className="max-w-[220px] truncate whitespace-nowrap px-3 py-2 font-medium">{r.person}{storeOwned?.[i] && (<span className="ml-2 rounded border border-line bg-[#f9f8f6] px-1.5 py-0.5 align-middle text-[11px] font-medium text-ink-soft">In {shelfNoun}</span>)}</td>
                      <td className="max-w-[260px] truncate whitespace-nowrap px-3 py-2">
                        {r.title} · {r.company}
                      </td>
                      <td className="max-w-[180px] truncate whitespace-nowrap px-3 py-2">{r.location}</td>
                      <td className="max-w-[180px] truncate whitespace-nowrap px-3 py-2 text-accent">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="mr-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden="true"><path d="M10 14a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 10a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg>
                        {r.linkedin}
                      </td>
                    </tr>
                  )
                ))}
              </tbody>
            </table>
          </div>

          {/* AUD-295: the footer wraps — once the criteria + preview row
              stacks below md, the footer is full-width instead of being
              crushed off-screen at 420px. It carries the counts only
              since AUD-299 moved the save controls out. */}
          <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-line px-1 py-3 text-ink">
            <div>
              <div className="text-base font-semibold">{previewMatched} {previewMatched === 1 ? "match" : "matches"}{storeOwnedCount > 0 ? ` · ${storeOwnedCount} already in your ${shelfNoun}` : ""}</div>
              {/* LAND-51: the ONE honest line about the preview — the
                  only place its nature is stated. No pool size, no
                  "sample" counts anywhere else on the surface. */}
              <div className="text-xs text-ink-soft">Preview shows a few rows — the full results load when you save.</div>
            </div>
            {/* AUD-299: the save controls that lived here (the
                "Create table" split button + its destination popover)
                are retired — Clay's shape instead: the fixed
                bottom-right Continue opens the save panel in the
                criteria column, and its Back + Save footer performs
                the save. The counts above stay: one count story,
                one source (SW-02). */}
          </div>
        </div>
      </div>

      {/* AUD-299: Clay's fixed bottom-right action bar (owner screenshots
          55/56). Criteria stage: one blue Continue — no price or count on
          it, disabled only when the search has no criteria at all
          (LAND-35 superseded the AUD-243 0-match gate on Continue).
          Save stage: Back + Save, where Save is the confirm and restates
          its scope (AUD-266) — rows + total for a new table, new-count +
          Free for the store. LAND-51: Save (and the re-run Apply) are
          no longer disabled at 0 rows — pressing Save runs the search
          and an empty run is stated plainly, so no state of this panel
          is a dead end. The blue is Clay's button blue sampled from the
          owner's captures 55/56: (1, 119, 241) #0177F1. */}
      <div className="fixed bottom-4 right-4 z-40 flex gap-2">
        {findStage === "criteria" ? (
          <button type="button" onClick={openSavePanel} disabled={creating || appendingId !== null || !hasFilters}
            className="flex h-8 items-center rounded-md bg-[#0177f1] px-4 text-sm font-medium text-white shadow-md hover:bg-[#0166cc] disabled:opacity-50">
            Continue
          </button>
        ) : rerunTable ? (
          <>
            <button type="button" onClick={() => { setApplyMenuOpen(false); setApplyMode(null); closeSavePanel(); }}
              className="flex h-8 items-center rounded-md border border-line bg-white px-4 text-sm font-medium shadow-md hover:bg-[#f9f8f6]">
              Back
            </button>
            {/* AUD-317: Clay's Apply ⌄ — the menu offers both choices
                with Clay's wording; nothing runs until one is picked
                and the menu's own Apply is pressed. */}
            <span className="relative" data-popover="find-rerun-apply">
              <button type="button" onClick={() => setApplyMenuOpen((v) => !v)} aria-expanded={applyMenuOpen} aria-haspopup="menu"
                disabled={applying}
                className="flex h-8 items-center rounded-md bg-[#0177f1] px-4 text-sm font-medium text-white shadow-md hover:bg-[#0166cc] disabled:opacity-50">
                Apply ▾
              </button>
              {applyMenuOpen && (
                <span role="menu" aria-label="Apply the setup to the table" className="absolute bottom-full right-0 z-40 mb-2 block w-[min(360px,calc(100vw-2rem))] rounded-xl border border-line bg-white p-1.5 text-left shadow-xl">
                  <button type="button" role="menuitemradio" aria-checked={applyMode === "add"} onClick={() => setApplyMode("add")}
                    className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-[#f9f8f6] ${applyMode === "add" ? "bg-[#eef4fd] ring-1 ring-[#0177f1]" : ""}`}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" className="mt-0.5 h-4 w-4 shrink-0 text-ink-soft" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                    <span>
                      <span className="block text-sm font-medium">Add new results to table</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-ink-soft">Bring new results into table without deleting what is already in the table.</span>
                    </span>
                  </button>
                  <button type="button" role="menuitemradio" aria-checked={applyMode === "replace"} onClick={() => setApplyMode("replace")}
                    className={`mt-1 flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-[#f9f8f6] ${applyMode === "replace" ? "bg-[#eef4fd] ring-1 ring-[#0177f1]" : ""}`}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 h-4 w-4 shrink-0 text-ink-soft" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" /></svg>
                    <span>
                      <span className="block text-sm font-medium">Replace existing results in table</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-ink-soft">Delete all results that are already in the table and import only the ones matching the latest search filters.</span>
                    </span>
                  </button>
                  <span className="mt-1.5 block border-t border-line px-1 pb-1 pt-2">
                    <button type="button" disabled={!applyMode || applying} onClick={() => void executeRerunApply()}
                      className="flex h-8 w-full items-center justify-center rounded-md bg-[#0177f1] px-4 text-sm font-medium text-white hover:bg-[#0166cc] disabled:opacity-50">
                      {applying ? "Applying…" : "Apply"}
                    </button>
                    <span className="mt-1.5 block text-center text-xs text-ink-soft">Free — saving search results costs no credits.</span>
                  </span>
                </span>
              )}
            </span>
          </>
        ) : (
          <>
            <button type="button" onClick={() => { if (saveDestView === "tables") setSaveDestView("menu"); else closeSavePanel(); }}
              className="flex h-8 items-center rounded-md border border-line bg-white px-4 text-sm font-medium shadow-md hover:bg-[#f9f8f6]">
              Back
            </button>
            {saveDestView === "menu" && (
              <button type="button" disabled={creating || storeSaving || appendingId !== null}
                onClick={() => { if (destSel === "store") void saveToStoreAction(); else void createTable(); }}
                className="flex h-8 items-center rounded-md bg-[#0177f1] px-4 text-sm font-medium text-white shadow-md hover:bg-[#0166cc] disabled:opacity-50">
                {creating || storeSaving
                  ? "Saving…"
                  : destSel === "store"
                    ? storePlan
                      ? storePlan.added === 0 && storePlan.total > 0
                        ? `Save · all ${storePlan.total} already in ${shelfNoun} · Free`
                        : storePlan.added === 0
                          ? `Save to ${shelfNoun} · Free`
                          : `Save · ${storePlan.added} new to ${shelfNoun} · Free`
                      : `Save to ${shelfNoun} · Free`
                    : `Save · ${saveCount} ${saveCount === 1 ? "row" : "rows"} · ${enrichTotal > 0 ? `${fmtCredits(enrichTotal)} ${creditWord(enrichTotal)}` : "Free"}`}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
