"use client";
import Link from "next/link";
import { EmptyLine } from "@/components/ui/EmptyState";
import { useMemo, useState } from "react";

export interface SegmentRow {
  id: string;
  name: string;
  sourceType: string;
  // SW-20: distinguishing line under the name (filter summary for Find
  // tables, import source otherwise) — see lib/segment-detail.ts.
  detail: string;
  rows: number;
  updatedISO: string;
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function SegmentTable({ tables }: { tables: SegmentRow[] }) {
  if (tables.length === 0) {
    return <EmptyLine>No segments found</EmptyLine>;
  }
  return (
    <table className="w-full text-sm">
      <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
        <th className="px-5 py-3">Name</th><th className="px-5 py-3">Rows</th><th className="px-5 py-3">Type</th><th className="px-5 py-3">Updated</th>
      </tr></thead>
      <tbody>
        {tables.map((t) => (
          <tr key={t.id} className="border-b border-line/60 hover:bg-cream/60">
            <td className="px-5 py-3">
              <Link href={`/app/tables/${t.id}`} className="font-medium hover:underline">{t.name}</Link>
              <div className="mt-0.5 text-xs text-ink-soft">{t.detail}</div>
            </td>
            <td className="px-5 py-3">{t.rows}</td>
            <td className="px-5 py-3 capitalize">{t.sourceType === "demo" ? "Sample" : t.sourceType}</td>
            <td className="px-5 py-3">{fmtDate(t.updatedISO)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function SegmentsList({ tables, grouped = false }: { tables: SegmentRow[]; grouped?: boolean }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () => tables.filter((t) => !query || t.name.toLowerCase().includes(query.toLowerCase())),
    [tables, query],
  );

  const groups = useMemo(() => {
    if (!grouped) return null;
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    return [
      { label: "Created by me", items: filtered },
      { label: "Recent", items: filtered.filter((t) => now - +new Date(t.updatedISO) <= 7 * day) },
      { label: "Archived", items: filtered.filter((t) => now - +new Date(t.updatedISO) > 30 * day) },
    ];
  }, [filtered, grouped]);

  return (
    <div>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search segments"
        className="w-full max-w-sm rounded-full bg-white px-4 py-2 text-sm ring-1 ring-line outline-none placeholder:text-ink-soft"
      />
      {grouped && groups ? (
        <div className="mt-5 space-y-8">
          {groups.map((g) => (
            <section key={g.label}>
              <h2 className="text-sm font-bold uppercase tracking-wider text-ink-soft">{g.label}</h2>
              <div className="mt-2 overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
                <SegmentTable tables={g.items} />
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
          <SegmentTable tables={filtered} />
        </div>
      )}
    </div>
  );
}
