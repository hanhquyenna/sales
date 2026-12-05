import { useId, useRef, useState, type ReactNode } from "react";
import { AppButton } from "@/components/ui/buttons";
import { fieldCls } from "@/components/ui/fields";
import { summaryFor, visibleOptions } from "./filter-rows";

type OptionPicker = {
  options: string[];
  selected: string[];
  excluded?: string[];
  onToggle: (value: string) => void;
  onAdd?: (value: string) => void;
  match?: ReactNode;
  controls?: ReactNode;
};

export function FilterChevron() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3 w-3 shrink-0" fill="none"
      stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}

export function FilterTextInput({ label, value, placeholder, onCommit }: {
  label: string;
  value: string;
  placeholder: string;
  onCommit: (value: string) => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <input autoFocus aria-label={label} value={editing ?? value} placeholder={placeholder}
      className={`${fieldCls} w-full`} onChange={(event) => setEditing(event.target.value)}
      onBlur={() => {
        if (editing !== null && editing !== value) onCommit(editing);
        setEditing(null);
      }} />
  );
}

function Options({ label, picker }: { label: string; picker: OptionPicker }) {
  const [query, setQuery] = useState("");
  const chosen = [...picker.selected, ...(picker.excluded ?? [])];
  const { shown, total } = visibleOptions(picker.options, chosen, query);
  const typed = query.trim();
  const add = picker.onAdd && typed && ![...picker.options, ...chosen].some(
    (option) => option.toLowerCase() === typed.toLowerCase(),
  ) ? () => { picker.onAdd?.(typed); setQuery(""); } : undefined;

  return (
    <>
      <input autoFocus aria-label={`Search ${label.toLowerCase()}`} value={query} placeholder={picker.onAdd ? "Search or type a title" : "Search"}
        onChange={(event) => setQuery(event.target.value)} className={`${fieldCls} mx-3 my-2 w-[calc(100%-24px)]`}
        onKeyDown={(event) => { if (event.key === "Enter" && add) { event.preventDefault(); add(); } }} />
      {picker.controls && <div className="px-3 pb-2">{picker.controls}</div>}
      <div className="max-h-[min(260px,35vh)] overflow-y-auto px-1.5 pb-1.5">
        {add && (
          <button type="button" onClick={add} className="block min-h-[30px] w-full rounded-md px-2 text-left text-[13px] hover:bg-cream dark:hover:bg-[#333331]">
            + Add “{typed}”
          </button>
        )}
        {shown.map((option) => picker.excluded ? (
          <button key={option} type="button" aria-pressed={picker.excluded.includes(option)} onClick={() => picker.onToggle(option)}
            className="block min-h-[30px] w-full rounded-md px-2 text-left text-[13px] hover:bg-cream dark:hover:bg-[#333331]">
            {picker.excluded.includes(option) ? `Not: ${option}` : option}
          </button>
        ) : (
          <label key={option} className="flex min-h-[30px] cursor-pointer items-center gap-2 rounded-md px-2 text-[13px] hover:bg-cream dark:hover:bg-[#333331]">
            <input type="checkbox" checked={picker.selected.includes(option)} onChange={() => picker.onToggle(option)}
              className="h-3.5 w-3.5 shrink-0 accent-accent" />
            <span>{option}</span>
          </label>
        ))}
        {total > shown.length && <div className="px-2 py-1 text-xs">Showing {shown.length} of {total}. Type to narrow.</div>}
        {!total && !add && <div className="px-2 py-1 text-xs">No options match.</div>}
      </div>
    </>
  );
}

export default function FilterRow({ id, label, values, active, open, onToggle, onClose, onCloseNested, onClear, onRemove, picker, children }: {
  id: string;
  label: string;
  values: string[] | string;
  active: boolean;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onCloseNested?: () => void;
  onClear: () => void;
  onRemove?: () => void;
  picker?: OptionPicker;
  children?: ReactNode;
}) {
  const dialogId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => { onClose(); trigger.current?.focus(); };

  return (
    <div id={`f-${id}`} className="relative scroll-mt-4" data-popover="find-filter-row"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        if (onCloseNested) {
          event.stopPropagation();
          onCloseNested();
        } else {
          close();
        }
      }}>
      <button ref={trigger} type="button" aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? dialogId : undefined}
        onClick={onToggle}
        className={`mb-0.5 flex min-h-[46px] w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-cream dark:hover:bg-[#333331] ${open || active ? "bg-cream dark:bg-[#333331]" : ""}`}>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold">{label}</span>
          <span className="block truncate text-xs">{summaryFor(values)}</span>
        </span>
        <FilterChevron />
      </button>
      {open && (
        <div id={dialogId} role="dialog" aria-label={label}
          className="absolute left-0 top-full z-50 flex max-h-[min(540px,75vh)] w-[300px] max-w-full flex-col rounded-[10px] border border-line bg-white shadow-[0_12px_28px_rgba(0,0,0,0.12)] md:left-[calc(100%+8px)] md:top-0 dark:bg-[#222221]">
          <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2.5 text-[13px] font-semibold">
            <span>{label}</span>
            {picker?.match}
          </div>
          <div className="min-h-0 overflow-y-auto">
            {picker && <Options label={label} picker={picker} />}
            {children && <div className="px-3 py-2">{children}</div>}
          </div>
          <div className="flex shrink-0 gap-1.5 border-t border-line px-3 py-2">
            <AppButton onClick={onClear}>Clear</AppButton>
            {onRemove && <AppButton onClick={onRemove}>Remove filter</AppButton>}
            <AppButton primary className="ml-auto" onClick={close}>Done</AppButton>
          </div>
        </div>
      )}
    </div>
  );
}
