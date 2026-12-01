"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { SegmentRow } from "./SegmentsList";

// Audiences section shell - Clay shot 05: icon rail (from AppShell) plus a
// dedicated audiences column: section switcher, All / Segments,
// then the Segments list (Created by me; Recent only when it is
// a genuinely smaller set — SW-20), Archived last.
export type AudiencesSection = "companies" | "people";
export type AudiencesItem = "all" | "segments";

const SECTION_LABEL: Record<AudiencesSection, string> = { companies: "Companies", people: "People" };

function ColumnIcon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const ICONS = {
  building: "M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M16 9h3a1 1 0 0 1 1 1v11M2 21h20M8 7h2M8 11h2M8 15h2M12 7h1M12 11h1M12 15h1",
  people: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  list: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",
  hub: "M12 8a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 8v13M5 13c1.5 1.2 4 2 7 2s5.5-.8 7-2",
  chart: "M4 20V10M10 20V4M16 20v-8M22 20H2",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3",
  plus: "M12 5v14M5 12h14",
  archive: "M4 8v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V8M2 3h20v5H2zM10 12h4",
};

export default function AudiencesShell({
  section,
  active,
  segments,
  children,
}: {
  section: AudiencesSection;
  active: AudiencesItem;
  segments: SegmentRow[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = useMemo(
    () => segments.filter((s) => !query || s.name.toLowerCase().includes(query.toLowerCase())),
    [segments, query],
  );
  const recent = useMemo(
    () => filtered.filter((s) => Date.now() - +new Date(s.updatedISO) <= 7 * 24 * 60 * 60 * 1000),
    [filtered],
  );

  const navItem = (label: string, href: string, icon: string, isActive: boolean) => (
    <Link
      key={label}
      href={href}
      className={`flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm ${isActive ? "bg-[#e2f4e8] font-semibold" : "hover:bg-[#f4f4f0]"}`}
    >
      <ColumnIcon d={icon} />
      {label}
    </Link>
  );

  const segmentGroup = (label: string, items: SegmentRow[]) => (
    <div className="mt-4">
      <div className="px-3 text-xs text-ink-soft">{label}</div>
      {items.length === 0 ? (
        <div className="px-3 pt-1 text-[13px] text-ink-soft">No segments found</div>
      ) : (
        <div className="mt-1 space-y-0.5">
          {items.map((s) => (
            <Link key={s.id} href={`/app/tables/${s.id}`} className="block truncate rounded-lg px-3 py-1 text-[13px] hover:bg-[#f4f4f0]">
              {s.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="flex items-start">
      <div className="sticky top-[61px] flex h-[calc(100vh-61px)] w-[232px] shrink-0 flex-col overflow-y-auto border-r border-line bg-white px-3 py-4">
        <div className="relative">
          <button onClick={() => setSwitcherOpen((v) => !v)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[15px] font-semibold hover:bg-[#f4f4f0]">
            {SECTION_LABEL[section]}
            <span className="text-xs text-ink-soft">▾</span>
          </button>
          {switcherOpen && (
            <div className="animate-pop absolute left-0 top-full z-40 mt-1 w-44 rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-line">
              {(["companies", "people"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => { setSwitcherOpen(false); router.push(`/app/${s}`); }}
                  className={`block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream ${s === section ? "font-semibold" : ""}`}
                >
                  {SECTION_LABEL[s]}
                </button>
              ))}
            </div>
          )}
        </div>

        <nav className="mt-3 space-y-0.5">
          {navItem(section === "companies" ? "All Companies" : "All People", `/app/${section}`, section === "companies" ? ICONS.building : ICONS.people, active === "all")}
          {navItem("Segments", "/app/segments", ICONS.list, active === "segments")}
          {/* No "Data hub" / "Reporting" items: they linked to /app/import
              and /app/usage — other pages wearing audience names (owner
              findings, 1 Dec). Both keep their real doors in the main flow. */}
        </nav>

        <div className="mt-6 flex items-center gap-1 px-3">
          <span className="flex-1 text-sm font-bold">Segments</span>
          <button onClick={() => setSearchOpen((v) => !v)} title="Search segments" className="flex h-6 w-6 items-center justify-center rounded-md hover:bg-[#f4f4f0]">
            <ColumnIcon d={ICONS.search} />
          </button>
          <Link href={section === "companies" ? "/app/find/companies" : "/app/find/people"} title="New segment" className="flex h-6 w-6 items-center justify-center rounded-md hover:bg-[#f4f4f0]">
            <ColumnIcon d={ICONS.plus} />
          </Link>
        </div>
        {searchOpen && (
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search segments"
            className="mt-2 h-8 w-full rounded-md border border-line bg-white px-2.5 text-sm outline-none focus:border-[#b9b7b0]"
          />
        )}
        {segmentGroup("Created by me", filtered)}
        {/* SW-20: when every segment is recent (the common case) the Recent
            group repeats the Created-by-me list verbatim — show it only
            when it is a genuinely different, smaller set. */}
        {recent.length > 0 && recent.length < filtered.length && segmentGroup("Recent", recent)}

        <div className="mt-auto pt-6">
          <Link href="/app/segments" className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm text-ink-soft hover:bg-[#f4f4f0]">
            <ColumnIcon d={ICONS.archive} />
            Archived
          </Link>
        </div>
      </div>
      <div className="min-w-0 flex-1 px-8 py-8">{children}</div>
    </div>
  );
}

// Centered empty state - Clay shot 05: stacked icon, heading, sub-line,
// three source cards, "Browse all sources" link.
export function AudiencesEmptyState({ section }: { section: AudiencesSection }) {
  const findHref = section === "companies" ? "/app/find/companies" : "/app/find/people";
  const cards: Array<[string, string, string, string]> = [
    [
      section === "companies" ? "Find companies" : "Find people",
      section === "companies"
        ? "Build a one-time list of companies that match your firmographic filters."
        : "Build a one-time list of people that match your filters.",
      findHref,
      ICONS.list,
    ],
    ["CSV file", "Upload a CSV of people or companies as a one-time import.", "/app/import", ICONS.hub],
    ["BeeBlast table", "Pull rows from an existing BeeBlast table as a one-time import.", "/app/import", ICONS.building],
  ];
  return (
    <div className="mx-auto max-w-3xl pt-16 text-center">
      <svg viewBox="0 0 48 48" className="mx-auto h-12 w-12" aria-hidden="true">
        <rect x="8" y="30" width="32" height="7" rx="3.5" fill="#0a7a44" />
        <rect x="12" y="20.5" width="32" height="7" rx="3.5" fill="#e8a33d" />
        <rect x="8" y="11" width="32" height="7" rx="3.5" fill="#16150f" />
      </svg>
      <h1 className="mt-4 text-xl font-bold">Get started with Audiences</h1>
      <p className="mt-1 text-ink-soft">Find, add, or import data</p>
      <div className="mt-8 grid gap-3 text-left sm:grid-cols-3">
        {cards.map(([title, body, href, icon]) => (
          <Link key={title} href={href} className="rounded-2xl bg-white p-5 ring-1 ring-line transition hover:shadow-md">
            <ColumnIcon d={icon} />
            <div className="mt-3 font-semibold">{title}</div>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">{body}</p>
          </Link>
        ))}
      </div>
      <Link href="/integrations" className="mt-8 inline-block text-sm font-medium hover:underline">
        Browse all sources →
      </Link>
    </div>
  );
}
