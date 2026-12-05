"use client";

import { Fragment, useEffect, useState, type SelectHTMLAttributes } from "react";
import { useToasts } from "@/components/app/Toasts";
import { AppButton } from "@/components/ui/buttons";
import { fieldCls } from "@/components/ui/fields";
import { liveSearchSetUp, resaleState, SUPPRESSION_LABELS, type SuppressionKind } from "@/lib/search/admin";
import type { SearchActionKey, SearchLimits, SearchStep } from "@/lib/search/types";

const kinds = {
  companies: "Companies",
  people: "People",
  jobs: "Jobs",
  local: "Local businesses",
  lookalikes: "Lookalikes",
} as const;

const actionLabels: Record<SearchActionKey, string> = {
  search_companies: kinds.companies,
  search_people: kinds.people,
  search_jobs: kinds.jobs,
  search_local: kinds.local,
  search_lookalikes: kinds.lookalikes,
};

interface Vendor {
  vendor: string;
  connected: number;
  resaleState: ReturnType<typeof resaleState>;
  resaleDealAt: string | null;
  resaleDealBy: string;
  resaleTermsAllow: boolean;
  liveReady: boolean;
  hasKey: boolean;
  reuseHours: number | null;
  blocked: boolean;
  unhealthy: boolean;
  accounts: { id: string; label: string; cap: number | null; spent: number }[];
}

interface Chain {
  actionKey: SearchActionKey;
  vendors: string[];
}

interface Suppression {
  id: string;
  kind: string;
  value: string;
  reason: string;
}

interface LogRow {
  id: string;
  workspaceId: string;
  workspace: string | null;
  userName: string;
  kind: string;
  phase: string;
  vendor: string;
  sample: boolean;
  records: number;
  costUsd: number;
  time: string;
  durationMs: number | null;
  status: string;
  steps: SearchStep[];
}

interface SearchData {
  chains: Chain[];
  vendors: Vendor[];
  limits: SearchLimits;
  spendCapped: boolean;
  requests: LogRow[];
  workerSeen: string | null;
  queued: number;
}

const card = "rounded-lg border border-line bg-white";
const cell = "px-3 py-2 text-left align-top";
const table = "w-full text-sm [&_tbody>tr]:border-t [&_tbody>tr]:border-line";
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 6 });
const timestamp = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "medium", timeZone: "UTC" });

function dateLabel(value: string | null) {
  const ms = value ? Date.parse(value) : NaN;
  return Number.isFinite(ms) ? `${timestamp.format(ms)} UTC` : "Not found";
}

function Select({ children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="relative inline-flex">
      <select {...props} className={`${fieldCls} appearance-none pr-8 hover:bg-cream`}>{children}</select>
      <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor"
        className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2">
        <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function Status({ label, tone }: { label: string; tone: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-ink">
      <span className={`size-2 shrink-0 rounded-full ${tone}`} aria-hidden="true" />
      {label}
    </span>
  );
}

async function requestSearch<T>(body?: object, method = body ? "POST" : "GET", query?: URLSearchParams, signal?: AbortSignal): Promise<T> {
  const response = await fetch(query ? `/api/admin/search?${query}` : "/api/admin/search", {
    signal,
    method,
    cache: "no-store",
    ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.error || "Could not load or save search settings.");
  return result;
}

function ChainCard({ chain, vendors, pendingDeal, onDeal, spendCapped }: {
  chain: Chain;
  vendors: Vendor[];
  pendingDeal: string | null;
  onDeal: (vendor: Vendor) => void;
  spendCapped: boolean;
}) {
  const [names, setNames] = useState(chain.vendors);
  const [savedNames, setSavedNames] = useState(chain.vendors);
  const [saving, setSaving] = useState(false);
  const { push } = useToasts();
  const candidates = vendors.filter((vendor) => vendor.accounts.length && !names.includes(vendor.vendor));
  const blocked = names.some((name) => vendors.find((vendor) => vendor.vendor === name)?.blocked);
  const liveReady = liveSearchSetUp(savedNames, vendors);

  function move(index: number, offset: number) {
    const next = [...names];
    const target = index + offset;
    [next[index], next[target]] = [next[target], next[index]];
    setNames(next);
  }

  async function save() {
    setSaving(true);
    try {
      const result = await requestSearch<{ vendors: string[] }>({ op: "chain", actionKey: chain.actionKey, vendors: names });
      setSavedNames(result.vendors);
      push("Chain saved");
    } catch (error) {
      push((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className={card}>
      <header className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
        <h3 className="font-semibold">{actionLabels[chain.actionKey]}</h3>
        <Status label={liveReady ? "Live search set up" : "Samples only"} tone={liveReady ? "bg-accent" : "bg-stone-400"} />
      </header>
      <div className="overflow-x-auto">
        <table className={table}>
          <thead className="bg-cream/60">
            <tr>{["Vendor", "Connected accounts", "Health", "Resale", "Reuse hours", spendCapped ? "Today’s recorded spend / cap (UTC, recent searches)" : "Today’s spend / cap (UTC)", "Actions"]
              .map((label) => <th key={label} scope="col" className={cell}>{label}</th>)}</tr>
          </thead>
          <tbody>
            {names.map((name, index) => {
              const vendor = vendors.find((row) => row.vendor === name);
              return (
                <tr key={name} className="hover:bg-cream/50">
                  <th scope="row" className={`${cell} font-medium`}>{name}</th>
                  <td className={cell}>{vendor?.connected ?? 0}</td>
                  <td className={cell}>
                    <Status label={vendor?.unhealthy ? "Needs attention" : vendor?.connected ? "Healthy" : "Not found"}
                      tone={vendor?.unhealthy ? "bg-red-600" : vendor?.connected ? "bg-accent" : "bg-stone-400"} />
                  </td>
                  <td className={cell}>
                    <Status label={vendor?.resaleState ?? "Not allowed"}
                      tone={vendor && vendor.resaleState !== "Not allowed" ? "bg-accent" : "bg-red-600"} />
                    {vendor?.resaleState === "Deal signed" && (
                      <div>{vendor.resaleDealBy || "Not found"}, {dateLabel(vendor.resaleDealAt)}</div>
                    )}
                    {(!vendor || vendor.resaleState === "Not allowed") && (
                      <div className="text-red-700">Skipped for customers</div>
                    )}
                  </td>
                  <td className={cell}>{vendor?.reuseHours ?? "Not found"}</td>
                  <td className={cell}>
                    {vendor?.accounts.length ? vendor.accounts.map((account) => (
                      <div key={account.id} className="whitespace-nowrap">
                        {vendor.accounts.length > 1 && <span className="mr-2">{account.label}</span>}
                        {usd.format(account.spent)} / {account.cap === null ? "No cap" : usd.format(account.cap)}
                      </div>
                    )) : "Not found"}
                  </td>
                  <td className={cell}>
                    <div className="flex flex-wrap gap-1">
                      <AppButton aria-label={`Move ${name} up`} disabled={saving || index === 0} onClick={() => move(index, -1)}>↑</AppButton>
                      <AppButton aria-label={`Move ${name} down`} disabled={saving || index === names.length - 1} onClick={() => move(index, 1)}>↓</AppButton>
                      <AppButton aria-label={`Remove ${name}`} disabled={saving} onClick={() => setNames(names.filter((v) => v !== name))}>
                        Remove
                      </AppButton>
                      {vendor && (!vendor.blocked || vendor.resaleDealAt) && (
                        <AppButton disabled={pendingDeal !== null} onClick={() => onDeal(vendor)}>
                          {vendor.resaleDealAt ? "Remove deal" : "Mark deal signed"}
                        </AppButton>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {!names.length && <tr><td className={cell} colSpan={7}>No vendors</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2 border-t border-line p-3">
        <Select aria-label={`Add vendor to ${actionLabels[chain.actionKey]}`} value=""
          disabled={saving || candidates.length === 0}
          onChange={(event) => {
            if (event.target.value) setNames([...names, event.target.value]);
          }}>
          <option value="">Add vendor</option>
          {candidates.map((vendor) => (
            <option key={vendor.vendor} value={vendor.vendor} disabled={vendor.blocked}>
              {vendor.vendor}{vendor.blocked ? " (Banned)" : ""}
            </option>
          ))}
        </Select>
        <AppButton primary disabled={saving || blocked || JSON.stringify(names) === JSON.stringify(savedNames)} onClick={save}>
          {saving ? "Saving…" : "Save chain"}
        </AppButton>
      </div>
    </article>
  );
}

const limitFields: { key: keyof SearchLimits; label: string; min: number; step: number | "any" }[] = [
  { key: "perSearchMaxRecords", label: "Max records per search", min: 1, step: 1 },
  { key: "workspaceDailyUsd", label: "Daily workspace cap (USD)", min: 0, step: "any" },
  { key: "previewSize", label: "Preview size", min: 1, step: 1 },
];

function Limits({ limits }: { limits: SearchLimits }) {
  const [draft, setDraft] = useState({
    perSearchMaxRecords: String(limits.perSearchMaxRecords),
    workspaceDailyUsd: String(limits.workspaceDailyUsd),
    previewSize: String(limits.previewSize),
  });
  const [saving, setSaving] = useState(false);
  const { push } = useToasts();

  return (
    <section className={`${card} p-3`}>
      <h2 className="mb-3 text-lg font-semibold">Limits</h2>
      <form className="flex flex-wrap items-end gap-3" onSubmit={async (event) => {
        event.preventDefault();
        setSaving(true);
        try {
          await requestSearch({
            op: "limits",
            limits: {
              perSearchMaxRecords: Number(draft.perSearchMaxRecords),
              workspaceDailyUsd: Number(draft.workspaceDailyUsd),
              previewSize: Number(draft.previewSize),
            },
          });
          push("Limits saved");
        } catch (error) {
          push((error as Error).message);
        } finally {
          setSaving(false);
        }
      }}>
        {limitFields.map(({ key, label, min, step }) => (
          <label key={key} className="grid gap-1 text-sm font-medium">
            {label}
            <input className={fieldCls} type="number" required min={min} step={step} disabled={saving}
              value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />
          </label>
        ))}
        <AppButton primary type="submit" disabled={saving}>{saving ? "Saving…" : "Save limits"}</AppButton>
      </form>
    </section>
  );
}

function RemoveMe({ refreshVersion }: { refreshVersion: number }) {
  const [kind, setKind] = useState<SuppressionKind>("email");
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const [company, setCompany] = useState("");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const { push } = useToasts();
  const [view, setView] = useState({ query: "", page: 1, revision: 0 });
  const [results, setResults] = useState<{ entries: Suppression[]; hasNext: boolean } | null>(null);
  const [loadError, setLoadError] = useState("");
  const loading = results === null && !loadError;
  const shown = results?.entries ?? [];
  const labelFor = (entry: Suppression) => SUPPRESSION_LABELS[entry.kind as SuppressionKind] || entry.kind;

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ view: "suppressions", q: view.query, page: String(view.page) });
    requestSearch<{ entries: Suppression[]; hasNext: boolean }>(undefined, "GET", params, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResults(data);
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      });
    return () => controller.abort();
  }, [view, refreshVersion]);

  function load(page: number, search = view.query) {
    setResults(null);
    setLoadError("");
    setView((current) => ({ page, query: search, revision: current.revision + 1 }));
  }

  async function remove(id: string) {
    setBusy(true);
    try {
      await requestSearch({ id }, "DELETE");
      load(shown.length === 1 && view.page > 1 ? view.page - 1 : view.page);
      push("Entry removed");
    } catch (error) {
      push((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={card}>
      <div className="space-y-3 p-3">
        <h2 className="text-lg font-semibold">Remove-me list</h2>
        <form className="flex flex-wrap items-end gap-3" onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          try {
            await requestSearch({
              op: "suppression", kind, value: kind === "name_company" ? `${value}@${company}` : value, reason,
            });
            load(1);
            setValue("");
            setCompany("");
            setReason("");
            push("Entry saved");
          } catch (error) {
            push((error as Error).message);
          } finally {
            setBusy(false);
          }
        }}>
          <label className="grid gap-1 text-sm font-medium">
            Kind
            <Select value={kind} disabled={busy} onChange={(event) => setKind(event.target.value as SuppressionKind)}>
              {Object.entries(SUPPRESSION_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </Select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            {kind === "name_company" ? "Name" : "Value"}
            <input className={fieldCls} required value={value} disabled={busy} onChange={(event) => setValue(event.target.value)} />
          </label>
          {kind === "name_company" && (
            <label className="grid gap-1 text-sm font-medium">
              Company
              <input className={fieldCls} required value={company} disabled={busy}
                onChange={(event) => setCompany(event.target.value)} />
            </label>
          )}
          <label className="grid gap-1 text-sm font-medium">
            Reason
            <input className={fieldCls} value={reason} disabled={busy} onChange={(event) => setReason(event.target.value)} />
          </label>
          <AppButton primary type="submit" disabled={busy}>Add entry</AppButton>
        </form>
        <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault();
          load(1, query);
        }}>
          <label className="grid w-fit gap-1 text-sm font-medium">
            Search entries
            <input className={fieldCls} type="search" disabled={busy} value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <AppButton type="submit" disabled={busy}>Search</AppButton>
        </form>
      </div>
      <div className="max-h-96 overflow-auto">
        <table className={table}>
          <thead className="sticky top-0 bg-cream">
            <tr>{["Kind", "Value", "Reason", "Actions"].map((label) => <th key={label} scope="col" className={cell}>{label}</th>)}</tr>
          </thead>
          <tbody>
            {shown.map((entry) => (
              <tr key={entry.id} className="hover:bg-cream/50">
                <td className={cell}>{labelFor(entry)}</td>
                <td className={`${cell} break-all`}>{entry.value}</td>
                <td className={`${cell} break-words`}>{entry.reason || "Not found"}</td>
                <td className={cell}>
                  <AppButton disabled={busy} aria-label={`Remove ${entry.value}`} onClick={() => remove(entry.id)}>Remove</AppButton>
                </td>
              </tr>
            ))}
            {!shown.length && (
              <tr><td className={cell} colSpan={4}>
                {loadError ? <span role="alert" className="text-red-700">{loadError}</span>
                  : loading ? "Loading…" : "No entries found"}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
      <nav aria-label="Remove-me pages" className="flex items-center gap-2 border-t border-line p-3">
        <AppButton disabled={busy || loading || view.page === 1} onClick={() => load(view.page - 1)}>Previous</AppButton>
        <span aria-live="polite">Page {view.page}</span>
        <AppButton disabled={busy || loading || !results?.hasNext} onClick={() => load(view.page + 1)}>Next</AppButton>
      </nav>
    </section>
  );
}

const statusTones: Record<string, string> = {
  queued: "bg-stone-400", claimed: "bg-amber-500", done: "bg-accent", failed: "bg-red-600",
  hit: "bg-accent", miss: "bg-amber-500", error: "bg-red-600", skipped: "bg-stone-400",
};

function SearchLog({ rows }: { rows: LogRow[] }) {
  const [workspace, setWorkspace] = useState("");
  const [kind, setKind] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const workspaces = new Map(rows.map((row) => [row.workspaceId, row.workspace || "Not found"]));
  const shown = rows.filter((row) => (!workspace || row.workspaceId === workspace) && (!kind || row.kind === kind));

  return (
    <section className={card}>
      <div className="space-y-3 p-3">
        <h2 className="text-lg font-semibold">Search log</h2>
        <div className="flex flex-wrap gap-2">
          <Select aria-label="Workspace" value={workspace} onChange={(event) => setWorkspace(event.target.value)}>
            <option value="">All workspaces</option>
            {Array.from(workspaces, ([id, name]) => <option key={id} value={id}>{name}</option>)}
          </Select>
          <Select aria-label="Search kind" value={kind} onChange={(event) => setKind(event.target.value)}>
            <option value="">All kinds</option>
            {Object.entries(kinds).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </Select>
        </div>
      </div>
      <div className="max-h-[36rem] overflow-auto">
        <table className={table}>
          <thead className="sticky top-0 bg-cream">
            <tr>{["Time", "Workspace", "User", "Kind", "Phase", "Vendor", "Records", "Cost", "Duration", "Status"]
              .map((label) => <th key={label} scope="col" className={cell}>{label}</th>)}</tr>
          </thead>
          <tbody>
            {shown.map((row) => {
              const open = expanded === row.id;
              const toggle = () => setExpanded(open ? null : row.id);
              return (
                <Fragment key={row.id}>
                  <tr className="cursor-pointer hover:bg-cream/50" onClick={toggle}>
                    <td className={`${cell} whitespace-nowrap`}>
                      <button type="button" className="font-medium hover:underline" aria-expanded={open}
                        onClick={(event) => { event.stopPropagation(); toggle(); }}>
                        {dateLabel(row.time)}
                      </button>
                    </td>
                    <td className={cell}>{row.workspace || "Not found"}</td>
                    <td className={cell}>{row.userName || "Not found"}</td>
                    <td className={cell}>{kinds[row.kind as keyof typeof kinds] ?? row.kind}</td>
                    <td className={`${cell} capitalize`}>{row.phase}</td>
                    <td className={cell}>{row.sample ? "Sample" : row.vendor || "Not found"}</td>
                    <td className={cell}>{row.records}</td>
                    <td className={cell}>{usd.format(row.costUsd)}</td>
                    <td className={`${cell} whitespace-nowrap`}>{row.durationMs === null ? "Not found" : `${row.durationMs} ms`}</td>
                    <td className={`${cell} capitalize`}>
                      <Status label={row.status} tone={statusTones[row.status] ?? "bg-stone-400"} />
                    </td>
                  </tr>
                  {open && (
                    <tr className="bg-cream/50">
                      <td colSpan={10} className={cell}>
                        {row.steps.length ? (
                          <table className={table}>
                            <thead><tr>{["Vendor", "Account", "Outcome", "Reason", "Records", "Cost", "Duration"]
                              .map((label) => <th key={label} scope="col" className={cell}>{label}</th>)}</tr></thead>
                            <tbody>
                              {row.steps.map((step, index) => (
                                <tr key={index}>
                                  <td className={cell}>{step.vendor}</td>
                                  <td className={cell}>{step.accountKey || "Not found"}</td>
                                  <td className={`${cell} capitalize`}><Status label={step.outcome} tone={statusTones[step.outcome]} /></td>
                                  <td className={cell}>{step.reason || "Not found"}</td>
                                  <td className={cell}>{step.records}</td>
                                  <td className={cell}>{usd.format(step.costUsd)}</td>
                                  <td className={`${cell} whitespace-nowrap`}>{step.ms} ms</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : "No vendor attempts"}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {!shown.length && <tr><td className={cell} colSpan={10}>No searches found</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function SearchAdmin() {
  const [data, setData] = useState<SearchData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [pendingDeal, setPendingDeal] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const { push } = useToasts();

  async function changeDeal(vendor: Vendor) {
    const signed = !vendor.resaleDealAt;
    setPendingDeal(vendor.vendor);
    try {
      const deal = await requestSearch<Pick<Vendor, "resaleDealAt" | "resaleDealBy">>({
        op: "resale_deal", vendor: vendor.vendor, signed,
      });
      setData((current) => current && {
        ...current,
        vendors: current.vendors.map((row) => {
          if (row.vendor !== vendor.vendor) return row;
          const allowed = !row.blocked && (row.resaleTermsAllow || deal.resaleDealAt !== null);
          return {
            ...row,
            ...deal,
            resaleState: resaleState(allowed, deal.resaleDealAt),
            liveReady: allowed && row.hasKey,
          };
        }),
      });
      push(signed ? "Deal marked signed" : "Deal removed");
    } catch (error) {
      push((error as Error).message);
    } finally {
      setPendingDeal(null);
    }
  }

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      setData(await requestSearch<SearchData>());
      setRefreshVersion((version) => version + 1);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-[28px] font-semibold leading-tight">Search</h1>
        <AppButton disabled={loading || pendingDeal !== null} onClick={refresh}>{loading ? "Loading…" : "Refresh"}</AppButton>
      </div>
      {error && <div role="alert" className="text-sm text-red-700">{error}</div>}
      {data && (
        <>
          <div className={`${card} flex flex-wrap items-center gap-x-5 gap-y-2 px-3 py-2 text-sm`}>
            <h2 className="font-semibold">Fast lane</h2>
            <span>Last worker claim {dateLabel(data.workerSeen)}</span>
            <span>{data.queued} queued</span>
          </div>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Chains</h2>
            {data.chains.map((chain) => (
              <ChainCard key={JSON.stringify(chain)} chain={chain} vendors={data.vendors}
                pendingDeal={loading ? "" : pendingDeal} onDeal={changeDeal} spendCapped={data.spendCapped} />
            ))}
          </section>
          <Limits key={JSON.stringify(data.limits)} limits={data.limits} />
          <RemoveMe refreshVersion={refreshVersion} />
          <SearchLog rows={data.requests} />
        </>
      )}
    </div>
  );
}
