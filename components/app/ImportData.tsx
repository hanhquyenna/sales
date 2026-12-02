"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useToasts } from "./Toasts";
import { parseCsv } from "@/lib/csv";
import { CSV_TARGET_FIELDS, allowedTargets, suggestTargetFor } from "@/lib/csv-fields";

interface TableOption { id: string; name: string; sourceType: string; _count: { rows: number } }
interface HubSpotListOption { listId: string; name: string; size?: number }

// AUD-322/324: the CSV's destination — a new table, or the saved store
// (People / Companies, the AUD-323 Audiences equivalent per the owner's
// 2 Dec decision: "Use our stores — Add to People / Add to Companies").
type CsvDestination = "table" | "person" | "company";

export default function ImportData({ initialTables, hubspotConnected }: { initialTables?: TableOption[]; hubspotConnected?: boolean }) {
  const router = useRouter();
  const { push } = useToasts();
  const fileRef = useRef<HTMLInputElement>(null);
  const [csvName, setCsvName] = useState("CSV import");
  const [csvText, setCsvText] = useState("");
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [destination, setDestination] = useState<CsvDestination>("table");
  const crmRef = useRef<HTMLDivElement>(null);

  // AUD-324: the column-mapping step. The mapping is seeded from the
  // auto-map suggestions each time the detected headers change (or the
  // destination changes, which changes the fields on offer).
  const parsedCsv = useMemo(() => {
    try { return csvText.trim() ? parseCsv(csvText) : []; } catch { return []; }
  }, [csvText]);
  const csvHeaders = parsedCsv.length >= 1 ? parsedCsv[0] : [];
  const csvSample = parsedCsv.length >= 2 ? parsedCsv[1] : [];
  const headerKey = csvHeaders.join("\u0001");
  const [mapping, setMapping] = useState<Array<string | null> | null>(null);
  const [mappingKey, setMappingKey] = useState("");
  useEffect(() => {
    const key = `${headerKey}::${destination}`;
    if (csvHeaders.length === 0) { setMapping(null); setMappingKey(""); return; }
    if (key !== mappingKey) {
      setMapping(csvHeaders.map((h) => suggestTargetFor(h, destination)));
      setMappingKey(key);
    }
  }, [headerKey, destination, mappingKey, csvHeaders]);

  // Deep links from the Home Import-data dropdown (AUD-322/325):
  // ?destination=people|companies presets the CSV destination;
  // ?section=crm scrolls the Import-from-CRM section into view.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const d = q.get("destination");
    if (d === "people") setDestination("person");
    else if (d === "companies") setDestination("company");
    if (q.get("section") === "crm") {
      const t = setTimeout(() => crmRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
      return () => clearTimeout(t);
    }
  }, []);

  const dupTargets = useMemo(() => {
    if (!mapping) return [];
    const counts = new Map<string, number>();
    for (const m of mapping) if (m) counts.set(m, (counts.get(m) ?? 0) + 1);
    return [...counts.entries()].filter(([, n]) => n > 1).map(([k]) => k);
  }, [mapping]);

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
    if (mapping && mapping.every((m) => m === null)) {
      push("Nothing to import", "Every column is set to “Do not import” — map at least one column to a field first.");
      return;
    }
    setBusy(true);
    const res = await fetch("/api/tables/import", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: csvName, csv: csvText,
        ...(mapping ? { mapping } : {}),
        ...(destination !== "table" ? { destination } : {}),
      }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { push("Import failed", j.error || ""); return; }
    if (j.store) {
      const noun = j.store === "person" ? "People" : "Companies";
      push(`Added to ${noun}`,
        `${j.added} new ${j.added === 1 ? "record" : "records"} added to ${noun} - no credits charged.` +
        `${j.alreadyOwned ? ` ${j.alreadyOwned} already in ${noun} — refreshed, not duplicated.` : ""}` +
        `${j.unkeyed ? ` ${j.unkeyed} had no email, LinkedIn or company domain — saved, but they can't be recognised as duplicates later.` : ""}`);
      router.push(j.store === "person" ? "/app/people" : "/app/companies");
      return;
    }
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
        <p className="mt-1 text-sm text-ink-soft">Upload a CSV of people or companies. The first row must be headers — you map each column to a field before anything is imported.</p>
        {/* AUD-322: where the rows land — a new table, or the saved
            store (People / Companies). */}
        <div className="mt-4">
          <span className="text-sm font-semibold">Save to</span>
          <div className="mt-1.5 inline-flex flex-wrap gap-1 rounded-full bg-[#f0f0ea] p-0.5 dark:bg-[#222221]">
            {([
              ["table", "New table"],
              ["person", "Add to People"],
              ["company", "Add to Companies"],
            ] as Array<[CsvDestination, string]>).map(([d, label]) => (
              <button key={d} onClick={() => setDestination(d)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${destination === d ? "bg-white text-ink shadow-sm dark:bg-[#2c2c2b] dark:text-[#f2f1ec]" : "text-ink-soft dark:text-[#a3a29b]"}`}>
                {label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm text-ink-soft">
            {destination === "table" && "The rows become a new table you can run columns on."}
            {destination === "person" && "The rows are added to your People store. People already in People are refreshed, never duplicated."}
            {destination === "company" && "The rows are added to your Companies store. Companies already in Companies are refreshed, never duplicated."}
          </p>
        </div>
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
        {/* AUD-324: the mapping step — detected columns, each mapped to
            a field (or ignored) before the import runs. */}
        {parsedCsv.length >= 2 && mapping && (
          <div className="mt-5 border-t border-line pt-4">
            <div className="text-sm font-semibold">Map your columns</div>
            <p className="mt-1 text-sm text-ink-soft">
              {destination === "table"
                ? "Match each CSV column to a field. A column can also stay as its own column, or be left out entirely."
                : `Only ${destination === "person" ? "People" : "Companies"} fields can be saved to the store — columns without a matching field are left out.`}
            </p>
            <div className="mt-3 divide-y divide-line/70">
              {csvHeaders.map((h, i) => (
                <div key={`${i}-${h}`} className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{h || "(no header)"}</div>
                    {csvSample[i] ? <div className="truncate text-xs text-ink-soft">e.g. {csvSample[i]}</div> : null}
                  </div>
                  <span className="hidden text-ink-soft sm:block" aria-hidden="true">→</span>
                  <select
                    aria-label={`Map column ${h}`}
                    value={mapping[i] ?? ""}
                    onChange={(e) => {
                      const v = e.target.value;
                      setMapping((m) => (m ? m.map((x, j) => (j === i ? (v === "" ? null : v) : x)) : m));
                    }}
                    className="h-8 w-full rounded-md border border-line bg-white px-2.5 text-sm outline-none focus:border-[#b9b7b0] sm:w-60"
                  >
                    <option value="">Do not import</option>
                    {CSV_TARGET_FIELDS.filter((f) => allowedTargets(destination).includes(f.key)).map((f) => (
                      <option key={f.key} value={f.key}>{f.label}</option>
                    ))}
                    {destination === "table" && <option value="custom">Keep as its own column</option>}
                  </select>
                </div>
              ))}
            </div>
            {dupTargets.length > 0 && (
              <p className="mt-2 text-sm text-ink-soft">
                Two columns map to {dupTargets.map((k) => CSV_TARGET_FIELDS.find((f) => f.key === k)?.label ?? k).join(", ")} — only the first will be kept.
              </p>
            )}
          </div>
        )}
        {destination === "table" && (
          <label className="mt-3 block">
            <span className="text-sm font-semibold">Table name</span>
            <input value={csvName} onChange={(e) => setCsvName(e.target.value)} className="mt-1.5 h-8 w-full rounded-md border border-line bg-white px-2.5 text-sm outline-none focus:border-[#b9b7b0]" />
          </label>
        )}
        <button onClick={submitCsv} disabled={busy} className="mt-4 inline-flex h-8 items-center rounded-md bg-accent px-4 text-sm font-medium text-white disabled:opacity-50">
          {busy ? "Importing…" : destination === "table" ? "Import CSV - create table" : destination === "person" ? "Import CSV - add to People" : "Import CSV - add to Companies"}
        </button>
      </div>

      {/* AUD-325: Import from CRM — the generic CRM door. It lists only
          the CRMs we genuinely integrate with today (HubSpot) and states
          each one's real connection state; connecting happens in
          Settings → Connections, never faked here. */}
      <div ref={crmRef} id="crm" className="mt-4 scroll-mt-6 rounded-[24px] bg-white p-6 ring-1 ring-line">
        <div className="font-bold">Import from CRM</div>
        <p className="mt-1 text-sm text-ink-soft">Import a list from a CRM you use. We support these CRMs today:</p>
        <div className="mt-4 border-t border-line pt-4">
          <div className="flex items-center justify-between gap-3">
            <div className="font-semibold">HubSpot</div>
            <span className="text-sm text-ink-soft">{hubspotConnected ? "Connected" : "Not connected"}</span>
          </div>
      {hubspotConnected && (
        <>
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
        </>
      )}

      {/* HubSpot door when NOT connected (AUD-276): the door is never
          absent — it leads to the connect flow instead of dead-ending. */}
      {!hubspotConnected && (
        <>
          <p className="mt-1 text-sm text-ink-soft">Connect HubSpot to import a contact list as a table — and to sync any table's results back to your contacts afterwards.</p>
          <Link href="/app/settings/connections?connect=hubspot" className="mt-4 inline-flex h-8 items-center rounded-md bg-ink px-4 text-sm font-medium text-white">
            Connect HubSpot
          </Link>
        </>
      )}
        </div>
      </div>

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
