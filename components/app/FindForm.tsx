"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { previewCount, fmtUniverse } from "@/lib/demo";
import { fmtCredits } from "@/lib/pricing";
import { useToasts } from "./Toasts";

const SENIORITY = ["Board member", "Owner", "Partner", "C-suite", "VP", "Director", "Head", "Manager"];
const LOCATION_TYPES = ["City", "Country", "Metro area", "Postal code", "Region", "State or province"];

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}
const inputCls = "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-accent/40";

function GatedChip({ label }: { label: string }) {
  return (
    <span className="flex items-center gap-2 rounded-full bg-cream-dark px-3.5 py-1.5 text-sm opacity-80" title="Upgrade required">
      {label} <span className="tag-upgrade">Upgrade</span> 🔒
    </span>
  );
}

export default function FindForm({ kind }: { kind: "companies" | "people" }) {
  const router = useRouter();
  const { push } = useToasts();
  const [f, setF] = useState<Record<string, string>>({});
  const [seniority, setSeniority] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  const universe = kind === "companies" ? 48_400_000 : 300_600_000;
  const filters = useMemo(() => ({ ...f, ...(kind === "people" ? { seniority } : {}) }), [f, seniority, kind]);
  const count = useMemo(() => previewCount(JSON.stringify(filters), universe), [filters, universe]);

  async function createTable() {
    setCreating(true);
    const res = await fetch("/api/find", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind,
        name: kind === "companies" ? "Find Companies" : "Find People",
        filters,
      }),
    });
    const j = await res.json().catch(() => ({}));
    setCreating(false);
    if (res.status === 402) { push("Hết credits", "Số dư không đủ để tạo bảng này."); return; }
    if (!res.ok) { push("Tạo bảng thất bại", j.error || ""); return; }
    push("Đã tạo bảng", `Trừ ${fmtCredits(j.charged)} credits (1 credit/dòng). Dữ liệu demo trong v1.`);
    router.push(`/app/tables/${j.tableId}`);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">{kind === "companies" ? "Find Companies" : "Find People"}</h1>
      <p className="mt-1 text-sm text-ink-soft">
        {kind === "companies"
          ? "Build a one-time list of companies that match your filters."
          : "Build a one-time list of people that match your filters."}
      </p>

      <div className="mt-5 space-y-4 rounded-[24px] bg-white p-6 ring-1 ring-line">
        {kind === "companies" ? (
          <>
            <Field label="Industry"><input value={f.industry ?? ""} onChange={set("industry")} placeholder="e.g. Construction, Engineering" className={inputCls} /></Field>
            <Field label="Country"><input value={f.country ?? ""} onChange={set("country")} placeholder="e.g. United Kingdom" className={inputCls} /></Field>
            <Field label="Company size">
              <select value={f.size ?? ""} onChange={set("size")} className={inputCls}>
                <option value="">Any size</option>
                {["1-10", "11-50", "51-200", "201-500", "501-1000", "1001-5000", "5001+"].map((s) => <option key={s} value={s}>{s} employees</option>)}
              </select>
            </Field>
            <Field label="Company type">
              <select value={f.type ?? ""} onChange={set("type")} className={inputCls}>
                <option value="">Any type</option>
                {["Private company", "Private limited company", "Public company", "Non-profit", "Partnership"].map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Annual revenue"><input value={f.revenue ?? ""} onChange={set("revenue")} placeholder="e.g. £1M – £10M" className={inputCls} /></Field>
              <Field label="Year founded"><input value={f.founded ?? ""} onChange={set("founded")} placeholder="e.g. after 2000" className={inputCls} /></Field>
            </div>
            <Field label="Location">
              <div className="flex gap-2">
                <select value={f.locationType ?? "City"} onChange={set("locationType")} className="w-44 rounded-xl border border-line bg-white px-3 py-2.5 text-sm outline-none">
                  {LOCATION_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
                <input value={f.location ?? ""} onChange={set("location")} placeholder="e.g. Manchester" className={inputCls} />
              </div>
            </Field>
            <div className="flex flex-wrap gap-2 pt-1">
              <GatedChip label="Department headcount ≥ 10" />
              <GatedChip label="Hiring for ≥ 5 roles" />
            </div>
          </>
        ) : (
          <>
            <Field label="Job title"><input value={f.title ?? ""} onChange={set("title")} placeholder="e.g. Hiring Manager, HR Director" className={inputCls} /></Field>
            <div>
              <span className="text-sm font-semibold">Seniority</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {SENIORITY.map((s) => (
                  <button key={s} type="button"
                    onClick={() => setSeniority(seniority.includes(s) ? seniority.filter((x) => x !== s) : [...seniority, s])}
                    className={`rounded-full px-3.5 py-1.5 text-sm ring-1 ring-line ${seniority.includes(s) ? "bg-ink font-medium text-white" : "bg-white"}`}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <Field label="Country"><input value={f.country ?? ""} onChange={set("country")} placeholder="e.g. United Kingdom" className={inputCls} /></Field>
            <Field label="Languages"><input value={f.languages ?? ""} onChange={set("languages")} placeholder="e.g. English" className={inputCls} /></Field>
            <div className="flex flex-wrap gap-2 pt-1">
              <GatedChip label="Company industry" />
            </div>
          </>
        )}
      </div>

      <div className="mt-4 flex items-center gap-4 rounded-[24px] bg-ink px-6 py-4 text-white">
        <div>
          <div className="text-lg font-bold">{fmtUniverse(count)} matches</div>
          <div className="text-xs text-white/70">of {fmtUniverse(universe)} {kind === "companies" ? "companies" : "people"} in the universe · preview count (demo data in v1)</div>
        </div>
        <button onClick={createTable} disabled={creating} className="ml-auto rounded-full bg-accent px-6 py-2.5 font-semibold text-white disabled:opacity-50">
          {creating ? "Creating…" : "Create table — 1 credit / row"}
        </button>
      </div>
    </div>
  );
}
