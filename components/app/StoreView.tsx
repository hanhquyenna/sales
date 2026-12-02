"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useToasts } from "./Toasts";
import type { StoreKind } from "@/lib/store-shared";

// AUD-287 Slice 2: the Companies/People sections ARE the saved store
// (brief §3.3). One component renders both shelves: the live count
// header, search, record rows, remove, and send-to-table. Slice 3 adds
// the run-from-store actions — Find work emails (people) / Enrich
// companies (companies) — which stage a table from the selection and
// run it through the normal per-row run route. Sync to HubSpot is
// Slice 4 and is still NOT rendered: a control that does nothing yet
// would be a dead button, and the stupid-proof rule says a careless
// user must never meet one. The bar carries only what works: run +
// Send to table + Remove.
//
// Removing is PLAIN REMOVE (brief §8 Q1 default — the owner's answer
// is still outstanding): the record leaves the store, tables and
// HubSpot keep their copies, and it can be saved again from a later
// Find or table. The confirm states that consequence in plain words.
// Sending is FREE and lands the caller in the table (C1 step 7 /
// C3 step 3); an existing-table send quotes its plan first (SP-06).

interface StoreRecordView {
  id: string;
  kind: string;
  data: Record<string, any>;
  source: string;
  sourceLabel: string;
  hubspotId: string;
  createdAt: string;
}

interface DestTable {
  id: string;
  name: string;
  sourceType: string;
  _count?: { rows: number };
}

const NOUN: Record<StoreKind, string> = { person: "People", company: "Companies" };
const FIND_KIND: Record<StoreKind, string> = { person: "people", company: "companies" };
const FIND_HREF: Record<StoreKind, string> = { person: "/app/find/people", company: "/app/find/companies" };
// AUD-287 Slice 3: the one run each shelf offers (brief §6 Slice 3 —
// C1 step 6, C4 step 4). Companies have no emails to find, so Find
// is never offered for them; people are never offered Enrich here.
const RUN_ACTION: Record<StoreKind, { actionKey: string; label: string; noun: string }> = {
  person: { actionKey: "find_email", label: "Find work emails", noun: "people" },
  company: { actionKey: "enrich_company", label: "Enrich companies", noun: "companies" },
};

function fmtDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function displayName(kind: StoreKind, data: Record<string, any>): string {
  return String(kind === "person" ? data.person ?? "" : data.company ?? "").trim();
}

function subLine(kind: StoreKind, data: Record<string, any>): string {
  const parts =
    kind === "person"
      ? [data.title, data.company]
      : [data.industry, data.size];
  return parts.map((v) => String(v ?? "").trim()).filter(Boolean).join(" · ");
}

function emailLine(data: Record<string, any>): string | null {
  const email = String(data.email ?? "").trim();
  if (!email) return null;
  const status = String(data.emailStatus ?? "").trim().toLowerCase();
  const label = status === "verified" ? "Verified" : status === "invalid" ? "Invalid" : "Found";
  return `${email} · ${label}`;
}

export default function StoreView({ kind }: { kind: StoreKind }) {
  const router = useRouter();
  const { push } = useToasts();
  const noun = NOUN[kind];
  const [records, setRecords] = useState<StoreRecordView[]>([]);
  const [counts, setCounts] = useState<{ person: number; company: number }>({ person: 0, company: 0 });
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [removeTarget, setRemoveTarget] = useState<StoreRecordView[] | null>(null);
  const [sendOpen, setSendOpen] = useState(false);
  const [destTables, setDestTables] = useState<DestTable[] | null>(null);
  const [sendPlan, setSendPlan] = useState<{ tableId: string; tableName: string; total: number; added: number; skipped: number } | null>(null);
  const [busy, setBusy] = useState(false);
  // AUD-287 Slice 3: the run-from-store confirm (C1 step 6) — the
  // run-preview numbers, quoted before anything runs.
  const [runPreview, setRunPreview] = useState<null | {
    total: number; cached: number; fresh: number; cachedPrice: number; freshPrice: number;
    est: number; balance: number; actionLabel: string; tableName: string;
  }>(null);
  const [runBusy, setRunBusy] = useState(false);

  async function openRunPreview() {
    const a = RUN_ACTION[kind];
    const res = await fetch("/api/store/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, recordIds: [...selected], actionKey: a.actionKey, preview: true }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      push("Couldn't start the run", j.message ?? "Something went wrong.");
      return;
    }
    setRunPreview(j);
  }

  async function confirmRun() {
    if (!runPreview) return;
    const a = RUN_ACTION[kind];
    setRunBusy(true);
    const res = await fetch("/api/store/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, recordIds: [...selected], actionKey: a.actionKey }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      setRunBusy(false);
      setRunPreview(null);
      push("Couldn't start the run", j.message ?? "Something went wrong.");
      return;
    }
    // The run itself goes through the normal per-row run route — the
    // same charges, cache and write-back as a run started in a table.
    // A failed row shows as a failed cell in the table; the run never
    // stops the loop for it.
    for (const rowId of j.rowIds as string[]) {
      try {
        await fetch(`/api/tables/${j.tableId}/run`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ columnId: j.columnId, rowId, sandbox: false }),
        });
      } catch {
        /* failed row — visible as a failed cell in the table */
      }
    }
    setRunBusy(false);
    setRunPreview(null);
    push("Running — opening your table", `The ${a.label.toLowerCase()} results land in “${j.tableName}”.`);
    router.push(`/app/tables/${j.tableId}`);
  }

  const load = useCallback(async () => {
    const res = await fetch(`/api/store/records?kind=${kind}`);
    const j = await res.json().catch(() => ({}));
    if (res.ok) {
      setRecords(j.records ?? []);
      setCounts(j.counts ?? { person: 0, company: 0 });
    }
    setLoading(false);
  }, [kind]);

  useEffect(() => {
    setLoading(true);
    setSelected(new Set());
    setQuery("");
    void load();
  }, [kind, load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return records;
    return records.filter((r) => {
      const d = r.data;
      return [d.person, d.company, d.domain, d.email, d.title, d.industry]
        .map((v) => String(v ?? "").toLowerCase())
        .join(" ")
        .includes(q);
    });
  }, [records, query]);

  const allFilteredSelected = filtered.length > 0 && filtered.every((r) => selected.has(r.id));
  const toggleAll = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        for (const r of filtered) next.delete(r.id);
      } else {
        for (const r of filtered) next.add(r.id);
      }
      return next;
    });
  };
  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  async function doRemove(recs: StoreRecordView[]) {
    setBusy(true);
    for (const r of recs) {
      await fetch(`/api/store/records?id=${encodeURIComponent(r.id)}`, { method: "DELETE" }).catch(() => {});
    }
    setBusy(false);
    setRemoveTarget(null);
    setSelected(new Set());
    await load();
    push(
      recs.length === 1 ? `Removed from ${noun}` : `Removed ${recs.length} from ${noun}`,
      `Tables and HubSpot keep their copies.`,
    );
  }

  async function openSendMenu() {
    setSendOpen((v) => !v);
    if (destTables === null) {
      const res = await fetch("/api/tables");
      const j = await res.json().catch(() => ({}));
      const tables = (j.tables ?? []) as DestTable[];
      setDestTables(tables.filter((t) => t.sourceType === FIND_KIND[kind]));
    }
  }

  async function sendToNew() {
    setSendOpen(false);
    setBusy(true);
    const res = await fetch("/api/store/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, recordIds: [...selected], mode: "new" }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      push("Couldn't send to a table", j.message ?? "Something went wrong.");
      return;
    }
    push("Sent to table", `${j.added} ${j.added === 1 ? "record" : "records"} sent to “${j.tableName}” · Free.`);
    router.push(`/app/tables/${j.tableId}`);
  }

  async function previewSend(table: DestTable) {
    setSendOpen(false);
    const res = await fetch("/api/store/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, recordIds: [...selected], mode: "existing", tableId: table.id, preview: true }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      push("Couldn't send to a table", j.message ?? "Something went wrong.");
      return;
    }
    setSendPlan({ tableId: table.id, tableName: j.tableName, total: j.total, added: j.added, skipped: j.skipped });
  }

  async function confirmSendExisting() {
    if (!sendPlan) return;
    setBusy(true);
    const res = await fetch("/api/store/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, recordIds: [...selected], mode: "existing", tableId: sendPlan.tableId }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    setSendPlan(null);
    if (!res.ok) {
      push("Couldn't send to a table", j.message ?? "Something went wrong.");
      return;
    }
    push("Sent to table", `${j.added} added to “${j.tableName}” · ${j.skipped} already in it · Free.`);
    router.push(`/app/tables/${j.tableId}`);
  }

  const selCount = selected.size;

  return (
    <div className="px-8 py-8">
      {/* Slim switcher (§3.3): the two shelves + search, nothing else. */}
      <div className="flex flex-wrap items-center gap-2">
        {(["person", "company"] as const).map((k) => (
          <Link
            key={k}
            href={k === "person" ? "/app/people" : "/app/companies"}
            className={`rounded-lg px-3 py-1.5 text-sm ${k === kind ? "bg-[#e2f4e8] font-semibold" : "hover:bg-[#f4f4f0]"}`}
          >
            {NOUN[k]} · {counts[k]}
          </Link>
        ))}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${noun.toLowerCase()}`}
          aria-label={`Search ${noun}`}
          className="ml-auto h-9 w-64 rounded-md border border-line bg-white px-3 text-sm outline-none focus:border-[#b9b7b0]"
        />
      </div>

      <h1 className="mt-6 text-2xl font-bold">
        {noun} · {counts[kind]} saved
      </h1>

      {loading ? (
        <p className="mt-5 text-sm text-ink-soft">Loading…</p>
      ) : records.length === 0 ? (
        <div className="mx-auto max-w-xl pt-16 text-center">
          <p className="text-base">
            {kind === "person"
              ? "People you save from a Find or a table live here"
              : "Companies you save from a Find or a table live here"}
          </p>
          <Link
            href={FIND_HREF[kind]}
            className="mt-5 inline-block rounded-lg bg-[#0a7a44] px-4 py-2 text-sm font-semibold text-white hover:bg-[#075c33]"
          >
            {kind === "person" ? "Find people" : "Find companies"}
          </Link>
        </div>
      ) : (
        <>
          {/* Selection bar — appears only while something is selected (C1 step 5). */}
          {selCount > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-line">
              <span className="text-sm font-semibold">{selCount} selected</span>
              <div className="relative" data-popover>
                <button
                  onClick={openSendMenu}
                  disabled={busy}
                  className="rounded-lg bg-[#0a7a44] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#075c33] disabled:opacity-50"
                >
                  Send to table
                </button>
                {sendOpen && (
                  <div className="animate-pop absolute left-0 top-full z-40 mt-1 w-72 rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-line">
                    <button
                      onClick={sendToNew}
                      className="block w-full rounded-xl px-3 py-2 text-left text-sm font-semibold hover:bg-cream"
                    >
                      New table
                    </button>
                    {(destTables ?? []).length === 0 && (
                      <div className="px-3 py-2 text-[13px] text-ink-soft">No {noun.toLowerCase()} tables yet</div>
                    )}
                    {(destTables ?? []).map((t) => (
                      <button
                        key={t.id}
                        onClick={() => void previewSend(t)}
                        className="block w-full truncate rounded-xl px-3 py-2 text-left text-sm hover:bg-cream"
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                onClick={() => void openRunPreview()}
                disabled={busy || runBusy}
                className="rounded-lg bg-[#0a7a44] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#075c33] disabled:opacity-50"
              >
                {RUN_ACTION[kind].label}
              </button>
              <button
                onClick={() => setRemoveTarget(records.filter((r) => selected.has(r.id)))}
                disabled={busy}
                className="rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-line hover:bg-cream disabled:opacity-50"
              >
                Remove
              </button>
              <button onClick={() => setSelected(new Set())} className="text-sm text-ink-soft hover:underline">
                Clear
              </button>
            </div>
          )}

          <p className="mt-5 text-sm text-ink-soft" aria-live="polite">
            {query.trim()
              ? `${filtered.length} of ${records.length}`
              : `${records.length} saved`}
          </p>

          {filtered.length === 0 ? (
            <div className="mt-8 text-center">
              <p className="text-sm">
                No one in {noun} matches “{query.trim()}”
              </p>
              <button onClick={() => setQuery("")} className="mt-3 text-sm font-medium text-[#0a7a44] hover:underline">
                Clear
              </button>
            </div>
          ) : (
            <div className="mt-3 overflow-hidden rounded-2xl bg-white ring-1 ring-line">
              <div className="flex items-center gap-3 border-b border-line bg-cream px-4 py-2.5">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={allFilteredSelected}
                  onChange={toggleAll}
                  className="h-4 w-4 accent-[#0a7a44]"
                />
                <span className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
                  {kind === "person" ? "Person" : "Company"}
                </span>
              </div>
              {filtered.map((r) => {
                const d = r.data;
                const name = displayName(kind, d);
                const sub = subLine(kind, d);
                const email = kind === "person" ? emailLine(d) : null;
                return (
                  <div key={r.id} className="flex items-start gap-3 border-b border-line px-4 py-3 last:border-b-0 hover:bg-[#f9f8f6]">
                    <input
                      type="checkbox"
                      aria-label={`Select ${name}`}
                      checked={selected.has(r.id)}
                      onChange={() => toggleOne(r.id)}
                      className="mt-1 h-4 w-4 shrink-0 accent-[#0a7a44]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{name || "—"}</div>
                      {sub && <div className="truncate text-sm text-ink-soft">{sub}</div>}
                      {d.domain && <div className="truncate text-sm text-ink-soft">{d.domain}</div>}
                      {email && <div className="mt-0.5 text-sm">{email}</div>}
                      <div className="mt-1 text-xs text-ink-soft">
                        {r.sourceLabel || r.source} · In {noun} since {fmtDay(r.createdAt)}
                        {r.hubspotId ? " · Synced to HubSpot" : ""}
                      </div>
                    </div>
                    <button
                      onClick={() => setRemoveTarget([r])}
                      className="shrink-0 rounded-lg px-2.5 py-1 text-[13px] text-ink-soft hover:bg-cream hover:text-ink"
                    >
                      Remove
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Remove confirm — plain words, consequence stated (C3 step 2). */}
      {removeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-line">
            <h2 className="text-base font-bold">
              {removeTarget.length === 1
                ? `Remove ${displayName(kind, removeTarget[0].data) || "this record"} from ${noun}?`
                : `Remove ${removeTarget.length} records from ${noun}?`}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Tables and HubSpot keep their copies. You can save them again from a Find or a table.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setRemoveTarget(null)}
                className="rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-line hover:bg-cream"
              >
                Cancel
              </button>
              <button
                onClick={() => void doRemove(removeTarget)}
                disabled={busy}
                className="rounded-lg bg-[#0a7a44] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#075c33] disabled:opacity-50"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send-to-existing-table confirm — the plan, quoted (SP-06). */}
      {sendPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-line">
            <h2 className="text-base font-bold">Send to “{sendPlan.tableName}”?</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {sendPlan.total} {sendPlan.total === 1 ? "record" : "records"} · {sendPlan.added} new to this table
              {sendPlan.skipped > 0 ? ` · ${sendPlan.skipped} already in it` : ""} · Free
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setSendPlan(null)}
                className="rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-line hover:bg-cream"
              >
                Cancel
              </button>
              <button
                onClick={() => void confirmSendExisting()}
                disabled={busy}
                className="rounded-lg bg-[#0a7a44] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#075c33] disabled:opacity-50"
              >
                Send
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Run-from-store confirm — the run-preview numbers (C1 step 6):
          per-row price, saved-result price, fresh/saved split, total,
          balance, not-found-free. A balance below the total is stated
          plainly and the run is refused — nothing runs silently partial. */}
      {runPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-line">
            <h2 className="text-base font-bold">
              {runPreview.actionLabel} · {runPreview.total} {RUN_ACTION[kind].noun}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {runPreview.freshPrice} {runPreview.freshPrice === 1 ? "credit" : "credits"} per row · Saved result{" "}
              {runPreview.cachedPrice} {runPreview.cachedPrice === 1 ? "credit" : "credits"}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
              {runPreview.fresh} new · {runPreview.cached} already saved · Total up to {runPreview.est} credits ·
              Your balance {runPreview.balance}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">Not found costs nothing.</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
              Results land in “{runPreview.tableName}”.
            </p>
            {runPreview.balance < runPreview.est && (
              <p className="mt-2 text-sm font-medium leading-relaxed text-[#b3261e]">
                Your balance of {runPreview.balance} credits is below the total of {runPreview.est} — top up before
                running.
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setRunPreview(null)}
                disabled={runBusy}
                className="rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-line hover:bg-cream"
              >
                Cancel
              </button>
              <button
                onClick={() => void confirmRun()}
                disabled={runBusy || runPreview.balance < runPreview.est}
                className="rounded-lg bg-[#0a7a44] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#075c33] disabled:opacity-50"
              >
                {runBusy ? "Running…" : `Run · up to ${runPreview.est} credits`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
