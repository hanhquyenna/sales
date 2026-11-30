"use client";
import { useState } from "react";
import { EmptyLine } from "@/components/ui/EmptyState";
import { useToasts } from "./Toasts";

export interface ExportTable {
  id: string; name: string; sourceType: string;
  rows: Array<Record<string, any>>; columns: Array<{ id: string; label: string }>;
}

export default function ExportsClient({ tables }: { tables: ExportTable[] }) {
  const { push } = useToasts();
  // "Verified emails only" is a real switch with a visible on/off state;
  // the Export CSV button downloads with the switch's current setting.
  const [verifiedOnly, setVerifiedOnly] = useState<Record<string, boolean>>({});
  function download(t: ExportTable, verifiedOnly: boolean) {
    const baseKeys = [...new Set(t.rows.flatMap((r) => Object.keys(r).filter((k) => !k.startsWith("col_"))))];
    const header = [...baseKeys, ...t.columns.map((c) => c.label)];
    const lines = [header.join(",")];
    for (const r of t.rows) {
      if (verifiedOnly && !t.columns.some((c) => r[`col_${c.id}`]?.status === "verified")) continue;
      const cells = [
        ...baseKeys.map((k) => String(r[k] ?? "")),
        ...t.columns.map((c) => { const v = r[`col_${c.id}`]; return v ? (v.value ?? v.status ?? "") : ""; }),
      ];
      lines.push(cells.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","));
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${t.name.replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    push("CSV exported", `${t.name} - ${lines.length - 1} rows.`);
  }
  if (tables.length === 0) {
    return <div className="rounded-[24px] bg-white ring-1 ring-line"><EmptyLine>No results</EmptyLine></div>;
  }
  return (
    <div className="space-y-3">
      {tables.map((t) => (
        <div key={t.id} className="flex flex-wrap items-center gap-3 rounded-[24px] bg-white px-5 py-4 ring-1 ring-line">
          <div className="min-w-0">
            <div className="font-semibold">{t.name}</div>
            <div className="text-xs text-ink-soft">{t.rows.length} rows · {t.columns.length} enrichment columns{t.sourceType === "demo" ? " · Sample" : ""}</div>
          </div>
          <span className="ml-auto flex items-center gap-3">
            <span className="flex items-center gap-2">
              <button
                type="button"
                role="switch"
                aria-checked={!!verifiedOnly[t.id]}
                aria-label={`Verified emails only for ${t.name}`}
                onClick={() => setVerifiedOnly((s) => ({ ...s, [t.id]: !s[t.id] }))}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-150 ${verifiedOnly[t.id] ? "bg-accent" : "bg-cream-dark ring-1 ring-line"}`}
              >
                <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-150 ${verifiedOnly[t.id] ? "translate-x-5" : "translate-x-0"}`} />
              </button>
              <span className="text-sm font-medium">Verified emails only</span>
            </span>
            <button onClick={() => download(t, !!verifiedOnly[t.id])} className="inline-flex h-8 items-center rounded-md bg-accent px-3.5 text-sm font-medium text-white hover:bg-accent-dark">Export CSV</button>
          </span>
        </div>
      ))}
    </div>
  );
}
