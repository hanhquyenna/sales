"use client";
import { useState } from "react";
import { fieldCls } from "@/components/ui/fields";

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

export default function FilterCatalog({ entries, rails, query, onQueryChange, shown, onEscape, onPick }: {
  entries: CatalogEntry[];
  rails: CatalogRail[];
  query: string;
  onQueryChange: (q: string) => void;
  shown: ReadonlySet<string>;
  onEscape: () => void;
  onPick: (entry: CatalogEntry) => void;
}) {
  const [rail, setRail] = useState("all");
  const needle = query.trim().toLowerCase();
  const visible = entries.filter((entry) =>
    (rail === "all" || entry.rail === rail) && entry.label.toLowerCase().includes(needle),
  );
  const groups = [...new Set(visible.map((entry) => entry.group))];

  return (
    <div role="dialog" aria-label="Add a filter" onKeyDown={(event) => { if (event.key === "Escape") onEscape(); }}
      className="absolute left-0 top-full z-50 mt-1 flex w-[min(520px,calc(100vw-2rem))] flex-col rounded-[10px] border border-line bg-white shadow-xl md:bottom-0 md:left-[calc(100%+8px)] md:top-auto md:w-[min(520px,calc(100vw-400px))] lg:w-[min(520px,calc(100vw-570px))] dark:bg-[#222221]">
      <div className="border-b border-line p-2.5">
        <input aria-label="Search filters" value={query} placeholder="Search filters" autoFocus
          onChange={(e) => onQueryChange(e.target.value)} className={`${fieldCls} w-full`} />
      </div>
      <div className="flex flex-col sm:flex-row">
        <div className="flex shrink-0 gap-1 border-b border-line p-1.5 sm:w-32 sm:flex-col sm:border-b-0 sm:border-r">
          {[{ id: "all", label: "All" }, ...rails].map((item) => (
            <button key={item.id} type="button" onClick={() => setRail(item.id)} aria-pressed={rail === item.id}
              className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-cream dark:hover:bg-[#333331] ${rail === item.id ? "bg-cream font-semibold dark:bg-[#333331]" : ""}`}>
              <RailIcon id={item.id} />
              {item.label}
            </button>
          ))}
        </div>
        <div className="max-h-[min(300px,50vh)] min-w-0 flex-1 overflow-y-auto p-1.5">
          {groups.map((group) => (
            <div key={group}>
              <div className="px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide">{group}</div>
              {visible.filter((entry) => entry.group === group).map((entry) => (
                <button key={entry.id} type="button" onClick={() => onPick(entry)}
                  className="flex min-h-[30px] w-full items-center justify-between gap-2 rounded-md px-2 text-left text-[13px] hover:bg-cream dark:hover:bg-[#333331]">
                  <span>{entry.label}</span>
                  {shown.has(entry.id) && <span className="text-xs">Added</span>}
                </button>
              ))}
            </div>
          ))}
          {!visible.length && <p className="px-2 py-1.5 text-sm">No filters match.</p>}
        </div>
      </div>
    </div>
  );
}
