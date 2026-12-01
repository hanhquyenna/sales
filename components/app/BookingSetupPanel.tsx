"use client";
import { useState } from "react";
import {
  STANDARD_FIELDS,
  STANDARD_FIELDS_BY_KEY,
  type StandardFieldState,
} from "@/lib/standard-input-defs";
import { FieldEditor, stateFor, fmtDate } from "./settings/StandardFieldEditors";

// Booking setup (B1–B10) + the S1 status line — the Meetings part's
// own area, above the orders board. OWNER STRUCTURE CORRECTION
// (1 Dec 21:52): the app is 3 separate parts — (1) Find leads,
// leading to People and Companies; (2) Book meetings (Meetings);
// (3) Knowledge Hub — and Booking setup belongs to MEETINGS, not to
// the Knowledge Hub (the Hub holds knowledge only). Only the UI home
// moved: the fields are the registry's booking group and they save
// through the same standardized-field write (POST
// /api/settings/ai-context → the Slice 1 accessor →
// Workspace.aiBookingSetup) the booking gap-fill reads, so there is
// one store and no second copy. B1 (the booking link) leads, most
// prominent — it is the most-required field in the system. S2 is NOT
// duplicated here: it lives in Settings → Enrichments.
export default function BookingSetupPanel({ initialInputs, hubspotConnected }: {
  initialInputs: Record<string, StandardFieldState>;
  hubspotConnected: boolean;
}) {
  const [inputs, setInputs] = useState<Record<string, StandardFieldState>>(initialInputs);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveError, setSaveError] = useState<string | null>(null);

  // Saving is free, always — a field save never touches the credit
  // balance. The response carries the full refreshed field states.
  async function saveField(key: string, value: unknown) {
    setSaveState("saving");
    setSaveError(null);
    try {
      const res = await fetch("/api/settings/ai-context", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields: { [key]: value } }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Save failed");
      if (j.fields) setInputs(j.fields as Record<string, StandardFieldState>);
      setSaveState("saved");
    } catch (e) {
      setSaveState("error");
      setSaveError(e instanceof Error ? e.message : "Save failed");
    }
  }

  const b1 = STANDARD_FIELDS_BY_KEY.calendarLink;
  const rest = STANDARD_FIELDS.filter((d) => d.group === "booking" && d.key !== "calendarLink" && (d.key !== "crmDelivery" || hubspotConnected));
  const rawApprovals = inputs.launchApproval?.value;
  const approvals: Array<{ scope: string; at: string; orderId?: string }> = Array.isArray(rawApprovals)
    ? (rawApprovals as Array<{ scope?: unknown; at?: unknown }>).filter((a): a is { scope: string; at: string; orderId?: string } => typeof a?.scope === "string" && typeof a?.at === "string")
    : [];
  return (
    <section className="rounded-[24px] bg-white px-6 py-5 ring-1 ring-line">
      <h2 className="text-base font-semibold">Booking setup</h2>
      <p className="mt-1 text-sm text-[#73726c] dark:text-[#a3a29b]">What the booking team needs from you. Asked once — reused on every booking.</p>
      <div className="mt-4">
        <FieldEditor def={b1} state={stateFor(inputs, b1)} onSave={saveField} prominent />
        <p className="mt-1 text-xs text-[#73726c] dark:text-[#a3a29b]">Every booking partner needs this — add it once here, or later when you book your first meeting.</p>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {rest.map((def) => (
          <FieldEditor key={def.key} def={def} state={stateFor(inputs, def)} onSave={saveField} />
        ))}
      </div>
      {!hubspotConnected && (
        <p className="mt-3 text-xs text-[#73726c] dark:text-[#a3a29b]">“Send booked meetings to my CRM” appears once HubSpot is connected — <a href="/app/settings/connections" className="font-medium text-[#0a7a44] underline">connect HubSpot</a>.</p>
      )}
      {saveState !== "idle" && (
        <p className="mt-3 text-xs text-[#73726c] dark:text-[#a3a29b]" role="status">
          {saveState === "saving" ? "Saving…" : saveState === "saved" ? "Saved ✓ — free, always." : `Couldn't save: ${saveError ?? "try again."}`}
        </p>
      )}
      <div className="mt-4 border-t border-[#f0f0ed] pt-3 dark:border-[#2c2c2a]">
        <p className="text-sm">
          <span className="font-medium">Launch approval: </span>
          {approvals.length === 0 ? (
            <span className="text-[#73726c] dark:text-[#a3a29b]">No approvals yet — approval happens when you place a booking.</span>
          ) : (
            approvals.map((a) => (
              <span key={`${a.scope}-${a.at}`} className="mr-3 text-[#73726c] dark:text-[#a3a29b]">Approved for {a.scope} · {fmtDate(a.at)}</span>
            ))
          )}
        </p>
        <p className="mt-1.5 text-sm">
          <span className="font-medium">Verification strictness: </span>
          <span className="text-[#73726c] dark:text-[#a3a29b]">your saved rule for catch-all email addresses lives in </span>
          <a href="/app/settings/enrichments" className="font-medium text-[#0a7a44] underline">Settings → Enrichments</a>
          <span className="text-[#73726c] dark:text-[#a3a29b]">.</span>
        </p>
      </div>
    </section>
  );
}
