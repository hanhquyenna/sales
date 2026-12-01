"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { fieldCls } from "@/components/ui/fields";

// Only one typeahead panel is open at a time (the forms' Menu component
// gets this from a single openMenu id in FindForm; these standalone
// controls coordinate through a window event instead).
const OPEN_EVENT = "quarry:typeahead-open";
function useExclusiveOpen(open: boolean, setOpen: (v: boolean) => void) {
  const id = useId();
  useEffect(() => {
    if (open) window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: id }));
  }, [open, id]);
  useEffect(() => {
    const onOther = (e: Event) => {
      if ((e as CustomEvent).detail !== id) setOpen(false);
    };
    window.addEventListener(OPEN_EVENT, onOther);
    return () => window.removeEventListener(OPEN_EVENT, onOther);
  }, [id, setOpen]);
}

// Shared typeahead controls for the Find forms (Clay field census,
// clay2/field-map.md): Clay's Country, Company industry and Job title
// values are picked from searchable lists — a typeahead multi-select or
// combobox — never typed into bare text boxes. These two components are
// the ONE implementation, reused by Find Companies and Find People.
//
// The dropdown panel uses the app overlay spec (.menu-panel / .menu-item
// in app/globals.css), the same chrome as the forms' other menus.
// Typed text that matches no list entry can still be committed with
// Enter (shown as "Use …"), so arbitrary filter terms keep working
// exactly as they did in the old free-text boxes.
function useOutsideClickDismiss(open: boolean, rootRef: React.RefObject<HTMLDivElement | null>, close: () => void) {
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      const t = e.target as Node | null;
      if (!t) return;
      if (rootRef.current && !rootRef.current.contains(t)) closeRef.current();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [open, rootRef]);
}

// Dismissal runs on document `click` (capture), closing only when the
// click lands OUTSIDE this control's root — the same rule as
// usePopoverDismiss (AUD-154: never close on pointerdown, or the target
// under the cursor shifts before its own handler runs). The previous
// full-viewport overlay span covered the control's OWN input while the
// panel was open: after remove() focuses the input the panel is already
// open, so the next real click on the input hit the overlay instead,
// closing the panel and dropping focus to BODY — typing then went
// nowhere (AUD-237 follow-up, diagnosed 1 Dec 2026). No overlay: the
// input stays clickable while the panel is open.

const MAX_SHOWN = 60;
const NO_EXCLUDE: ReadonlySet<string> = new Set();

function filtered(options: string[], query: string, exclude: ReadonlySet<string>): string[] {
  const q = query.trim().toLowerCase();
  const out: string[] = [];
  for (const o of options) {
    if (exclude.has(o)) continue;
    if (q && !o.toLowerCase().includes(q)) continue;
    out.push(o);
    if (out.length >= MAX_SHOWN) break;
  }
  return out;
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="menu-panel absolute left-0 top-full z-30 mt-1 max-h-60 w-full overflow-auto">
      {children}
    </div>
  );
}

export function MultiTypeahead({ options, values, onChange, placeholder, ariaLabel }: {
  options: string[];
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  ariaLabel?: string;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  useExclusiveOpen(open, setOpen);
  const rootRef = useRef<HTMLDivElement>(null);
  useOutsideClickDismiss(open, rootRef, () => setOpen(false));
  const inputRef = useRef<HTMLInputElement>(null);
  const exclude = useMemo(() => new Set(values), [values]);
  const matches = useMemo(() => filtered(options, query, exclude), [options, query, exclude]);
  const typed = query.trim();
  const showCustom = typed !== "" && !options.some((o) => o.toLowerCase() === typed.toLowerCase()) && !values.includes(typed);

  function add(v: string) {
    const val = v.trim();
    if (val && !values.includes(val)) onChange([...values, val]);
    setQuery("");
    // AUD-248 (iteration 2): focus FIRST, then close. add() refocuses the
    // input, and the input's onFocus re-opens the panel — closing before
    // the focus let the focus handler undo the close, so the panel stayed
    // open after a pick (probe4: 60+ options still in the DOM, Country
    // click added a stray chip). With focus first, the onFocus open is
    // queued before the close, so the close wins.
    inputRef.current?.focus();
    setOpen(false);
  }
  function remove(v: string) {
    onChange(values.filter((x) => x !== v));
    inputRef.current?.focus();
  }

  return (
    <div className="relative" ref={rootRef}>
      <div
        onClick={() => inputRef.current?.focus()}
        className="flex min-h-8 flex-wrap items-center gap-1 rounded-md border border-line bg-white px-1.5 py-1 focus-within:outline focus-within:outline-2 focus-within:outline-dashed focus-within:outline-offset-2 focus-within:outline-ink"
      >
        {values.map((v) => (
          <span key={v} className="flex items-center gap-1 rounded bg-[#f4f4f2] py-0.5 pl-2 pr-1 text-xs font-medium">
            {v}
            <button type="button" data-chip-remove aria-label={`Remove ${v}`}
              onClick={(e) => { e.stopPropagation(); remove(v); }}
              className="flex h-4 w-4 items-center justify-center rounded text-ink-soft hover:bg-[#e8e6e1] hover:text-ink">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" className="h-2.5 w-2.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          value={query}
          aria-label={ariaLabel}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (matches.length > 0) add(matches[0]);
              else if (showCustom) add(typed);
            } else if (e.key === ",") {
              if (typed) { e.preventDefault(); add(typed); }
            } else if (e.key === "Backspace" && query === "" && values.length > 0) {
              remove(values[values.length - 1]);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder={values.length === 0 ? placeholder : ""}
          className="h-6 min-w-[110px] flex-1 bg-transparent px-1 text-sm outline-none placeholder:font-normal placeholder:text-[#76746c]"
        />
      </div>
      {open && (
        <Panel>
          {matches.map((o) => (
            <button key={o} type="button" className="menu-item" onClick={() => add(o)}>{o}</button>
          ))}
          {showCustom && (
            <button type="button" className="menu-item" onClick={() => add(typed)}>
              Use “{typed}”
            </button>
          )}
          {matches.length === 0 && !showCustom && (
            <span className="block px-2.5 py-1.5 text-sm text-ink-soft">No matches found.</span>
          )}
        </Panel>
      )}
    </div>
  );
}

export function SingleTypeahead({ options, value, onChange, placeholder, ariaLabel, className }: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  useExclusiveOpen(open, setOpen);
  const rootRef = useRef<HTMLDivElement>(null);
  useOutsideClickDismiss(open, rootRef, () => setOpen(false));
  // AUD-249: select-on-focus alone does not survive a real mouse click —
  // the browser fires focus (select runs) and then mouseup places the
  // caret at the click point, clearing the selection, so typing appends
  // ("HR" + "X" = "HRX"). Keep the focus selection through the first
  // mouseup after focus; a later click places the caret normally.
  const justFocusedRef = useRef(false);
  const matches = useMemo(() => filtered(options, value, NO_EXCLUDE), [options, value]);
  const exactOnly = matches.length === 1 && matches[0] === value;
  const showPanel = open && value.trim() !== "" && matches.length > 0 && !exactOnly;

  return (
    <div className={`relative ${className ?? ""}`} ref={rootRef}>
      <input
        value={value}
        aria-label={ariaLabel}
        onChange={(e) => { onChange(e.target.value); setOpen(true); }}
        // AUD-237: select the current value on focus (standard combobox
        // behaviour — Clay's filter rows re-pick from the list). Without
        // this, typing appends to the filled value ("Accounting" +
        // "Account" = "AccountingAccount"), which matches no taxonomy
        // entry and leaves the typeahead with no options.
        // AUD-249: the selection must also survive the mouse click that
        // caused the focus — see justFocusedRef above. Iteration 2: the
        // focus/mouseup pair only covers focus GAINED by the click. When
        // the input is ALREADY focused (user just typed, then clicks the
        // input again) no focus event fires, so select on click too —
        // otherwise typing appends ("HR" + "X" = "HRX", probe4 DX2).
        // A click always re-selects the value (re-pick combobox); caret
        // placement mid-value is via keyboard after the click.
        onFocus={(e) => { e.target.select(); justFocusedRef.current = true; setOpen(true); }}
        onClick={(e) => { e.currentTarget.select(); }}
        onMouseUp={(e) => { if (justFocusedRef.current) { e.preventDefault(); justFocusedRef.current = false; } }}
        onBlur={() => { justFocusedRef.current = false; }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && showPanel && matches.length > 0) {
            e.preventDefault();
            onChange(matches[0]);
            setOpen(false);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        placeholder={placeholder}
        className={`w-full ${fieldCls}`}
      />
      {showPanel && (
        <Panel>
          {matches.map((o) => (
            <button key={o} type="button" className="menu-item"
              onClick={() => { onChange(o); setOpen(false); }}>
              {o}
            </button>
          ))}
        </Panel>
      )}
    </div>
  );
}
