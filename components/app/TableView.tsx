"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ACTIONS, COLUMN_ACTIONS, UPGRADES, fmtCredits, type ActionKey } from "@/lib/pricing";
import { useToasts } from "./Toasts";
import { usePopoverDismiss } from "./usePopoverDismiss";

export interface RowData { id: string; position: number; data: Record<string, any> }
interface ColDef { id: string; actionKey: string; label: string }

const BASE_ORDER = ["company", "domain", "industry", "size", "location", "type", "description", "person", "title", "seniority", "linkedin"];
const BASE_LABELS: Record<string, string> = {
  company: "Company", domain: "Domain", industry: "Industry", size: "Size", location: "Location",
  type: "Type", description: "Description", person: "Name", title: "Title", seniority: "Seniority", linkedin: "LinkedIn URL",
};
const TOOLS_TABS = ["For you", "Sources", "Enrich", "Signals", "Exports"] as const;

// Provider grouping for the Enrich tab's "Browse by provider" section -
// provider names come from the action descriptions in lib/pricing.ts.
const PROVIDER_GROUPS: Array<[string, ActionKey[]]> = [
  ["Icypeas", ["find_email"]],
  ["Findymail", ["find_email"]],
  ["MillionVerifier", ["verify_email"]],
  ["People Data Labs", ["enrich_person", "enrich_company"]],
  ["Companies House", ["enrich_company"]],
  ["More providers", ["find_mobile"]],
];

function StatusPill({ result, running, progress }: { result?: any; running?: boolean; progress?: number }) {
  if (running) return <span className="pill pill-yellow">Running · {progress ?? 0}%</span>;
  if (!result) return <span className="pill pill-grey">Not run</span>;
  let pill: React.ReactNode = null;
  if (result.status === "found") pill = <span className="pill pill-green">✓ Found</span>;
  else if (result.status === "verified") pill = <span className="pill pill-green">✓ Verified</span>;
  else if (result.status === "done") pill = <span className="pill pill-green">✓ Enriched</span>;
  else if (result.status === "invalid") pill = <span className="pill pill-red">Invalid</span>;
  else pill = <span className="pill pill-red">Not found</span>;
  return (
    <span className="flex max-w-[260px] items-center gap-1.5 whitespace-nowrap">
      {result.value && <span className="truncate">{result.value}</span>}
      {pill}
      {result.cached && <span className="pill pill-cache">CACHE</span>}
      {result.sandbox && <span className="tag-beta">SANDBOX</span>}
      {result.demo && <span className="tag-beta">SAMPLE</span>}
    </span>
  );
}

export default function TableView({
  table, initialRows, initialColumns,
}: {
  table: { id: string; name: string; sourceType: string };
  initialRows: RowData[];
  initialColumns: ColDef[];
}) {
  const router = useRouter();
  const { push } = useToasts();
  const [rows, setRows] = useState(initialRows);
  const [columns, setColumns] = useState(initialColumns);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [toolsTab, setToolsTab] = useState<(typeof TOOLS_TABS)[number]>("For you");
  const [runningCell, setRunningCell] = useState<{ col: string; row: string; progress: number } | null>(null);
  const [runningCol, setRunningCol] = useState<string | null>(null);
  const stopRef = useRef(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  // Tools panel (F6): working search, sub-tabs, favorites, enrich sections.
  const [toolsQuery, setToolsQuery] = useState("");
  const [toolsSubTab, setToolsSubTab] = useState<"Suggested" | "Favorites" | "Created by you">("Suggested");
  const [enrichSection, setEnrichSection] = useState<"popular" | "provider" | "connections" | "favorites" | "all">("popular");
  const [favorites, setFavorites] = useState<string[]>([]);
  // Sandbox mode (F6): real toggle - sandbox runs are free, bypass the
  // cache, and their jobs/results are marked sandbox.
  const [sandbox, setSandbox] = useState(false);
  // Toolbar (F7): filter / sort / search + Sculptor + bottom-bar tabs + gear.
  const [rowQuery, setRowQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "with" | "without">("all");
  const [sortKey, setSortKey] = useState<"default" | "company" | "person">("default");
  const [sculptorOpen, setSculptorOpen] = useState(false);
  // One shared state for every dropdown menu in the table chrome (Workbook,
  // table name, Sort, table switcher, Table settings): opening one closes
  // the others by construction. usePopoverDismiss (below, once all state
  // exists) adds Escape + outside-click close for the menus, the row menu
  // and the filter/search bar.
  type TableMenu = "wb" | "name" | "sort" | "switch" | "gear";
  const [menu, setMenuState] = useState<TableMenu | null>(null);
  const wbOpen = menu === "wb";
  const switchOpen = menu === "switch";
  const nameMenuOpen = menu === "name";
  const sortOpen = menu === "sort";
  const gearOpen = menu === "gear";
  function toggleMenu(m: TableMenu) {
    setRowMenuId(null);
    setFilterOpen(false);
    setSearchOpen(false);
    setMenuState((cur) => (cur === m ? null : m));
  }
  function toggleBar(which: "filter" | "search") {
    setMenuState(null);
    setRowMenuId(null);
    if (which === "filter") setFilterOpen((v) => !v);
    else setSearchOpen((v) => !v);
  }
  function closeMenus() {
    setMenuState(null);
    setRowMenuId(null);
    setFilterOpen(false);
    setSearchOpen(false);
  }
  const [bottomTab, setBottomTab] = useState<"table" | "overview">("table");
  const [tablesList, setTablesList] = useState<Array<{ id: string; name: string; favorite: boolean }>>([]);
  const [dragId, setDragId] = useState<string | null>(null);
  // Credit system (F11): live balance + cost-preview confirmation before a run.
  const [balance, setBalance] = useState<number | null>(null);
  const [runConfirm, setRunConfirm] = useState<{ col: ColDef; pending: number; est: number } | null>(null);

  async function refreshBalance() {
    try {
      const res = await fetch("/api/workspace");
      const j = await res.json();
      if (res.ok) setBalance(j.balance);
    } catch { /* balance stays as-is */ }
  }

  useEffect(() => {
    try {
      setSandbox(localStorage.getItem(`quarry:sandbox:${table.id}`) === "1");
      setFavorites(JSON.parse(localStorage.getItem("quarry:fav-actions") ?? "[]"));
    } catch { /* storage unavailable */ }
    fetch("/api/tables").then((r) => r.json()).then((j) => {
      setTablesList((j.tables ?? []).map((t: any) => ({ id: t.id, name: t.name, favorite: t.favorite })));
    }).catch(() => {});
    refreshBalance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggleSandbox() {
    setSandbox((v) => {
      const next = !v;
      try { localStorage.setItem(`quarry:sandbox:${table.id}`, next ? "1" : "0"); } catch { /* ignore */ }
      push(next ? "Sandbox Mode: ON" : "Sandbox Mode: OFF",
        next ? "Runs in this table are now sandbox runs - no credits charged, cache bypassed, results marked SANDBOX."
             : "Runs in this table charge credits and use the cache again.");
      return next;
    });
  }

  function toggleFavoriteAction(key: string) {
    setFavorites((favs) => {
      const next = favs.includes(key) ? favs.filter((k) => k !== key) : [...favs, key];
      try { localStorage.setItem("quarry:fav-actions", JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }

  function reorderRows(targetId: string) {
    if (!dragId || dragId === targetId) return;
    setRows((rs) => {
      const from = rs.findIndex((r) => r.id === dragId);
      const to = rs.findIndex((r) => r.id === targetId);
      if (from < 0 || to < 0) return rs;
      const next = [...rs];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setDragId(null);
  }

  // Row CRUD: inline cell editing (double-click a cell), add-row, and
  // delete from the row menu - all wired to /api/tables/[id]/rows.
  const [editingCell, setEditingCell] = useState<{ rowId: string; key: string } | null>(null);
  const [editText, setEditText] = useState("");
  const [rowMenuId, setRowMenuId] = useState<string | null>(null);

  const renumber = (rs: RowData[]): RowData[] => rs.map((r, i) => ({ ...r, position: i }));

  function startEdit(row: RowData, key: string) {
    setEditingCell({ rowId: row.id, key });
    setEditText(String(row.data[key] ?? ""));
  }

  async function commitEdit() {
    if (!editingCell) return;
    const { rowId, key } = editingCell;
    setEditingCell(null);
    const row = rows.find((r) => r.id === rowId);
    if (!row || String(row.data[key] ?? "") === editText) return;
    const res = await fetch(`/api/tables/${table.id}/rows`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rowId, data: { [key]: editText } }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { push("Could not save the edit", j.error || ""); return; }
    setRows((rs) => rs.map((r) => (r.id === rowId ? { ...r, data: j.row.data } : r)));
  }

  async function addRow() {
    const res = await fetch(`/api/tables/${table.id}/rows`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: {} }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.row) { push("Could not add a row", j.error || ""); return; }
    const newRow: RowData = { id: j.row.id, position: j.row.position, data: j.row.data };
    setRows((rs) => renumber([...rs, newRow]));
    if (baseKeys.length > 0) startEdit(newRow, baseKeys[0]);
  }

  async function deleteRow(row: RowData) {
    setRowMenuId(null);
    const label = row.data.person || row.data.company || `Row ${row.position + 1}`;
    if (!confirm(`Delete this row (${label})? This cannot be undone.`)) return;
    const res = await fetch(`/api/tables/${table.id}/rows`, {
      method: "DELETE", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rowId: row.id }),
    });
    if (!res.ok) { const j = await res.json().catch(() => ({})); push("Could not delete the row", j.error || ""); return; }
    setRows((rs) => renumber(rs.filter((r) => r.id !== row.id)));
    setSelected((s) => { const n = new Set(s); n.delete(row.id); return n; });
    push("Row deleted", label);
  }

  async function renameTable() {
    setMenuState(null);
    const name = prompt("Rename table", table.name);
    if (!name || name === table.name) return;
    const res = await fetch(`/api/tables/${table.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) { push("Table renamed", name); router.refresh(); }
    else push("Rename failed", "");
  }

  async function toggleTableFavorite() {
    setMenuState(null);
    const current = tablesList.find((t) => t.id === table.id);
    const next = !(current?.favorite ?? false);
    await fetch(`/api/tables/${table.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ favorite: next }),
    });
    setTablesList((ts) => ts.map((t) => (t.id === table.id ? { ...t, favorite: next } : t)));
    push(next ? "Added to Favorites" : "Removed from Favorites", table.name);
  }

  async function deleteTable() {
    setMenuState(null);
    if (!confirm(`Delete “${table.name}”? The table and its rows will be deleted.`)) return;
    const res = await fetch(`/api/tables/${table.id}`, { method: "DELETE" });
    if (res.ok) { push("Table deleted", table.name); router.push("/app"); router.refresh(); }
    else push("Delete failed", "");
  }

  async function addTable() {
    const res = await fetch("/api/tables", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Untitled table", sourceType: "import" }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.ok && j.table?.id) router.push(`/app/tables/${j.table.id}`);
    else push("Create table failed", j.error || "");
  }

  const baseKeys = useMemo(() => {
    const keys = new Set<string>();
    rows.forEach((r) => Object.keys(r.data).forEach((k) => { if (!k.startsWith("col_")) keys.add(k); }));
    return BASE_ORDER.filter((k) => keys.has(k));
  }, [rows]);

  const totalCells = rows.length * Math.max(columns.length, 1);
  const doneCells = useMemo(() => {
    let n = 0;
    rows.forEach((r) => columns.forEach((c) => { if (r.data[`col_${c.id}`]) n++; }));
    return n;
  }, [rows, columns]);
  const pct = columns.length === 0 ? 0 : Math.round((doneCells / totalCells) * 100);

  // Toolbar view of the rows (search / filter / sort) - `rows` itself stays
  // untouched so runs and selections always see the full table.
  const displayRows = useMemo(() => {
    let out = [...rows];
    if (rowQuery) {
      const q = rowQuery.toLowerCase();
      out = out.filter((r) => baseKeys.some((k) => String(r.data[k] ?? "").toLowerCase().includes(q)));
    }
    if (statusFilter !== "all") {
      out = out.filter((r) => {
        const has = columns.some((c) => r.data[`col_${c.id}`]);
        return statusFilter === "with" ? has : !has;
      });
    }
    if (sortKey === "company") out.sort((a, b) => String(a.data.company ?? "").localeCompare(String(b.data.company ?? "")));
    if (sortKey === "person") out.sort((a, b) => String(a.data.person ?? "").localeCompare(String(b.data.person ?? "")));
    return out;
  }, [rows, rowQuery, statusFilter, sortKey, baseKeys, columns]);

  // Tools panel lists, filtered by the panel search box.
  const matchesQuery = (k: ActionKey) => {
    if (!toolsQuery) return true;
    const a = ACTIONS[k];
    const q = toolsQuery.toLowerCase();
    return a.label.toLowerCase().includes(q) || a.typeLine.toLowerCase().includes(q) || a.description.toLowerCase().includes(q);
  };
  const suggestedActions = COLUMN_ACTIONS.filter(matchesQuery);
  const favoriteActions = COLUMN_ACTIONS.filter((k) => favorites.includes(k) && matchesQuery(k));
  const createdActions = COLUMN_ACTIONS.filter((k) => columns.some((c) => c.actionKey === k) && matchesQuery(k));

  async function addColumn(actionKey: ActionKey) {
    const def = ACTIONS[actionKey];
    if (!def.sellable) { push(def.label, "This action is not available yet."); return; }
    const res = await fetch(`/api/tables/${table.id}/columns`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actionKey }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { push("Add column failed", j.error || ""); return; }
    setColumns((c) => [...c, { id: j.column.id, actionKey, label: def.label }]);
    push(`Added column “${def.label}”`, `${fmtCredits(def.credits)} credits/row. Press ▶ at the top of the column to run it.`);
  }

  // Cost preview first (F11): per-row price + estimated total for the rows
  // that still need running, shown before anything is charged.
  function requestRun(col: ColDef) {
    if (runningCol) return;
    const pending = rows.filter((r) => !r.data[`col_${col.id}`]).length;
    if (pending === 0) {
      push("Column already complete", "Every row already has a result - nothing left to run.");
      return;
    }
    const def = ACTIONS[col.actionKey as ActionKey];
    setRunConfirm({ col, pending, est: sandbox ? 0 : pending * def.credits });
  }

  async function runColumn(col: ColDef) {
    if (runningCol) return;
    stopRef.current = false;
    setRunningCol(col.id);
    let charged = 0, cachedCount = 0, done = 0;
    for (const row of rows) {
      if (stopRef.current) break;
      if (row.data[`col_${col.id}`]) { done++; continue; }
      // Progressive per-cell progress (Clay shows % in the cell while running)
      for (let p = 0; p <= 90; p += 30) {
        setRunningCell({ col: col.id, row: row.id, progress: p });
        await new Promise((r) => setTimeout(r, 60));
      }
      const res = await fetch(`/api/tables/${table.id}/run`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ columnId: col.id, rowId: row.id, sandbox }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.status === 402) {
        push("Out of credits - stopped safely", "Only completed rows were charged; your balance never goes negative. Top up credits from the wallet in the left sidebar or the Usage page, then run again.");
        break;
      }
      if (!res.ok) { push("Run failed", j.error || ""); break; }
      charged += j.charged ?? 0;
      if (j.result?.cached) cachedCount++;
      done++;
      setRows((rs) => rs.map((r) => r.id === row.id ? { ...r, data: { ...r.data, [`col_${col.id}`]: j.result } } : r));
    }
    setRunningCell(null);
    setRunningCol(null);
    refreshBalance();
    push(
      `Completed column “${col.label}”`,
      sandbox
        ? `${done}/${rows.length} rows · SANDBOX - no credits charged, cache not used.`
        : `${done}/${rows.length} rows · charged ${fmtCredits(charged)} credits${cachedCount ? ` · ${cachedCount} rows from CACHE` : ""}.`,
    );
    router.refresh();
  }

  async function openHistory() {
    const res = await fetch(`/api/jobs?tableId=${table.id}`);
    const j = await res.json().catch(() => ({}));
    setHistory(j.jobs ?? []);
    setHistoryOpen(true);
  }

  function toggleRow(id: string) {
    setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  const [upgradeType, setUpgradeType] = useState<"call" | "meeting" | null>(null);
  // Shared menu behaviour: outside click / Escape closes whichever of the
  // dropdown menus, the row menu or the filter/search bar is open - they
  // are mutually exclusive, so exactly one group is active at a time.
  const activeMenuGroup = menu ?? (rowMenuId !== null ? "row" : filterOpen || searchOpen ? "toolbar" : null);
  usePopoverDismiss(activeMenuGroup !== null, closeMenus, activeMenuGroup);
  // Escape closes the topmost panel/modal first, one per press.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (runConfirm) setRunConfirm(null);
      else if (upgradeType) setUpgradeType(null);
      else if (toolsOpen) setToolsOpen(false);
      else if (sculptorOpen) setSculptorOpen(false);
      else if (historyOpen) setHistoryOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [runConfirm, upgradeType, toolsOpen, sculptorOpen, historyOpen]);
  const [defForm, setDefForm] = useState({ titles: "", seniority: [] as string[], companySize: "", industry: "", geography: "", exclusions: "", calendarLink: "" });
  const [rejections, setRejections] = useState<Array<{ person: string; reason: string }>>([]);

  function openUpgrade(type: "call" | "meeting") {
    const sel = rows.filter((r) => selected.has(r.id));
    const uniq = (vals: (string | undefined)[]) => [...new Set(vals.filter(Boolean) as string[])];
    const industries = uniq(sel.map((r) => r.data.industry));
    const sizes = uniq(sel.map((r) => r.data.size));
    const locations = uniq(sel.map((r) => r.data.location));
    setDefForm({
      titles: uniq(sel.map((r) => r.data.title)).join(", "),
      seniority: uniq(sel.map((r) => r.data.seniority)),
      companySize: sizes.length === 1 ? sizes[0] : "",
      industry: industries.length === 1 ? industries[0] : "",
      geography: locations.length === 1 ? locations[0] : "",
      exclusions: "",
      calendarLink: "",
    });
    setRejections([]);
    setUpgradeType(type);
  }

  async function submitUpgrade() {
    if (!upgradeType) return;
    const def = UPGRADES[upgradeType];
    const definition = {
      titles: defForm.titles.split(",").map((s) => s.trim()).filter(Boolean),
      seniority: defForm.seniority,
      companySize: defForm.companySize.trim(),
      industry: defForm.industry.trim(),
      geography: defForm.geography.trim(),
      exclusions: defForm.exclusions.split("\n").map((s) => s.trim()).filter(Boolean),
      calendarLink: defForm.calendarLink.trim(),
    };
    const res = await fetch("/api/upgrades", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tableId: table.id, rowIds: [...selected], type: upgradeType, definition }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.status === 402) { push("Out of credits", `Need ${fmtCredits(def.credits * selected.size)} credits for ${selected.size} people.`); return; }
    if (!res.ok && !j.orders) {
      setRejections(j.rejected ?? []);
      push("Upgrade order failed", j.error || "");
      return;
    }
    const made = j.orders?.length ?? 0;
    push(
      `Placed ${def.label} × ${made}`,
      `Charged ${fmtCredits(j.charged ?? 0)} credits - you only pay in full once the meeting has taken place.${(j.rejected?.length ?? 0) > 0 ? ` ${j.rejected.length} contacts could not be added - see the reasons in the order.` : ""}`,
    );
    setRejections(j.rejected ?? []);
    if (made > 0) { setSelected(new Set()); setUpgradeType(null); router.refresh(); }
  }

  function exportCsv(verifiedOnly: boolean) {
    const actionCols = columns.map((c) => c.label);
    const header = [...baseKeys.map((k) => BASE_LABELS[k] ?? k), ...actionCols];
    const lines = [header.join(",")];
    for (const r of rows) {
      if (verifiedOnly) {
        const ok = columns.some((c) => r.data[`col_${c.id}`]?.status === "verified");
        if (!ok) continue;
      }
      const cells = [
        ...baseKeys.map((k) => String(r.data[k] ?? "")),
        ...columns.map((c) => {
          const v = r.data[`col_${c.id}`];
          return v ? (v.value ?? v.status ?? "") : "";
        }),
      ];
      lines.push(cells.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","));
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${table.name.replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    push("CSV exported", verifiedOnly ? "Only rows with a verified email are included." : `${rows.length} rows.`);
  }

  return (
    <div>
      {/* Breadcrumb - reference table view: Home / workbook ▾ / table ▾ */}
      <div className="flex items-center gap-2 text-sm text-ink-soft">
        <Link href="/app" className="hover:underline">Home</Link> <span>/</span>
        <span className="relative" data-popover="wb">
          <button onClick={() => toggleMenu("wb")} className="rounded-md px-1.5 py-0.5 hover:bg-cream-dark">
            Workbook ▾
          </button>
          {wbOpen && (
            <span className="absolute left-0 top-7 z-50 block w-64 rounded-3xl bg-white p-2 shadow-2xl ring-1 ring-line">
              <span className="block px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-ink-soft">Tables in this workbook</span>
              {tablesList.length === 0 && <span className="block px-3 py-2 text-sm">No tables</span>}
              {tablesList.map((t) => (
                <Link key={t.id} href={`/app/tables/${t.id}`} onClick={() => setMenuState(null)}
                  className={`block rounded-md px-3 py-2 text-sm hover:bg-cream ${t.id === table.id ? "font-semibold" : ""}`}>
                  {t.name}{t.id === table.id ? " · current" : ""}
                </Link>
              ))}
            </span>
          )}
        </span> <span>/</span>
        <span className="relative" data-popover="name">
          <button onClick={() => toggleMenu("name")} className="rounded-md px-1.5 py-0.5 font-semibold text-ink hover:bg-cream-dark">
            {table.name} ▾
          </button>
          {nameMenuOpen && (
            <span className="absolute left-0 top-7 z-50 block w-48 rounded-3xl bg-white p-1.5 shadow-2xl ring-1 ring-line">
              <button onClick={renameTable} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-cream">Rename table</button>
              <button onClick={toggleTableFavorite} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-cream">Toggle favorite</button>
              <button onClick={deleteTable} className="block w-full rounded-md px-3 py-2 text-left text-sm text-[#b3261e] hover:bg-cream">Delete table</button>
            </span>
          )}
        </span>
        {table.sourceType === "demo" && <span className="tag-beta">SAMPLE DATA</span>}
        {sandbox && <span className="tag-beta">SANDBOX</span>}
        <span className="ml-auto flex gap-2">
          <button
            onClick={toggleSandbox}
            title="Sandbox runs are free, bypass the cache and are marked SANDBOX"
            className={`rounded-md border px-2.5 py-1 text-xs font-medium ${sandbox ? "border-[#d9a514] bg-[#fdf3d7] text-ink" : "border-line bg-white hover:bg-[#f7f7f5]"}`}
          >
            Sandbox Mode{sandbox ? " · ON" : ""}
          </button>
          <button onClick={() => setSculptorOpen(true)} className="rounded-md border border-line bg-white px-2.5 py-1 text-xs font-medium hover:bg-[#f7f7f5]">Sculptor</button>
          <button onClick={() => setToolsOpen(true)} className="rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-white hover:bg-accent-dark">Tools</button>
        </span>
      </div>

      {/* Toolbar - Clay shot 02 */}
      <div className="relative mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-md border border-line bg-white px-2.5 py-1">↻ Manual ▾</span>
        <span className="rounded-md border border-line bg-white px-2.5 py-1">Default view</span>
        <span className="rounded-md border border-line bg-white px-2.5 py-1">{baseKeys.length + columns.length}/{baseKeys.length + columns.length} columns</span>
        <span className="rounded-md border border-line bg-white px-2.5 py-1">{displayRows.length}/{rows.length} rows</span>
        <span className="ml-auto flex gap-1.5">
          <button data-popover="toolbar" onClick={() => toggleBar("filter")} title="Filter rows"
            className={`flex h-8 w-8 items-center justify-center rounded-md border border-line ${filterOpen || statusFilter !== "all" ? "bg-ink text-white" : "bg-white"}`}>⧩</button>
          <span className="relative" data-popover="sort">
            <button onClick={() => toggleMenu("sort")} title="Sort rows"
              className={`flex h-8 w-8 items-center justify-center rounded-md border border-line ${sortOpen || sortKey !== "default" ? "bg-ink text-white" : "bg-white"}`}>⇅</button>
            {sortOpen && (
              <span className="absolute right-0 top-10 z-50 block w-48 rounded-3xl bg-white p-1.5 shadow-2xl ring-1 ring-line">
                {([["default", "Default order"], ["company", "Company A–Z"], ["person", "Name A–Z"]] as const).map(([k, label]) => (
                  <button key={k} onClick={() => { setSortKey(k); setMenuState(null); }}
                    className={`block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-cream ${sortKey === k ? "font-semibold" : ""}`}>
                    {label}{sortKey === k ? " ✓" : ""}
                  </button>
                ))}
              </span>
            )}
          </span>
          <button data-popover="toolbar" onClick={() => toggleBar("search")} title="Search rows"
            className={`flex h-8 w-8 items-center justify-center rounded-md border border-line ${searchOpen ? "bg-ink text-white" : "bg-white"}`}>🔍</button>
        </span>
      </div>
      {(filterOpen || searchOpen) && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm" data-popover="toolbar">
          {searchOpen && (
            <input autoFocus value={rowQuery} onChange={(e) => setRowQuery(e.target.value)} placeholder="Search rows…"
              className="w-56 rounded-md border border-line bg-white px-2.5 py-1.5 text-sm outline-none" />
          )}
          {filterOpen && (
            <>
              <span className="text-xs font-bold uppercase tracking-wider text-ink-soft">Filter</span>
              {([["all", "All rows"], ["with", "With results"], ["without", "Without results"]] as const).map(([k, label]) => (
                <button key={k} onClick={() => setStatusFilter(k)}
                  className={`rounded-md border border-line px-2.5 py-1 text-xs font-medium ${statusFilter === k ? "bg-ink text-white" : "bg-white"}`}>
                  {label}
                </button>
              ))}
            </>
          )}
          {(rowQuery || statusFilter !== "all") && (
            <button onClick={() => { setRowQuery(""); setStatusFilter("all"); }} className="text-xs font-medium text-accent">Clear</button>
          )}
          <span className="ml-auto text-xs text-ink-soft">{displayRows.length} of {rows.length} rows shown</span>
        </div>
      )}


      {/* Selection / upgrade bar */}
      {selected.size > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-ink px-3 py-2.5 text-white">
          <span className="text-sm font-semibold">{selected.size} {selected.size === 1 ? "person" : "people"} selected</span>
          <span className="text-xs text-white/70">Turn the selected people into a booked call or a held meeting - charged in credits:</span>
          <button onClick={() => openUpgrade("call")} className="rounded-md bg-white px-3 py-1.5 text-sm font-medium text-ink">
            Book discovery call - {fmtCredits(UPGRADES.call.credits)} credits/person
          </button>
          <button onClick={() => openUpgrade("meeting")} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white">
            Book held meeting - {fmtCredits(UPGRADES.meeting.credits)} credits/person
          </button>
          <button onClick={() => setSelected(new Set())} className="text-sm text-white/70 underline">Clear selection</button>
        </div>
      )}

      {/* Grid (or the workbook Overview tab) */}
      {bottomTab === "overview" ? (
        <div className="mt-3 rounded-lg border border-line bg-white p-5">
          <div className="text-lg font-bold">Overview - {table.name}</div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Source", table.sourceType === "demo" ? "Sample data" : table.sourceType],
              ["Rows", String(rows.length)],
              ["Enrichment columns", String(columns.length)],
              ["Enrichment", `${pct}% of cells filled`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-line bg-[#f9f8f6] p-3.5">
                <div className="text-xs font-bold uppercase tracking-wider text-ink-soft">{k}</div>
                <div className="mt-1 font-semibold capitalize">{v}</div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-ink-soft">
            Columns: {columns.length ? columns.map((c) => c.label).join(" · ") : "none yet - open Tools to add one."}
          </p>
          <button onClick={() => setBottomTab("table")} className="mt-4 rounded-md bg-ink px-4 py-1.5 text-sm font-medium text-white">Back to table</button>
        </div>
      ) : (
      <div className="mt-3 overflow-x-auto border-y border-line bg-white">
        <table className="w-full min-w-[900px] text-[13px]">
          <thead>
            <tr className="border-b border-line text-left">
              <th className="w-10 px-3 py-2 text-xs text-ink-soft">%</th>
              <th className="w-10 px-2 py-2"></th>
              {baseKeys.map((k) => (
                <th key={k} className="px-3 py-2 text-[13px] font-medium text-ink-soft">{BASE_LABELS[k] ?? k}</th>
              ))}
              {columns.map((c) => (
                <th key={c.id} className="px-3 py-2">
                  <span className="flex items-center gap-2 text-[13px] font-medium text-ink-soft">
                    {c.label} · {fmtCredits(ACTIONS[c.actionKey as ActionKey]?.credits ?? 0)} credits
                    <button
                      onClick={() => requestRun(c)}
                      disabled={runningCol === c.id}
                      title="Run column"
                      className="flex h-6 w-6 items-center justify-center rounded-md bg-accent text-[10px] text-white disabled:opacity-50"
                    >▶</button>
                  </span>
                </th>
              ))}
              <th className="w-12 px-2 py-2">
                <button
                  onClick={() => { setToolsOpen(true); setToolsTab("Enrich"); }}
                  title="Add column"
                  aria-label="Add column"
                  className="flex h-7 w-7 items-center justify-center rounded-md bg-ink text-base font-bold text-white"
                >+</button>
              </th>
            </tr>
          </thead>
          <tbody>
            {/* Group header row - Clay shot 02 */}
            <tr className="border-b border-line bg-white">
              <td colSpan={baseKeys.length + columns.length + 3} className="px-3 py-2">
                <span className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-accent">✓ Up to date</span>
                  <span className="rounded-md bg-[#efede8] px-2 py-0.5 font-medium">{rows.length} rows</span>
                  <span className="text-ink-soft">Source: {table.sourceType === "demo" ? "Sample data" : table.sourceType}</span>
                  {sandbox && <span className="tag-beta">SANDBOX MODE</span>}
                </span>
              </td>
            </tr>
            {displayRows.length === 0 && (
              <tr><td colSpan={baseKeys.length + columns.length + 3} className="py-16 text-center text-ink-soft">No results</td></tr>
            )}
            {displayRows.map((r) => (
              <tr key={r.id}
                draggable
                onDragStart={() => setDragId(r.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => reorderRows(r.id)}
                className="group h-8 border-b border-line/60 hover:bg-[#f9f8f6]">
                <td className="px-3 py-1.5 text-xs text-ink-soft">{r.position + 1}</td>
                <td className="px-2 py-1.5">
                  <span className="relative flex items-center gap-1">
                    <span title="Drag to reorder" className="cursor-grab text-ink-soft">⠿</span>
                    <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggleRow(r.id)} className="accent-[#0a7a44]" />
                    <button
                      data-popover="row"
                      onClick={() => { setMenuState(null); setFilterOpen(false); setSearchOpen(false); setRowMenuId((m) => (m === r.id ? null : r.id)); }}
                      title="Row actions"
                      className={`rounded px-0.5 text-ink-soft hover:text-ink ${rowMenuId === r.id ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
                    >⋯</button>
                    {rowMenuId === r.id && (
                      <span data-popover="row" className="absolute left-8 top-6 z-50 block w-40 rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-line">
                        <button onClick={() => { setRowMenuId(null); if (baseKeys.length > 0) startEdit(r, baseKeys[0]); }}
                          className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream">Edit row</button>
                        <button onClick={() => deleteRow(r)}
                          className="block w-full rounded-xl px-3 py-2 text-left text-sm text-[#b3261e] hover:bg-cream">Delete row</button>
                      </span>
                    )}
                  </span>
                </td>
                {baseKeys.map((k) => (
                  editingCell?.rowId === r.id && editingCell.key === k ? (
                    <td key={k} className="px-1 py-0.5">
                      <input
                        autoFocus
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        onBlur={commitEdit}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                          if (e.key === "Escape") setEditingCell(null);
                        }}
                        className="w-full min-w-[120px] rounded-lg border border-accent bg-white px-2 py-1 text-[13px] outline-none"
                      />
                    </td>
                  ) : (
                    <td key={k} onDoubleClick={() => startEdit(r, k)} title="Double-click to edit"
                      className="max-w-[220px] truncate px-3 py-1.5">{String(r.data[k] ?? "-")}</td>
                  )
                ))}
                {columns.map((c) => (
                  <td key={c.id} className="whitespace-nowrap px-3 py-1.5">
                    <StatusPill
                      result={r.data[`col_${c.id}`]}
                      running={runningCell?.col === c.id && runningCell?.row === r.id}
                      progress={runningCell?.progress}
                    />
                  </td>
                ))}
                <td></td>
              </tr>
            ))}
            <tr className="border-b border-line/60">
              <td colSpan={baseKeys.length + columns.length + 3} className="px-3 py-1.5">
                <button onClick={addRow} className="rounded-full px-3 py-1 text-[13px] font-medium text-ink-soft ring-1 ring-line hover:bg-cream hover:text-ink">
                  + Add row
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      )}

      {/* Bottom bar - Clay shot 02: table tabs left · % completed · Stop · History · gear right */}
      <div className="sticky bottom-0 z-10 mt-3 flex flex-wrap items-center gap-2 border-t border-line bg-white py-2 text-sm">
        <span className="flex items-center gap-1">
          <button onClick={() => setBottomTab("overview")}
            className={`rounded-md px-3 py-1.5 font-medium ${bottomTab === "overview" ? "bg-ink text-white" : "border border-line bg-white"}`}>
            Overview
          </button>
          <span className="relative" data-popover="switch">
            <button onClick={() => { setBottomTab("table"); toggleMenu("switch"); }} className={`rounded-md px-3 py-1.5 font-medium ${bottomTab === "table" ? "bg-ink text-white" : "border border-line bg-white"}`}>
              {table.name} ▾
            </button>
            {switchOpen && (
              <span className="absolute bottom-10 left-0 z-50 block w-64 rounded-3xl bg-white p-2 shadow-2xl ring-1 ring-line">
                <span className="block px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-ink-soft">Switch table</span>
                {tablesList.map((t) => (
                  <Link key={t.id} href={`/app/tables/${t.id}`} onClick={() => setMenuState(null)}
                    className={`block rounded-md px-3 py-2 text-sm hover:bg-cream ${t.id === table.id ? "font-semibold" : ""}`}>
                    {t.name}{t.id === table.id ? " · current" : ""}
                  </Link>
                ))}
              </span>
            )}
          </span>
          <button onClick={addTable} title="Add a new table" className="rounded-md border border-line bg-white px-3 py-1.5 font-medium hover:bg-[#f7f7f5]">+ Add</button>
        </span>
        <span className="ml-auto flex items-center gap-2.5">
          <span className="text-ink-soft">{pct}% of table completed</span>
          <span className="h-2 w-32 overflow-hidden rounded-full bg-cream-dark">
            <span className="block h-full bg-accent" style={{ width: `${pct}%` }} />
          </span>
          <button
            onClick={() => { stopRef.current = true; push("Stopped", "The column run will stop after the current row."); }}
            disabled={!runningCol}
            className="rounded-md border border-line bg-white px-3.5 py-1.5 font-medium disabled:opacity-50"
          >Stop</button>
          <button onClick={openHistory} className="rounded-md border border-line bg-white px-3.5 py-1.5 font-medium">History</button>
          <span className="relative" data-popover="gear">
            <button onClick={() => toggleMenu("gear")} title="Table settings"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-white">⚙</button>
            {gearOpen && (
              <span className="absolute bottom-10 right-0 z-50 block w-52 rounded-3xl bg-white p-1.5 shadow-2xl ring-1 ring-line">
                <span className="block px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-ink-soft">Table settings</span>
                <button onClick={renameTable} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-cream">Rename table</button>
                <button onClick={toggleTableFavorite} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-cream">
                  {tablesList.find((t) => t.id === table.id)?.favorite ? "Remove from favorites" : "Add to favorites"}
                </button>
                <button onClick={() => { setMenuState(null); toggleSandbox(); }} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-cream">
                  Sandbox Mode: {sandbox ? "On" : "Off"}
                </button>
                <button onClick={deleteTable} className="block w-full rounded-md px-3 py-2 text-left text-sm text-[#b3261e] hover:bg-cream">Delete table</button>
              </span>
            )}
          </span>
        </span>
      </div>

      {/* Cost preview - shown before any column run charges credits (F11) */}
      {runConfirm && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setRunConfirm(null)} />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="text-lg font-bold">Run “{runConfirm.col.label}”?</div>
            {(() => {
              const def = ACTIONS[runConfirm.col.actionKey as ActionKey];
              const overBalance = !sandbox && balance !== null && runConfirm.est > balance;
              return (
                <>
                  <div className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-ink-soft">Price per row</span><b>{fmtCredits(def.credits)} credits</b></div>
                    {def.cachedCredits !== undefined && (
                      <div className="flex justify-between"><span className="text-ink-soft">Cached rows</span><b>{fmtCredits(def.cachedCredits)} credits</b></div>
                    )}
                    <div className="flex justify-between"><span className="text-ink-soft">Rows to run</span><b>{runConfirm.pending} of {rows.length}</b></div>
                    <div className="flex justify-between border-t border-line pt-2"><span className="text-ink-soft">Estimated total</span><b>~{fmtCredits(runConfirm.est)} credits</b></div>
                    <div className="flex justify-between"><span className="text-ink-soft">Your balance</span><b>{balance === null ? "…" : `${fmtCredits(balance)} credits`}</b></div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-ink-soft">
                    Estimate at full price - cached rows cost less and rows with no result are never charged, so the real total is usually lower.
                  </p>
                  {sandbox && (
                    <div className="mt-3 rounded-lg border border-[#d9a514] bg-[#fdf3d7] px-3.5 py-2.5 text-sm">
                      SANDBOX MODE is on - this run is free, bypasses the cache, and results are marked SANDBOX.
                    </div>
                  )}
                  {overBalance && (
                    <div className="mt-3 rounded-lg border border-[#d9a514] bg-[#fdf3d7] px-3.5 py-2.5 text-sm">
                      ⚠ The estimate exceeds your balance. The run will <b>stop gracefully</b> when credits run out -
                      you are only charged for completed rows and the balance never goes negative.
                      Top up from the wallet (left sidebar) or the Usage page to run everything.
                    </div>
                  )}
                  <div className="mt-5 flex gap-2">
                    <button
                      onClick={() => { const col = runConfirm.col; setRunConfirm(null); runColumn(col); }}
                      className="flex-1 rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent-dark"
                    >
                      {sandbox ? "Run (sandbox - free)" : `Run - ~${fmtCredits(runConfirm.est)} credits`}
                    </button>
                    <button onClick={() => setRunConfirm(null)} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Cancel</button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Upgrade intake modal - the booking brief: who counts, in the customer's words */}
      {upgradeType && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setUpgradeType(null)} />
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
            <div className="text-lg font-bold">{UPGRADES[upgradeType].label}</div>
            <p className="mt-1 text-sm text-ink-soft">
              {selected.size} {selected.size === 1 ? "person" : "people"} · {fmtCredits(UPGRADES[upgradeType].credits)} credits per person. Tell us exactly who you want to meet - the titles, seniority and kind of company below. We book against these details: a meeting only counts as booked when the other side confirms a time with someone who matches, and it only counts as held when the meeting actually takes place. You pay in full only once a meeting is held; if the other side does not show up, you can reschedule or get the credits back.
            </p>
            <div className="mt-4 space-y-3 text-sm">
              <label className="block">
                <span className="font-semibold">Target titles (comma-separated)</span>
                <input value={defForm.titles} onChange={(e) => setDefForm({ ...defForm, titles: e.target.value })} className="mt-1 w-full rounded-md border border-line bg-white px-2.5 py-1.5 outline-none" />
              </label>
              <div>
                <span className="font-semibold">Seniority</span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {["Board member", "Owner", "Partner", "C-suite", "VP", "Director", "Head", "Manager"].map((s) => (
                    <button key={s} type="button"
                      onClick={() => setDefForm({ ...defForm, seniority: defForm.seniority.includes(s) ? defForm.seniority.filter((x) => x !== s) : [...defForm.seniority, s] })}
                      className={`rounded-md border border-line px-2.5 py-1 text-xs font-medium ${defForm.seniority.includes(s) ? "bg-ink text-white" : "bg-white"}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-semibold">Company size</span>
                  <input value={defForm.companySize} onChange={(e) => setDefForm({ ...defForm, companySize: e.target.value })} placeholder="11-50" className="mt-1 w-full rounded-md border border-line bg-white px-2.5 py-1.5 outline-none" />
                </label>
                <label className="block">
                  <span className="font-semibold">Industry</span>
                  <input value={defForm.industry} onChange={(e) => setDefForm({ ...defForm, industry: e.target.value })} className="mt-1 w-full rounded-md border border-line bg-white px-2.5 py-1.5 outline-none" />
                </label>
              </div>
              <label className="block">
                <span className="font-semibold">Geography</span>
                <input value={defForm.geography} onChange={(e) => setDefForm({ ...defForm, geography: e.target.value })} className="mt-1 w-full rounded-md border border-line bg-white px-2.5 py-1.5 outline-none" />
              </label>
              <label className="block">
                <span className="font-semibold">Exclusion list (one name / company / domain per line - blocked as soon as you place the order)</span>
                <textarea value={defForm.exclusions} onChange={(e) => setDefForm({ ...defForm, exclusions: e.target.value })} rows={3} className="mt-1 w-full rounded-md border border-line bg-white px-2.5 py-1.5 outline-none" />
              </label>
              <label className="block">
                <span className="font-semibold">Calendar link (your booking link)</span>
                <input value={defForm.calendarLink} onChange={(e) => setDefForm({ ...defForm, calendarLink: e.target.value })} placeholder="https://cal.com/…" className="mt-1 w-full rounded-md border border-line bg-white px-2.5 py-1.5 outline-none" />
              </label>
            </div>
            {rejections.length > 0 && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm">
                <div className="font-bold text-red-800">These contacts could not be added:</div>
                <ul className="mt-1 list-disc pl-5 text-red-800">
                  {rejections.map((r, i) => <li key={i}><b>{r.person}</b> - {r.reason}</li>)}
                </ul>
              </div>
            )}
            <div className="mt-5 flex gap-2">
              <button onClick={submitUpgrade} className="flex-1 rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent-dark">
                Place {UPGRADES[upgradeType].label} - {fmtCredits(UPGRADES[upgradeType].credits * selected.size)} credits
              </button>
              <button onClick={() => setUpgradeType(null)} className="rounded-md border border-line bg-white px-4 py-2 font-medium">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* History panel */}
      {historyOpen && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-ink/30" onClick={() => setHistoryOpen(false)} />
          <div className="absolute right-0 top-0 flex h-full w-96 flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="font-bold">History - Jobs</div>
              <button onClick={() => setHistoryOpen(false)} className="rounded-md border border-line bg-white px-3 py-1 text-sm">Close</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {history.length === 0 ? (
                <div className="py-16 text-center text-sm text-ink-soft">No results</div>
              ) : (
                <ul className="space-y-2">
                  {history.map((j) => (
                    <li key={j.id} className="rounded-lg border border-line bg-[#f9f8f6] p-3.5">
                      <div className="flex items-center justify-between text-sm font-semibold">
                        <span>{j.type}</span>
                        <span className={`pill ${j.status === "done" ? "pill-green" : j.status === "failed" ? "pill-red" : j.status === "running" ? "pill-yellow" : "pill-grey"}`}>{j.status}</span>
                      </div>
                      <div className="mt-1 text-xs text-ink-soft">
                        {j.vendor ? `Vendor: ${j.vendor} · ` : ""}{new Date(j.createdAt).toLocaleString("en-GB")}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tools panel - Clay add-column panel */}
      {toolsOpen && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-transparent" onClick={() => setToolsOpen(false)} />
          <div className="animate-slide-in absolute right-0 top-0 flex h-full w-[35vw] min-w-[400px] max-w-[600px] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="font-bold">Tools</div>
              <button onClick={() => setToolsOpen(false)} className="rounded-md border border-line bg-white px-3 py-1 text-sm">Close</button>
            </div>
            <div className="border-b border-line px-5 py-3">
              <input
                value={toolsQuery}
                onChange={(e) => setToolsQuery(e.target.value)}
                placeholder="Search providers, enrichments, owners…"
                className="w-full rounded-md border border-line bg-white px-2.5 py-1.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/15"
              />
              <div className="mt-3 flex gap-4 overflow-x-auto">
                {TOOLS_TABS.map((t) => (
                  <button key={t} onClick={() => setToolsTab(t)}
                    className={`whitespace-nowrap border-b-2 px-1 py-1.5 text-sm ${toolsTab === t ? "border-accent font-semibold text-ink" : "border-transparent font-medium text-ink-soft hover:text-ink"}`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {toolsTab === "For you" && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      ["New in Quarry", "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"],
                      ["Build with AI", "M15 4V2m0 20v-2m7-13h2M2 7h2m14.5-3.5L20 2M4 20l1.5-1.5M19 15l-1.2 4.2L14 12l4.2-1.2L19 15zM7 10l.9 2.6L10.5 13.5 7.9 14.4 7 17l-.9-2.6L3.5 13.5l2.6-.9L7 10z"],
                      ["CRM connections", "M9 15l6-6M11 5l1.5-1.5a4.24 4.24 0 0 1 6 6L17 11M13 19l-1.5 1.5a4.24 4.24 0 0 1-6-6L7 13"],
                      ["Waterfalls", "M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5"],
                      ["Use cases", "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"],
                      ["Templates", "M4 4h16v16H4zM4 9h16M9 9v11"],
                    ] as Array<[string, string]>).map(([t, d]) => (
                      <button key={t} onClick={() => setToolsTab("Enrich")} className="flex items-center gap-2.5 rounded-lg border border-line bg-[#f9f8f6] px-3.5 py-3 text-left text-sm font-medium hover:bg-[#f0efec]">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-accent" aria-hidden="true"><path d={d} /></svg>
                        {t}
                      </button>
                    ))}
                  </div>
                  <div className="mt-5 inline-flex gap-1 rounded-full bg-[#f0f0ea] p-0.5 text-sm">
                    {(["Suggested", "Favorites", "Created by you"] as const).map((t) => (
                      <button key={t} onClick={() => setToolsSubTab(t)}
                        className={`rounded-full px-3 py-1 font-medium ${toolsSubTab === t ? "bg-white text-ink shadow-sm" : "text-ink-soft"}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                  {toolsSubTab === "Suggested" && (
                    <ActionList actions={suggestedActions} onAdd={addColumn} favorites={favorites} onToggleFav={toggleFavoriteAction} emptyText="No enrichments match your search." />
                  )}
                  {toolsSubTab === "Favorites" && (
                    <ActionList actions={favoriteActions} onAdd={addColumn} favorites={favorites} onToggleFav={toggleFavoriteAction} emptyText="No favorites yet - tap ☆ on an enrichment to pin it here." />
                  )}
                  {toolsSubTab === "Created by you" && (
                    <ActionList actions={createdActions} onAdd={addColumn} favorites={favorites} onToggleFav={toggleFavoriteAction} emptyText="No columns added yet - actions you add to this table appear here." />
                  )}
                </>
              )}
              {toolsTab === "Sources" && (
                <>
                  <p className="text-sm text-ink-soft">Sources add rows to a table. Searches cost {fmtCredits(ACTIONS.find_company.credits)} credits per row returned.</p>
                  <div className="mt-3 space-y-1">
                    <Link href="/app/find/companies" className="block rounded-md px-3 py-2.5 hover:bg-[#f4f4f2]">
                      <div className="text-sm font-semibold">Find companies</div>
                      <div className="text-xs text-ink-soft">Source · By Quarry - {fmtCredits(ACTIONS.find_company.credits)} credit / row</div>
                    </Link>
                    <Link href="/app/find/people" className="block rounded-md px-3 py-2.5 hover:bg-[#f4f4f2]">
                      <div className="text-sm font-semibold">Find people</div>
                      <div className="text-xs text-ink-soft">Source · By Quarry - {fmtCredits(ACTIONS.find_people.credits)} credit / row</div>
                    </Link>
                  </div>
                </>
              )}
              {toolsTab === "Enrich" && (
                <>
                  <div className="flex flex-wrap gap-3 text-sm font-medium">
                    {([["popular", "Most popular in Quarry"], ["provider", "Browse by provider"], ["connections", "Connections"], ["favorites", "Favorites"]] as const).map(([k, label]) => (
                      <button key={k} onClick={() => setEnrichSection(k)} className={enrichSection === k ? "text-accent" : "text-ink-soft hover:text-ink"}>
                        {label}
                      </button>
                    ))}
                  </div>
                  {enrichSection === "popular" && (
                    <ActionList actions={suggestedActions} onAdd={addColumn} favorites={favorites} onToggleFav={toggleFavoriteAction} emptyText="No enrichments match your search." />
                  )}
                  {enrichSection === "all" && (
                    <ActionList actions={COLUMN_ACTIONS.filter(matchesQuery)} onAdd={addColumn} favorites={favorites} onToggleFav={toggleFavoriteAction} emptyText="No enrichments match your search." />
                  )}
                  {enrichSection === "favorites" && (
                    <ActionList actions={favoriteActions} onAdd={addColumn} favorites={favorites} onToggleFav={toggleFavoriteAction} emptyText="No favorites yet - tap ☆ on an enrichment to pin it here." />
                  )}
                  {enrichSection === "provider" && (
                    <div className="space-y-2">
                      {PROVIDER_GROUPS.map(([provider, keys]) => {
                        const acts = keys.filter(matchesQuery);
                        if (acts.length === 0) return null;
                        return (
                          <div key={provider}>
                            <div className="mt-3 text-xs font-bold uppercase tracking-wider text-ink-soft">{provider}</div>
                            <ActionList actions={acts} onAdd={addColumn} favorites={favorites} onToggleFav={toggleFavoriteAction} />
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {enrichSection === "connections" && (
                    <div className="mt-3 space-y-1">
                      <Link href="/app/find/companies" className="block rounded-md px-3 py-2.5 hover:bg-[#f4f4f2]">
                        <div className="text-sm font-semibold">Find companies</div>
                        <div className="text-xs text-ink-soft">Connected source · By Quarry</div>
                      </Link>
                      <Link href="/app/find/people" className="block rounded-md px-3 py-2.5 hover:bg-[#f4f4f2]">
                        <div className="text-sm font-semibold">Find people</div>
                        <div className="text-xs text-ink-soft">Connected source · By Quarry</div>
                      </Link>
                      <Link href="/app/import" className="block rounded-md px-3 py-2.5 hover:bg-[#f4f4f2]">
                        <div className="text-sm font-semibold">Import data</div>
                        <div className="text-xs text-ink-soft">Connection · CSV file or Quarry table</div>
                      </Link>
                      <Link href="/app/api-cli" className="block rounded-md px-3 py-2.5 hover:bg-[#f4f4f2]">
                        <div className="text-sm font-semibold">API and CLI</div>
                        <div className="text-xs text-ink-soft">Connection · workspace API key</div>
                      </Link>
                    </div>
                  )}
                  <button onClick={() => { setEnrichSection("all"); setToolsQuery(""); }} className="mt-3 w-full text-center text-sm font-medium text-ink-soft hover:text-ink">
                    View all enrichments
                  </button>
                </>
              )}
              {toolsTab === "Signals" && (
                <div className="space-y-1">
                  {["Job changes", "Company news", "Web intent"].map((s) => (
                    <div key={s} className="flex items-center gap-2 rounded-2xl px-3 py-2.5 opacity-70">
                      <span className="flex-1 text-sm font-semibold">{s}</span>
                      <span className="tag-upgrade">Upgrade</span>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-3.5 w-3.5" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
                    </div>
                  ))}
                  <p className="px-3 pt-2 text-xs text-ink-soft">Signals are gated on paid plans - see Pricing.</p>
                </div>
              )}
              {toolsTab === "Exports" && (
                <div className="space-y-2">
                  <button onClick={() => exportCsv(false)} className="block w-full rounded-2xl bg-cream px-4 py-3 text-left text-sm font-semibold ring-1 ring-line hover:bg-cream-dark">
                    Export to CSV - all rows
                  </button>
                  <button onClick={() => exportCsv(true)} className="block w-full rounded-2xl bg-cream px-4 py-3 text-left text-sm font-semibold ring-1 ring-line hover:bg-cream-dark">
                    Export verified emails only
                  </button>
                  <p className="px-1 pt-1 text-xs text-ink-soft">Your export downloads as a CSV file, ready to open in a spreadsheet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sculptor - AI-assist panel: a real column-suggestion list. */}
      {sculptorOpen && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-ink/30" onClick={() => setSculptorOpen(false)} />
          <div className="absolute right-0 top-0 flex h-full w-[35vw] min-w-[400px] max-w-[600px] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <div className="font-bold">Sculptor</div>
                <div className="text-xs text-ink-soft">AI column suggestions for this table</div>
              </div>
              <button onClick={() => setSculptorOpen(false)} className="rounded-md border border-line bg-white px-3 py-1 text-sm">Close</button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <p className="text-sm text-ink-soft">
                Based on this table ({rows.length} rows, {columns.length} enrichment column{columns.length === 1 ? "" : "s"}), Sculptor suggests:
              </p>
              <div className="mt-4 space-y-2">
                {COLUMN_ACTIONS.filter((k) => !columns.some((c) => c.actionKey === k)).map((k) => {
                  const a = ACTIONS[k];
                  const reason: Record<string, string> = {
                    find_email: "Start here: find a work email for every person before anything else can run.",
                    verify_email: "Verify found emails before outreach - dead addresses hurt deliverability and waste upgrade credits.",
                    enrich_person: "Fill in titles, seniority and profiles so you can target the right people.",
                    enrich_company: "Add firmographics (size, industry, revenue) to segment this list.",
                    find_mobile: "Direct dials for call-first outreach.",
                  };
                  return (
                    <div key={k} className="rounded-lg border border-line bg-[#f9f8f6] p-3.5">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        {a.label}
                        {!a.sellable && <span className="tag-locked">{a.lockedNote}</span>}
                        <span className="ml-auto text-sm font-medium">~{fmtCredits(a.credits)} / row</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-ink-soft">{reason[k]}</p>
                      <button
                        onClick={() => { if (a.sellable) { addColumn(k); setSculptorOpen(false); setToolsOpen(true); setToolsTab("Enrich"); } }}
                        disabled={!a.sellable}
                        className="mt-2.5 rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {a.sellable ? `Add “${a.label}” column` : "Not available yet"}
                      </button>
                    </div>
                  );
                })}
                {COLUMN_ACTIONS.every((k) => columns.some((c) => c.actionKey === k)) && (
                  <div className="py-10 text-center text-sm text-ink-soft">Every enrichment column is already on this table - nothing left to suggest.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ActionList({ actions, onAdd, favorites, onToggleFav, emptyText }: {
  actions: ActionKey[];
  onAdd: (k: ActionKey) => void;
  favorites: string[];
  onToggleFav: (k: string) => void;
  emptyText?: string;
}) {
  if (actions.length === 0) {
    return <div className="mt-4 py-8 text-center text-sm text-ink-soft">{emptyText ?? "No results"}</div>;
  }
  return (
    <div className="mt-4 space-y-1">
      {actions.map((k) => {
        const a = ACTIONS[k];
        const fav = favorites.includes(k);
        return (
          <div
            key={k}
            className={`flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 ${a.sellable ? "hover:bg-cream" : "opacity-60"}`}
          >
            <button
              onClick={() => a.sellable && onAdd(k)}
              disabled={!a.sellable}
              className={`flex min-w-0 flex-1 items-center gap-3 text-left ${a.sellable ? "" : "cursor-not-allowed"}`}
            >
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  {a.label}
                  {!a.sellable && <span className="tag-locked">{a.lockedNote}</span>}
                  {!a.sellable && (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-3.5 w-3.5 text-ink-soft" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
                  )}
                </span>
                <span className="block truncate text-xs text-ink-soft">{a.typeLine}</span>
              </span>
              {a.providers && <span className="rounded-full bg-cream-dark px-2 py-0.5 text-xs">{a.providers}</span>}
              <span className="text-sm font-medium">~{fmtCredits(a.credits)} / row</span>
            </button>
            <button
              onClick={() => onToggleFav(k)}
              title={fav ? "Remove from favorites" : "Add to favorites"}
              className="shrink-0 rounded-full px-1.5 text-base leading-none hover:bg-cream-dark"
            >
              {fav ? "★" : "☆"}
            </button>
          </div>
        );
      })}
    </div>
  );
}
