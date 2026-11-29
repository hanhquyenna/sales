"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { ACTIONS, COLUMN_ACTIONS, UPGRADES, fmtCredits, type ActionKey } from "@/lib/pricing";
import { useToasts } from "./Toasts";

export interface RowData { id: string; position: number; data: Record<string, any> }
interface ColDef { id: string; actionKey: string; label: string }

const BASE_ORDER = ["company", "domain", "industry", "size", "location", "type", "description", "person", "title", "seniority", "linkedin"];
const BASE_LABELS: Record<string, string> = {
  company: "Company", domain: "Domain", industry: "Industry", size: "Size", location: "Location",
  type: "Type", description: "Description", person: "Name", title: "Title", seniority: "Seniority", linkedin: "LinkedIn URL",
};
const TOOLS_TABS = ["For you", "Sources", "Enrich", "Signals", "Exports"] as const;

function StatusPill({ result, running, progress }: { result?: any; running?: boolean; progress?: number }) {
  if (running) return <span className="pill pill-yellow">Đang chạy · {progress ?? 0}%</span>;
  if (!result) return <span className="pill pill-grey">Chưa chạy</span>;
  let pill: React.ReactNode = null;
  if (result.status === "found") pill = <span className="pill pill-green">✓ Tìm thấy</span>;
  else if (result.status === "verified") pill = <span className="pill pill-green">✓ Hợp lệ</span>;
  else if (result.status === "done") pill = <span className="pill pill-green">✓ Đã bổ sung</span>;
  else if (result.status === "invalid") pill = <span className="pill pill-red">Email chết</span>;
  else pill = <span className="pill pill-red">Không tìm thấy</span>;
  return (
    <span className="flex flex-col items-start gap-1">
      <span className="flex items-center gap-1.5">
        {pill}
        {result.cached && <span className="pill pill-cache">CACHE</span>}
        {result.demo && <span className="tag-beta">DEMO</span>}
      </span>
      {result.value && <span className="text-xs text-ink-soft">{result.value}</span>}
      {result.supplier && result.status !== "not_found" && <span className="text-[11px] text-ink-soft">{result.supplier}</span>}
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

  async function addColumn(actionKey: ActionKey) {
    const def = ACTIONS[actionKey];
    if (!def.sellable) { push(def.label, "Action này chưa mở bán — xem ghi chú trong bảng giá."); return; }
    const res = await fetch(`/api/tables/${table.id}/columns`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actionKey }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { push("Thêm cột thất bại", j.error || ""); return; }
    setColumns((c) => [...c, { id: j.column.id, actionKey, label: def.label }]);
    push(`Đã thêm cột “${def.label}”`, `Giá ${fmtCredits(def.credits)} credits/dòng. Bấm ▶ trên đầu cột để chạy.`);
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
        body: JSON.stringify({ columnId: col.id, rowId: row.id }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.status === 402) {
        push("Hết credits", "Số dư không đủ để chạy tiếp. Nạp thêm credits ở cột trái.");
        break;
      }
      if (!res.ok) { push("Chạy thất bại", j.error || ""); break; }
      charged += j.charged ?? 0;
      if (j.result?.cached) cachedCount++;
      done++;
      setRows((rs) => rs.map((r) => r.id === row.id ? { ...r, data: { ...r.data, [`col_${col.id}`]: j.result } } : r));
    }
    setRunningCell(null);
    setRunningCol(null);
    push(
      `Hoàn thành cột “${col.label}”`,
      `${done}/${rows.length} dòng · trừ ${fmtCredits(charged)} credits${cachedCount ? ` · ${cachedCount} dòng từ CACHE` : ""}.`,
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
    if (res.status === 402) { push("Hết credits", `Cần ${fmtCredits(def.credits * selected.size)} credits cho ${selected.size} người.`); return; }
    if (!res.ok && !j.orders) {
      setRejections(j.rejected ?? []);
      push("Đặt upgrade thất bại", j.error || "");
      return;
    }
    const made = j.orders?.length ?? 0;
    push(
      `Đã đặt ${def.label} × ${made}`,
      `Trừ ${fmtCredits(j.charged ?? 0)} credits — charge chỉ chốt khi meeting Held.${(j.rejected?.length ?? 0) > 0 ? ` ${j.rejected.length} contact bị chặn bởi guarantee guards.` : ""}`,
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
    push("Đã xuất CSV", verifiedOnly ? "Chỉ gồm dòng có email đã kiểm tra hợp lệ." : `${rows.length} dòng.`);
  }

  return (
    <div>
      {/* Breadcrumb — Clay table view */}
      <div className="flex items-center gap-2 text-sm text-ink-soft">
        <Link href="/app" className="hover:underline">Home</Link> <span>/</span>
        <span className="font-semibold text-ink">{table.name}</span>
        {table.sourceType === "demo" && <span className="tag-beta">DEMO DATA</span>}
        <span className="ml-auto flex gap-2">
          <span className="rounded-full bg-white px-3 py-1 text-xs ring-1 ring-line">Sandbox Mode</span>
          <button onClick={() => setToolsOpen(true)} className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-white">Tools</button>
        </span>
      </div>

      {/* Toolbar */}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-lg bg-white px-3 py-1.5 ring-1 ring-line">↻ Manual ▾</span>
        <span className="rounded-lg bg-white px-3 py-1.5 ring-1 ring-line">Default view</span>
        <span className="rounded-lg bg-white px-3 py-1.5 ring-1 ring-line">{baseKeys.length + columns.length}/{baseKeys.length + columns.length} columns</span>
        <span className="rounded-lg bg-white px-3 py-1.5 ring-1 ring-line">{rows.length}/{rows.length} rows</span>
        <span className="ml-auto text-xs text-ink-soft">✓ Up to date</span>
      </div>

      {/* Legend — every status colour explained, always visible */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-2xl bg-white px-4 py-2.5 text-xs ring-1 ring-line">
        <span className="font-bold">Chú thích:</span>
        <span className="flex items-center gap-1.5"><span className="pill pill-green">✓ Tìm thấy / Hợp lệ</span> đã có kết quả tốt</span>
        <span className="flex items-center gap-1.5"><span className="pill pill-yellow">Đang chạy</span> đang xử lý</span>
        <span className="flex items-center gap-1.5"><span className="pill pill-cache">CACHE</span> lấy từ bộ nhớ đệm — rẻ hơn</span>
        <span className="flex items-center gap-1.5"><span className="pill pill-red">Không tìm thấy / Email chết</span> không có kết quả</span>
        <span className="flex items-center gap-1.5"><span className="pill pill-grey">Chưa chạy</span> chưa chạy action này</span>
      </div>

      {/* Selection / upgrade bar */}
      {selected.size > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-ink px-4 py-3 text-white">
          <span className="text-sm font-semibold">Đã chọn {selected.size} người</span>
          <span className="text-xs text-white/70">Upgrade — trừ credits, supplier xử lý phía sau:</span>
          <button onClick={() => openUpgrade("call")} className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-ink">
            Book discovery call — {fmtCredits(UPGRADES.call.credits)} credits/người
          </button>
          <button onClick={() => openUpgrade("meeting")} className="rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-white">
            Book held meeting — {fmtCredits(UPGRADES.meeting.credits)} credits/người
          </button>
          <button onClick={() => setSelected(new Set())} className="text-sm text-white/70 underline">Bỏ chọn</button>
        </div>
      )}

      {/* Grid */}
      <div className="mt-3 overflow-x-auto rounded-[24px] bg-white ring-1 ring-line">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b border-line text-left">
              <th className="w-10 px-3 py-2.5 text-xs text-ink-soft">%</th>
              <th className="w-10 px-2 py-2.5"></th>
              {baseKeys.map((k) => (
                <th key={k} className="px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-ink-soft">{BASE_LABELS[k] ?? k}</th>
              ))}
              {columns.map((c) => (
                <th key={c.id} className="px-3 py-2.5">
                  <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">
                    {c.label} · {fmtCredits(ACTIONS[c.actionKey as ActionKey]?.credits ?? 0)} credits
                    <button
                      onClick={() => runColumn(c)}
                      disabled={runningCol === c.id}
                      title="Run column"
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-[10px] text-white disabled:opacity-50"
                    >▶</button>
                  </span>
                </th>
              ))}
              <th className="w-12 px-2 py-2.5">
                <button
                  onClick={() => { setToolsOpen(true); setToolsTab("Enrich"); }}
                  title="Add column"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-base font-bold text-white"
                >+</button>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={baseKeys.length + columns.length + 3} className="py-16 text-center text-ink-soft">No results</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="group border-b border-line/60 hover:bg-cream/60">
                <td className="px-3 py-2.5 text-xs text-ink-soft">{r.position + 1}</td>
                <td className="px-2 py-2.5">
                  <span className="flex items-center gap-1">
                    <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggleRow(r.id)} className="accent-[#0a7a44]" />
                    <span className="text-ink-soft opacity-0 group-hover:opacity-100">▶</span>
                  </span>
                </td>
                {baseKeys.map((k) => (
                  <td key={k} className="max-w-[220px] truncate px-3 py-2.5">{String(r.data[k] ?? "—")}</td>
                ))}
                {columns.map((c) => (
                  <td key={c.id} className="px-3 py-2.5">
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
          </tbody>
        </table>
        {/* Footer — Clay: % completed · Stop · History */}
        <div className="flex items-center gap-3 border-t border-line px-4 py-2.5 text-sm">
          <span className="text-ink-soft">{pct}% of table completed</span>
          <span className="h-2 w-40 overflow-hidden rounded-full bg-cream-dark">
            <span className="block h-full bg-accent" style={{ width: `${pct}%` }} />
          </span>
          <span className="ml-auto flex gap-2">
            <button
              onClick={() => { stopRef.current = true; push("Đã dừng", "Việc chạy cột sẽ dừng sau dòng hiện tại."); }}
              disabled={!runningCol}
              className="rounded-full bg-white px-4 py-1.5 font-medium ring-1 ring-line disabled:opacity-50"
            >Stop</button>
            <button onClick={openHistory} className="rounded-full bg-white px-4 py-1.5 font-medium ring-1 ring-line">History</button>
          </span>
        </div>
      </div>

      {/* Upgrade intake modal — acceptance definition (mirrors what suppliers need) */}
      {upgradeType && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setUpgradeType(null)} />
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[24px] bg-white p-6 shadow-2xl">
            <div className="text-lg font-bold">{UPGRADES[upgradeType].label} — định nghĩa chấp nhận</div>
            <p className="mt-1 text-sm text-ink-soft">
              {selected.size} người · {fmtCredits(UPGRADES[upgradeType].credits)} credits/người. Bằng chứng supplier nộp về sẽ bị kiểm tra đúng theo định nghĩa này — sai là không được tính “booked/held”. Charge chỉ chốt khi meeting Held; no-show được chọn đặt lại hoặc hoàn credits.
            </p>
            <div className="mt-4 space-y-3 text-sm">
              <label className="block">
                <span className="font-semibold">Target titles (cách nhau bằng dấu phẩy)</span>
                <input value={defForm.titles} onChange={(e) => setDefForm({ ...defForm, titles: e.target.value })} className="mt-1 w-full rounded-xl border border-line bg-cream px-3 py-2 outline-none" />
              </label>
              <div>
                <span className="font-semibold">Seniority</span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {["Board member", "Owner", "Partner", "C-suite", "VP", "Director", "Head", "Manager"].map((s) => (
                    <button key={s} type="button"
                      onClick={() => setDefForm({ ...defForm, seniority: defForm.seniority.includes(s) ? defForm.seniority.filter((x) => x !== s) : [...defForm.seniority, s] })}
                      className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-line ${defForm.seniority.includes(s) ? "bg-ink text-white" : "bg-white"}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-semibold">Company size</span>
                  <input value={defForm.companySize} onChange={(e) => setDefForm({ ...defForm, companySize: e.target.value })} placeholder="11-50" className="mt-1 w-full rounded-xl border border-line bg-cream px-3 py-2 outline-none" />
                </label>
                <label className="block">
                  <span className="font-semibold">Industry</span>
                  <input value={defForm.industry} onChange={(e) => setDefForm({ ...defForm, industry: e.target.value })} className="mt-1 w-full rounded-xl border border-line bg-cream px-3 py-2 outline-none" />
                </label>
              </div>
              <label className="block">
                <span className="font-semibold">Geography</span>
                <input value={defForm.geography} onChange={(e) => setDefForm({ ...defForm, geography: e.target.value })} className="mt-1 w-full rounded-xl border border-line bg-cream px-3 py-2 outline-none" />
              </label>
              <label className="block">
                <span className="font-semibold">Exclusion list (mỗi dòng một tên / công ty / domain — bị chặn ngay khi đặt)</span>
                <textarea value={defForm.exclusions} onChange={(e) => setDefForm({ ...defForm, exclusions: e.target.value })} rows={3} className="mt-1 w-full rounded-xl border border-line bg-cream px-3 py-2 outline-none" />
              </label>
              <label className="block">
                <span className="font-semibold">Calendar link (link đặt lịch của bạn)</span>
                <input value={defForm.calendarLink} onChange={(e) => setDefForm({ ...defForm, calendarLink: e.target.value })} placeholder="https://cal.com/…" className="mt-1 w-full rounded-xl border border-line bg-cream px-3 py-2 outline-none" />
              </label>
            </div>
            {rejections.length > 0 && (
              <div className="mt-4 rounded-2xl bg-red-50 p-3.5 text-sm ring-1 ring-red-200">
                <div className="font-bold text-red-800">Bị chặn bởi guarantee guards:</div>
                <ul className="mt-1 list-disc pl-5 text-red-800">
                  {rejections.map((r, i) => <li key={i}><b>{r.person}</b> — {r.reason}</li>)}
                </ul>
              </div>
            )}
            <div className="mt-5 flex gap-2">
              <button onClick={submitUpgrade} className="flex-1 rounded-full bg-accent px-5 py-2.5 font-semibold text-white">
                Đặt {UPGRADES[upgradeType].label} — {fmtCredits(UPGRADES[upgradeType].credits * selected.size)} credits
              </button>
              <button onClick={() => setUpgradeType(null)} className="rounded-full bg-cream-dark px-5 py-2.5 font-medium">Huỷ</button>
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
              <div className="font-bold">History — Jobs</div>
              <button onClick={() => setHistoryOpen(false)} className="rounded-full bg-cream-dark px-3 py-1 text-sm">Close</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {history.length === 0 ? (
                <div className="py-16 text-center text-sm text-ink-soft">No results</div>
              ) : (
                <ul className="space-y-2">
                  {history.map((j) => (
                    <li key={j.id} className="rounded-2xl bg-cream p-3.5 ring-1 ring-line">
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

      {/* Tools panel — Clay add-column panel */}
      {toolsOpen && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-ink/30" onClick={() => setToolsOpen(false)} />
          <div className="absolute right-0 top-0 flex h-full w-[420px] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="font-bold">Tools</div>
              <button onClick={() => setToolsOpen(false)} className="rounded-full bg-cream-dark px-3 py-1 text-sm">Close</button>
            </div>
            <div className="border-b border-line px-5 py-3">
              <input disabled placeholder="Search providers, enrichments, owners…" className="w-full rounded-xl border border-line bg-cream px-3.5 py-2 text-sm outline-none" />
              <div className="mt-3 flex gap-1">
                {TOOLS_TABS.map((t) => (
                  <button key={t} onClick={() => setToolsTab(t)}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${toolsTab === t ? "bg-ink text-white" : "hover:bg-cream-dark"}`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {toolsTab === "For you" && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    {["New in Quarry", "Build with AI", "CRM connections", "Waterfalls", "Use cases", "Templates"].map((t) => (
                      <button key={t} onClick={() => setToolsTab("Enrich")} className="rounded-2xl bg-cream px-4 py-3.5 text-left text-sm font-semibold ring-1 ring-line hover:bg-cream-dark">
                        {t}
                      </button>
                    ))}
                  </div>
                  <div className="mt-5 flex gap-1 text-sm">
                    <span className="rounded-full bg-ink px-3 py-1 font-medium text-white">Suggested</span>
                    <span className="rounded-full px-3 py-1 text-ink-soft">Favorites</span>
                    <span className="rounded-full px-3 py-1 text-ink-soft">Created by you</span>
                  </div>
                  <ActionList onAdd={addColumn} />
                </>
              )}
              {toolsTab === "Sources" && (
                <>
                  <p className="text-sm text-ink-soft">Sources add rows to a table. Searches cost 1 credit per row returned.</p>
                  <div className="mt-3 space-y-1">
                    <Link href="/app/find/companies" className="block rounded-2xl px-3 py-2.5 hover:bg-cream">
                      <div className="text-sm font-semibold">Find companies</div>
                      <div className="text-xs text-ink-soft">Source · By Quarry — 1 credit / row</div>
                    </Link>
                    <Link href="/app/find/people" className="block rounded-2xl px-3 py-2.5 hover:bg-cream">
                      <div className="text-sm font-semibold">Find people</div>
                      <div className="text-xs text-ink-soft">Source · By Quarry — 1 credit / row</div>
                    </Link>
                  </div>
                </>
              )}
              {toolsTab === "Enrich" && (
                <>
                  <div className="flex gap-3 text-sm font-medium">
                    <span className="text-accent">Most popular in Quarry</span>
                    <span className="text-ink-soft">Browse by provider</span>
                    <span className="text-ink-soft">Connections</span>
                    <span className="text-ink-soft">Favorites</span>
                  </div>
                  <ActionList onAdd={addColumn} />
                  <div className="mt-3 text-center text-sm font-medium text-ink-soft">View all enrichments</div>
                </>
              )}
              {toolsTab === "Signals" && (
                <div className="space-y-1">
                  {["Job changes", "Company news", "Web intent"].map((s) => (
                    <div key={s} className="flex items-center gap-2 rounded-2xl px-3 py-2.5 opacity-70">
                      <span className="flex-1 text-sm font-semibold">{s}</span>
                      <span className="tag-upgrade">Upgrade</span>
                      <span>🔒</span>
                    </div>
                  ))}
                  <p className="px-3 pt-2 text-xs text-ink-soft">Signals are gated on paid plans. Plan pricing is chưa chốt — see View plan options.</p>
                </div>
              )}
              {toolsTab === "Exports" && (
                <div className="space-y-2">
                  <button onClick={() => exportCsv(false)} className="block w-full rounded-2xl bg-cream px-4 py-3 text-left text-sm font-semibold ring-1 ring-line hover:bg-cream-dark">
                    Export to CSV — all rows
                  </button>
                  <button onClick={() => exportCsv(true)} className="block w-full rounded-2xl bg-cream px-4 py-3 text-left text-sm font-semibold ring-1 ring-line hover:bg-cream-dark">
                    Export verified emails only
                  </button>
                  <p className="px-1 pt-1 text-xs text-ink-soft">Exports download immediately in this build (Clay emails large exports when they are ready).</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ActionList({ onAdd }: { onAdd: (k: ActionKey) => void }) {
  return (
    <div className="mt-4 space-y-1">
      {COLUMN_ACTIONS.map((k) => {
        const a = ACTIONS[k];
        return (
          <button
            key={k}
            onClick={() => a.sellable && onAdd(k)}
            disabled={!a.sellable}
            className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left ${a.sellable ? "hover:bg-cream" : "cursor-not-allowed opacity-60"}`}
          >
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 text-sm font-semibold">
                {a.label}
                {!a.sellable && <span className="tag-locked">{a.lockedNote}</span>}
                {!a.sellable && <span>🔒</span>}
              </span>
              <span className="block truncate text-xs text-ink-soft">{a.typeLine}</span>
            </span>
            {a.providers && <span className="rounded-full bg-cream-dark px-2 py-0.5 text-xs">{a.providers}</span>}
            <span className="text-sm font-medium">~{fmtCredits(a.credits)} / row</span>
          </button>
        );
      })}
    </div>
  );
}
