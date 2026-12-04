"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { creditWord, fmtCredits } from "@/lib/pricing";
import { useToasts } from "./Toasts";
import { tableDisplayName } from "@/lib/table-name";

// LAND-30: the workbook Overview as a flow canvas (Clay parity; the
// independent audit's P1 "Workflow overview as a flow"). Clay draws
// source nodes feeding table nodes, with the companies → people chain
// visible, and selecting a table opens its settings panel. Our graph
// comes from /api/tables/flow, which exposes ONLY recorded lineage —
// a node or edge exists here only where the data model recorded it.
//
// Deliberately NOT mirrored (no honest counterpart exists): Clay's
// Signals create entries (we have no signals), the Description
// "Generate" button and "Add note" (no table-description generation
// endpoint, no notes entity). The settings panel's Run mode row is
// READ-ONLY and shows the table's stored mode from the flow payload —
// LAND-32 owns the stored field, the Automatic engine and the control
// that edits it; until it ships every table's stored truth is Manual.

type FlowActionColumn = { id: string; actionKey: string; label: string; credits: number };
type FlowSource =
  | { type: "find_people" | "find_companies"; label: string; sourceTableIds: string[] }
  | { type: "import_csv"; label: string }
  | { type: "import_hubspot"; label: string; listName: string }
  | { type: "table"; label: string; tableId: string }
  | { type: "demo"; label: string }
  | { type: "blank"; label: string };
type FlowTable = {
  id: string;
  name: string;
  kind: "person" | "company" | "unknown";
  sourceType: string;
  hasFindSetup: boolean;
  rows: number;
  baseColumns: number;
  columns: number;
  actionColumns: FlowActionColumn[];
  perRowCredits: number;
  runMode: "manual" | "automatic";
  pctFilled: number;
  description: string;
  tags: string[];
  favorite: boolean;
  createdAt: string;
  source: FlowSource;
};
type FlowData = { workspace: { id: string; name: string }; tables: FlowTable[] };

const NODE_W = 264;
const SRC_H = 78;
const TBL_H = 98;
const ROW_PITCH = 172; // max node height + vertical gap
const SLOT_PITCH = 352; // node width + horizontal gap

function pricePerRowText(credits: number): string {
  return credits === 0 ? "Free" : `${fmtCredits(credits)} ${creditWord(credits)} / row`;
}

function SourceGlyph() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#c2437b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3v11" /><path d="m7 10 5 5 5-5" /><path d="M4 21h16" />
    </svg>
  );
}
function TableGlyph() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#2f6bd8" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18" /><path d="M10 10v10" />
    </svg>
  );
}

type GNode = {
  id: string;
  type: "source" | "table";
  tableId: string;
  depth: number;
  slot: number;
  x: number;
  y: number;
  h: number;
};

function buildGraph(tables: FlowTable[]): { nodes: GNode[]; edges: Array<{ from: string; to: string }>; width: number; height: number } {
  const byId = new Map(tables.map((t) => [t.id, t]));
  const nodeOf = new Map<string, GNode>();
  const parents = new Map<string, string[]>();
  const mk = (id: string, type: GNode["type"], tableId: string): GNode => {
    const n: GNode = { id, type, tableId, depth: 0, slot: 0, x: 0, y: 0, h: type === "source" ? SRC_H : TBL_H };
    nodeOf.set(id, n);
    return n;
  };
  for (const t of tables) mk(`tbl:${t.id}`, "table", t.id);
  for (const t of tables) if (t.source.type !== "table") mk(`src:${t.id}`, "source", t.id);
  const edges: Array<{ from: string; to: string }> = [];
  for (const t of tables) {
    const tbl = `tbl:${t.id}`;
    if (t.source.type === "table") {
      const origin = `tbl:${t.source.tableId}`;
      if (nodeOf.has(origin)) {
        edges.push({ from: origin, to: tbl });
        parents.set(tbl, [origin]);
      }
    } else {
      const src = `src:${t.id}`;
      edges.push({ from: src, to: tbl });
      parents.set(tbl, [src]);
      if (t.source.type === "find_people" || t.source.type === "find_companies") {
        const ups = t.source.sourceTableIds.filter((id) => byId.has(id)).map((id) => `tbl:${id}`);
        if (ups.length > 0) {
          parents.set(src, ups);
          for (const u of ups) edges.push({ from: u, to: src });
        }
      }
    }
  }
  // Depth = longest path from a root; the visited set keeps a
  // (theoretically impossible) cycle from looping forever.
  const depthOf = (id: string, seen: Set<string>): number => {
    if (seen.has(id)) return 0;
    seen.add(id);
    const ps = parents.get(id) ?? [];
    if (ps.length === 0) return 0;
    return 1 + Math.max(...ps.map((p) => depthOf(p, seen)));
  };
  for (const n of nodeOf.values()) n.depth = depthOf(n.id, new Set());
  // Slots: per depth, a node takes its first parent's slot when free,
  // else the next free slot — chains stay vertical like Clay's.
  const byDepth = new Map<number, GNode[]>();
  for (const n of nodeOf.values()) {
    const arr = byDepth.get(n.depth) ?? [];
    arr.push(n);
    byDepth.set(n.depth, arr);
  }
  let maxSlot = 0;
  let maxDepth = 0;
  for (const depth of [...byDepth.keys()].sort((a, b) => a - b)) {
    maxDepth = Math.max(maxDepth, depth);
    const used = new Set<number>();
    const arr = (byDepth.get(depth) ?? []).slice().sort((a, b) => {
      const pa = parents.get(a.id)?.[0];
      const pb = parents.get(b.id)?.[0];
      const sa = pa ? (nodeOf.get(pa)?.slot ?? 0) : 0;
      const sb = pb ? (nodeOf.get(pb)?.slot ?? 0) : 0;
      return sa - sb;
    });
    for (const n of arr) {
      const parent = parents.get(n.id)?.[0];
      let slot = parent ? (nodeOf.get(parent)?.slot ?? 0) : 0;
      while (used.has(slot)) slot++;
      n.slot = slot;
      used.add(slot);
      maxSlot = Math.max(maxSlot, slot);
      n.x = slot * SLOT_PITCH;
      n.y = depth * ROW_PITCH;
    }
  }
  return {
    nodes: [...nodeOf.values()],
    edges,
    width: (maxSlot + 1) * SLOT_PITCH - (SLOT_PITCH - NODE_W) + 48,
    height: (maxDepth + 1) * ROW_PITCH + 24,
  };
}

export default function FlowCanvas({ currentTableId, onBackToTable }: { currentTableId: string; onBackToTable: () => void }) {
  const router = useRouter();
  const { push } = useToasts();
  const [data, setData] = useState<FlowData | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(currentTableId);
  const [scale, setScale] = useState(1);
  const [createOpen, setCreateOpen] = useState(true);
  const [creatingBlank, setCreatingBlank] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; y: number; sl: number; st: number } | null>(null);

  const load = async () => {
    try {
      const res = await fetch("/api/tables/flow");
      const j = (await res.json().catch(() => ({}))) as FlowData;
      if (!res.ok || !Array.isArray(j.tables)) { setLoadError(true); return; }
      setData(j);
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  };
  useEffect(() => { void load(); }, []);

  const graph = useMemo(() => (data ? buildGraph(data.tables) : null), [data]);
  const byTable = useMemo(() => new Map((data?.tables ?? []).map((t) => [t.id, t])), [data]);
  const selected = byTable.get(selectedId) ?? null;

  const onPanStart = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("[data-node],[data-ui]")) return;
    const vp = viewportRef.current;
    if (!vp) return;
    dragRef.current = { x: e.clientX, y: e.clientY, sl: vp.scrollLeft, st: vp.scrollTop };
    vp.setPointerCapture(e.pointerId);
  };
  const onPanMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    const vp = viewportRef.current;
    if (!drag || !vp) return;
    vp.scrollLeft = drag.sl - (e.clientX - drag.x);
    vp.scrollTop = drag.st - (e.clientY - drag.y);
  };
  const onPanEnd = () => { dragRef.current = null; };

  async function createBlankTable() {
    if (creatingBlank) return;
    setCreatingBlank(true);
    try {
      const res = await fetch("/api/tables", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Untitled table" }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.table?.id) { push("Could not create table", "Try again from the Home file list."); setCreatingBlank(false); return; }
      router.push(`/app/tables/${j.table.id}`);
    } catch {
      push("Could not create table", "Check your connection and try again.");
      setCreatingBlank(false);
    }
  }

  async function patchTable(id: string, body: Record<string, unknown>, okMsg?: [string, string]) {
    try {
      const res = await fetch(`/api/tables/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) { push("Could not save", "The change was not saved."); return false; }
      const j = await res.json().catch(() => ({}));
      if (j.table) {
        setData((prev) => prev ? {
          ...prev,
          tables: prev.tables.map((t) => t.id === id ? {
            ...t,
            description: j.table.description ?? "",
            tags: (() => { try { const p = JSON.parse(j.table.tags || "[]") as unknown; return Array.isArray(p) ? p.filter((x: unknown): x is string => typeof x === "string") : t.tags; } catch { return t.tags; } })(),
          } : t),
        } : prev);
      }
      if (okMsg) push(okMsg[0], okMsg[1]);
      return true;
    } catch {
      push("Could not save", "Check your connection and try again.");
      return false;
    }
  }

  if (loadError) {
    return (
      <div className="mt-3 rounded-lg border border-line bg-white p-5">
        <div className="font-semibold">Overview could not be loaded</div>
        <p className="mt-1 text-sm text-ink-soft">The workbook flow could not be read. Nothing was changed.</p>
        <button onClick={() => void load()} className="mt-3 rounded-md bg-ink px-4 py-1.5 text-sm font-medium text-white">Try again</button>
      </div>
    );
  }
  if (!data || !graph) {
    return <div className="mt-3 rounded-lg border border-line bg-white p-5 text-sm text-ink-soft">Loading overview…</div>;
  }

  const nodeById = new Map(graph.nodes.map((n) => [n.id, n]));
  const totalRows = data.tables.reduce((n, t) => n + t.rows, 0);

  return (
    <div className="mt-3 flex flex-col gap-3 xl:flex-row">
      {/* Create — Clay's left panel, with only the entries that exist
          in this app today. */}
      {createOpen ? (
        <div data-ui className="w-full shrink-0 rounded-lg border border-line bg-white p-3 xl:w-[208px]">
          <div className="flex items-center justify-between">
            <div className="text-sm font-bold">Create</div>
            <button onClick={() => setCreateOpen(false)} title="Collapse" className="rounded px-1 text-ink-soft hover:bg-cream">«</button>
          </div>
          <div className="mt-3 text-[11px] font-bold uppercase tracking-wider text-ink-soft">Sources</div>
          <div className="mt-1 space-y-0.5">
            <Link href="/app/find/people" className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-cream"><span className="flex h-5 w-5 items-center justify-center rounded bg-[#fdeef2]"><SourceGlyph /></span>Find people</Link>
            <Link href="/app/find/companies" className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-cream"><span className="flex h-5 w-5 items-center justify-center rounded bg-[#fdeef2]"><SourceGlyph /></span>Find companies</Link>
            <Link href="/app/import" className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-cream"><span className="flex h-5 w-5 items-center justify-center rounded bg-[#fdeef2]"><SourceGlyph /></span>Import from CSV</Link>
            <Link href="/app/import#crm" className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-cream"><span className="flex h-5 w-5 items-center justify-center rounded bg-[#fdeef2]"><SourceGlyph /></span>Import from CRM</Link>
          </div>
          <div className="mt-3 text-[11px] font-bold uppercase tracking-wider text-ink-soft">Other</div>
          <div className="mt-1 space-y-0.5">
            <button onClick={() => void createBlankTable()} disabled={creatingBlank} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-cream disabled:opacity-50">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-[#e8f1fd]"><TableGlyph /></span>Blank table
            </button>
          </div>
        </div>
      ) : (
        <button data-ui onClick={() => setCreateOpen(true)} className="shrink-0 self-start rounded-lg border border-line bg-white px-3 py-2 text-sm font-bold xl:w-[208px] xl:text-left">Create »</button>
      )}

      {/* Canvas */}
      <div className="relative min-w-0 flex-1">
        <div
          ref={viewportRef}
          onPointerDown={onPanStart}
          onPointerMove={onPanMove}
          onPointerUp={onPanEnd}
          onPointerCancel={onPanEnd}
          className="h-[440px] cursor-grab overflow-auto rounded-lg border border-line bg-white active:cursor-grabbing lg:h-[560px]"
          style={{ backgroundImage: "radial-gradient(circle, #ddd9cf 1px, transparent 1px)", backgroundSize: "22px 22px" }}
        >
          <div style={{ width: graph.width * scale, height: graph.height * scale }}>
            <div className="relative" style={{ width: graph.width, height: graph.height, transform: `scale(${scale})`, transformOrigin: "0 0" }}>
              <svg className="absolute left-0 top-0" width={graph.width} height={graph.height} aria-hidden>
                <defs>
                  <marker id="flow-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                    <path d="M0 0L8 4L0 8z" fill="#a8a294" />
                  </marker>
                </defs>
                {graph.edges.map((e, i) => {
                  const a = nodeById.get(e.from);
                  const b = nodeById.get(e.to);
                  if (!a || !b) return null;
                  const x1 = a.x + NODE_W / 2;
                  const y1 = a.y + a.h;
                  const x2 = b.x + NODE_W / 2;
                  const y2 = b.y;
                  const dy = Math.max(28, (y2 - y1) / 2);
                  return <path key={i} d={`M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`} fill="none" stroke="#a8a294" strokeWidth="1.5" markerEnd="url(#flow-arrow)" />;
                })}
              </svg>
              {graph.nodes.map((n) => {
                const t = byTable.get(n.tableId);
                if (!t) return null;
                const isSel = selectedId === t.id;
                if (n.type === "source") {
                  return (
                    <button
                      key={n.id}
                      data-node
                      onClick={() => setSelectedId(t.id)}
                      className="absolute text-left"
                      style={{ left: n.x, top: n.y, width: NODE_W, height: SRC_H }}
                      title={`${t.source.label} — feeds “${t.name}”`}
                    >
                      <div className={`flex h-full flex-col rounded-lg border bg-white px-3 py-2 shadow-[0_1px_2px_rgba(28,25,16,0.06)] ${isSel ? "border-[#0177f1] ring-1 ring-[#0177f1]" : "border-line"}`}>
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#fdeef2]"><SourceGlyph /></span>
                          <span className="min-w-0">
                            <span className="block truncate text-[13px] font-semibold leading-tight">{t.source.label}</span>
                            <span className="block text-[11px] leading-tight text-ink-soft">Source</span>
                          </span>
                        </div>
                        <div className="mt-auto border-t border-line pt-1 text-[11px] text-ink-soft">{t.rows} {t.rows === 1 ? "row" : "rows"}</div>
                      </div>
                    </button>
                  );
                }
                return (
                  <button
                    key={n.id}
                    data-node
                    onClick={() => setSelectedId(t.id)}
                    className="absolute text-left"
                    style={{ left: n.x, top: n.y, width: NODE_W, height: TBL_H }}
                    title={t.name}
                  >
                    <div className={`flex h-full flex-col rounded-lg border bg-white px-3 py-2 shadow-[0_1px_2px_rgba(28,25,16,0.06)] ${isSel ? "border-[#0177f1] ring-1 ring-[#0177f1]" : "border-line"}`}>
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#e8f1fd]"><TableGlyph /></span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-semibold leading-tight">{tableDisplayName(t.name)}</span>
                          <span className="block text-[11px] leading-tight text-ink-soft">{t.kind === "company" ? "Company table" : t.kind === "person" ? "Person table" : "Table"}</span>
                        </span>
                      </div>
                      <div className="mt-auto flex items-center justify-between border-t border-line pt-1 text-[11px] text-ink-soft">
                        <span>{t.rows} {t.rows === 1 ? "row" : "rows"}, {t.columns} {t.columns === 1 ? "column" : "columns"}</span>
                        {t.perRowCredits > 0 && <span className="font-medium text-[#4a7c59]">~{fmtCredits(t.perRowCredits)} / row</span>}
                      </div>
                    </div>
                  </button>
                );
              })}
              {data.tables.length === 0 && (
                <div className="absolute left-6 top-6 text-sm text-ink-soft">No tables yet — create one from the panel on the left.</div>
              )}
            </div>
          </div>
        </div>
        {/* Zoom controls — Clay's bottom-right stack. */}
        <div data-ui className="absolute bottom-3 right-3 flex flex-col overflow-hidden rounded-md border border-line bg-white shadow-sm">
          <button onClick={() => setScale((s) => Math.min(1.25, Math.round((s + 0.1) * 10) / 10))} className="px-2.5 py-1 text-sm hover:bg-cream" title="Zoom in">+</button>
          <button onClick={() => setScale((s) => Math.max(0.5, Math.round((s - 0.1) * 10) / 10))} className="border-t border-line px-2.5 py-1 text-sm hover:bg-cream" title="Zoom out">−</button>
          <button onClick={() => { const vp = viewportRef.current; if (vp?.requestFullscreen) void vp.requestFullscreen().catch(() => {}); }} className="border-t border-line px-2.5 py-1 text-sm hover:bg-cream" title="Fullscreen">⛶</button>
        </div>
      </div>

      {/* Settings panel — Clay's right rail. */}
      <div data-ui className="w-full shrink-0 rounded-lg border border-line bg-white p-4 xl:w-[300px]">
        {selected ? (
          <TablePanel
            key={selected.id}
            table={selected}
            tables={data.tables}
            isCurrent={selected.id === currentTableId}
            onBackToTable={onBackToTable}
            onSelect={setSelectedId}
            onPatch={patchTable}
          />
        ) : (
          <div>
            <div className="truncate text-sm font-bold">{data.workspace.name}</div>
            <div className="mt-1 text-xs text-ink-soft">{data.tables.length} {data.tables.length === 1 ? "table" : "tables"} · {totalRows} {totalRows === 1 ? "row" : "rows"}</div>
            <div className="mt-4 text-[11px] font-bold uppercase tracking-wider text-ink-soft">Tables</div>
            <div className="mt-1 space-y-0.5">
              {data.tables.map((t) => (
                <button key={t.id} onClick={() => setSelectedId(t.id)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-cream">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#e8f1fd]"><TableGlyph /></span>
                  <span className="min-w-0 flex-1 truncate">{tableDisplayName(t.name)}</span>
                  <span className="text-xs text-ink-soft">{t.rows} rows</span>
                </button>
              ))}
            </div>
            <p className="mt-4 text-xs text-ink-soft">Select a table node to see its settings.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function TablePanel({ table, tables, isCurrent, onBackToTable, onSelect, onPatch }: {
  table: FlowTable;
  tables: FlowTable[];
  isCurrent: boolean;
  onBackToTable: () => void;
  onSelect: (id: string) => void;
  onPatch: (id: string, body: Record<string, unknown>, okMsg?: [string, string]) => Promise<boolean>;
}) {
  const [description, setDescription] = useState(table.description);
  const [tagText, setTagText] = useState("");
  const [saving, setSaving] = useState(false);
  const byId = new Map(tables.map((t) => [t.id, t]));

  const inputs: Array<{ key: string; label: string; tableId?: string }> = [];
  if (table.source.type === "table") {
    const origin = byId.get(table.source.tableId);
    inputs.push({ key: "origin", label: origin ? `${table.source.label} — “${origin.name}”` : table.source.label, tableId: origin?.id });
  } else if (table.source.type === "find_people" || table.source.type === "find_companies") {
    for (const id of table.source.sourceTableIds) {
      const up = byId.get(id);
      if (up) inputs.push({ key: `up-${id}`, label: `“${up.name}”`, tableId: id });
    }
    inputs.push({ key: "find", label: table.source.label });
  } else if (table.source.type === "import_hubspot") {
    inputs.push({ key: "hs", label: table.source.listName ? `HubSpot — ${table.source.listName}` : "HubSpot import" });
  } else {
    inputs.push({ key: "src", label: table.source.label });
  }

  async function saveDescription() {
    if (saving || description === table.description) return;
    setSaving(true);
    await onPatch(table.id, { description }, ["Description saved", "The table description was updated."]);
    setSaving(false);
  }
  async function addTag() {
    const v = tagText.trim();
    if (!v || table.tags.includes(v)) { setTagText(""); return; }
    if (await onPatch(table.id, { tags: [...table.tags, v] })) setTagText("");
  }
  async function removeTag(tag: string) {
    await onPatch(table.id, { tags: table.tags.filter((t) => t !== tag) });
  }

  return (
    <div>
      <div className="flex items-start gap-2">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#e8f1fd]"><TableGlyph /></span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold" title={table.name}>{tableDisplayName(table.name)}</div>
          <div className="text-[11px] text-ink-soft">{table.kind === "company" ? "Company table" : table.kind === "person" ? "Person table" : "Table"}</div>
        </div>
      </div>

      {isCurrent ? (
        <button onClick={onBackToTable} className="mt-3 w-full rounded-md bg-ink px-3 py-1.5 text-sm font-medium text-white">Back to table</button>
      ) : (
        <Link href={`/app/tables/${table.id}`} className="mt-3 block w-full rounded-md bg-ink px-3 py-1.5 text-center text-sm font-medium text-white">Open table</Link>
      )}

      <div className="mt-4 space-y-1.5 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-ink-soft">Run mode</span>
          <span className="font-medium">{table.runMode === "automatic" ? "Automatic" : "Manual"}</span>
        </div>
        <p className="text-xs text-ink-soft">{table.runMode === "automatic" ? "New rows run automatically." : "Runs only when you press Run."}</p>
      </div>

      {/* The four Overview numbers, kept — nothing the stat tiles
          showed is lost by the move to the canvas. */}
      <div className="mt-4 grid grid-cols-2 gap-2">
        {[
          ["Source", table.source.label],
          ["Rows", String(table.rows)],
          ["Enrichment columns", String(table.actionColumns.length)],
          ["Enrichment", `${table.pctFilled}% of cells filled`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg border border-line bg-[#f9f8f6] p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-ink-soft">{k}</div>
            <div className="mt-0.5 truncate text-[13px] font-semibold" title={v}>{v}</div>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Description</div>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Briefly describe what this table does"
          rows={3}
          className="mt-1.5 w-full rounded-md border border-line bg-white px-2.5 py-2 text-sm outline-none focus:border-accent"
        />
        <button onClick={() => void saveDescription()} disabled={saving || description === table.description} className="mt-1.5 w-full rounded-md bg-[#0177f1] px-3 py-1.5 text-sm font-medium text-white disabled:opacity-40">
          Save changes
        </button>
      </div>

      <div className="mt-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Tags</div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {table.tags.map((tag) => (
            <span key={tag} className="flex items-center gap-1 rounded-full bg-cream px-2 py-0.5 text-xs">
              {tag}
              <button onClick={() => void removeTag(tag)} title={`Remove ${tag}`} className="text-ink-soft hover:text-ink">×</button>
            </span>
          ))}
          {table.tags.length === 0 && <span className="text-xs text-ink-soft">No tags yet</span>}
        </div>
        <input
          value={tagText}
          onChange={(e) => setTagText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void addTag(); } }}
          placeholder="+ New tag"
          className="mt-1.5 w-full rounded-md border border-line bg-white px-2.5 py-1.5 text-sm outline-none focus:border-accent"
        />
      </div>

      <div className="mt-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Inputs</div>
        <div className="mt-1.5 space-y-1">
          {inputs.map((inp) => (
            inp.tableId ? (
              <button key={inp.key} onClick={() => onSelect(inp.tableId!)} className="block w-full truncate rounded-md border border-line px-2.5 py-1.5 text-left text-sm hover:bg-cream" title={inp.label}>{inp.label}</button>
            ) : (
              <div key={inp.key} className="truncate rounded-md border border-line px-2.5 py-1.5 text-sm" title={inp.label}>{inp.label}</div>
            )
          ))}
        </div>
      </div>

      <div className="mt-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Action columns</div>
        <div className="mt-1.5 space-y-1">
          {table.actionColumns.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-2 rounded-md border border-line px-2.5 py-1.5 text-sm">
              <span className="min-w-0 truncate">{c.label}</span>
              <span className="shrink-0 text-xs text-ink-soft">{pricePerRowText(c.credits)}</span>
            </div>
          ))}
          {table.actionColumns.length === 0 && <p className="text-xs text-ink-soft">No enrichment columns yet — open Tools in the table to add one.</p>}
        </div>
      </div>
    </div>
  );
}
