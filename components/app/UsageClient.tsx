"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ACTIONS, fmtCredits } from "@/lib/pricing";

export interface LedgerRow { id: string; createdAt: string; amount: number; balanceAfter: number; reason: string }
export interface JobRow { id: string; createdAt: string; tableId: string; tableName: string; columnName: string; actionKey: string | null }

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
  planName: string;
  monthlyActions: number;
  actionsRemaining: number;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [mode, setMode] = useState<"balance" | "spend">("balance");
  const [when, setWhen] = useState<string>("This month");
  const [whenOpen, setWhenOpen] = useState(false);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [wbSearch, setWbSearch] = useState("");
  const [aboutOpen, setAboutOpen] = useState(false);

  const range = useMemo(() => rangeFor(when, customStart, customEnd), [when, customStart, customEnd]);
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

  // Balance chart points for the selected range.
  const chart = useMemo(() => {
    const before = ledgerAsc.filter((l) => new Date(l.createdAt) < range.start);
    const carryIn = before.length ? before[before.length - 1].balanceAfter : 0;
    const pts = [{ t: range.start.getTime(), v: carryIn }];
    for (const e of ledgerInRange) pts.push({ t: new Date(e.createdAt).getTime(), v: e.balanceAfter });
    pts.push({ t: range.end.getTime(), v: pts[pts.length - 1].v });
    const max = Math.max(...pts.map((p) => p.v), 1);
    const min = Math.min(...pts.map((p) => p.v), 0);
    const span = Math.max(range.end.getTime() - range.start.getTime(), 1);
    const W = 640, H = 190, PAD = 8;
    const coords = pts.map((p) => {
      const x = PAD + ((p.t - range.start.getTime()) / span) * (W - PAD * 2);
      const y = H - PAD - ((p.v - min) / Math.max(max - min, 1)) * (H - PAD * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return { line: coords.join(" "), max };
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

  const workbookRows = useMemo(() => {
    const map = new Map<string, { name: string; actions: number; credits: number }>();
    for (const j of jobsInRange) {
      const cur = map.get(j.tableId) ?? { name: j.tableName, actions: 0, credits: 0 };
      cur.actions += 1;
      const price = j.actionKey ? ACTIONS[j.actionKey as keyof typeof ACTIONS]?.credits : undefined;
      if (typeof price === "number") cur.credits += price;
      map.set(j.tableId, cur);
    }
    let rows = [...map.values()].sort((a, b) => b.actions - a.actions);
    if (wbSearch) rows = rows.filter((r) => r.name.toLowerCase().includes(wbSearch.toLowerCase()));
    return rows;
  }, [jobsInRange, wbSearch]);

  function exportCsv() {
    const lines = ["Workbook,Actions used,Credit spend",
      ...workbookRows.map((r) => `"${r.name.replace(/"/g, '""')}",${r.actions},${r.credits.toFixed(2)}`)];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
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
        <span className="font-medium">{when}</span>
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
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-line bg-white p-0.5 text-[13px]">
              <button onClick={() => setMode("balance")} className={`rounded-md px-3 py-1 font-medium ${mode === "balance" ? "bg-cream-dark" : "text-ink-soft"}`}>Balance</button>
              <button onClick={() => setMode("spend")} className={`rounded-md px-3 py-1 font-medium ${mode === "spend" ? "bg-cream-dark" : "text-ink-soft"}`}>Spend breakdown</button>
            </div>
            {when === "Custom range" && (
              <span className="flex items-center gap-2 text-sm">
                <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="rounded-lg border border-line bg-white px-2 py-1.5 text-[13px]" />
                <span className="text-ink-soft">to</span>
                <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="rounded-lg border border-line bg-white px-2 py-1.5 text-[13px]" />
              </span>
            )}
            <span className="ml-auto">{whenControl}</span>
          </div>

          {mode === "balance" ? (
            <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px]">
              <div className="rounded-2xl border border-line bg-white p-5">
                <div className="text-[13px] text-ink-soft">Total balance</div>
                <div className="mt-1 text-2xl font-semibold">{fmtCredits(props.balance)} credits</div>
                <svg viewBox="0 0 640 190" className="mt-4 w-full" role="img" aria-label="Credit balance over time">
                  <polyline points={chart.line} fill="none" stroke="#0a7a44" strokeWidth="2" strokeLinejoin="round" />
                </svg>
                <div className="flex justify-between text-xs text-ink-soft">
                  <span>{range.start.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                  <span>{range.end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                </div>
              </div>
              <div className="rounded-2xl border border-line bg-white p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Workspace balances</h3>
                  <Link href="/app/settings/billing/plan-selector" className="rounded-lg border border-line bg-white px-3 py-1.5 text-[13px] font-medium hover:bg-cream">
                    Manage plan
                  </Link>
                </div>
                <div className="mt-4">
                  <div className="text-[13px] text-ink-soft">Data credits</div>
                  <div className="mt-0.5 text-lg font-semibold">Total balance {fmtCredits(props.balance)}</div>
                  <div className="mt-2 space-y-1.5">
                    {buckets.map((b) => (
                      <div key={b.label} className="flex items-center gap-2 text-sm">
                        <span className="h-2 w-2 rounded-full bg-accent" aria-hidden />
                        <span className="text-ink-soft">{b.label}</span>
                        <span className="ml-auto font-medium">{fmtCredits(b.amount)}</span>
                      </div>
                    ))}
                    {buckets.length === 0 && <p className="text-sm text-ink-soft">No credits available.</p>}
                  </div>
                </div>
                <div className="mt-5 border-t border-line pt-4">
                  <div className="text-[13px] text-ink-soft">Actions</div>
                  <div className="mt-0.5 text-lg font-semibold">Total balance {props.actionsRemaining.toLocaleString("en-US")}</div>
                  <p className="mt-1 text-[13px] text-ink-soft">of {props.monthlyActions.toLocaleString("en-US")} on the {props.planName} plan this month</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-line bg-white p-5">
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
        </>
      )}

      {tab === "Workbooks" && (
        <>
          <div className="mt-4 flex items-center gap-2">
            <input
              value={wbSearch}
              onChange={(e) => setWbSearch(e.target.value)}
              placeholder="Search workbooks"
              className="w-64 rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none"
            />
            <button onClick={exportCsv} className="rounded-lg border border-line bg-white px-3.5 py-2 text-sm font-medium hover:bg-cream">Export</button>
            <span className="ml-auto">{whenControl}</span>
          </div>
          {workbookRows.length === 0 ? EMPTY_STATE : (
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[13px] text-ink-soft">
                  <th className="py-2 font-medium">Name</th>
                  <th className="py-2 text-right font-medium">Actions used</th>
                  <th className="py-2 text-right font-medium">Credit spend</th>
                </tr>
              </thead>
              <tbody>
                {workbookRows.map((r) => (
                  <tr key={r.name} className="border-b border-line/60">
                    <td className="py-2.5 font-medium">{r.name}</td>
                    <td className="py-2.5 text-right">{r.actions}</td>
                    <td className="py-2.5 text-right">{fmtCredits(r.credits)}</td>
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
              Every credit charge is written to your workspace ledger with the function that
              caused it, so function usage is grouped by that label. Charges for rows served
              from the cache are labelled with the same function and marked as cache. One
              charge can only belong to one function.
            </p>
            <div className="mt-5 flex justify-end">
              <button onClick={() => setAboutOpen(false)} className="rounded-lg bg-[#0b5fff] px-4 py-2 text-sm font-semibold text-white">Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
