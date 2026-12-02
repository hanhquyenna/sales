"use client";
import { useMemo, useState } from "react";

// LAND-29 (audit P1 "Richer Find filters"): Clay's "Search filters"
// popover — a 3-pane filter catalogue (category rail / grouped filter
// list / operator + value editor), captured in
// clay2/aud138/05-search-filters-popover.jpg and
// 07-filter-added-popover-open.jpg (see also
// aud138-grouped-editor-capture-20261130.md §3). ONE shared component
// for Find People and Find Companies, driven entirely by the entries
// FindForm passes in: each entry reads and writes the SAME filter state
// the fixed fields use, so the catalogue and the form can never
// disagree. Only filters the find evaluator (lib/demo.ts
// filterPreviewRows) honestly honours are ever passed in — the Step-0
// inventory lives in quarry-shots/land29-catalog/STEP0-INVENTORY.md.
//
// Editing is staged in the right pane, exactly like Clay: values are
// drafted, "Confirm filter" commits them to the shared state, "Remove"
// clears the filter. The popover stays open while you build filters.
//
// Measured from the captures (1280x723): popover bg #FFFFFF; active
// rail row rgb(217,234,252); selected list row rgb(215,236,255);
// Confirm button is Clay's blue (the app uses its AUD-299-sampled
// #0177F1). The "Job openings" rail category Clay shows is omitted —
// our data carries no job-openings filters to honour (Step-0).

export type CatalogDraft =
  | { kind: "chips"; chips: { id: string; operator: string; value: string; disabled?: boolean }[] }
  | { kind: "values"; values: string[]; operator: string }
  | { kind: "single"; value: string }
  | { kind: "text"; value: string }
  | { kind: "target"; text: string; mode: string };

export interface CatalogEntry {
  id: string;
  label: string;
  breadcrumb: string;
  group: string;
  rail: "people" | "company";
  glyph: "text" | "select";
  editorKind: CatalogDraft["kind"];
  operators?: string[];
  defaultOperator?: string;
  options?: string[];
  anyLabel?: string;
  placeholder?: string;
  modes?: { value: string; label: string }[];
  applied: boolean;
  readDraft: () => CatalogDraft;
  commit: (d: CatalogDraft) => void;
  clear: () => void;
}

export interface CatalogRail { id: string; label: string }

const RAIL_ACTIVE = "#d9eafc"; // rgb(217,234,252), sampled from the capture
const ROW_SELECTED = "#d7ecff"; // rgb(215,236,255), sampled from the capture

function Glyph({ glyph }: { glyph: "text" | "select" }) {
  if (glyph === "select") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-3.5 w-3.5 shrink-0 text-ink-soft" aria-hidden="true">
        <circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="h-3.5 w-3.5 shrink-0 text-ink-soft" aria-hidden="true">
      <path d="M5 6h14M12 6v13" />
    </svg>
  );
}

function RailIcon({ id }: { id: string }) {
  const cls = "h-4 w-4 shrink-0";
  if (id === "people") {
    return (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={cls} aria-hidden="true"><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5S13.9 16 14.5 19" /><circle cx="17" cy="9" r="2.6" /><path d="M15.5 14.7c2.3.2 4.3 1.6 4.9 4.3" /></svg>);
  }
  if (id === "company") {
    return (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={cls} aria-hidden="true"><path d="M4 20V6a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v14" /><path d="M14 9h5a1 1 0 0 1 1 1v10" /><path d="M2.5 20h19" /><path d="M7.5 9h3M7.5 12.5h3M7.5 16h3" /></svg>);
  }
  return (<svg viewBox="0 0 24 24" fill="currentColor" className={cls} aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></svg>);
}

function draftIsEmpty(d: CatalogDraft): boolean {
  switch (d.kind) {
    case "chips": return d.chips.every((c) => c.value.trim() === "");
    case "values": return d.values.length === 0;
    case "single": return d.value === "";
    case "text": return d.value.trim() === "";
    case "target": return d.text.trim() === "";
  }
}

const selectCls = "h-8 w-full rounded-md border border-line bg-white px-2 text-sm";
const inputCls = "h-8 w-full rounded-md border border-line bg-white px-2 text-sm";

// --- staged editors ----------------------------------------------------

function ChipsEditor({ entry, draft, onChange }: {
  entry: CatalogEntry;
  draft: Extract<CatalogDraft, { kind: "chips" }>;
  onChange: (d: CatalogDraft) => void;
}) {
  const [addOp, setAddOp] = useState(entry.defaultOperator ?? entry.operators?.[0] ?? "");
  const [addText, setAddText] = useState("");
  const ops = entry.operators;
  const suggestions = useMemo(() => {
    if (!entry.options) return [];
    const q = addText.trim().toLowerCase();
    const taken = new Set(draft.chips.map((c) => c.value.toLowerCase()));
    return entry.options.filter((o) => !taken.has(o.toLowerCase()) && (!q || o.toLowerCase().includes(q))).slice(0, 9);
  }, [entry.options, addText, draft.chips]);
  const add = (value: string) => {
    const v = value.trim();
    if (!v) return;
    if (draft.chips.some((c) => c.value.toLowerCase() === v.toLowerCase())) { setAddText(""); return; }
    onChange({ kind: "chips", chips: [...draft.chips, { id: `d${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`, operator: ops ? addOp : "", value: v }] });
    setAddText("");
  };
  return (
    <div>
      {draft.chips.length > 0 && (
        <div className="mb-2 space-y-1.5">
          {draft.chips.map((c) => (
            <div key={c.id} className="flex items-center gap-1.5">
              {ops && (
                <select aria-label={`${entry.label} operator`} value={c.operator}
                  onChange={(e) => onChange({ kind: "chips", chips: draft.chips.map((x) => (x.id === c.id ? { ...x, operator: e.target.value } : x)) })}
                  className="h-8 w-[132px] shrink-0 rounded-md border border-line bg-white px-1.5 text-[13px]">
                  {ops.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              )}
              <span className="min-w-0 flex-1 truncate rounded-md border border-line bg-[#f9f8f6] px-2 py-[5px] text-sm">{c.value}</span>
              <button type="button" aria-label={`Remove ${c.value}`}
                onClick={() => onChange({ kind: "chips", chips: draft.chips.filter((x) => x.id !== c.id) })}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-soft hover:bg-[#f9f8f6] hover:text-ink">×</button>
            </div>
          ))}
        </div>
      )}
      {ops && (
        <select aria-label={`${entry.label} operator`} value={addOp} onChange={(e) => setAddOp(e.target.value)} className={`${selectCls} mb-2`}>
          {ops.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      )}
      <input aria-label={`${entry.label} value`} value={addText} placeholder={entry.placeholder ?? "Type a value"}
        onChange={(e) => setAddText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(addText); } }}
        className={inputCls} />
      {suggestions.length > 0 && (
        <div className="mt-1 overflow-hidden rounded-md">
          {suggestions.map((s) => (
            <button key={s} type="button" onClick={() => add(s)}
              className="block w-full px-2 py-[7px] text-left text-sm hover:bg-[#f9f8f6]">{s}</button>
          ))}
        </div>
      )}
    </div>
  );
}

function ValuesEditor({ entry, draft, onChange }: {
  entry: CatalogEntry;
  draft: Extract<CatalogDraft, { kind: "values" }>;
  onChange: (d: CatalogDraft) => void;
}) {
  const [q, setQ] = useState("");
  const options = useMemo(() => {
    const all = entry.options ?? [];
    const needle = q.trim().toLowerCase();
    return needle ? all.filter((o) => o.toLowerCase().includes(needle)) : all;
  }, [entry.options, q]);
  const toggle = (v: string) => {
    const has = draft.values.includes(v);
    onChange({ kind: "values", operator: draft.operator, values: has ? draft.values.filter((x) => x !== v) : [...draft.values, v] });
  };
  return (
    <div>
      {entry.operators && (
        <select aria-label={`${entry.label} operator`} value={draft.operator}
          onChange={(e) => onChange({ kind: "values", values: draft.values, operator: e.target.value })}
          className={`${selectCls} mb-2`}>
          {entry.operators.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      )}
      {draft.values.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {draft.values.map((v) => (
            <span key={v} className="flex items-center gap-1 rounded-md border border-line bg-[#f9f8f6] py-0.5 pl-2 pr-1 text-xs font-medium">
              {v}
              <button type="button" aria-label={`Remove ${v}`} onClick={() => toggle(v)} className="flex h-4 w-4 items-center justify-center rounded text-ink-soft hover:text-ink">×</button>
            </span>
          ))}
        </div>
      )}
      {(entry.options?.length ?? 0) > 8 && (
        <input aria-label={`Search ${entry.label} values`} value={q} placeholder="Search values" onChange={(e) => setQ(e.target.value)} className={`${inputCls} mb-1`} />
      )}
      <div className="max-h-56 overflow-y-auto">
        {options.map((o) => {
          const on = draft.values.includes(o);
          return (
            <button key={o} type="button" onClick={() => toggle(o)} aria-pressed={on}
              className="flex w-full items-center justify-between px-2 py-[7px] text-left text-sm hover:bg-[#f9f8f6]">
              <span>{o}</span>
              {on && <span className="text-[#0177f1]" aria-hidden="true">✓</span>}
            </button>
          );
        })}
        {options.length === 0 && <p className="px-2 py-2 text-sm text-ink-soft">No values match.</p>}
      </div>
    </div>
  );
}

function SingleEditor({ entry, draft, onChange }: {
  entry: CatalogEntry;
  draft: Extract<CatalogDraft, { kind: "single" }>;
  onChange: (d: CatalogDraft) => void;
}) {
  return (
    <div className="max-h-64 overflow-y-auto">
      <button type="button" onClick={() => onChange({ kind: "single", value: "" })} aria-pressed={draft.value === ""}
        className="flex w-full items-center justify-between px-2 py-[7px] text-left text-sm hover:bg-[#f9f8f6]">
        <span>{entry.anyLabel ?? "Any"}</span>
        {draft.value === "" && <span className="text-[#0177f1]" aria-hidden="true">✓</span>}
      </button>
      {(entry.options ?? []).map((o) => {
        const on = draft.value === o;
        return (
          <button key={o} type="button" onClick={() => onChange({ kind: "single", value: o })} aria-pressed={on}
            className="flex w-full items-center justify-between px-2 py-[7px] text-left text-sm hover:bg-[#f9f8f6]">
            <span>{o}</span>
            {on && <span className="text-[#0177f1]" aria-hidden="true">✓</span>}
          </button>
        );
      })}
    </div>
  );
}

function TextEditor({ entry, draft, onChange }: {
  entry: CatalogEntry;
  draft: Extract<CatalogDraft, { kind: "text" }>;
  onChange: (d: CatalogDraft) => void;
}) {
  const suggestions = useMemo(() => {
    if (!entry.options) return [];
    const q = draft.value.trim().toLowerCase();
    if (!q) return [];
    return entry.options.filter((o) => o.toLowerCase().includes(q) && o.toLowerCase() !== q).slice(0, 8);
  }, [entry.options, draft.value]);
  return (
    <div>
      <input aria-label={entry.label} value={draft.value} placeholder={entry.placeholder ?? ""}
        onChange={(e) => onChange({ kind: "text", value: e.target.value })} className={inputCls} />
      {suggestions.length > 0 && (
        <div className="mt-1">
          {suggestions.map((s) => (
            <button key={s} type="button" onClick={() => onChange({ kind: "text", value: s })}
              className="block w-full px-2 py-[7px] text-left text-sm hover:bg-[#f9f8f6]">{s}</button>
          ))}
        </div>
      )}
      <p className="mt-2 text-xs leading-relaxed text-ink-soft">Matches when the value contains this text.</p>
    </div>
  );
}

function TargetEditor({ entry, draft, onChange }: {
  entry: CatalogEntry;
  draft: Extract<CatalogDraft, { kind: "target" }>;
  onChange: (d: CatalogDraft) => void;
}) {
  return (
    <div>
      <div className="space-y-1.5">
        {(entry.modes ?? []).map((m) => (
          <label key={m.value} className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="radio" name="catalog-target-mode" checked={draft.mode === m.value}
              onChange={() => onChange({ kind: "target", text: draft.text, mode: m.value })}
              className="h-3.5 w-3.5 shrink-0 accent-[#0177f1]" />
            {m.label}
          </label>
        ))}
      </div>
      <textarea aria-label="Target companies" value={draft.text} rows={5}
        placeholder={"One company name, domain or URL per line\ne.g. clay.com\nlinkedin.com/company/google"}
        onChange={(e) => onChange({ kind: "target", text: e.target.value, mode: draft.mode })}
        className="mt-3 w-full resize-none rounded-md border border-line bg-white px-2 py-1.5 text-sm" />
    </div>
  );
}

// --- the catalogue shell ----------------------------------------------

export default function FilterCatalog({ entries, rails, query, onQueryChange }: {
  entries: CatalogEntry[];
  rails: CatalogRail[];
  query: string;
  onQueryChange: (q: string) => void;
}) {
  const [rail, setRail] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<CatalogDraft | null>(null);
  const [draftFor, setDraftFor] = useState<string | null>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => (rail === "all" || e.rail === rail) && (!q || e.label.toLowerCase().includes(q)));
  }, [entries, rail, query]);

  const groups = useMemo(() => {
    const out: { name: string; items: CatalogEntry[] }[] = [];
    for (const e of visible) {
      const g = out.find((x) => x.name === e.group);
      if (g) g.items.push(e); else out.push({ name: e.group, items: [e] });
    }
    return out;
  }, [visible]);

  const selected = entries.find((e) => e.id === selectedId) ?? visible[0] ?? entries[0];
  // The draft belongs to the selected entry; selecting another entry
  // re-reads that entry's applied state into a fresh draft.
  if (selected && draftFor !== selected.id) {
    setDraftFor(selected.id);
    setDraft(selected.readDraft());
  }

  const select = (e: CatalogEntry) => {
    setSelectedId(e.id);
    setDraftFor(e.id);
    setDraft(e.readDraft());
  };

  return (
    <div role="dialog" aria-label="Filter catalog"
      className="absolute right-0 top-full z-40 mt-2 flex max-h-[min(480px,75vh)] w-[min(680px,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-line bg-white shadow-xl sm:left-0 sm:right-auto">
      <div className="flex items-center gap-2 border-b border-line px-3 py-2">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="h-3.5 w-3.5 shrink-0 text-ink-soft" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input aria-label="Search for a filter" value={query} placeholder="Search filters" autoFocus
          onChange={(e) => onQueryChange(e.target.value)}
          className="h-7 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-soft" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        {/* Column 1 — categories */}
        <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-line px-2 py-2 sm:w-[148px] sm:flex-col sm:gap-0.5 sm:overflow-visible sm:border-b-0 sm:border-r">
          {[{ id: "all", label: "All" }, ...rails].map((r) => (
            <button key={r.id} type="button" onClick={() => setRail(r.id)} aria-pressed={rail === r.id}
              className="flex shrink-0 items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm font-medium hover:bg-[#f9f8f6]"
              style={rail === r.id ? { backgroundColor: RAIL_ACTIVE } : undefined}>
              <RailIcon id={r.id} />
              {r.label}
            </button>
          ))}
        </div>
        {/* Column 2 — grouped filter list */}
        <div className="max-h-44 min-w-0 shrink-0 overflow-y-auto border-b border-line py-1 sm:max-h-none sm:w-[228px] sm:border-b-0 sm:border-r">
          {groups.map((g) => (
            <div key={g.name}>
              <div className="px-3 pb-0.5 pt-2.5 text-[11px] font-medium text-ink-soft">{g.name}</div>
              {g.items.map((e) => (
                <button key={e.id} type="button" onClick={() => select(e)} aria-pressed={selected?.id === e.id}
                  className="flex w-full items-center gap-2 px-3 py-[7px] text-left text-[13px] hover:bg-[#f9f8f6]"
                  style={selected?.id === e.id ? { backgroundColor: ROW_SELECTED } : undefined}>
                  <Glyph glyph={e.glyph} />
                  <span className="min-w-0 flex-1 truncate">{e.label}</span>
                  {e.applied && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0177f1]" aria-label="Applied" />}
                  <span className="max-w-[86px] shrink-0 truncate text-[11px] text-ink-soft">{e.breadcrumb}</span>
                </button>
              ))}
            </div>
          ))}
          {visible.length === 0 && <p className="px-3 py-3 text-sm text-ink-soft">No filters match.</p>}
        </div>
        {/* Column 3 — the selected filter's editor */}
        {selected && draft && (
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-center gap-2 px-4 pt-3">
              <Glyph glyph={selected.glyph} />
              <span className="text-sm font-semibold">{selected.label}</span>
              <span className="ml-auto truncate text-[11px] text-ink-soft">{selected.breadcrumb}</span>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
              {draft.kind === "chips" && <ChipsEditor key={selected.id} entry={selected} draft={draft} onChange={setDraft} />}
              {draft.kind === "values" && <ValuesEditor key={selected.id} entry={selected} draft={draft} onChange={setDraft} />}
              {draft.kind === "single" && <SingleEditor key={selected.id} entry={selected} draft={draft} onChange={setDraft} />}
              {draft.kind === "text" && <TextEditor key={selected.id} entry={selected} draft={draft} onChange={setDraft} />}
              {draft.kind === "target" && <TargetEditor key={selected.id} entry={selected} draft={draft} onChange={setDraft} />}
            </div>
            <div className="flex gap-2 border-t border-line px-4 py-3">
              <button type="button"
                disabled={!selected.applied && draftIsEmpty(draft)}
                onClick={() => { selected.clear(); setDraftFor(null); }}
                className="h-8 flex-1 rounded-md border border-line bg-white px-3 text-sm font-medium hover:bg-[#f9f8f6] disabled:opacity-40">
                Remove
              </button>
              <button type="button"
                onClick={() => { selected.commit(draft); setDraftFor(null); }}
                className="h-8 flex-1 rounded-md bg-[#0177f1] px-3 text-sm font-semibold text-white hover:bg-[#0066d6]">
                Confirm filter
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
