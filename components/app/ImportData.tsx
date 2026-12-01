"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useToasts } from "./Toasts";

interface TableOption { id: string; name: string; sourceType: string; _count: { rows: number } }
interface HubSpotListOption { listId: string; name: string; size?: number }

export default function ImportData({ initialTables, hubspotConnected }: { initialTables?: TableOption[]; hubspotConnected?: boolean }) {
  const router = useRouter();
  const { push } = useToasts();
  const fileRef = useRef<HTMLInputElement>(null);
  const [csvName, setCsvName] = useState("CSV import");
  const [csvText, setCsvText] = useState("");
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [tables, setTables] = useState<TableOption[]>(initialTables ?? []);
  const [tablesLoaded, setTablesLoaded] = useState(initialTables !== undefined);
  const [sourceId, setSourceId] = useState(initialTables?.[0]?.id ?? "");
  const [copyName, setCopyName] = useState("");

  // HubSpot import: the account's contact lists, loaded on demand.
  const [hsLists, setHsLists] = useState<HubSpotListOption[] | null>(null);
  const [hsError, setHsError] = useState("");
  const [hsListId, setHsListId] = useState("");
  const [hsName, setHsName] = useState("");

  useEffect(() => {
    if (!hubspotConnected) return;
    fetch("/api/integrations/hubspot/lists").then((r) => r.json()).then((j) => {
      if (j.error) { setHsError(j.error); setHsLists([]); return; }
      const lists: HubSpotListOption[] = j.lists ?? [];
      setHsLists(lists);
      if (lists[0]) { setHsListId(lists[0].listId); setHsName(lists[0].name); }
    }).catch(() => { setHsError("Could not load your HubSpot lists."); setHsLists([]); });
  }, [hubspotConnected]);

  async function submitHubSpot() {
    if (!hsListId) { push("No list selected", "Choose one of your HubSpot contact lists first."); return; }
    setBusy(true);
    const res = await fetch("/api/tables/import", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hubspotListId: hsListId, name: hsName || undefined }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { push("Import failed", j.error || ""); return; }
    push("HubSpot list imported", `Created table "${hsName}" with ${j.rows} rows - no credits charged.${j.skippedDuplicates ? ` ${j.skippedDuplicates} duplicate${j.skippedDuplicates === 1 ? "" : "s"} skipped - already in your workspace or repeated in the list.` : ""}`);
    router.push(`/app/tables/${j.tableId}`);
  }

  useEffect(() => {
    fetch("/api/tables").then((r) => r.json()).then((j) => {
      setTables(j.tables ?? []);
      setTablesLoaded(true);
      if (j.tables?.[0]) setSourceId((cur) => cur || j.tables[0].id);
    }).catch(() => { setTablesLoaded(true); });
  }, []);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setCsvFileName(file.name);
    setCsvName(file.name.replace(/\.csv$/i, ""));
  }

  async function submitCsv() {
    if (!csvText.trim()) { push("No CSV data yet", "Choose a .csv file or paste CSV content into the box below."); return; }
    setBusy(true);
    const res = await fetch("/api/tables/import", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: csvName, csv: csvText }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { push("Import failed", j.error || ""); return; }
    push("CSV imported", `Created table "${csvName}" with ${j.rows} rows - no credits charged.${j.skippedDuplicates ? ` ${j.skippedDuplicates} duplicate${j.skippedDuplicates === 1 ? "" : "s"} skipped - already in your workspace or repeated in the file.` : ""}`);
    router.push(`/app/tables/${j.tableId}`);
  }

  async function submitCopy() {
    if (!sourceId) { push("No source table selected", "This workspace has no tables to copy from yet."); return; }
    setBusy(true);
    const res = await fetch("/api/tables/import", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceTableId: sourceId, name: copyName || undefined }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { push("Copy failed", j.error || ""); return; }
    push("Table copied", `${j.rows} rows were added to the new table.${j.skippedDuplicates ? ` ${j.skippedDuplicates} duplicate${j.skippedDuplicates === 1 ? "" : "s"} skipped - already in another table in your workspace.` : ""}`);
    router.push(`/app/tables/${j.tableId}`);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">Import data</h1>
      <p className="mt-1 text-sm text-ink-soft">Add a list from your CRM or a CSV file, or pull rows from an existing BeeBlast table. Importing is free - credits are charged only when you run columns on the rows.</p>

      {/* CSV file - Clay "CSV file" row */}
      <div className="mt-6 rounded-[24px] bg-white p-6 ring-1 ring-line">
        <div className="font-bold">CSV file</div>
        <p className="mt-1 text-sm text-ink-soft">Upload a CSV of people or companies. The first row must be headers - Company, Domain, Name, Title, LinkedIn URL and Email are recognised automatically.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button onClick={() => fileRef.current?.click()} className="inline-flex h-8 items-center rounded-md bg-ink px-4 text-sm font-medium text-white">Choose CSV file</button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={onFile} className="hidden" />
          <span className="text-sm text-ink-soft">{csvFileName ?? "No file chosen"}</span>
        </div>
        <label className="mt-4 block">
          <span className="text-sm font-semibold">…or paste CSV</span>
          <textarea value={csvText} onChange={(e) => setCsvText(e.target.value)} rows={6} spellCheck={false}
            placeholder={"Company,Domain,Name,Title\nAcme Ltd,acme.co.uk,Jane Smith,HR Director"}
            className="mt-1.5 w-full rounded-2xl border border-line bg-cream px-3.5 py-2.5 font-mono text-xs outline-none" />
        </label>
        <label className="mt-3 block">
          <span className="text-sm font-semibold">Table name</span>
          <input value={csvName} onChange={(e) => setCsvName(e.target.value)} className="mt-1.5 h-8 w-full rounded-md border border-line bg-white px-2.5 text-sm outline-none focus:border-[#b9b7b0]" />
        </label>
        <button onClick={submitCsv} disabled={busy} className="mt-4 inline-flex h-8 items-center rounded-md bg-accent px-4 text-sm font-medium text-white disabled:opacity-50">
          {busy ? "Importing…" : "Import CSV - create table"}
        </button>
      </div>

      {/* HubSpot - import one of the connected account's contact lists */}
      {hubspotConnected && (
        <div className="mt-4 rounded-[24px] bg-white p-6 ring-1 ring-line">
          <div className="font-bold">HubSpot</div>
          <p className="mt-1 text-sm text-ink-soft">Import a contact list from your connected HubSpot account. The contacts become a table you can run find and verify columns on - and sync the results back to HubSpot from the table.</p>
          {hsLists === null ? (
            <p className="mt-3 text-sm text-ink-soft">Loading your HubSpot lists…</p>
          ) : hsError ? (
            <p className="mt-3 text-sm text-red-700">{hsError}</p>
          ) : hsLists.length === 0 ? (
            <p className="mt-3 text-sm text-ink-soft">No contact lists found in your HubSpot account.</p>
          ) : (
            <>
              <label className="mt-4 block">
                <span className="text-sm font-semibold">Contact list</span>
                <select
                  value={hsListId}
                  onChange={(e) => {
                    setHsListId(e.target.value);
                    const l = hsLists.find((x) => x.listId === e.target.value);
                    if (l) setHsName(l.name);
                  }}
                  className="mt-1.5 h-8 w-full rounded-md border border-line bg-white px-2.5 text-sm outline-none focus:border-[#b9b7b0]"
                >
                  {hsLists.map((l) => (
                    <option key={l.listId} value={l.listId}>{l.name}{typeof l.size === "number" ? ` - ${l.size} contacts` : ""}</option>
                  ))}
                </select>
              </label>
              <label className="mt-3 block">
                <span className="text-sm font-semibold">Table name</span>
                <input value={hsName} onChange={(e) => setHsName(e.target.value)} className="mt-1.5 h-8 w-full rounded-md border border-line bg-white px-2.5 text-sm outline-none focus:border-[#b9b7b0]" />
              </label>
              <button onClick={submitHubSpot} disabled={busy} className="mt-4 inline-flex h-8 items-center rounded-md bg-accent px-4 text-sm font-medium text-white disabled:opacity-50">
                {busy ? "Importing…" : "Import from HubSpot - create table"}
              </button>
            </>
          )}
        </div>
      )}

      {/* HubSpot door when NOT connected (AUD-276): the door is never
          absent — it leads to the connect flow instead of dead-ending. */}
      {!hubspotConnected && (
        <div className="mt-4 rounded-[24px] bg-white p-6 ring-1 ring-line">
          <div className="font-bold">HubSpot</div>
          <p className="mt-1 text-sm text-ink-soft">Connect HubSpot to import a contact list as a table — and to sync any table's results back to your contacts afterwards.</p>
          <Link href="/app/settings/connections?connect=hubspot" className="mt-4 inline-flex h-8 items-center rounded-md bg-ink px-4 text-sm font-medium text-white">
            Connect HubSpot
          </Link>
        </div>
      )}

      {/* BeeBlast table - reference "table" source row, renamed for our brand */}
      <div className="mt-4 rounded-[24px] bg-white p-6 ring-1 ring-line">
        <div className="font-bold">BeeBlast table</div>
        <p className="mt-1 text-sm text-ink-soft">Pull rows from an existing table as a one-time import - the copy becomes its own table you can enrich independently.</p>
        {!tablesLoaded ? (
          <p className="mt-3 text-sm text-ink-soft">Loading your tables…</p>
        ) : tables.length === 0 ? (
          <p className="mt-3 text-sm text-ink-soft">No tables yet - create one from Find companies / Find people first.</p>
        ) : (
          <>
            <label className="mt-4 block">
              <span className="text-sm font-semibold">Source table</span>
              <select value={sourceId} onChange={(e) => setSourceId(e.target.value)} className="mt-1.5 h-8 w-full rounded-md border border-line bg-white px-2.5 text-sm outline-none focus:border-[#b9b7b0]">
                {tables.map((t) => <option key={t.id} value={t.id}>{t.name} - {t._count.rows} rows</option>)}
              </select>
            </label>
            <label className="mt-3 block">
              <span className="text-sm font-semibold">New table name (optional)</span>
              <input value={copyName} onChange={(e) => setCopyName(e.target.value)} placeholder="Defaults to “<source> (import)”" className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm outline-none" />
            </label>
            <button onClick={submitCopy} disabled={busy} className="mt-4 inline-flex h-8 items-center rounded-md bg-accent px-4 text-sm font-medium text-white disabled:opacity-50">
              {busy ? "Copying…" : "Copy rows - create table"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
