"use client";
import Link from "next/link";
import { EmptyLine } from "@/components/ui/EmptyState";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useToasts } from "./Toasts";

export interface FileRow {
  id: string; name: string; sourceType: string; favorite: boolean;
  rows: number; created: string; updated: string; ownerName: string;
}

type CardIconName = "find" | "import" | "segment" | "export";

function CardIcon({ name }: { name: CardIconName }) {
  const paths: Record<CardIconName, React.ReactNode> = {
    find: (<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>),
    import: (<><path d="M12 3v10" /><path d="m7 9 5 5 5-5" /><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /></>),
    segment: (<><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="8" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" /></>),
    export: (<><path d="M12 13V3" /><path d="m7 7 5-5 5 5" /><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /></>),
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7 text-accent dark:text-[#4cc38a]" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

const CARDS: Array<[CardIconName, string, string, string]> = [
  ["find", "Find leads", "Search people, companies, or jobs.", "/app/find/companies"],
  ["import", "Import data", "Add a list from your CRM or a CSV file.", "/app/import"],
  ["segment", "Build a segment", "Group and enrich people or companies.", "/app/companies"],
  ["export", "Export a table", "Download any table as a CSV file.", "/app/exports"],
];

export default function HomeFiles({ firstName, files }: { firstName: string | null; files: FileRow[] }) {
  const router = useRouter();
  const { push } = useToasts();
  const [showLess, setShowLess] = useState(false);
  const [ask, setAsk] = useState("");
  function submitAsk() {
    const q = ask.trim();
    if (!q) return;
    router.push(`/app/find/people?title=${encodeURIComponent(q)}`);
  }
  const [tab, setTab] = useState<"all" | "recent" | "favorites">("all");
  const [query, setQuery] = useState("");
  const [ownerFilter, setOwnerFilter] = useState<"all" | "me">("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [favOnly, setFavOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [localFiles, setLocalFiles] = useState(files);

  const visible = useMemo(() => {
    let out = [...localFiles];
    if (tab === "favorites" || favOnly) out = out.filter((f) => f.favorite);
    if (tab === "recent") out = out.sort((a, b) => +new Date(b.updated) - +new Date(a.updated)).slice(0, 5);
    if (ownerFilter === "me") out = out; // single-user workspace: all files are the owner's
    if (typeFilter !== "all") out = out.filter((f) => f.sourceType === typeFilter);
    if (query) out = out.filter((f) => f.name.toLowerCase().includes(query.toLowerCase()));
    return out;
  }, [localFiles, tab, query, typeFilter, favOnly, ownerFilter]);

  async function toggleFavorite(f: FileRow) {
    const next = !f.favorite;
    setLocalFiles((fs) => fs.map((x) => (x.id === f.id ? { ...x, favorite: next } : x)));
    await fetch(`/api/tables/${f.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ favorite: next }),
    });
  }

  async function deleteTable(f: FileRow) {
    setMenuId(null);
    if (!confirm(`Move “${f.name}” to trash? The table and its rows will be deleted.`)) return;
    const res = await fetch(`/api/tables/${f.id}`, { method: "DELETE" });
    if (res.ok) {
      setLocalFiles((fs) => fs.filter((x) => x.id !== f.id));
      push("Table deleted", `“${f.name}” has been deleted.`);
      router.refresh();
    } else push("Delete failed", "");
  }

  return (
    <div>
      <div className="flex items-start justify-between">
        {/* AUD-178: greet by the user's own first name; when the account
            carries no usable first name, a neutral greeting with no name
            — never the workspace name, never an invented name. */}
        <h1 className="text-2xl font-bold">{firstName ? <>Hey {firstName}, ready to get started?</> : "Ready to get started?"}</h1>
        <button onClick={() => setShowLess((v) => !v)} className="rounded-md border border-line bg-white px-2.5 py-1 text-xs text-ink-soft hover:bg-[#f4f4f2] dark:bg-[#222221] dark:text-[#a3a29b] dark:border-[#2c2c2b] dark:hover:bg-[#2c2c2b]">
          {showLess ? "Show more ▾" : "Show less ▾"}
        </button>
      </div>

      {!showLess && (
        <>
          {/* AI ask bar */}
          <div className="mt-4 flex max-w-xl items-center gap-2 rounded-lg border border-line bg-white p-1.5 dark:bg-[#222221] dark:border-[#2c2c2b]">
            <svg viewBox="0 0 24 24" className="ml-1 h-5 w-5 shrink-0" aria-hidden="true">
              <defs>
                <linearGradient id="askSwirl" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="#0a7a44" /><stop offset="1" stopColor="#0a7a44" />
                </linearGradient>
              </defs>
              <circle cx="12" cy="12" r="9" fill="none" stroke="url(#askSwirl)" strokeWidth="3" />
            </svg>
            <input
              value={ask}
              onChange={(e) => setAsk(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") submitAsk(); }}
              placeholder="Ask me anything about BeeBlast or describe what you'd like to do…"
              className="flex-1 bg-transparent text-sm outline-none dark:placeholder:text-[#a3a29b]"
            />
            <button onClick={submitAsk} title="Search people with this job title" className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-sm text-white dark:bg-[#f2f1ec] dark:text-[#141413]">↑</button>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CARDS.map(([icon, title, body, href]) => (
              <Link key={title} href={href} className="rounded-lg border border-line bg-[#f9f8f6] p-4 transition hover:border-accent dark:bg-[#222221] dark:border-[#2c2c2b] dark:hover:border-[#4cc38a]">
                <CardIcon name={icon} />
                <div className="mt-2 font-bold">{title}</div>
                <p className="mt-1 text-sm text-ink-soft dark:text-[#a3a29b]">{body}</p>
              </Link>
            ))}
          </div>
        </>
      )}

      <div className="mt-10 flex flex-wrap items-center gap-3">
        <h2 className="whitespace-nowrap text-xl font-bold">All Files</h2>
        <div className="ml-auto flex items-center gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search files…"
            className="rounded-md border border-line bg-white px-3 py-1.5 text-sm outline-none placeholder:text-ink-soft dark:bg-[#222221] dark:border-[#2c2c2b] dark:placeholder:text-[#a3a29b]"
          />
          <Link href="/app/find/companies" className="btn-app btn-app-primary">
            + New
          </Link>
        </div>
      </div>
      <div className="relative mt-3">
        <div className="inline-flex gap-1 rounded-full bg-[#f0f0ea] p-0.5 dark:bg-[#222221]">
          {(["all", "recent", "favorites"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${tab === t ? "bg-white text-ink shadow-sm dark:bg-[#2c2c2b] dark:text-[#f2f1ec]" : "text-ink-soft dark:text-[#a3a29b]"}`}>
              {t === "all" ? "All files" : t === "recent" ? "Recent" : "Favorites"}
            </button>
          ))}
        </div>
        <div className="relative mt-2 flex items-center gap-2">
        <select value={ownerFilter} onChange={(e) => setOwnerFilter(e.target.value as "all" | "me")}
          className="rounded-md border border-line bg-white px-2.5 py-1.5 text-sm outline-none dark:bg-[#222221] dark:border-[#2c2c2b]">
          <option value="all">Owner · All</option>
          <option value="me">Owner · Me</option>
        </select>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-md border border-line bg-white px-2.5 py-1.5 text-sm outline-none dark:bg-[#222221] dark:border-[#2c2c2b]">
          <option value="all">Resource type · All</option>
          <option value="companies">Companies</option>
          <option value="people">People</option>
          <option value="demo">Sample</option>
          <option value="import">Import</option>
        </select>
        <button onClick={() => setFiltersOpen((v) => !v)} className="rounded-md border border-line bg-white px-2.5 py-1.5 text-sm dark:bg-[#222221] dark:border-[#2c2c2b]">⧩ Filters</button>
        {filtersOpen && (
          <div className="absolute right-0 top-10 z-40 w-60 rounded-3xl bg-white p-4 shadow-2xl ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={favOnly} onChange={(e) => setFavOnly(e.target.checked)} className="accent-[#0a7a44]" />
              Favorites only
            </label>
            <button onClick={() => { setFavOnly(false); setTypeFilter("all"); setOwnerFilter("all"); setQuery(""); }}
              className="mt-3 text-sm font-medium text-accent dark:text-[#4cc38a]">Clear all filters</button>
          </div>
        )}
        </div>
      </div>

      <div className="mt-3 overflow-hidden border-t border-line bg-white dark:border-[#2c2c2b] dark:bg-[#1d1d1c]">
        {visible.length === 0 ? (
          <EmptyLine>No results</EmptyLine>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-soft dark:border-[#2c2c2b] dark:text-[#a3a29b]">
                <th className="px-5 py-2">Name</th><th className="px-5 py-2">Favorite</th><th className="px-5 py-2">Tags</th>
                <th className="px-5 py-2">Created</th><th className="px-5 py-2">Last opened by me</th>
                <th className="px-5 py-2">Owner</th><th className="px-5 py-2">Access</th><th className="px-5 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((t) => (
                <tr key={t.id} className="border-b border-line/60 hover:bg-cream/60 dark:border-[#2c2c2b] dark:hover:bg-[#232322]">
                  <td className="px-5 py-2">
                    <Link href={`/app/tables/${t.id}`} className="font-medium hover:underline">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="mr-1.5 inline h-4 w-4 align-[-2px] text-ink-soft dark:text-[#a3a29b]" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M9 10v10M15 10v10" /></svg>
                      {t.name}
                    </Link>
                    {t.sourceType === "demo" && <span className="tag-beta ml-2">Sample</span>}
                    <span className="ml-2 text-xs text-ink-soft dark:text-[#a3a29b]">{t.rows} rows</span>
                  </td>
                  <td className="px-5 py-2">
                    <button onClick={() => toggleFavorite(t)} title={t.favorite ? "Remove from favorites" : "Add to favorites"} className="text-base">
                      {t.favorite ? "★" : "☆"}
                    </button>
                  </td>
                  <td className="px-5 py-2 text-ink-soft dark:text-[#a3a29b]">-</td>
                  <td className="px-5 py-2">{t.created}</td>
                  <td className="px-5 py-2">{t.updated}</td>
                  <td className="px-5 py-2">
                    <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white">{t.ownerName.charAt(0)}</span>
                    {t.ownerName}
                  </td>
                  <td className="px-5 py-2">Edit</td>
                  <td className="relative px-5 py-2">
                    <button onClick={() => setMenuId(menuId === t.id ? null : t.id)} className="text-ink-soft dark:text-[#a3a29b]">•••</button>
                    {menuId === t.id && (
                      <div className="absolute right-4 top-9 z-40 w-44 rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]">
                        <Link href={`/app/tables/${t.id}`} className="block rounded-xl px-3 py-2 text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">Open</Link>
                        <button onClick={() => { setMenuId(null); toggleFavorite(t); }} className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">
                          {t.favorite ? "Remove favorite" : "Add favorite"}
                        </button>
                        <button onClick={() => deleteTable(t)} className="block w-full rounded-xl px-3 py-2 text-left text-sm text-[#b3261e] hover:bg-cream dark:text-[#f28b82] dark:hover:bg-[#2c2c2b]">Delete</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
