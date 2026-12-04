"use client";
import { useMemo, useState, type SelectHTMLAttributes } from "react";
import { useRouter } from "next/navigation";
import { AppButton } from "@/components/ui/buttons";
import { fieldCls } from "@/components/ui/fields";
import { useToasts } from "../Toasts";
import {
  ICP_FIELDS,
  ICP_OP_LABEL,
  BAND_COLOR,
  scoreSubject,
  rulesFromDescription,
  type IcpConfig,
  type IcpField,
  type IcpRule,
  type IcpSubject,
} from "@/lib/icp";

// Knowledge Hub > ICP (S20): HubSpot-style points rules, bands, and a
// live "Test a person" score computed client side as rules change.

export interface TestSubject {
  id: string;
  tableId: string;
  name: string;
  subject: IcpSubject;
}

let seq = 0;
const newId = () => `r${Date.now().toString(36)}${(seq++).toString(36)}`;

function Chevron() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" width="12" height="12"
      className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink dark:text-[#d6d5cf]">
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Select({ className = "", children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={`relative ${className}`}>
      <select {...props} className={`${fieldCls} w-full appearance-none pr-7`}>{children}</select>
      <Chevron />
    </div>
  );
}

function Dot({ band }: { band: keyof typeof BAND_COLOR }) {
  return <span aria-hidden="true" className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: BAND_COLOR[band] }} />;
}

const toNum = (s: string, fallback = 0) => {
  const n = Number(s);
  return Number.isFinite(n) ? n : fallback;
};

export default function IcpEditor({ initial, people }: { initial: IcpConfig; people: TestSubject[] }) {
  const router = useRouter();
  const { push } = useToasts();
  const [cfg, setCfg] = useState<IcpConfig>(initial);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [testId, setTestId] = useState<string>(people[0]?.id ?? "");

  const set = (patch: Partial<IcpConfig>) => setCfg((c) => ({ ...c, ...patch }));
  const setRule = (id: string, patch: Partial<IcpRule>) =>
    setCfg((c) => ({ ...c, rules: c.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));

  function changeField(r: IcpRule, field: IcpField) {
    const ops = ICP_FIELDS.find((f) => f.key === field)?.ops ?? ["contains_any"];
    const op = ops.includes(r.op) ? r.op : ops[0];
    const between = op === "is_between";
    const values = between !== (r.op === "is_between") ? (between ? ["", ""] : []) : r.values;
    setDrafts((d) => { const n = { ...d }; delete n[r.id]; return n; });
    setRule(r.id, { field, op, values });
  }

  function addRule() {
    setCfg((c) => ({
      ...c,
      rules: [...c.rules, { id: newId(), field: "job_title", op: "contains_any", values: [], action: "add", points: 10 }],
    }));
  }

  function makeRules() {
    const rules = rulesFromDescription(cfg.describe);
    if (!rules.length) { push("No rules found", ""); return; }
    setDrafts({});
    set({ rules });
  }

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/settings/icp", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cfg),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) {
        if (j.config) setCfg(j.config);
        setDrafts({});
        push("Saved", "");
        router.refresh();
      } else push("Could not save", j.error || "");
    } finally {
      setSaving(false);
    }
  }

  // Companies mode tests one company (deduped by company name).
  const options = useMemo(() => {
    if (cfg.target === "people") return people.map((p) => ({ id: p.id, label: p.name, subject: p.subject }));
    const seen = new Set<string>();
    const out: { id: string; label: string; subject: IcpSubject }[] = [];
    for (const p of people) {
      const name = (p.subject.company ?? "").trim();
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      const { jobTitle: _t, seniority: _s, ...company } = p.subject;
      out.push({ id: p.id, label: name, subject: company });
    }
    return out.sort((a, b) => a.label.localeCompare(b.label));
  }, [people, cfg.target]);

  const picked = options.find((o) => o.id === testId) ?? options[0];
  const result = picked ? scoreSubject(cfg, picked.subject) : null;

  const limit = cfg.limit || 100;
  const highTo = limit;
  const mediumTo = Math.max(cfg.bands.medium, cfg.bands.high - 1);
  const lowTo = Math.max(0, cfg.bands.medium - 1);

  const th = "px-3 pb-2 text-left text-[13px] font-medium text-ink dark:text-[#d6d5cf]";
  const td = "px-3 py-1.5 align-middle";

  return (
    <div className="mx-auto max-w-[1080px] pt-6">
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-tight">Fit score</h1>
        <AppButton primary onClick={save} disabled={saving}>Save</AppButton>
      </div>

      <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div className="min-w-0">
          <div className="inline-flex overflow-hidden rounded-md border border-line dark:border-[#3a3a38]" role="tablist">
            {(["people", "companies"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={cfg.target === t}
                onClick={() => set({ target: t })}
                className={`px-3 py-1.5 text-sm font-medium ${
                  cfg.target === t
                    ? "bg-[#16150f] text-white dark:bg-[#f2f1ec] dark:text-[#16150f]"
                    : "bg-white text-ink hover:bg-[#f4f4f2] dark:bg-[#1a1a19] dark:text-[#f2f1ec] dark:hover:bg-[#232322]"
                }`}
              >
                {t === "people" ? "People" : "Companies"}
              </button>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <label htmlFor="icp-describe" className="text-sm font-semibold">Describe who fits best</label>
            <button
              type="button"
              onClick={makeRules}
              className="rounded-md border border-line bg-white px-2.5 py-1 text-xs font-medium text-ink hover:bg-[#f4f4f2] dark:border-[#3a3a38] dark:bg-[#1a1a19] dark:text-[#f2f1ec] dark:hover:bg-[#232322]"
            >
              ✦ Make rules
            </button>
          </div>
          <textarea
            id="icp-describe"
            rows={2}
            value={cfg.describe}
            onChange={(e) => set({ describe: e.target.value })}
            className={`${fieldCls} mt-2 w-full resize-y`}
          />

          <h2 className="mt-6 text-sm font-semibold">Rules</h2>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse">
              <thead>
                <tr className="border-b border-line dark:border-[#2c2c2a]">
                  <th className={th}>Field</th>
                  <th className={th}>Condition</th>
                  <th className={th}>Value</th>
                  <th className={th}>Add or subtract</th>
                  <th className={th}>Points</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {cfg.rules.map((r) => {
                  const ops = ICP_FIELDS.find((f) => f.key === r.field)?.ops ?? [r.op];
                  return (
                    <tr key={r.id} className="border-b border-[#f2f1ee] dark:border-[#232322]">
                      <td className={`${td} w-[130px]`}>
                        <Select aria-label="Field" value={r.field} onChange={(e) => changeField(r, e.target.value as IcpField)}>
                          {ICP_FIELDS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
                        </Select>
                      </td>
                      <td className={`${td} w-[150px]`}>
                        <Select aria-label="Operator" value={r.op}
                          onChange={(e) => setRule(r.id, { op: e.target.value as IcpRule["op"] })}>
                          {ops.map((o) => <option key={o} value={o}>{ICP_OP_LABEL[o]}</option>)}
                        </Select>
                      </td>
                      <td className={td}>
                        {r.op === "is_between" ? (
                          <div className="flex items-center gap-1.5">
                            <input aria-label="From" inputMode="numeric" placeholder="50" value={r.values[0] ?? ""}
                              onChange={(e) => setRule(r.id, { values: [e.target.value.replace(/[^\d.]/g, ""), r.values[1] ?? ""] })}
                              className={`${fieldCls} w-full min-w-0`} />
                            <span className="text-sm">and</span>
                            <input aria-label="To" inputMode="numeric" placeholder="500" value={r.values[1] ?? ""}
                              onChange={(e) => setRule(r.id, { values: [r.values[0] ?? "", e.target.value.replace(/[^\d.]/g, "")] })}
                              className={`${fieldCls} w-full min-w-0`} />
                          </div>
                        ) : (
                          <input
                            aria-label="Value"
                            value={drafts[r.id] ?? r.values.join(", ")}
                            onChange={(e) => {
                              const text = e.target.value;
                              setDrafts((d) => ({ ...d, [r.id]: text }));
                              setRule(r.id, { values: text.split(",").map((v) => v.trim()).filter(Boolean) });
                            }}
                            onBlur={() => setDrafts((d) => { const n = { ...d }; delete n[r.id]; return n; })}
                            className={`${fieldCls} w-full min-w-[160px]`}
                          />
                        )}
                      </td>
                      <td className={`${td} w-[120px]`}>
                        <Select aria-label="Add or subtract" value={r.action}
                          onChange={(e) => setRule(r.id, { action: e.target.value === "subtract" ? "subtract" : "add" })}>
                          <option value="add">Add</option>
                          <option value="subtract">Subtract</option>
                        </Select>
                      </td>
                      <td className={`${td} w-[80px]`}>
                        <input aria-label="Points" inputMode="numeric" value={String(r.points)}
                          onChange={(e) => setRule(r.id, { points: Math.abs(toNum(e.target.value.replace(/[^\d]/g, ""))) })}
                          className={`${fieldCls} w-full`} />
                      </td>
                      <td className={`${td} w-8 text-center`}>
                        <button type="button" aria-label="Delete rule"
                          onClick={() => setCfg((c) => ({ ...c, rules: c.rules.filter((x) => x.id !== r.id) }))}
                          className="rounded p-1 text-ink hover:bg-[#f4f4f2] dark:text-[#d6d5cf] dark:hover:bg-[#232322]">
                          ✕
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <AppButton className="mt-3" onClick={addRule}>+ Add rule</AppButton>
        </div>

        <aside className="space-y-6">
          <div>
            <h2 className="text-sm font-semibold">Top score</h2>
            <div className="mt-2 flex items-center gap-2 text-sm">
              <span>0 to</span>
              <input aria-label="Top score" inputMode="numeric" value={String(cfg.limit)}
                onChange={(e) => set({ limit: toNum(e.target.value.replace(/[^\d]/g, ""), 0) })}
                className={`${fieldCls} w-20`} />
              <span>points</span>
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold">Fit levels</h2>
            <div className="mt-2 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2"><Dot band="High" />High</span>
                <span className="flex items-center gap-1.5">
                  <input aria-label="High from" inputMode="numeric" value={String(cfg.bands.high)}
                    onChange={(e) => set({ bands: { ...cfg.bands, high: toNum(e.target.value.replace(/[^\d]/g, "")) } })}
                    className={`${fieldCls} w-14`} />
                  <span className="w-12">to {highTo}</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2"><Dot band="Medium" />Medium</span>
                <span className="flex items-center gap-1.5">
                  <input aria-label="Medium from" inputMode="numeric" value={String(cfg.bands.medium)}
                    onChange={(e) => set({ bands: { ...cfg.bands, medium: toNum(e.target.value.replace(/[^\d]/g, "")) } })}
                    className={`${fieldCls} w-14`} />
                  <span className="w-12">to {mediumTo}</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2"><Dot band="Low" />Low</span>
                <span className="flex items-center gap-1.5">
                  <span className="w-14 px-2.5">0</span>
                  <span className="w-12">to {lowTo}</span>
                </span>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold">{cfg.target === "people" ? "Test a person" : "Test a company"}</h2>
            <Select className="mt-2" aria-label={cfg.target === "people" ? "Test a person" : "Test a company"}
              value={picked?.id ?? ""} onChange={(e) => setTestId(e.target.value)} disabled={!options.length}>
              {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </Select>
            {result && (
              <div className="mt-2 flex items-center justify-between text-sm">
                <span>Fit score</span>
                <span className="flex items-center gap-2">
                  <span className="font-semibold">{result.score}</span>
                  <span className="flex items-center gap-1.5"><Dot band={result.band} />{result.band}</span>
                </span>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
