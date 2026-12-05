"use client";

import { useId, useState } from "react";
import { fieldValue, isEdited, normaliseSize, type RecordField } from "@/lib/record-fields";
import type { Stage } from "@/lib/follow-ups";
import type { RecordView } from "./RecordPanel";

function findStage(stages: readonly Stage[] | undefined, saved: string) {
  const savedName = saved.toLowerCase();
  return stages?.find(({ key }) => key === saved)
    ?? stages?.find(({ name }) => name.toLowerCase() === savedName);
}

export default function EditableField({ record, field, stages, onSaved }: {
  record: RecordView;
  field: RecordField;
  stages?: readonly Stage[];
  onSaved: (record: RecordView, key: string) => void;
}) {
  const id = useId();
  const raw = fieldValue(record.data, field.key);
  const saved = field.key === "size" ? normaliseSize(raw) : raw;
  const stage = findStage(stages, saved);
  const selectedValue = stage?.key ?? saved;
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  async function save(value: string) {
    if (saving || value === selectedValue) return;
    setSaving(true);
    setError(false);
    try {
      const response = await fetch(`/api/store/records/${encodeURIComponent(record.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: field.key, value }),
      });
      if (!response.ok) throw new Error("Save failed");
      const result: { record: RecordView } = await response.json();
      onSaved(result.record, field.key);
      setDraft(null);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  const options = stages
    ? stages.map(({ key, name }) => ({ value: key, label: name }))
    : field.options?.map((value) => ({ value, label: value }));
  const control = "h-7 w-full min-w-0 rounded-md border border-transparent bg-transparent px-1.5 hover:border-line focus:border-ink-soft";
  return (
    <div className="grid grid-cols-[116px_minmax(0,1fr)] items-center gap-x-2">
      <label htmlFor={id} className="flex flex-wrap items-center gap-x-1.5 font-semibold">
        {field.label}
        {isEdited(record.data, field.key) && (
          <span className="rounded border border-line px-1 text-[10px] font-medium">Edited</span>
        )}
      </label>
      {options ? (
        <div className="relative min-w-0">
          <select
            id={id}
            aria-label={field.label}
            className={`${control} cursor-pointer appearance-none pr-6 text-ink ${stage ? "pl-5" : ""}`}
            value={selectedValue}
            disabled={saving}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(event) => void save(event.target.value)}
          >
            <option value="">Not found</option>
            {selectedValue && !options.some((option) => option.value === selectedValue) && <option value={selectedValue} disabled={Boolean(stages)}>{selectedValue}</option>}
            {options.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
          {stage && <span aria-hidden="true" className="pointer-events-none absolute left-2 top-1/2 size-2 -translate-y-1/2 rounded-full" style={{ backgroundColor: stage.color }} />}
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" className="pointer-events-none absolute right-1.5 top-1/2 size-3.5 -translate-y-1/2">
            <path d="m4 6 4 4 4-4" strokeWidth="1.5" />
          </svg>
        </div>
      ) : (
        <input
          id={id}
          aria-label={field.label}
          className={control}
          placeholder="Not found"
          value={draft ?? saved}
          readOnly={saving}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => {
            setDraft(event.target.value);
            setError(false);
          }}
          onBlur={() => {
            if (draft !== null) void save(draft.trim());
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
      )}
      {error && <span id={`${id}-error`} role="alert" className="col-start-2 text-xs text-[#b3261e]">Could not save</span>}
    </div>
  );
}
