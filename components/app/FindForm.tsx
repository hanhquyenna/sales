"use client";
import Link from "next/link";
import Badge from "@/components/ui/Badge";
import { fieldCls } from "@/components/ui/fields";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { previewCount, fmtUniverse, filterPreviewRows } from "@/lib/demo";
import {
  TEXT_OPERATORS, COUNT_OPERATORS, TENURES,
  type TextOperator, type CountOperator, type Tenure, type MatchGroupFilter,
} from "@/lib/demo";
import { ACTIONS, creditWord, fmtCredits } from "@/lib/pricing";
import { useToasts } from "./Toasts";
import { MultiTypeahead, SingleTypeahead } from "./Typeahead";
import { COUNTRIES, INDUSTRIES, JOB_TITLES, CITIES, REVENUE_RANGES, FOUNDED_OPTIONS } from "@/lib/find-fields";

// Clay field-map (29 Nov 2026): the 11 confirmed Seniority values, in
// Clay's recorded order. "Director" was NOT observed in Clay's list.
const SENIORITY = ["Founder", "Owner", "Board member", "Partner", "C-suite", "VP", "Head", "Manager", "Senior", "Mid-level", "Entry"];
const LOCATION_TYPES = ["City", "Country", "Metro area", "Postal code", "Region", "State or province"];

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

function QuickChip({ label, target, icon }: { label: string; target: string; icon?: "industry" | "country" | "size" | "description" }) {
  function go() {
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
type ChipField = "title" | "seniority" | "country";
const CHIP_LABEL: Record<ChipField, string> = { title: "Job title", seniority: "Seniority", country: "Country" };
interface Chip { id: string; field: ChipField; operator: TextOperator; value: string; disabled: boolean }
interface MatchGroup { id: string; op: CountOperator; count: number; tenure: Tenure; disabled: boolean; chips: Chip[] }
const newId = () => `c${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
const newGroup = (chips: Chip[] = []): MatchGroup => ({ id: newId(), op: "≥", count: 1, tenure: "current", disabled: false, chips });

// Small dropdown menu: button + absolutely positioned panel, closed by an
// outside click or Escape. One `openMenu` id in the form owns all of them.
function Menu({ id, openId, onToggle, button, children, wide }: {
  id: string; openId: string | null; onToggle: (id: string) => void;
  button: React.ReactNode; children: React.ReactNode; wide?: boolean;
}) {
  const open = openId === id;
  return (
    <span className="relative inline-flex">
      <button type="button" onClick={() => onToggle(id)} aria-expanded={open} aria-haspopup="menu"
        className="flex h-8 items-center gap-1 rounded-md border border-line bg-white px-2.5 text-sm font-medium hover:bg-[#f9f8f6]">
        {button}
      </button>
      {open && (
        <>
          <span className="fixed inset-0 z-20" onClick={() => onToggle(id)} aria-hidden />
          <span role="menu" className={`absolute left-0 top-full z-30 mt-1 ${wide ? "w-72" : "w-52"} rounded-lg border border-line bg-white py-1 text-sm shadow-lg`}>
            {children}
          </span>
        </>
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

export default function FindForm({ kind, variant = "standard" }: { kind: "companies" | "people"; variant?: FindVariant }) {
  const router = useRouter();
  const { push } = useToasts();
  const [f, setF] = useState<Record<string, string>>({});
  // Grouped criteria (AUD-138, people only): the primary group (groups[0])
  // is the source of truth for Job title / Seniority / Country — the flat
  // inputs below read their values back from it and write into it.
  const [groups, setGroups] = useState<MatchGroup[]>([]);
  const [creating, setCreating] = useState(false);
  const [criteriaOpen, setCriteriaOpen] = useState(true);
  const [criteriaBodyOpen, setCriteriaBodyOpen] = useState(true);
  const [suggestedHidden, setSuggestedHidden] = useState(false);
  const [queryOpen, setQueryOpen] = useState(false);
  const [criteriaQuery, setCriteriaQuery] = useState("");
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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [upgradedSearch, setUpgradedSearch] = useState<boolean>(() => {
    try { return window.localStorage.getItem("quarry:upgraded-search") !== "off"; } catch { return true; }
  });
  const toggleMenu = (id: string) => setOpenMenu((cur) => (cur === id ? null : id));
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
    const v = value;
    const empty = v.trim() === "";
    setGroups((prev) => {
      const base = prev.length > 0 ? prev : [newGroup()];
      const g0 = base[0];
      let chips: Chip[];
      if (field === "seniority") {
        // Seniority is multi-value: one chip per selected value.
        chips = g0.chips.filter((c) => !(c.field === "seniority" && c.value === v));
        if (!empty) chips = [...chips, { id: newId(), field, operator: "is", value: v, disabled: false }];
      } else {
        chips = g0.chips.filter((c) => c.field !== field);
        if (!empty) {
          const existing = g0.chips.find((c) => c.field === field);
          chips = [...chips, {
            id: existing?.id ?? newId(), field,
            operator: operator ?? existing?.operator ?? (field === "title" ? "is similar to" : "is"),
            value: v, disabled: existing?.disabled ?? false,
          }];
        }
      }
      return pruneEmpty([{ ...g0, chips }, ...base.slice(1)]);
    });
  }
  function toggleSeniority(value: string) {
    const has = (groups[0]?.chips ?? []).some((c) => c.field === "seniority" && c.value === value);
    if (has) {
      setGroups((prev) => pruneEmpty(prev.map((g, i) => (i === 0 ? { ...g, chips: g.chips.filter((c) => !(c.field === "seniority" && c.value === value)) } : g))));
    } else {
      upsertChip("seniority", value);
    }
  }
  const primaryChips = (field: ChipField) => (groups[0]?.chips ?? []).filter((c) => c.field === field);
  const flatValue = (field: ChipField) => primaryChips(field)[0]?.value ?? "";
  const flatSeniority = () => primaryChips("seniority").map((c) => c.value);
  // Country is a multi-select in Clay (typeahead over the full country
  // list): the flat field edits ALL country chips of the primary group,
  // keeping chips that are already there (and their disabled state).
  const countryValues = () => primaryChips("country").map((c) => c.value);
  function setCountryValues(next: string[]) {
    setGroups((prev) => {
      const base = prev.length > 0 ? prev : [newGroup()];
      const g0 = base[0];
      const existing = new Map(g0.chips.filter((c) => c.field === "country").map((c) => [c.value, c]));
      const chips = [
        ...g0.chips.filter((c) => c.field !== "country"),
        ...next.map((v) => existing.get(v) ?? { id: newId(), field: "country" as const, operator: "is" as TextOperator, value: v, disabled: false }),
      ];
      return pruneEmpty([{ ...g0, chips }, ...base.slice(1)]);
    });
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
    try {
      const saved = JSON.parse(row.filters) as Record<string, unknown>;
      const mg = Array.isArray(saved.matchGroups) ? (saved.matchGroups as unknown as MatchGroupFilter[]) : null;
      let next: MatchGroup[] = [];
      if (mg && mg.length > 0) {
        next = mg.map((g) => ({
          id: newId(), op: g.op, count: g.count, tenure: g.tenure, disabled: false,
          chips: [
            ...(g.titleChips ?? []).map((c) => ({ id: newId(), field: "title" as const, operator: c.operator, value: c.value, disabled: false })),
            ...(g.seniority ?? []).map((v) => ({ id: newId(), field: "seniority" as const, operator: "is" as TextOperator, value: v, disabled: false })),
            ...(g.countryChips ?? []).map((v) => ({ id: newId(), field: "country" as const, operator: "is" as TextOperator, value: v, disabled: false })),
          ],
        }));
      } else {
        const chips: Chip[] = [];
        if (typeof saved.title === "string" && saved.title.trim()) chips.push({ id: newId(), field: "title", operator: "is similar to", value: saved.title.trim(), disabled: false });
        if (Array.isArray(saved.seniority)) (saved.seniority as string[]).forEach((v) => chips.push({ id: newId(), field: "seniority", operator: "is", value: v, disabled: false }));
        if (typeof saved.country === "string" && saved.country.trim()) chips.push({ id: newId(), field: "country", operator: "is", value: saved.country.trim(), disabled: false });
        if (chips.length > 0) next = [newGroup(chips)];
      }
      const { matchGroups: _mg, titleChips: _tc, countryChips: _cc, seniority: _s, title: _t, country: _c, ...rest } = saved;
      setGroups(next);
      setF(Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v === "string")) as Record<string, string>);
      setSaveMenuOpen(false);
      push("Search loaded", "The saved filters are back in the Criteria panel.");
    } catch {
      push("Could not load search", "The saved filters could not be read.");
    }
  }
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

  const title = TITLES[variant][kind];
  const universe = kind === "companies" ? 48_400_000 : 300_600_000;
  // Effective filters: for people the groups govern (matchGroups + the
  // flat unions the query view shows); for companies the flat record.
  // Groups with no enabled chip contribute nothing; disabled groups and
  // disabled chips are excluded entirely.
  const filters = useMemo(() => {
    const { title: _t, country: _c, seniority: _s, ...rest } = f;
    const base = { ...rest, ...(variant !== "standard" ? { variant } : {}) };
    if (kind !== "people") return { ...f, ...(variant !== "standard" ? { variant } : {}) };
    const enabled = groups.filter((g) => !g.disabled);
    const matchGroups: MatchGroupFilter[] = enabled
      .map((g) => ({
        op: g.op, count: g.count, tenure: g.tenure,
        titleChips: g.chips.filter((c) => c.field === "title" && !c.disabled).map((c) => ({ operator: c.operator, value: c.value })),
        seniority: g.chips.filter((c) => c.field === "seniority" && !c.disabled).map((c) => c.value),
        countryChips: g.chips.filter((c) => c.field === "country" && !c.disabled).map((c) => c.value),
      }))
      .filter((g) => g.titleChips.length + g.seniority.length + g.countryChips.length > 0);
    return {
      ...base,
      seniority: enabled.flatMap((g) => g.chips.filter((c) => c.field === "seniority" && !c.disabled).map((c) => c.value)),
      ...(matchGroups.length > 0 ? { matchGroups } : {}),
    };
  }, [f, groups, kind, variant]);
  const seed = useMemo(() => JSON.stringify(filters), [filters]);
  // One counting model: every count surface below reads `count` (matches)
  // and `universe` from these two values only. No filters in effect means
  // matches == universe, so the header and the matches line always agree.
  const hasFilters = useMemo(() => {
    if (kind === "people") {
      // Effective filters only: a disabled chip (or a disabled group)
      // does not count — otherwise the count would stay reduced while
      // the preview rows ignore the filter.
      return groups.some((g) => !g.disabled && g.chips.some((c) => !c.disabled)) ||
        ["languages", "targetCompanies", "excludedPeople"].some((k) => (f[k] ?? "").trim() !== "");
    }
    return Object.entries(f).some(([, v]) => typeof v === "string" && v.trim() !== "");
  }, [f, groups, kind]);
  const count = useMemo(() => previewCount(seed, universe, hasFilters), [seed, universe, hasFilters]);
  // Preview rows are the sample dataset filtered by the selected criteria -
  // the visible subset changes as filters change (and can be empty).
  const previewRows = useMemo(
    () => filterPreviewRows(kind, filters),
    [kind, filters],
  );
  // Clay's header shape - "250 of 1K (~300.6M found)": shown of the
  // PREVIEW set, with the full-search count in the parenthetical. The
  // middle number is the preview set (sample rows matching the filters,
  // before the 12-row display cap), never the universe count, so the
  // header cannot contradict the matches panel (AUD-201).
  const previewMatched = useMemo(
    () => filterPreviewRows(kind, filters, Number.MAX_SAFE_INTEGER).length,
    [kind, filters],
  );
  // A created table starts with the preview rows (filterPreviewRows, capped
  // at 12 — the same call /api/find makes) at the per-row find price; the
  // footer states that total up front (AUD-202). It used to state a fixed
  // 12 rows / 1.2 credits even for a 1-row or empty preview (AUD-225);
  // the total now follows the preview exactly.
  const perRow = kind === "people" ? ACTIONS.find_people.credits : ACTIONS.find_company.credits;
  const starterTotal = previewRows.length * perRow;
  // The </> view: the real query for this tab - the search kind plus every
  // criterion currently in effect (blank fields are not part of the query).
  const query = useMemo(() => {
    const q: Record<string, unknown> = { find: kind };
    if (variant !== "standard") q.variant = variant;
    for (const [k, v] of Object.entries(filters)) {
      if (k === "matchGroups") { q.matchGroups = v; continue; }
      if (typeof v === "string" && v.trim() !== "") q[k] = v;
      if (Array.isArray(v) && v.length > 0) q[k] = v;
    }
    return q;
  }, [filters, kind, variant]);

  // "Search filters" in the Criteria panel hides fields whose label doesn't match.
  const showField = (label: string) => !criteriaQuery || label.toLowerCase().includes(criteriaQuery.toLowerCase());

  async function createTable() {
    setCreating(true);
    const res = await fetch("/api/find", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, name: title, filters }),
    });
    const j = await res.json().catch(() => ({}));
    setCreating(false);
    if (res.status === 402) { push("Out of credits", "Your balance is not enough to create this table."); return; }
    if (!res.ok) { push("Could not create table", j.error || ""); return; }
    push("Table created", `Charged ${fmtCredits(j.charged)} ${creditWord(j.charged)} (${fmtCredits(kind === "people" ? ACTIONS.find_people.credits : ACTIONS.find_company.credits)} credit/row).`);
    router.push(`/app/tables/${j.tableId}`);
    // The find charged the workspace, but the shared app layout (which
    // owns the header/sidebar credit counter) is NOT refetched by a
    // client-side push alone - without this refresh the counter keeps
    // showing the pre-run balance until a manual reload.
    router.refresh();
  }

  return (
    <div className="tv">
      {/* Header - Clay shots 07/08 */}
      <div className="flex items-center gap-3">
        <h1 className="text-lg font-semibold">{title}</h1>
        <span className="ml-auto flex gap-2">
          <Link href="/pricing" className="flex h-8 items-center rounded-md bg-accent px-3.5 text-sm font-medium text-white hover:bg-accent-dark">Upgrade your plan</Link>
          <Link href="/contact" className="flex h-8 items-center rounded-md border border-line bg-white px-3.5 text-sm font-medium hover:bg-[#f9f8f6]">Chat</Link>
        </span>
      </div>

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
        <span className="relative inline-flex">
          <button type="button" onClick={() => { setSaveMenuOpen((v) => !v); if (!saveMenuOpen) void loadSavedSearches(); }} aria-expanded={saveMenuOpen} aria-haspopup="menu"
            className="flex h-8 items-center rounded-md border border-line bg-white px-2.5 font-medium hover:bg-[#f9f8f6]">
            Save and view searches ▾
          </button>
          {saveMenuOpen && (
            <>
              <span className="fixed inset-0 z-20" onClick={() => setSaveMenuOpen(false)} aria-hidden />
              <span role="menu" className="absolute left-0 top-full z-30 mt-1 w-72 rounded-lg border border-line bg-white py-1 text-sm shadow-lg">
                <button type="button" role="menuitem" onClick={() => { setSaveMenuOpen(false); setSaveDialogOpen(true); }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-medium hover:bg-[#f9f8f6]">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" /><path d="M17 21v-8H7v8M7 3v5h8" /></svg>
                  Save
                </button>
                {savedSearches.length > 0 && <span className="mt-1 block border-t border-line px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Saved searches</span>}
                {savedSearches.map((s) => (
                  <button key={s.id} type="button" role="menuitem" onClick={() => loadSavedSearch(s)}
                    className="block w-full truncate px-3 py-1.5 text-left hover:bg-[#f9f8f6]" title={s.description ?? s.name}>
                    {s.name}
                  </button>
                ))}
                {savedSearches.length === 0 && savedLoaded && (
                  <span className="block px-3 py-1.5 text-ink-soft">No saved searches yet.</span>
                )}
              </span>
            </>
          )}
        </span>
        {/* Search settings — Clay's popup has exactly one setting. */}
        <span className="relative inline-flex">
          <button type="button" onClick={() => setSettingsOpen((v) => !v)} aria-expanded={settingsOpen} aria-haspopup="menu"
            className="flex h-8 items-center rounded-md border border-line bg-white px-2.5 font-medium hover:bg-[#f9f8f6]">
            Search settings ▾
          </button>
          {settingsOpen && (
            <>
              <span className="fixed inset-0 z-20" onClick={() => setSettingsOpen(false)} aria-hidden />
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
        <span className="text-ink-soft">
          Preview · {previewRows.length} of {previewMatched} (~{fmtUniverse(count)} found)
        </span>
        <span className="ml-auto hidden text-xs text-ink-soft md:block">{fmtUniverse(count)} matches with the current filters</span>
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

      {queryOpen && (
        <pre className="mt-3 overflow-x-auto rounded-lg bg-ink p-4 text-xs leading-relaxed text-white">{JSON.stringify(query, null, 2)}</pre>
      )}

      <div className="mt-3 flex items-stretch">
        {/* Criteria panel - left: white region split from the preview by a
            single hairline, Clay setup-panel layout. */}
        {criteriaOpen && (
          <div className="w-[356px] shrink-0 border-r border-line pr-4">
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
                    stay below the editor, as in Clay. */}
                <div className="mt-2 rounded-lg border border-line bg-[#faf9f7] p-3 font-mono text-[13px] leading-relaxed">
                  <span className="mr-3 select-none text-ink-soft">1</span>select from people
                </div>
                <div className="mt-2 flex gap-2">
                  <button type="button" onClick={() => { void navigator.clipboard?.writeText("select from people"); push("Query copied", "select from people"); }}
                    className="flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-sm font-medium hover:bg-[#f9f8f6]">
                    Copy query
                  </button>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-soft">Query mode is read-only here — build criteria in Filters mode. The criteria below still apply.</p>
                <div className="mt-4 space-y-3">
                  {showField("Target companies") && <Field id="targetCompanies" label="Target companies"><input value={f.targetCompanies ?? ""} onChange={set("targetCompanies")} placeholder="Company names or domains, comma-separated" className={inputCls} /></Field>}
                  {showField("Excluded people") && <Field id="excludedPeople" label="Excluded people"><input value={f.excludedPeople ?? ""} onChange={set("excludedPeople")} placeholder="People to leave out, comma-separated" className={inputCls} /></Field>}
                </div>
              </>
            ) : (
              criteriaBodyOpen && (
              <>
            <div className="relative mt-2">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-soft" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
              <input
                ref={criteriaSearchRef}
                value={criteriaQuery}
                onChange={(e) => setCriteriaQuery(e.target.value)}
                placeholder="Search filters"
                className={`${inputCls} field-app-icon`}
              />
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
                <div className="mt-3.5 text-xs font-medium text-ink-soft">Quick filters</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <QuickChip label="Job title" target="title" />
                  <QuickChip label="Seniority" target="seniority" />
                  <QuickChip label="Country" target="country" />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <GatedChip label="Company industry" />
                </div>
              </>
            )}

            {/* "People match:" groups (AUD-138). One group appears once a
                filter exists; the qualifier row reads "≥ 1 current experience
                is:" and the chips below it are field / operator / value. */}
            {kind === "people" && editorMode === "filters" && groups.length > 0 && (
              <div className="mt-4">
                <div className="text-xs font-semibold">People match:</div>
                {groups.map((g) => (
                  <div key={g.id} className={`mt-1.5 ${g.disabled ? "opacity-50" : ""}`}>
                    <div className="flex flex-wrap items-center gap-1.5 text-sm">
                      <GripIcon />
                      <Menu id={`countop-${g.id}`} openId={openMenu} onToggle={toggleMenu}
                        button={<>{g.op} ▾</>}>
                        {COUNT_OPERATORS.map((op) => (
                          <MenuItem key={op} label={op} onClick={() => { patchGroup(g.id, { op }); setOpenMenu(null); }} />
                        ))}
                      </Menu>
                      {editingCount === g.id ? (
                        <InlineEdit value={String(g.count)} type="number" className="w-16"
                          onCommit={(v) => { const n = Math.max(0, Math.min(99, parseInt(v, 10) || 0)); patchGroup(g.id, { count: n }); setEditingCount(null); }} />
                      ) : (
                        <button type="button" onClick={() => setEditingCount(g.id)} title={`Count value: ${g.count}. Click to edit`}
                          className="flex h-8 items-center rounded-md border border-line bg-white px-2.5 text-sm font-medium hover:bg-[#f9f8f6]">
                          {g.count}
                        </button>
                      )}
                      <Menu id={`tenure-${g.id}`} openId={openMenu} onToggle={toggleMenu}
                        button={<>{g.tenure} ▾</>}>
                        {TENURES.map((t) => (
                          <MenuItem key={t} label={t.charAt(0).toUpperCase() + t.slice(1)} onClick={() => { patchGroup(g.id, { tenure: t }); setOpenMenu(null); }} />
                        ))}
                      </Menu>
                      <span className="text-sm">experience is:</span>
                      <Menu id={`gmenu-${g.id}`} openId={openMenu} onToggle={toggleMenu} button={<>⋯</>}>
                        <MenuItem label="Add filter" onClick={() => { setOpenMenu(null); criteriaSearchRef.current?.focus(); criteriaSearchRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }); }} />
                        <MenuItem label="Duplicate" onClick={() => { duplicateGroup(g.id); setOpenMenu(null); }} />
                        <MenuItem label={g.disabled ? "Enable" : "Disable"} onClick={() => { patchGroup(g.id, { disabled: !g.disabled }); setOpenMenu(null); }} />
                        <MenuItem label="Delete" danger onClick={() => { removeGroup(g.id); setOpenMenu(null); }} />
                      </Menu>
                    </div>
                    <div className="ml-5 mt-1.5 space-y-1.5">
                      {g.chips.map((chip) => (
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
                                <MenuItem key={op} label={op} onClick={() => { patchChip(g.id, chip.id, { operator: op }); setOpenMenu(null); }} />
                              ))}
                            </Menu>
                          ) : (
                            <span className="flex h-8 items-center rounded-md border border-line bg-[#f9f8f6] px-2.5 text-ink-soft" title="Operator list for this field was not captured in Clay">is</span>
                          )}
                          {editingChip?.groupId === g.id && editingChip?.chipId === chip.id ? (
                            <InlineEdit value={chip.value}
                              onCommit={(v) => {
                                setEditingChip(null);
                                if (v.trim() === "") removeChip(g.id, chip.id);
                                else patchChip(g.id, chip.id, { value: v.trim() });
                              }} />
                          ) : chip.field === "seniority" ? (
                            <Menu id={`val-${chip.id}`} openId={openMenu} onToggle={toggleMenu}
                              button={<>{chip.value} ▾</>}>
                              {SENIORITY.map((s) => (
                                <MenuItem key={s} label={s} onClick={() => {
                                  setOpenMenu(null);
                                  if (g.chips.some((c) => c.field === "seniority" && c.value === s && c.id !== chip.id)) removeChip(g.id, chip.id);
                                  else patchChip(g.id, chip.id, { value: s });
                                }} />
                              ))}
                            </Menu>
                          ) : (
                            <button type="button" onClick={() => setEditingChip({ groupId: g.id, chipId: chip.id })} title="Click to edit"
                              className="flex h-8 max-w-[180px] items-center truncate rounded-md border border-line bg-white px-2.5 font-medium hover:bg-[#f9f8f6]">
                              {chip.value}
                            </button>
                          )}
                          <Menu id={`cmenu-${chip.id}`} openId={openMenu} onToggle={toggleMenu} button={<>⋯</>}>
                            <MenuItem label="Group" onClick={() => { moveChipToNewGroup(g.id, chip.id); setOpenMenu(null); }} />
                            <MenuItem label="Duplicate" onClick={() => { duplicateChip(g.id, chip.id); setOpenMenu(null); }} />
                            <MenuItem label={chip.disabled ? "Enable" : "Disable"} onClick={() => { patchChip(g.id, chip.id, { disabled: !chip.disabled }); setOpenMenu(null); }} />
                            <MenuItem label="Delete" danger onClick={() => { removeChip(g.id, chip.id); setOpenMenu(null); }} />
                          </Menu>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 space-y-3">
              {kind === "companies" && variant === "standard" && (
                <>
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
                  {showField("Seed company") && <Field id="seedCompany" label="Seed company"><input value={f.seedCompany ?? ""} onChange={set("seedCompany")} placeholder="A company you already sell to" className={inputCls} /></Field>}
                  {showField("Seed domain") && <Field id="seedDomain" label="Seed domain"><input value={f.seedDomain ?? ""} onChange={set("seedDomain")} placeholder="e.g. acme.co.uk" className={inputCls} /></Field>}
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
                </>
              )}

              {kind === "people" && (
                <>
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
                  {showField("Languages") && <Field id="languages" label="Languages"><input value={f.languages ?? ""} onChange={set("languages")} placeholder="e.g. English" className={inputCls} /></Field>}
                  {showField("Target companies") && <Field id="targetCompanies" label="Target companies"><input value={f.targetCompanies ?? ""} onChange={set("targetCompanies")} placeholder="Company names or domains, comma-separated" className={inputCls} /></Field>}
                  {showField("Excluded people") && <Field id="excludedPeople" label="Excluded people"><input value={f.excludedPeople ?? ""} onChange={set("excludedPeople")} placeholder="People to leave out, comma-separated" className={inputCls} /></Field>}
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

        {/* Preview grid - right: no floating box; hairline rows on the white
            canvas, Clay preview-table chrome. */}
        <div className="min-w-0 flex-1 pl-4">
          {!criteriaOpen && (
            <button type="button" onClick={() => setCriteriaOpen(true)}
              className="mb-2 flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-sm font-medium hover:bg-[#f9f8f6]">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="h-3.5 w-3.5" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" /></svg>
              Show setup
            </button>
          )}
          <div className="overflow-hidden">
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
                    <td colSpan={kind === "companies" ? 6 : 5} className="px-4 py-12 text-center text-ink-soft">
                      No matches in preview
                    </td>
                  </tr>
                )}
                {previewRows.map((r, i) => (
                  kind === "companies" ? (
                    <tr key={i} className="border-b border-line/60 hover:bg-[#f9f8f6]">
                      <td className="whitespace-nowrap px-3 py-2 text-ink-soft">{i + 1}</td>
                      <td className="max-w-[220px] truncate whitespace-nowrap px-3 py-2 font-medium">{r.company}</td>
                      <td className="max-w-[260px] truncate whitespace-nowrap px-3 py-2 text-ink-soft">{r.description}</td>
                      <td className="max-w-[180px] truncate whitespace-nowrap px-3 py-2">{r.industry}</td>
                      <td className="max-w-[120px] truncate whitespace-nowrap px-3 py-2">{r.size} employees</td>
                      <td className="max-w-[160px] truncate whitespace-nowrap px-3 py-2">{r.type}</td>
                    </tr>
                  ) : (
                    <tr key={i} className="border-b border-line/60 hover:bg-[#f9f8f6]">
                      <td className="whitespace-nowrap px-3 py-2 text-ink-soft">{i + 1}</td>
                      <td className="max-w-[220px] truncate whitespace-nowrap px-3 py-2 font-medium">{r.person}</td>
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

          <div className="mt-3 flex items-center gap-4 border-t border-line px-1 py-3 text-ink">
            <div>
              <div className="text-base font-semibold">{fmtUniverse(count)} matches</div>
              <div className="text-xs text-ink-soft">of {fmtUniverse(universe)} {kind === "companies" ? "companies" : "people"} in the universe · {previewRows.length} {previewRows.length === 1 ? "row" : "rows"} · {fmtCredits(perRow)} credit/row</div>
            </div>
            <button onClick={createTable} disabled={creating} className="ml-auto flex h-8 items-center rounded-md bg-accent px-4 text-sm font-medium text-white hover:bg-accent-dark disabled:opacity-50">
              {creating ? "Creating…" : `Create table - ${fmtCredits(starterTotal)} ${creditWord(starterTotal)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
