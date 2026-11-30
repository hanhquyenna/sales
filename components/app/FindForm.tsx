"use client";
import Link from "next/link";
import Badge from "@/components/ui/Badge";
import { fieldCls } from "@/components/ui/fields";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { previewCount, fmtUniverse, filterPreviewRows } from "@/lib/demo";
import { ACTIONS, fmtCredits } from "@/lib/pricing";
import { useToasts } from "./Toasts";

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
    const input = el.querySelector("input, select, button") as HTMLElement | null;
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
  useEffect(() => {
    try {
      const t = new URLSearchParams(window.location.search).get("title");
      if (t) setF((prev) => ({ ...prev, title: t }));
    } catch { /* ignore */ }
  }, []);
  const [seniority, setSeniority] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [criteriaOpen, setCriteriaOpen] = useState(true);
  const [criteriaBodyOpen, setCriteriaBodyOpen] = useState(true);
  const [suggestedHidden, setSuggestedHidden] = useState(false);
  const [queryOpen, setQueryOpen] = useState(false);
  const [criteriaQuery, setCriteriaQuery] = useState("");
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  const title = TITLES[variant][kind];
  const universe = kind === "companies" ? 48_400_000 : 300_600_000;
  const filters = useMemo(
    () => ({ ...f, ...(kind === "people" ? { seniority } : {}), ...(variant !== "standard" ? { variant } : {}) }),
    [f, seniority, kind, variant],
  );
  const seed = useMemo(() => JSON.stringify(filters), [filters]);
  // One counting model: every count surface below reads `count` (matches)
  // and `universe` from these two values only. No filters in effect means
  // matches == universe, so the header and the matches line always agree.
  const hasFilters = useMemo(
    () =>
      Object.entries(f).some(([, v]) => typeof v === "string" && v.trim() !== "") ||
      (kind === "people" && seniority.length > 0),
    [f, seniority, kind],
  );
  const count = useMemo(() => previewCount(seed, universe, hasFilters), [seed, universe, hasFilters]);
  // Preview rows are the sample dataset filtered by the selected criteria -
  // the visible subset changes as filters change (and can be empty).
  const previewRows = useMemo(
    () => filterPreviewRows(kind, filters),
    [kind, filters],
  );
  // The </> view: the real query for this tab - the search kind plus every
  // criterion currently in effect (blank fields are not part of the query).
  const query = useMemo(() => {
    const q: Record<string, unknown> = { find: kind };
    if (variant !== "standard") q.variant = variant;
    for (const [k, v] of Object.entries(f)) {
      if (typeof v === "string" && v.trim() !== "") q[k] = v;
    }
    if (kind === "people" && seniority.length > 0) q.seniority = seniority;
    return q;
  }, [f, seniority, kind, variant]);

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
    push("Table created", `Charged ${fmtCredits(j.charged)} credits (${fmtCredits(kind === "people" ? ACTIONS.find_people.credits : ACTIONS.find_company.credits)} credit/row).`);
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

      {/* Sub-bar - [Filters ▾] [</>] + preview count */}
      <div className="mt-3 flex items-center gap-2 text-sm">
        <button onClick={() => setCriteriaOpen((v) => !v)} className="flex h-8 items-center rounded-md border border-line bg-white px-2.5 font-medium hover:bg-[#f9f8f6]">
          Filters {criteriaOpen ? "▴" : "▾"}
        </button>
        <button onClick={() => setQueryOpen((v) => !v)} title="Show the current search as a query"
          className={`flex h-8 items-center rounded-md border border-line px-2.5 font-mono text-xs ${queryOpen ? "bg-ink text-white" : "bg-white hover:bg-[#f9f8f6]"}`}>
          {"</>"}
        </button>
        {/* AUD-138: Clay's Find People has a Clear search control once
            filters are applied; ours had none — filters could only be
            removed field by field. */}
        {hasFilters && (
          <button type="button" onClick={() => { setF({}); setSeniority([]); }} className="flex h-8 items-center gap-1 rounded-md border border-line bg-white px-2.5 font-medium hover:bg-[#f9f8f6]">
            <span aria-hidden>✕</span> Clear search
          </button>
        )}
        <span className="text-ink-soft">
          Preview · {previewRows.length} of {fmtUniverse(count)} (~{fmtUniverse(count)} found)
        </span>
        <span className="ml-auto hidden text-xs text-ink-soft md:block">{fmtUniverse(count)} matches with the current filters</span>
      </div>

      {queryOpen && (
        <pre className="mt-3 overflow-x-auto rounded-lg bg-ink p-4 text-xs leading-relaxed text-white">{JSON.stringify(query, null, 2)}</pre>
      )}

      <div className="mt-3 flex items-stretch">
        {/* Criteria panel - left: white region split from the preview by a
            single hairline, Clay setup-panel layout. */}
        {criteriaOpen && (
          <div className="w-[356px] shrink-0 border-r border-line pr-4">
            <button type="button" onClick={() => setCriteriaBodyOpen((v) => !v)} aria-expanded={criteriaBodyOpen}
              className="flex items-center gap-1.5 text-left">
              <Chevron open={criteriaBodyOpen} />
              <span className="text-sm font-semibold">Criteria</span>
            </button>
            {criteriaBodyOpen && (
              <>
            <div className="relative mt-2">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-soft" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
              <input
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

            <div className="mt-4 space-y-3">
              {kind === "companies" && variant === "standard" && (
                <>
                  {showField("Industry") && <Field id="industry" label="Industry"><input value={f.industry ?? ""} onChange={set("industry")} placeholder="e.g. Construction, Engineering" className={inputCls} /></Field>}
                  {showField("Country") && <Field id="country" label="Country"><input value={f.country ?? ""} onChange={set("country")} placeholder="e.g. United Kingdom" className={inputCls} /></Field>}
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
                  {showField("Annual revenue") && <Field id="revenue" label="Annual revenue"><input value={f.revenue ?? ""} onChange={set("revenue")} placeholder="e.g. £1M – £10M" className={inputCls} /></Field>}
                  {showField("Year founded") && <Field id="founded" label="Year founded"><input value={f.founded ?? ""} onChange={set("founded")} placeholder="e.g. after 2000" className={inputCls} /></Field>}
                  {showField("Location") && (
                    <Field id="location" label="Location">
                      <div className="flex gap-1.5">
                        <select value={f.locationType ?? "City"} onChange={set("locationType")} className={`w-32 shrink-0 ${fieldCls}`}>
                          {LOCATION_TYPES.map((t) => <option key={t}>{t}</option>)}
                        </select>
                        <input value={f.location ?? ""} onChange={set("location")} placeholder="e.g. Manchester" className={inputCls} />
                      </div>
                    </Field>
                  )}
                </>
              )}

              {kind === "companies" && variant === "jobs" && (
                <>
                  {showField("Job title") && <Field id="title" label="Job title contains"><input value={f.title ?? ""} onChange={set("title")} placeholder="e.g. Hiring Manager" className={inputCls} /></Field>}
                  {showField("Company") && <Field id="company" label="Company"><input value={f.company ?? ""} onChange={set("company")} placeholder="Company name" className={inputCls} /></Field>}
                  {showField("Location") && <Field id="location" label="Location"><input value={f.location ?? ""} onChange={set("location")} placeholder="e.g. Manchester" className={inputCls} /></Field>}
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
                  {showField("Country") && <Field id="country" label="Country"><input value={f.country ?? ""} onChange={set("country")} placeholder="e.g. Netherlands" className={inputCls} /></Field>}
                </>
              )}

              {kind === "companies" && variant === "lookalikes" && (
                <>
                  {showField("Seed company") && <Field id="seedCompany" label="Seed company"><input value={f.seedCompany ?? ""} onChange={set("seedCompany")} placeholder="A company you already sell to" className={inputCls} /></Field>}
                  {showField("Seed domain") && <Field id="seedDomain" label="Seed domain"><input value={f.seedDomain ?? ""} onChange={set("seedDomain")} placeholder="e.g. acme.co.uk" className={inputCls} /></Field>}
                  {showField("Industry") && <Field id="industry" label="Industry"><input value={f.industry ?? ""} onChange={set("industry")} placeholder="e.g. Engineering" className={inputCls} /></Field>}
                  {showField("Country") && <Field id="country" label="Country"><input value={f.country ?? ""} onChange={set("country")} placeholder="e.g. United Kingdom" className={inputCls} /></Field>}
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
                  {showField("Job title") && <Field id="title" label="Job title"><input value={f.title ?? ""} onChange={set("title")} placeholder="e.g. Hiring Manager, HR Director" className={inputCls} /></Field>}
                  {showField("Seniority") && (
                    <div id="f-seniority" className="scroll-mt-4">
                      <span className="text-sm font-medium">Seniority</span>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {SENIORITY.map((s) => (
                          <button key={s} type="button"
                            onClick={() => setSeniority(seniority.includes(s) ? seniority.filter((x) => x !== s) : [...seniority, s])}
                            className={`rounded-md border px-2.5 py-1 text-xs font-medium ${seniority.includes(s) ? "border-ink bg-ink text-white" : "border-line bg-white hover:bg-[#f9f8f6]"}`}>
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {showField("Country") && <Field id="country" label="Country"><input value={f.country ?? ""} onChange={set("country")} placeholder="e.g. United Kingdom" className={inputCls} /></Field>}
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
            )}
          </div>
        )}

        {/* Preview grid - right: no floating box; hairline rows on the white
            canvas, Clay preview-table chrome. */}
        <div className="min-w-0 flex-1 pl-4">
          <div className="overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                {kind === "companies" ? (
                  <tr className="border-b border-line text-left text-xs font-medium text-ink-soft">
                    <th className="w-10 px-3 py-2 font-medium">#</th>
                    <th className="px-3 py-2 font-medium"><ThIcon type="text" />Name</th>
                    <th className="px-3 py-2 font-medium"><ThIcon type="text" />Description</th>
                    <th className="px-3 py-2 font-medium"><ThIcon type="text" />Primary industry</th>
                    <th className="px-3 py-2 font-medium"><ThIcon type="text" />Size</th>
                    <th className="px-3 py-2 font-medium"><ThIcon type="text" />Type</th>
                  </tr>
                ) : (
                  <tr className="border-b border-line text-left text-xs font-medium text-ink-soft">
                    <th className="w-10 px-3 py-2 font-medium">#</th>
                    <th className="px-3 py-2 font-medium"><ThIcon type="text" />Name</th>
                    <th className="px-3 py-2 font-medium"><ThIcon type="text" />Experiences</th>
                    <th className="px-3 py-2 font-medium"><ThIcon type="text" />Location</th>
                    <th className="px-3 py-2 font-medium"><ThIcon type="link" />LinkedIn URL</th>
                  </tr>
                )}
              </thead>
              <tbody>
                {previewRows.length === 0 && (
                  <tr>
                    <td colSpan={kind === "companies" ? 6 : 5} className="px-4 py-12 text-center text-ink-soft">
                      No sample rows match these filters - try removing a filter to see more.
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
              <div className="text-xs text-ink-soft">of {fmtUniverse(universe)} {kind === "companies" ? "companies" : "people"} in the universe · creating a table returns 12 rows</div>
            </div>
            <button onClick={createTable} disabled={creating} className="ml-auto flex h-8 items-center rounded-md bg-accent px-4 text-sm font-medium text-white hover:bg-accent-dark disabled:opacity-50">
              {creating ? "Creating…" : `Create table - ${fmtCredits(kind === "people" ? ACTIONS.find_people.credits : ACTIONS.find_company.credits)} credit / row`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
