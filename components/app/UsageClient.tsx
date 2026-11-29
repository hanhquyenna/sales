"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ACTIONS, fmtCredits } from "@/lib/pricing";

export interface LedgerRow { id: string; createdAt: string; amount: number; balanceAfter: number; reason: string }
export interface JobRow { id: string; createdAt: string; tableId: string; tableName: string; columnName: string; actionKey: string | null; vendor: string | null }
export interface WorkbookRef { id: string; name: string }

interface WbRow {
  id: string; name: string; actions: number; credits: number;
  days: Set<string>; vendors: Set<string>;
}

const TABS = ["Overview", "Workbooks", "Functions", "Workflows", "Integrations", "Signals", "MCP", "API", "Agent"] as const;
const WHEN_OPTIONS = ["This week", "This month", "Last week", "Last month", "Last 30 days", "Custom range"] as const;

function labelOf(reason: string): string {
  let s = reason.split(" - ")[0];
  s = s.split(" (")[0];
  s = s.split(" × ")[0];
  return s.trim();
}

function startOfDay(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function endOfDay(d: Date) { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; }

// "Nov 29 4:58PM" - the point format Clay uses inside the When pill.
function fmtRangePoint(d: Date): string {
  const date = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  let h = d.getHours();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${date} ${h}:${String(d.getMinutes()).padStart(2, "0")}${ampm}`;
}

function tzLabel(): string {
  try {
    const part = new Intl.DateTimeFormat("en-US", { timeZoneName: "short" })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName");
    return part?.value ?? "";
  } catch { return ""; }
}

function rangeFor(when: string, customStart: string, customEnd: string): { start: Date; end: Date } {
  const now = new Date();
  switch (when) {
    case "This week": {
      const s = startOfDay(now); const day = (s.getDay() + 6) % 7; s.setDate(s.getDate() - day);
      return { start: s, end: now };
    }
    case "Last week": {
      const s = startOfDay(now); const day = (s.getDay() + 6) % 7; s.setDate(s.getDate() - day - 7);
      const e = new Date(s); e.setDate(e.getDate() + 7); e.setMilliseconds(-1);
      return { start: s, end: e };
    }
    case "Last month": {
      const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const e = new Date(now.getFullYear(), now.getMonth(), 1); e.setMilliseconds(-1);
      return { start: s, end: e };
    }
    case "Last 30 days": {
      const s = startOfDay(now); s.setDate(s.getDate() - 30);
      return { start: s, end: now };
    }
    case "Custom range": {
      const s = customStart ? startOfDay(new Date(customStart)) : new Date(0);
      const e = customEnd ? endOfDay(new Date(customEnd)) : now;
      return { start: s, end: e };
    }
    default: { // This month
      return { start: new Date(now.getFullYear(), now.getMonth(), 1), end: now };
    }
  }
}

const BUCKET_COLORS = ["#0a7a44", "#35a06b", "#c2439e", "#e8a33d", "#7c3aed", "#4d4a41"];

const EMPTY_STATE = (
  <div className="py-16 text-center">
    <p className="text-[15px] font-medium text-ink">No credit usages found for the selected criteria</p>
    <p className="mt-1 text-sm text-ink-soft">Try adjusting your filters or selecting a different date range.</p>
  </div>
);

export default function UsageClient(props: {
  balance: number;
  ledger: LedgerRow[];
  jobs: JobRow[];
  workbooks: WorkbookRef[];
  ownerName: string;
  planName: string;
  monthlyActions: number;
  actionsUsed: number;
}) {
  // Actions panel (AUD-096): Total = the plan's monthly action allowance,
  // Used = charged actions this month (computed server-side from the job
  // ledger), Remaining = Total − Used. All three reconcile with the ledger
  // balance shown on the same screen.
  const actionsRemaining = Math.max(0, props.monthlyActions - props.actionsUsed);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [mode, setMode] = useState<"balance" | "spend">("balance");
  const [when, setWhen] = useState<string>("This month");
  const [whenOpen, setWhenOpen] = useState(false);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [wbSearch, setWbSearch] = useState("");
  const [wbMenu, setWbMenu] = useState<"int" | "owner" | null>(null);
  const [wbIntDraft, setWbIntDraft] = useState("All");
  const [wbOwnerDraft, setWbOwnerDraft] = useState("All");
  const [wbRecDraft, setWbRecDraft] = useState(false);
  const [wbInt, setWbInt] = useState("All");
  const [wbOwner, setWbOwner] = useState("All");
  const [wbRec, setWbRec] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  const range = useMemo(() => rangeFor(when, customStart, customEnd), [when, customStart, customEnd]);
  const rangeLabel = `${when} (${fmtRangePoint(range.start)} - ${fmtRangePoint(range.end)}${tzLabel() ? ` ${tzLabel()}` : ""})`;
  const inRange = (iso: string) => { const t = new Date(iso).getTime(); return t >= range.start.getTime() && t <= range.end.getTime(); };

  const ledgerAsc = useMemo(() => [...props.ledger].sort((a, b) => a.createdAt.localeCompare(b.createdAt)), [props.ledger]);
  const ledgerInRange = useMemo(() => ledgerAsc.filter((l) => inRange(l.createdAt)), [ledgerAsc, range]); // eslint-disable-line react-hooks/exhaustive-deps
  const jobsInRange = useMemo(() => props.jobs.filter((j) => inRange(j.createdAt)), [props.jobs, range]); // eslint-disable-line react-hooks/exhaustive-deps

  // FIFO bucket attribution of the current balance.
  const buckets = useMemo(() => {
    const list: { label: string; amount: number }[] = [];
    for (const e of ledgerAsc) {
      if (e.amount > 0) {
        const label = e.reason.startsWith("Refund") ? "Refunds" : labelOf(e.reason);
        const found = list.find((b) => b.label === label);
        if (found) found.amount += e.amount; else list.push({ label, amount: e.amount });
      } else {
        let left = -e.amount;
        for (const b of list) {
          if (left <= 0) break;
          const take = Math.min(b.amount, left);
          b.amount -= take; left -= take;
        }
      }
    }
    return list.filter((b) => b.amount > 0.004).map((b) => ({ ...b, amount: Math.round(b.amount * 100) / 100 }));
  }, [ledgerAsc]);

  // Balance chart for the selected range: a STEP line (the balance only
  // changes at ledger events, never diagonally), nice y ticks with
  // gridlines, an area fill and date labels - Clay's overview chart shape.
  const chart = useMemo(() => {
    const before = ledgerAsc.filter((l) => new Date(l.createdAt) < range.start);
    const carryIn = before.length ? before[before.length - 1].balanceAfter : 0;
    const pts = [{ t: range.start.getTime(), v: carryIn }];
    for (const e of ledgerInRange) pts.push({ t: new Date(e.createdAt).getTime(), v: e.balanceAfter });
    pts.push({ t: range.end.getTime(), v: pts[pts.length - 1].v });

    const maxV = Math.max(...pts.map((p) => p.v), 0);
    const rawStep = Math.max(maxV, 1) / 4;
    const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const norm = rawStep / mag;
    const step = (norm >= 5 ? 10 : norm >= 2.5 ? 5 : norm >= 1.25 ? 2 : 1) * mag;
    const top = Math.max(step * Math.ceil(maxV / step), step);
    const tickVals: number[] = [];
    for (let v = 0; v <= top + step / 1000; v += step) tickVals.push(Math.round(v * 100) / 100);

    const W = 720, H = 232, padL = 46, padR = 12, padT = 12, padB = 26;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const span = Math.max(range.end.getTime() - range.start.getTime(), 1);
    const x = (t: number) => padL + ((t - range.start.getTime()) / span) * plotW;
    const y = (v: number) => padT + (1 - v / top) * plotH;
    const baseY = y(0);

    let line = `M ${x(pts[0].t).toFixed(1)} ${y(pts[0].v).toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      line += ` H ${x(pts[i].t).toFixed(1)} V ${y(pts[i].v).toFixed(1)}`;
    }
    const area = `${line} L ${x(range.end.getTime()).toFixed(1)} ${baseY.toFixed(1)} L ${x(range.start.getTime()).toFixed(1)} ${baseY.toFixed(1)} Z`;

    const xLabels: { x: number; label: string }[] = [];
    for (let i = 0; i <= 7; i++) {
      const t = range.start.getTime() + (span * i) / 7;
      xLabels.push({ x: x(t), label: new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" }) });
    }
    return { line, area, W, H, yTicks: tickVals.map((v) => ({ v, y: y(v) })), xLabels };
  }, [ledgerAsc, ledgerInRange, range]);

  const spendRows = useMemo(() => {
    const map = new Map<string, { credits: number; count: number }>();
    for (const e of ledgerInRange) {
      if (e.amount >= 0) continue;
      const label = labelOf(e.reason);
      const cur = map.get(label) ?? { credits: 0, count: 0 };
      cur.credits += -e.amount; cur.count += 1;
      map.set(label, cur);
    }
    return [...map.entries()].map(([label, v]) => ({ label, ...v })).sort((a, b) => b.credits - a.credits);
  }, [ledgerInRange]);
  const totalSpend = spendRows.reduce((s, r) => s + r.credits, 0);

  const dailySpend = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of ledgerInRange) {
      if (e.amount >= 0) continue;
      const day = e.createdAt.slice(0, 10);
      map.set(day, (map.get(day) ?? 0) + -e.amount);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [ledgerInRange]);
  const dailyMax = Math.max(...dailySpend.map((d) => d[1]), 1);

  // Workbooks tab: EVERY workbook in the workspace is listed, including
  // zero-usage rows (Clay lists each workbook at 0/0 under a Workspace
  // rollup row). Usage aggregates from the jobs in range; a workbook's
  // vendors are the integrations that actually ran work in it, and its
  // active days drive the Recurring filter (activity on 2+ distinct days).
  const wbAllRows = useMemo<WbRow[]>(() => {
    const byId = new Map<string, WbRow>();
    for (const wb of props.workbooks) {
      byId.set(wb.id, { id: wb.id, name: wb.name, actions: 0, credits: 0, days: new Set(), vendors: new Set() });
    }
    for (const j of jobsInRange) {
      const row = byId.get(j.tableId);
      if (!row) continue;
      row.actions += 1;
      const price = j.actionKey ? ACTIONS[j.actionKey as keyof typeof ACTIONS]?.credits : undefined;
      if (typeof price === "number") row.credits += price;
      row.days.add(j.createdAt.slice(0, 10));
      if (j.vendor) row.vendors.add(j.vendor);
    }
    return [...byId.values()].sort((a, b) => b.credits - a.credits || b.actions - a.actions || a.name.localeCompare(b.name));
  }, [jobsInRange, props.workbooks]);

  const wbIntegrationOptions = useMemo(() => {
    const set = new Set<string>();
    for (const j of jobsInRange) if (j.vendor) set.add(j.vendor);
    return ["All", ...[...set].sort()];
  }, [jobsInRange]);

  const wbRows = useMemo(() => wbAllRows.filter((r) => {
    if (wbSearch && !r.name.toLowerCase().includes(wbSearch.toLowerCase())) return false;
    if (wbInt !== "All" && !r.vendors.has(wbInt)) return false;
    if (wbOwner !== "All" && wbOwner !== props.ownerName) return false;
    if (wbRec && r.days.size < 2) return false;
    return true;
  }), [wbAllRows, wbSearch, wbInt, wbOwner, wbRec, props.ownerName]);

  const wbTotals = useMemo(() => ({
    credits: wbRows.reduce((s, r) => s + r.credits, 0),
    actions: wbRows.reduce((s, r) => s + r.actions, 0),
  }), [wbRows]);
  const wbMaxCredits = Math.max(...wbRows.map((r) => r.credits), 0);
  const wbFiltersDirty = wbIntDraft !== wbInt || wbOwnerDraft !== wbOwner || wbRecDraft !== wbRec;

  function exportCsv() {
    const num = (n: number) => String(Math.round(n * 100) / 100);
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lines = [
      "Name,Credits used,Actions used",
      `Workspace,${num(wbTotals.credits)},${wbTotals.actions}`,
      ...wbRows.map((r) => `${esc(r.name)},${num(r.credits)},${r.actions}`),
    ];
    const blob = new Blob([lines.join("\n") + "\n"], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "workbook-usage.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  const whenControl = (
    <div className="relative">
      <button
        onClick={() => setWhenOpen(!whenOpen)}
        className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-1.5 text-[13px]"
      >
        <span className="text-ink-soft">When</span>
        <span className="font-medium">{rangeLabel}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M3 4.5 6 7.5 9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
      </button>
      {whenOpen && (
        <div className="animate-pop absolute right-0 top-full z-30 mt-1 w-48 rounded-xl bg-white p-1 shadow-lg ring-1 ring-line">
          {WHEN_OPTIONS.map((o) => (
            <button key={o} onClick={() => { setWhen(o); setWhenOpen(false); }}
              className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-[13px] hover:bg-cream ${o === when ? "font-semibold" : ""}`}>
              {o}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const customRangeInputs = when === "Custom range" ? (
    <span className="flex items-center gap-2 text-sm">
      <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="h-8 rounded-md border border-line bg-white px-2 text-[13px]" />
      <span className="text-ink-soft">to</span>
      <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="h-8 rounded-md border border-line bg-white px-2 text-[13px]" />
    </span>
  ) : null;

  const wbDropdown = (
    id: "int" | "owner",
    label: string,
    value: string,
    options: string[],
    set: (v: string) => void,
  ) => (
    <div className="relative">
      <button
        onClick={() => setWbMenu(wbMenu === id ? null : id)}
        className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-1.5 text-[13px]"
      >
        <span className="text-ink-soft">{label}</span>
        <span className="font-medium">{value}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M3 4.5 6 7.5 9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
      </button>
      {wbMenu === id && (
        <div className="animate-pop absolute left-0 top-full z-30 mt-1 max-h-64 w-52 overflow-auto rounded-xl bg-white p-1 shadow-lg ring-1 ring-line">
          {options.map((o) => (
            <button
              key={o}
              onClick={() => { set(o); setWbMenu(null); }}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] hover:bg-cream ${o === value ? "font-semibold" : ""}`}
            >
              {o}
              {o === value && <span aria-hidden>✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-tight">Usage</h1>

      <div className="mt-5 flex flex-wrap gap-1 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-t-lg px-3 py-2 text-sm ${tab === t ? "border-b-2 border-ink font-semibold" : "text-ink-soft hover:text-ink"}`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Overview" && (
        <>
          <div className="mt-4 rounded-2xl border border-line bg-white">
            <div className="flex flex-wrap items-center gap-2 px-5 pt-4">
              {whenControl}
              <div className="flex rounded-lg border border-line bg-cream p-0.5 text-[13px]">
                <button onClick={() => setMode("balance")} className={`rounded-md px-3 py-1 font-medium ${mode === "balance" ? "bg-white shadow-sm" : "text-ink-soft"}`}>Balance</button>
                <button onClick={() => setMode("spend")} className={`rounded-md px-3 py-1 font-medium ${mode === "spend" ? "bg-white shadow-sm" : "text-ink-soft"}`}>Spend breakdown</button>
              </div>
              {customRangeInputs}
            </div>

          {mode === "balance" ? (
            <div className="px-3 pb-3 pt-2">
              <svg viewBox={`0 0 ${chart.W} ${chart.H}`} className="w-full" role="img" aria-label="Credit balance over time">
                {chart.yTicks.map((t) => (
                  <g key={t.v}>
                    <line x1={46} x2={chart.W - 12} y1={t.y} y2={t.y} stroke="#e3ddcd" strokeWidth="1" />
                    <text x={38} y={t.y + 3} textAnchor="end" fontSize="10" fill="#4d4a41">{fmtCredits(t.v)}</text>
                  </g>
                ))}
                <path d={chart.area} fill="#0a7a44" opacity="0.12" />
                <path d={chart.line} fill="none" stroke="#0a7a44" strokeWidth="2" strokeLinejoin="round" />
                {chart.xLabels.map((l, i) => (
                  <text
                    key={i}
                    x={l.x}
                    y={chart.H - 6}
                    textAnchor={i === 0 ? "start" : i === chart.xLabels.length - 1 ? "end" : "middle"}
                    fontSize="10"
                    fill="#4d4a41"
                  >
                    {l.label}
                  </text>
                ))}
              </svg>
            </div>
          ) : (
            <div className="px-5 pb-5 pt-3">
              <div className="text-[13px] text-ink-soft">Total spend in range</div>
              <div className="mt-1 text-2xl font-semibold">{fmtCredits(totalSpend)} credits</div>
              {dailySpend.length > 0 ? (
                <>
                  <div className="mt-5 flex h-28 items-end gap-1" role="img" aria-label="Daily spend">
                    {dailySpend.map(([day, v]) => (
                      <div key={day} className="flex min-w-3 flex-1 flex-col items-center gap-1">
                        <div className="w-full rounded-t bg-accent" style={{ height: `${Math.max(4, (v / dailyMax) * 100)}%` }} title={`${day}: ${fmtCredits(v)}`} />
                      </div>
                    ))}
                  </div>
                  <table className="mt-5 w-full text-sm">
                    <thead>
                      <tr className="border-b border-line text-left text-[13px] text-ink-soft">
                        <th className="py-2 font-medium">Function</th>
                        <th className="py-2 text-right font-medium">Actions used</th>
                        <th className="py-2 text-right font-medium">Credits used</th>
                      </tr>
                    </thead>
                    <tbody>
                      {spendRows.map((r) => (
                        <tr key={r.label} className="border-b border-line/60">
                          <td className="py-2">{r.label}</td>
                          <td className="py-2 text-right">{r.count}</td>
                          <td className="py-2 text-right font-medium">{fmtCredits(r.credits)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              ) : EMPTY_STATE}
            </div>
          )}
          </div>

          <div className="mt-8 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Workspace balances</h2>
            <Link href="/app/settings/billing/plan-selector" className="rounded-lg border border-line bg-white px-3 py-1.5 text-[13px] font-medium hover:bg-cream">
              Manage plan
            </Link>
          </div>
          <div className="mt-4 grid gap-8 md:grid-cols-2">
            <div>
              <div className="text-[13px] text-ink-soft">Data credits</div>
              <div className="mt-0.5 text-lg font-semibold">Total balance {fmtCredits(props.balance)}</div>
              {buckets.length > 0 && (
                <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-cream-dark">
                  {buckets.map((b, i) => (
                    <span
                      key={b.label}
                      style={{ width: `${(b.amount / Math.max(props.balance, 0.01)) * 100}%`, background: BUCKET_COLORS[i % BUCKET_COLORS.length] }}
                    />
                  ))}
                </div>
              )}
              <div className="mt-3 space-y-1.5">
                {buckets.map((b, i) => (
                  <div key={b.label} className="flex items-center gap-2 text-sm">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: BUCKET_COLORS[i % BUCKET_COLORS.length] }} aria-hidden />
                    <span className="text-ink-soft">{b.label}</span>
                    <span className="ml-auto font-medium">{fmtCredits(b.amount)}</span>
                  </div>
                ))}
                {buckets.length === 0 && <p className="text-sm text-ink-soft">No credits available.</p>}
              </div>
            </div>
            <div>
              <div className="text-[13px] text-ink-soft">Actions</div>
              <div className="mt-0.5 text-lg font-semibold">Total balance {props.monthlyActions.toLocaleString("en-US")}</div>
              <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-cream-dark">
                <span
                  className="bg-[#0a7a44]"
                  style={{ width: `${props.monthlyActions > 0 ? (actionsRemaining / props.monthlyActions) * 100 : 0}%` }}
                />
              </div>
              <div className="mt-3 space-y-1.5 text-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#0a7a44]" aria-hidden />
                  <span className="text-ink-soft">Remaining this month</span>
                  <span className="ml-auto font-medium">{actionsRemaining.toLocaleString("en-US")}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-cream-dark" aria-hidden />
                  <span className="text-ink-soft">Used this month</span>
                  <span className="ml-auto font-medium">{props.actionsUsed.toLocaleString("en-US")}</span>
                </div>
              </div>
              <p className="mt-2 text-[13px] text-ink-soft">of {props.monthlyActions.toLocaleString("en-US")} on the {props.planName} plan this month</p>
            </div>
          </div>
        </>
      )}

      {tab === "Workbooks" && (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <div className="relative">
              <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" /><path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
              <input
                value={wbSearch}
                onChange={(e) => setWbSearch(e.target.value)}
                placeholder="Search workspace resources"
                className="w-60 rounded-lg border border-line bg-white py-1.5 pl-9 pr-3 text-sm outline-none placeholder:text-ink-soft/70"
              />
            </div>
            {whenControl}
            {wbDropdown("int", "Integrations", wbIntDraft, wbIntegrationOptions, setWbIntDraft)}
            {wbDropdown("owner", "Owner", wbOwnerDraft, ["All", props.ownerName], setWbOwnerDraft)}
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-white px-3 py-1.5 text-[13px]">
              <span className="text-ink-soft">Recurring</span>
              <input
                type="checkbox"
                checked={wbRecDraft}
                onChange={(e) => setWbRecDraft(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#0a7a44]"
              />
            </label>
            <span className="ml-auto flex items-center gap-2">
              <button
                onClick={() => { setWbInt(wbIntDraft); setWbOwner(wbOwnerDraft); setWbRec(wbRecDraft); }}
                className={`rounded-lg px-3.5 py-2 text-sm font-semibold text-white ${wbFiltersDirty ? "bg-accent hover:bg-accent-dark" : "bg-accent/60"}`}
              >
                Apply filters
              </button>
              <button onClick={exportCsv} className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 py-2 text-sm font-medium hover:bg-cream">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M12 4v11m0 0 4-4m-4 4-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><path d="M4 19h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                Export
              </button>
            </span>
          </div>
          {customRangeInputs && <div className="mt-2">{customRangeInputs}</div>}
          {wbRows.length === 0 ? EMPTY_STATE : (
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[13px] text-ink-soft">
                  <th className="py-2 font-medium">Name</th>
                  <th className="py-2 font-medium">Owner</th>
                  <th className="py-2 font-medium">Usage</th>
                  <th className="py-2 text-right font-medium">Credits used</th>
                  <th className="py-2 text-right font-medium">Actions used</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-line/60 bg-cream/50">
                  <td className="py-2.5 font-semibold">
                    <span className="flex items-center gap-2">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M3 11 12 4l9 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><path d="M5 10v10h14V10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      Workspace
                    </span>
                  </td>
                  <td className="py-2.5" />
                  <td className="py-2.5" />
                  <td className="py-2.5 text-right font-medium">{fmtCredits(wbTotals.credits)}</td>
                  <td className="py-2.5 text-right font-medium">{wbTotals.actions}</td>
                </tr>
                {wbRows.map((r) => (
                  <tr key={r.id} className="border-b border-line/60">
                    <td className="py-2.5 pl-6 font-medium">
                      <span className="flex items-center gap-2">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="shrink-0 text-ink-soft" aria-hidden><rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="2" /><path d="M3 9h18M9 9v11" stroke="currentColor" strokeWidth="2" /></svg>
                        {r.name}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <span className="flex items-center gap-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0a7a44] text-[10px] font-bold text-white" aria-hidden>
                          {props.ownerName.charAt(0).toUpperCase()}
                        </span>
                        {props.ownerName}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <span className="block h-1.5 w-24 overflow-hidden rounded-full bg-cream-dark">
                        <span className="block h-full bg-accent" style={{ width: `${wbMaxCredits > 0 ? (r.credits / wbMaxCredits) * 100 : 0}%` }} />
                      </span>
                    </td>
                    <td className="py-2.5 text-right">{fmtCredits(r.credits)}</td>
                    <td className="py-2.5 text-right">{r.actions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}

      {tab === "Functions" && (
        <>
          <div className="mt-4 flex items-center gap-2">
            <button onClick={() => setAboutOpen(true)} className="rounded-lg border border-line bg-white px-3.5 py-2 text-sm font-medium hover:bg-cream">
              About function usage attribution
            </button>
            <span className="ml-auto">{whenControl}</span>
          </div>
          {spendRows.length === 0 ? EMPTY_STATE : (
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[13px] text-ink-soft">
                  <th className="py-2 font-medium">Name</th>
                  <th className="py-2 text-right font-medium">Credits used</th>
                  <th className="py-2 text-right font-medium">Actions used</th>
                </tr>
              </thead>
              <tbody>
                {spendRows.map((r) => (
                  <tr key={r.label} className="border-b border-line/60">
                    <td className="py-2.5 font-medium">{r.label}</td>
                    <td className="py-2.5 text-right">{fmtCredits(r.credits)}</td>
                    <td className="py-2.5 text-right">{r.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}

      {(tab === "Workflows" || tab === "Integrations" || tab === "Signals" || tab === "MCP" || tab === "API" || tab === "Agent") && (
        <>
          <div className="mt-4 flex justify-end">{whenControl}</div>
          {EMPTY_STATE}
        </>
      )}

      {aboutOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 pt-[14vh]" onClick={() => setAboutOpen(false)}>
          <div className="animate-pop w-[min(460px,92vw)] rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h2 className="text-lg font-semibold">About function usage attribution</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Every charge in your credit history names the action that caused it, so usage
              here is grouped by action. A row served from your saved results counts under
              the same action and is marked as a saved result. One charge always belongs to
              one action.
            </p>
            <div className="mt-5 flex justify-end">
              <button onClick={() => setAboutOpen(false)} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white">Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
