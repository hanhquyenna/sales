"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useToasts } from "./Toasts";

const TABS = ["Routine runs", "API keys", "Webhooks"] as const;

export interface JobRow {
  id: string;
  type: string;
  status: string;
  vendor: string | null;
  createdAt: string;
  tableId?: string;
  tableName?: string;
  sandbox?: boolean;
}

const TYPE_LABELS: Record<string, string> = {
  find_company: "Find company", find_people: "Find people", find_email: "Find work email",
  verify_email: "Verify email", enrich_person: "Enrich person", enrich_company: "Enrich company",
  upgrade_call: "Booked discovery call", upgrade_meeting: "Held qualified meeting", import: "Import data",
};
const PROGRESS: Record<string, number> = { done: 100, running: 50, queued: 0, failed: 0 };
const PAGE_SIZE = 10;

const AGENT_PROMPT = `Install the Quarry agent plugin and use my workspace API key to search and enrich leads from my tables. Always check for cached results first - they cost fewer credits.`;

export default function ApiCliClient({ apiKeyPrefix, searchUsed, jobs }: {
  workspaceName: string; apiKeyPrefix: string | null; searchUsed: number; jobs: JobRow[];
}) {
  const { push } = useToasts();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Routine runs");
  const [rawKey, setRawKey] = useState<string | null>(null);
  const [prefix, setPrefix] = useState(apiKeyPrefix);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);

  const filteredJobs = useMemo(
    () => (statusFilter === "all" ? jobs : jobs.filter((j) => j.status === statusFilter)),
    [jobs, statusFilter],
  );
  const pageCount = Math.max(1, Math.ceil(filteredJobs.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageJobs = filteredJobs.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  async function copy(text: string, label: string) {
    try { await navigator.clipboard.writeText(text); push("Copied", label); }
    catch { push("Copy failed", "Your browser blocked clipboard access."); }
  }

  async function regenerate() {
    const res = await fetch("/api/workspace/key", { method: "POST" });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { push("Could not create key", j.error || ""); return; }
    setRawKey(j.apiKey);
    setPrefix(j.prefix);
    push("New API key created", "The old key has been revoked. Copy the new key now - it is shown only once.");
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">API and CLI</h1>
        <Link href="/docs" className="font-medium text-accent hover:underline">Developer docs</Link>
      </div>

      {/* Agent plugin + usage - two cards in a 3fr / 2fr grid */}
      <div className="mt-5 grid grid-cols-5 gap-4">
        <div className="col-span-3 rounded-[24px] bg-white p-6 ring-1 ring-line">
          <div className="font-bold">Let your agent use Quarry</div>
          <p className="mt-1 max-w-2xl text-sm text-ink-soft">
            Give your AI agent (Claude Code, Cursor, Codex…) this prompt - it installs the Quarry plugin and connects with your workspace API key.
          </p>
          <div className="mt-3 flex items-start gap-2">
            <code className="min-w-0 flex-1 rounded-2xl bg-cream p-4 text-xs leading-relaxed ring-1 ring-line">{AGENT_PROMPT}</code>
            <button onClick={() => copy(AGENT_PROMPT, "Agent prompt")} className="inline-flex h-8 items-center rounded-md border border-line bg-white px-3 text-sm">Copy prompt</button>
          </div>
        </div>
        <div className="col-span-2 rounded-[24px] bg-white p-6 ring-1 ring-line">
          <div className="font-bold">Search usage</div>
          <div className="mt-3 flex items-center justify-between text-sm">
            <span className="font-semibold">Results used</span>
            <span className="text-ink-soft">{searchUsed} of 100 results · last 30 days</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-cream-dark">
            <div className="h-full bg-accent" style={{ width: `${Math.min(100, searchUsed)}%` }} />
          </div>
        </div>
      </div>

      <div className="mt-6 flex gap-1">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`border-b-2 px-4 py-1.5 text-sm font-medium ${tab === t ? "border-accent text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="mt-4 rounded-[24px] bg-white p-6 ring-1 ring-line">
        {tab === "Routine runs" && (
          <div>
            {/* Filter chips - Clay shot 09 */}
            <div className="relative flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-cream-dark px-3 py-1.5 text-xs font-medium">Mode: Batch</span>
              <span className="rounded-full bg-cream-dark px-3 py-1.5 text-xs font-medium">Created by: user</span>
              <button onClick={() => setFiltersOpen((v) => !v)} className="inline-flex h-7 items-center rounded-md border border-line bg-white px-2.5 text-xs font-medium">⧩ Filters</button>
              {filtersOpen && (
                <div className="absolute left-0 top-9 z-40 w-56 rounded-3xl bg-white p-4 shadow-2xl ring-1 ring-line">
                  <div className="text-xs font-bold uppercase tracking-wider text-ink-soft">Status</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {["all", "queued", "running", "done", "failed"].map((s) => (
                      <button key={s} onClick={() => { setStatusFilter(s); setPage(1); }}
                        className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-line ${statusFilter === s ? "bg-ink text-white" : "bg-white"}`}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {statusFilter !== "all" && (
                <button onClick={() => { setStatusFilter("all"); setPage(1); }} className="text-xs font-medium text-accent">Clear filter</button>
              )}
            </div>

            {filteredJobs.length === 0 ? (
              <div className="py-10 text-center text-sm text-ink-soft">No results</div>
            ) : (
              <>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[820px] text-sm">
                    <thead>
                      <tr className="border-b border-line text-left text-xs text-ink-soft">
                        <th className="px-3 py-2.5">Run ID</th><th className="px-3 py-2.5">Type</th><th className="px-3 py-2.5">Mode</th>
                        <th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">Progress</th><th className="px-3 py-2.5">Name</th>
                        <th className="px-3 py-2.5">Created</th><th className="px-3 py-2.5">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageJobs.map((j) => (
                        <tr key={j.id} className="border-b border-line/60 hover:bg-cream/60">
                          <td className="px-3 py-2.5 font-mono text-xs">{j.id.slice(0, 8)}…</td>
                          <td className="px-3 py-2.5">{TYPE_LABELS[j.type] ?? j.type}</td>
                          <td className="px-3 py-2.5">Batch</td>
                          <td className="px-3 py-2.5">
                            <span className={`pill ${j.status === "done" ? "pill-green" : j.status === "failed" ? "pill-red" : j.status === "running" ? "pill-yellow" : "pill-grey"}`}>{j.status}</span>
                            {j.sandbox && <span className="tag-beta ml-1.5">SANDBOX</span>}
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="flex items-center gap-2">
                              <span className="h-1.5 w-16 overflow-hidden rounded-full bg-cream-dark">
                                <span className="block h-full bg-accent" style={{ width: `${PROGRESS[j.status] ?? 0}%` }} />
                              </span>
                              {PROGRESS[j.status] ?? 0}%
                            </span>
                          </td>
                          <td className="max-w-[200px] truncate px-3 py-2.5">{j.tableName ?? (TYPE_LABELS[j.type] ?? j.type)}{j.vendor ? ` · ${j.vendor}` : ""}</td>
                          <td className="px-3 py-2.5 text-ink-soft">{new Date(j.createdAt).toLocaleString("en-GB")}</td>
                          <td className="px-3 py-2.5">
                            {j.tableId ? (
                              <Link href={`/app/tables/${j.tableId}`} className="font-medium text-accent hover:underline">Open table</Link>
                            ) : <span className="text-ink-soft">-</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-3 flex items-center gap-3 text-sm text-ink-soft">
                  <span>{PAGE_SIZE} rows per page · Page {safePage} of {pageCount}</span>
                  <span className="ml-auto flex gap-2">
                    <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage <= 1} className="inline-flex h-8 items-center rounded-md border border-line bg-white px-3.5 text-sm font-medium disabled:opacity-50">Previous</button>
                    <button onClick={() => setPage((p) => Math.min(pageCount, p + 1))} disabled={safePage >= pageCount} className="inline-flex h-8 items-center rounded-md border border-line bg-white px-3.5 text-sm font-medium disabled:opacity-50">Next</button>
                  </span>
                </div>
              </>
            )}
          </div>
        )}
        {tab === "API keys" && (
          <div>
            <div className="font-bold">Workspace API key</div>
            <p className="mt-1 text-sm text-ink-soft">Stored hashed - only the prefix is shown. Regenerating revokes the old key immediately.</p>
            {rawKey ? (
              <div className="mt-3 rounded-2xl bg-cream p-4 ring-1 ring-line">
                <div className="text-xs font-bold uppercase tracking-wider text-ink-soft">Your new key - shown once</div>
                <code className="mt-1 block break-all text-sm font-semibold">{rawKey}</code>
                <button onClick={() => copy(rawKey, "API key")} className="mt-2 inline-flex h-8 items-center rounded-md bg-ink px-3.5 text-sm font-medium text-white">Copy key</button>
              </div>
            ) : (
              <div className="mt-3 flex items-center gap-3">
                <code className="rounded-xl bg-cream px-3.5 py-2 text-sm ring-1 ring-line">{prefix ? `${prefix}••••••••••••` : "No key yet"}</code>
                <button onClick={regenerate} className="inline-flex h-8 items-center rounded-md bg-accent px-3.5 text-sm font-medium text-white">Regenerate key</button>
              </div>
            )}
          </div>
        )}
        {tab === "Webhooks" && (
          <div className="py-10 text-center text-sm text-ink-soft">No results - no webhooks configured. Webhook delivery arrives with the external-agent API (roadmap).</div>
        )}
      </div>
    </div>
  );
}
