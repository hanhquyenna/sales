"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useToasts } from "./Toasts";
import type { StoreKind } from "@/lib/store-shared";
import { BALANCE_UPDATED_EVENT } from "@/lib/shell-data";
import { fieldValue, type RecordData } from "@/lib/record-fields";
import RecordPanel, { mergeRecordEdit, type RecordView as StoreRecordView } from "./record/RecordPanel";

// AUD-287 Slice 2: the Companies/People sections ARE the saved store
// (brief §3.3). One component renders both shelves: the live count
// header, search, record rows, remove, and send-to-table. Slice 3 adds
// the run-from-store actions — Find work emails (people) / Enrich
// companies (companies) — which stage a table from the selection and
// run it through the normal per-row run route. Slice 4 adds Sync to
// HubSpot (brief §5 / Flow C3 step 4, C4 sync leg): the control syncs
// the selection when one exists, else the whole shelf (the current
// filtered set when a search is active); the confirm quotes the
// preview counts and states Free; the result toast carries the real
// counts. Unconnected workspaces get the connect door (HubSpot logo +
// "Connect HubSpot", scopes stated before the redirect) in the same
// spot — never a sync button that fails after the click. A connect
// started from the store saves the selection first, so it is intact
// on return.
//
// Removing is PLAIN REMOVE (brief §8 Q1 default — the owner's answer
// is still outstanding): the record leaves the store, tables and
// HubSpot keep their copies, and it can be saved again from a later
// Find or table. The confirm states that consequence in plain words.
// Sending is FREE and lands the caller in the table (C1 step 7 /
// C3 step 3); an existing-table send quotes its plan first (SP-06).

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

function displayName(kind: StoreKind, data: RecordData): string {
  return fieldValue(data, kind === "person" ? "person" : "company").trim();
}

function recordSummary(kind: StoreKind, data: RecordData): string {
  const keys = kind === "person" ? ["title", "company"] : ["industry", "size"];
  return keys.map((key) => fieldValue(data, key).trim()).filter(Boolean).join(kind === "person" ? " at " : ", ");
}

function emailDetails(data: RecordData) {
  const email = fieldValue(data, "email").trim();
  if (!email) return null;
  const status = fieldValue(data, "emailStatus").trim().toLowerCase();
  const label = status === "verified" ? "Verified" : status === "invalid" ? "Invalid" : "Found";
  const color = status === "verified" ? "bg-[#0a7a44]" : status === "invalid" ? "bg-[#b3261e]" : "bg-[#71717a]";
  return { email, label, color };
}

export default function StoreView({ kind }: { kind: StoreKind }) {
  const router = useRouter();
  const { push } = useToasts();
  const noun = NOUN[kind];
  const [records, setRecords] = useState<StoreRecordView[]>([]);
  const [counts, setCounts] = useState<{ person: number; company: number }>({ person: 0, company: 0 });
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [panelId, setPanelId] = useState<string | null>(null);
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
  // AUD-287 Slice 4: HubSpot sync state. hubspotConnected + lastSync
  // come from /api/store/records (the same wording family as the
  // table view's "Last synced …" line). syncPreview is the
  // hubspot-sync preview — the counts the confirm quotes before
  // anything is pushed.
  const [hubspotConnected, setHubspotConnected] = useState(false);
  const [lastSync, setLastSync] = useState<null | { at: string; updated: number; created: number }>(null);
  const [syncPreview, setSyncPreview] = useState<null | {
    total: number; toUpdate: number; toCreate: number; unchanged: number;
    skipped: { reason: string; count: number }[];
  }>(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);

  // A connect started from the store saves the selection first
  // (Flow C3 step 4, Tom's variant): it is restored on return.
  const selectionKey = `store-sync-selection-${kind}`;
  function stashSelection(ids: string[]) {
    try { sessionStorage.setItem(selectionKey, JSON.stringify(ids)); } catch { /* storage unavailable */ }
  }
  function restoreSelection(): string[] {
    try {
      const raw = sessionStorage.getItem(selectionKey);
      sessionStorage.removeItem(selectionKey);
      const ids = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(ids) ? ids.filter((v): v is string => typeof v === "string") : [];
    } catch { return []; }
  }

  // LAND-41: the companies→people bridge from the STORE (owner's
  // 1 Dec store spec) — the store equivalent of a Companies table's
  // "Find people" (LAND-27, tables only until now). The chosen
  // company records' ids are stashed for FindForm's ?fromStore=1
  // load, which turns them into Target companies through the same
  // rows → terms path the table bridge uses.
  function openFindPeople(recordIds: string[]) {
    try {
      sessionStorage.setItem("beeblast:find-people-from-store", JSON.stringify(recordIds));
    } catch { /* storage unavailable — FindForm loads the whole shelf */ }
    router.push("/app/find/people?fromStore=1");
  }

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
    // LAND-52 (AUD-387): the run itself is ONE RouterJob — the same
    // door as a run started in the table, with the same charges,
    // cache and write-back. The worker executes it and the results
    // land in the staged table; we poll the job, then read its real
    // totals back.
    // AUD-312: the job's rows carry each result + charge — collect
    // them so the table the run lands in can show its "Last run"
    // line (AUD-276) exactly like a run started in the table. The
    // counts below use recordRun's own status sets (found/verified/
    // done, invalid separate). The summary is stashed in
    // sessionStorage for the table page to pick up on mount.
    const ran: Array<{ status?: string }> = [];
    let chargedTotal = 0;
    try {
      const jobRes = await fetch("/api/router-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId: j.tableId, columnId: j.columnId, rowIds: j.rowIds }),
      });
      const jobJson = await jobRes.json().catch(() => ({}));
      if (!jobRes.ok || !jobJson.jobId) {
        setRunBusy(false);
        setRunPreview(null);
        push("Couldn't start the run", jobJson.error ?? "Something went wrong.");
        return;
      }
      const jobId = jobJson.jobId as string;
      let job: any = null;
      for (let i = 0; i < 160; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        const g = await fetch(`/api/router-jobs?tableId=${j.tableId}`).then((x) => x.json()).catch(() => ({}));
        job = (g.jobs ?? []).find((x: any) => x.id === jobId) ?? null;
        if (job && (job.status === "done" || job.status === "failed" || job.status === "waiting_external")) break;
      }
      if (job && job.status === "done") {
        const d = await fetch(`/api/router-jobs?jobId=${jobId}`).then((x) => x.json()).catch(() => ({}));
        const detailRows: Array<{ result?: { status?: string } }> = Array.isArray(d.rows) ? d.rows : [];
        for (const r of detailRows) if (r.result) ran.push(r.result);
        chargedTotal = d.job?.charged ?? job.charged ?? 0;
      }
    } catch {
      /* the job may still complete in the table — it opens either way */
    }
    if (ran.length > 0) {
      const found = ran.filter((r) => r.status === "found" || r.status === "verified" || r.status === "done").length;
      const invalid = ran.filter((r) => r.status === "invalid").length;
      try {
        sessionStorage.setItem(
          `beeblast:tableview:lastrun:${j.tableId}`,
          JSON.stringify({ label: j.actionLabel ?? a.label, found, invalid, total: ran.length, charged: chargedTotal, sandbox: false }),
        );
      } catch { /* storage unavailable — the table just opens without the line */ }
    }
    // OBS-3: the sidebar balance is a page-load snapshot and the run
    // just charged — publish the fresh balance before navigating, so
    // the sidebar shows the new value the moment the table lands
    // instead of waiting for a reload. (The table's own refreshBalance
    // only updates the table chip, not the sidebar.)
    try {
      const bRes = await fetch("/api/workspace");
      const bJson = await bRes.json().catch(() => ({}));
      if (bRes.ok && typeof bJson.balance === "number") {
        window.dispatchEvent(new CustomEvent(BALANCE_UPDATED_EVENT, { detail: { balance: bJson.balance } }));
      }
    } catch { /* sidebar keeps the old value until the next load */ }
    setRunBusy(false);
    setRunPreview(null);
    push("Running — opening your table", `The ${a.label.toLowerCase()} results land in “${j.tableName}”.`);
    router.push(`/app/tables/${j.tableId}`);
  }

  // AUD-287 Slice 4: the store -> HubSpot sync (Flow C3 step 4 /
  // C4 sync leg). Scope = the selection when one exists, else the
  // current filtered set (all records when no search is active) —
  // the confirm quotes the exact count either way. The preview is
  // read-only; the confirm states scope + Free before the click, and
  // the result toast carries the real counts. Syncing is free — no
  // credits are charged, ever.
  async function openSyncPreview() {
    const ids = selected.size > 0 ? [...selected] : filtered.map((r) => r.id);
    if (ids.length === 0) return;
    const res = await fetch("/api/store/hubspot-sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, recordIds: ids, preview: true }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (j.code === "not_connected") { setConnectOpen(true); return; }
      push("Couldn't check HubSpot", j.error ?? "Something went wrong.");
      return;
    }
    setSyncPreview(j);
  }

  async function confirmSync() {
    if (!syncPreview) return;
    const ids = selected.size > 0 ? [...selected] : filtered.map((r) => r.id);
    setSyncBusy(true);
    const res = await fetch("/api/store/hubspot-sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, recordIds: ids }),
    });
    const j = await res.json().catch(() => ({}));
    setSyncBusy(false);
    setSyncPreview(null);
    if (!res.ok) {
      if (j.code === "not_connected") { setConnectOpen(true); return; }
      push("HubSpot sync failed", j.error ?? "Something went wrong.");
      return;
    }
    // The pushed records show "Synced to HubSpot" on the row at once:
    // the response names them, so the view merges the link in without
    // a reload (and without a refetch).
    if (Array.isArray(j.syncedRecordIds) && j.syncedRecordIds.length > 0) {
      const done = new Set<string>(j.syncedRecordIds as string[]);
      setRecords((prev) => prev.map((r) => (done.has(r.id) ? { ...r, hubspotId: r.hubspotId || "synced" } : r)));
    }
    if (j.syncedAt) setLastSync({ at: j.syncedAt, updated: j.updated ?? 0, created: j.created ?? 0 });
    setSelected(new Set());
    if ((j.updated ?? 0) === 0 && (j.created ?? 0) === 0 && (j.unchanged ?? 0) > 0) {
      push("Nothing to send — already up to date", "Every selected record is already up to date in HubSpot.");
      return;
    }
    const parts: string[] = [];
    if (j.updated) parts.push(`${j.updated} updated`);
    if (j.created) parts.push(`${j.created} created`);
    for (const s of (j.skipped ?? []) as { reason: string; count: number }[]) {
      parts.push(`${s.count} skipped (${s.reason})`);
    }
    push("Synced to HubSpot", parts.join(", "));
  }

  const load = useCallback(async () => {
    const res = await fetch(`/api/store/records?kind=${kind}`);
    const j = await res.json().catch(() => ({}));
    if (res.ok) {
      setRecords(j.records ?? []);
      setCounts(j.counts ?? { person: 0, company: 0 });
      setHubspotConnected(Boolean(j.hubspotConnected));
      setLastSync(j.lastSync ?? null);
    }
    setLoading(false);
  }, [kind]);

  useEffect(() => {
    setLoading(true);
    setSelected(new Set(restoreSelection()));
    setQuery("");
    setPanelId(null);
    void load();
  }, [kind, load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return records;
    return records.filter((r) => {
      const d = r.data;
      return ["person", "company", "domain", "email", "title", "industry"]
        .map((key) => fieldValue(d, key).toLowerCase())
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
    setPanelId((current) => recs.some((record) => record.id === current) ? null : current);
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
    push("Sent to table", `${j.added} ${j.added === 1 ? "record" : "records"} sent to “${j.tableName}”.`);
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
    push("Sent to table", `${j.added} added to “${j.tableName}”, ${j.skipped} already in it.`);
    router.push(`/app/tables/${j.tableId}`);
  }

  const selCount = selected.size;
  const savedCount = counts[kind];
  const savedNoun = savedCount === 1 ? kind : noun.toLowerCase();

  return (
    <div className={`px-8 py-8 ${panelId ? "xl:mr-[380px]" : ""}`}>
      {/* Slim switcher (§3.3): the two shelves + search, nothing else. */}
      <div className="flex flex-wrap items-center gap-2">
        {(["person", "company"] as const).map((k) => (
          <Link
            key={k}
            href={k === "person" ? "/app/people" : "/app/companies"}
            className={`rounded-lg px-3 py-1.5 text-sm ${k === kind ? "bg-[#e2f4e8] font-semibold" : "hover:bg-[#f4f4f0]"}`}
          >
            {NOUN[k]} ({counts[k]})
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
        {savedCount} {savedNoun} saved
      </h1>

      {/* LAND-41 (owner's 1 Dec store spec): the store's own Find and
          Upload doors. Find opens the matching Find flow with the
          save target pre-set to this store (?toStore=1 — the save
          panel starts on "Save to {noun}" and its first block is the
          "How many results would you like to save?" setup). Upload
          opens the one CSV importer with this store as the preset
          destination — the same door Home's Import dropdown uses.
          On the Companies shelf, Find people is the store bridge:
          with no selection it scopes to the shelf's current set (the
          filtered set while a search is active); with a selection
          the selection bar carries it instead, like Sync. */}
      {!loading && records.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link
            href={`${FIND_HREF[kind]}?toStore=1`}
            className="rounded-lg bg-[#0a7a44] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#075c33]"
          >
            {kind === "person" ? "Find people" : "Find companies"}
          </Link>
          <Link
            href={`/app/import?destination=${kind === "person" ? "people" : "companies"}`}
            title={`Upload a CSV — its rows are added to ${noun}, refreshed never duplicated.`}
            className="rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-line hover:bg-cream"
          >
            Upload CSV
          </Link>
          {kind === "company" && selCount === 0 && (
            <button
              onClick={() => openFindPeople(filtered.map((r) => r.id))}
              disabled={filtered.length === 0}
              title="Open Find People with these companies as the target companies."
              className="rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-line hover:bg-cream disabled:opacity-50"
            >
              Find people
            </button>
          )}
        </div>
      )}

      {/* AUD-287 Slice 4: the sync control + last-sync line (same
          wording family as tables). With nothing selected it syncs
          the whole shelf; with a selection the bar below carries it
          instead, so the two never show at once. */}
      {!loading && records.length > 0 && selCount === 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {hubspotConnected ? (
            <button
              onClick={() => void openSyncPreview()}
              disabled={syncBusy || filtered.length === 0}
              title="Push these records to your HubSpot contacts — matches update, new records are created. Syncing is free."
              className="flex items-center gap-1.5 rounded-lg bg-[#e8590c] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#d9480f] disabled:opacity-50"
            >
              {syncBusy ? "Syncing…" : `Sync to HubSpot, ${filtered.length === records.length ? `all ${records.length}` : `${filtered.length} of ${records.length}`}, Free`}
            </button>
          ) : (
            <button
              onClick={() => setConnectOpen(true)}
              title="Connect HubSpot — then these records can sync to your contacts. Syncing is free."
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-line hover:bg-cream"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logos/hubspot.svg" alt="" className="h-3.5 w-3.5" />
              Connect HubSpot
            </button>
          )}
          {lastSync && (
            <span className="text-xs text-ink-soft">
              Last synced {new Date(lastSync.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}, {lastSync.updated} updated{lastSync.created ? `, ${lastSync.created} created` : ""}
            </span>
          )}
        </div>
      )}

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
            href={`${FIND_HREF[kind]}?toStore=1`}
            className="mt-5 inline-block rounded-lg bg-[#0a7a44] px-4 py-2 text-sm font-semibold text-white hover:bg-[#075c33]"
          >
            {kind === "person" ? "Find people" : "Find companies"}
          </Link>
          <Link
            href={`/app/import?destination=${kind === "person" ? "people" : "companies"}`}
            className="ml-2 mt-5 inline-block rounded-lg px-4 py-2 text-sm font-medium ring-1 ring-line hover:bg-cream"
          >
            Upload CSV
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
              {kind === "company" && (
                <button
                  onClick={() => openFindPeople([...selected])}
                  disabled={busy}
                  title="Open Find People with the selected companies as the target companies."
                  className="rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-line hover:bg-cream disabled:opacity-50"
                >
                  Find people
                </button>
              )}
              {hubspotConnected ? (
                <button
                  onClick={() => void openSyncPreview()}
                  disabled={busy || syncBusy}
                  title="Push the selected records to your HubSpot contacts — matches update, new records are created. Syncing is free."
                  className="rounded-lg bg-[#e8590c] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#d9480f] disabled:opacity-50"
                >
                  {syncBusy ? "Syncing…" : "Sync to HubSpot"}
                </button>
              ) : (
                <button
                  onClick={() => setConnectOpen(true)}
                  disabled={busy}
                  title="Connect HubSpot — then the selected records can sync to your contacts. Syncing is free."
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-line hover:bg-cream disabled:opacity-50"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/logos/hubspot.svg" alt="" className="h-3.5 w-3.5" />
                  Connect HubSpot
                </button>
              )}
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
                const summary = recordSummary(kind, d);
                const email = kind === "person" ? emailDetails(d) : null;
                const panelOpen = panelId === r.id;
                return (
                  <div
                    key={r.id}
                    onClick={() => setPanelId(r.id)}
                    className={`flex cursor-pointer items-start gap-3 border-b border-line px-4 py-3 last:border-b-0 ${panelOpen ? "bg-[#f4f4f5] hover:bg-[#e4e4e7] dark:bg-[#27272a] dark:hover:bg-[#3f3f46]" : "hover:bg-[#f9f8f6]"}`}
                  >
                    <input
                      type="checkbox"
                      aria-label={`Select ${name}`}
                      checked={selected.has(r.id)}
                      onClick={(event) => event.stopPropagation()}
                      onChange={() => toggleOne(r.id)}
                      className="mt-1 h-4 w-4 shrink-0 accent-[#0a7a44]"
                    />
                    <div className="min-w-0 flex-1">
                      <button type="button" aria-expanded={panelOpen} className="block max-w-full truncate text-left font-semibold hover:underline">{name || "Not found"}</button>
                      {summary && <div className="truncate text-sm text-ink">{summary}</div>}
                      {email && (
                        <div className="mt-0.5 flex items-center gap-2 text-sm text-ink">
                          <span className="truncate">{email.email}</span>
                          <span className="inline-flex shrink-0 items-center gap-1">
                            <span aria-hidden="true" className={`size-2 rounded-full ${email.color}`} />
                            {email.label}
                          </span>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        setRemoveTarget([r]);
                      }}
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

      {panelId && (
        <RecordPanel
          key={panelId}
          initialId={panelId}
          onClose={() => setPanelId(null)}
          onSaved={(updated, key) => setRecords((current) => current.map((record) => mergeRecordEdit(record, updated, key)))}
        />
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
              {sendPlan.total} {sendPlan.total === 1 ? "record" : "records"}, {sendPlan.added} new to this table
              {sendPlan.skipped > 0 ? `, ${sendPlan.skipped} already in it` : ""}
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
              {runPreview.actionLabel}, {runPreview.total} {RUN_ACTION[kind].noun}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {runPreview.freshPrice} {runPreview.freshPrice === 1 ? "credit" : "credits"} per row, Saved result{" "}
              {runPreview.cachedPrice} {runPreview.cachedPrice === 1 ? "credit" : "credits"}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
              {runPreview.fresh} new, {runPreview.cached} already saved, Total up to {runPreview.est} credits, your balance {runPreview.balance}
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
                {runBusy ? "Running…" : `Run, up to ${runPreview.est} credits`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HubSpot sync confirm — the preview counts, quoted before
          anything is pushed (C3 step 4): scope + Free + the
          update/create/unchanged/skipped split. A preview with
          nothing to push is a plain statement, not a sync button. */}
      {syncPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-line">
            <h2 className="text-base font-bold">
              Sync {syncPreview.total} {syncPreview.total === 1 ? (kind === "person" ? "person" : "company") : noun.toLowerCase()} to HubSpot
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {syncPreview.toUpdate} to update, {syncPreview.toCreate} to create
              {syncPreview.unchanged > 0 ? `, ${syncPreview.unchanged} already up to date` : ""}
              {syncPreview.skipped.map((s) => `, ${s.count} skipped (${s.reason})`).join("")}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
              Free, via your default connection. Syncing is free — no credits are charged.
            </p>
            {syncPreview.toUpdate === 0 && syncPreview.toCreate === 0 && (
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Nothing to send — already up to date.
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setSyncPreview(null)}
                disabled={syncBusy}
                className="rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-line hover:bg-cream"
              >
                {syncPreview.toUpdate === 0 && syncPreview.toCreate === 0 ? "Close" : "Cancel"}
              </button>
              {syncPreview.toUpdate + syncPreview.toCreate > 0 && (
                <button
                  onClick={() => void confirmSync()}
                  disabled={syncBusy}
                  className="rounded-lg bg-[#e8590c] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#d9480f] disabled:opacity-50"
                >
                  {syncBusy ? "Syncing…" : "Sync to HubSpot, Free"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Connect door (Flow C3 step 4, Tom's variant): the scopes
          HubSpot needs are stated before any redirect, and the
          selection is stashed first so it is intact on return. */}
      {connectOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-line">
            <h2 className="flex items-center gap-2 text-base font-bold">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logos/hubspot.svg" alt="" className="h-5 w-5" />
              Connect HubSpot
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              HubSpot needs contacts read and write access to sync these records. Your key is stored in your
              workspace and is never shared. Syncing itself is free — no credits are charged.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setConnectOpen(false)}
                className="rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-line hover:bg-cream"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  stashSelection([...selected]);
                  setConnectOpen(false);
                  router.push("/app/settings/connections?connect=hubspot");
                }}
                className="rounded-lg bg-[#e8590c] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#d9480f]"
              >
                Connect HubSpot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
