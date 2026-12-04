"use client";
import { useEffect, useState } from "react";
import {
  validateStandardFieldValue,
  isStandardFieldEmpty,
  type StandardFieldDef,
  type StandardFieldState,
} from "@/lib/standard-input-defs";

// ---- Standardized-field editors (hub-input Slice 2) ----
// The one field editor for the registry's fields, shared by every
// surface that edits them: the Knowledge Hub (targeting + offer
// editors in AiContextForm) and the Meetings page (Booking setup).
// The editors live at module level on purpose: defined inside a form
// component they get a new identity on every render, React remounts
// them on each keystroke, and the input loses focus after one
// character. One editor per registry field; the type decides the
// control. Values save on blur (toggles save at once); a machine
// value shows as unconfirmed until the user confirms it by saving
// (brief §3.2). Deal size + proof points are never AI-filled — they
// start empty and only the user types them.

export function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function stateFor(inputs: Record<string, StandardFieldState>, def: StandardFieldDef): StandardFieldState {
  const s = inputs[def.key];
  if (s) return s;
  return {
    value: def.defaultValue !== undefined ? def.defaultValue : def.type === "list" ? [] : def.type === "bool" ? false : def.type === "number" || def.type === "minutes" ? null : "",
    source: null,
    updatedAt: null,
    confirmedAt: null,
  };
}

export function fieldProvenance(def: StandardFieldDef, state: StandardFieldState): string {
  if (isStandardFieldEmpty(def, state.value)) return "Not set yet";
  // A booking save-back says where the value came from (brief §3.2:
  // H3 step 6 renders "Added when booking · <date>") — placement both
  // saves and confirms in one act, so the origin line wins over the
  // confirmation line for booking-sourced fields.
  if (state.source === "booking") return `Added when booking · ${fmtDate(state.updatedAt ?? "")}`;
  if (state.confirmedAt) return `Last confirmed ${fmtDate(state.confirmedAt)}`;
  if (state.source === "default") return "Default — change it any time";
  if (state.updatedAt) return `Added ${fmtDate(state.updatedAt)} · not confirmed yet`;
  return "Added · not confirmed yet";
}

function toDraft(def: StandardFieldDef, value: unknown): string | boolean {
  if (def.type === "bool") return value === true;
  if (def.type === "list") return Array.isArray(value) ? value.filter((v) => typeof v === "string").join(", ") : "";
  if (def.type === "number" || def.type === "minutes") return value === null || value === undefined || value === "" ? "" : String(value);
  return typeof value === "string" ? value : "";
}

const LONG_FIELDS = new Set(["whatYouSell", "problemSolved", "positioning", "proofPoints", "toneRules", "disqualifiers"]);

export function FieldEditor({ def, state, onSave, prominent, plain }: {
  def: StandardFieldDef;
  state: StandardFieldState;
  onSave: (key: string, value: unknown) => void;
  prominent?: boolean;
  // Knowledge Hub: no status line under each field — only a short
  // "check it" note on values BeeBlast filled in and nobody confirmed.
  plain?: boolean;
}) {
  const filledForYou = !isStandardFieldEmpty(def, state.value) && !state.confirmedAt
    && state.source !== null && state.source !== "user" && state.source !== "default";
  const [draft, setDraft] = useState<string | boolean>(() => toDraft(def, state.value));
  const [focused, setFocused] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  // Sync when the SAVED value changes (after a save lands) — never
  // while the user is typing in this field.
  useEffect(() => {
    if (!focused) setDraft(toDraft(def, state.value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(state.value)]);

  function commit(next: string | boolean) {
    let value: unknown = next;
    if (def.type === "list" && typeof next === "string") value = next.split(",").map((v) => v.trim()).filter(Boolean);
    if ((def.type === "number" || def.type === "minutes") && typeof next === "string") value = next === "" ? null : Number(next);
    const problem = validateStandardFieldValue(def, value);
    if (problem) { setHint(problem); return; }
    setHint(null);
    onSave(def.key, value);
  }

  if (def.type === "bool") {
    return (
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox" checked={draft === true}
          onChange={(e) => { setDraft(e.target.checked); commit(e.target.checked); }}
          className="mt-0.5"
        />
        <span>
          <span className="font-medium">{def.label}</span>
          {!plain && <span className="block text-xs text-[#a3a29b]">{fieldProvenance(def, state)}</span>}
        </span>
      </label>
    );
  }

  const chips = def.type === "list" && typeof draft === "string"
    ? draft.split(",").map((v) => v.trim()).filter(Boolean)
    : [];
  return (
    <label className="block">
      <span className="text-sm font-medium">{def.label}</span>
      {LONG_FIELDS.has(def.key) ? (
        <textarea
          value={typeof draft === "string" ? draft : ""} rows={3}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => { setFocused(false); commit(draft); }}
          placeholder={def.aiPrefill === "never" ? "Only you know this one" : ""}
          className="mt-1.5 w-full rounded-lg border border-[#d9d9d6] bg-white px-3 py-2 text-sm outline-none placeholder:text-[#a3a29b] focus:border-[#0a7a44] focus:ring-2 focus:ring-[#0a7a44]/20 dark:border-[#3a3a38] dark:bg-[#1a1a19]"
        />
      ) : (
        <input
          value={typeof draft === "string" ? draft : ""}
          type={def.type === "url" ? "url" : def.type === "number" || def.type === "minutes" ? "number" : "text"}
          min={def.type === "number" || def.type === "minutes" ? 0 : undefined}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => { setFocused(false); commit(draft); }}
          placeholder={def.type === "url" ? "https://…" : def.key === "meetingLength" ? "30" : undefined}
          className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none placeholder:text-[#a3a29b] focus:border-[#0a7a44] focus:ring-2 focus:ring-[#0a7a44]/20 dark:border-[#3a3a38] dark:bg-[#1a1a19] ${prominent ? "border-[#0a7a44] py-2.5 font-medium" : "border-[#d9d9d6]"}`}
        />
      )}
      {chips.length > 0 && (
        <span className="mt-1.5 flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <span key={c} className="rounded-full border border-[#0a7a44] bg-[#eef4ea] px-2.5 py-0.5 text-xs font-medium text-[#0a7a44] dark:bg-[#1d2b1d]">{c}</span>
          ))}
        </span>
      )}
      {!plain && (
        <span className="mt-1 block text-xs text-[#a3a29b]">
          {fieldProvenance(def, state)}
        </span>
      )}
      {plain && filledForYou && (
        <span className="mt-1 block text-xs font-medium text-[#8a5a00] dark:text-[#e8c96a]">Filled in for you. Check it.</span>
      )}
      {hint && <span className="mt-1 block text-xs text-red-600">{hint}</span>}
    </label>
  );
}

export function parseStandardInputs(raw: string): Record<string, StandardFieldState> {
  try {
    const v = JSON.parse(raw);
    return v && typeof v === "object" ? (v as Record<string, StandardFieldState>) : {};
  } catch { return {}; }
}
