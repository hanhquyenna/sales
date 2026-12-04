"use client";
import Link from "next/link";
import { EmptyLine } from "@/components/ui/EmptyState";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useToasts } from "./Toasts";
import { tableDisplayName } from "@/lib/table-name";

export interface FileRow {
  id: string; name: string; sourceType: string; favorite: boolean;
  rows: number; created: string; updated: string; ownerName: string;
  // AUD-188/189/192: workbook description, tags, folder membership.
  tags: string[]; description: string | null; folderId: string | null;
}

export interface FolderRow {
  id: string; name: string; created: string; tables: number;
}

type CardIconName = "find" | "import" | "segment" | "meetings";

// AUD-326/327: left icons for the Owner / Resource-type menu items,
// matching Clay's captures (clay2/home/owner-dropdown-open.jpg,
// resource-type-dropdown-open.jpg): a glyph at the left of every item.
type MenuIconName = "all-types" | "companies" | "people" | "sample" | "import";

function MenuIcon({ name }: { name: MenuIconName }) {
  const paths: Record<MenuIconName, React.ReactNode> = {
    "all-types": (<><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="8" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" /></>),
    companies: (<><rect x="4" y="3" width="16" height="18" rx="1" /><path d="M9 21v-4h6v4" /><path d="M8 7h2M14 7h2M8 11h2M14 11h2" /></>),
    people: (<><circle cx="9" cy="8" r="3.2" /><path d="M3.5 20c.5-3.2 2.8-5 5.5-5s5 1.8 5.5 5" /><circle cx="17" cy="9" r="2.4" /><path d="M15.5 14.6c2.6.3 4.5 1.9 5 4.4" /></>),
    sample: (<><path d="M9.5 3h5" /><path d="M10.5 3v5L5.8 17a2 2 0 0 0 1.8 3h8.8a2 2 0 0 0 1.8-3L13.5 8V3" /><path d="M8 14h8" /></>),
    import: (<><path d="M12 3v10" /><path d="m7 9 5 5 5-5" /><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /></>),
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-ink-soft dark:text-[#a3a29b]" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

function CardIcon({ name }: { name: CardIconName }) {
  const paths: Record<CardIconName, React.ReactNode> = {
    find: (<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>),
    import: (<><path d="M12 3v10" /><path d="m7 9 5 5 5-5" /><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /></>),
    segment: (<><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="8" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" /></>),
    meetings: (<><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /><path d="m9 16 2 2 4-4" /></>),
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
  // AUD-292 / SW-16: the cards are the app's doors — Find leads,
  // Meetings and the stores. The old "Export a table" card pointed at
  // the standalone Exports page, which is dead: export lives inside
  // each table. The fourth door is Meetings, one of the three parts.
  ["meetings", "Book meetings", "Book discovery calls and held meetings from your lists.", "/app/orders"],
];

export default function HomeFiles({ firstName, files, folders, showCreditStrip, hubSkipped = false, hubEmpty = false }: { firstName: string | null; files: FileRow[]; folders: FolderRow[]; showCreditStrip?: boolean; hubSkipped?: boolean; hubEmpty?: boolean }) {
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
  // Clone-map row 35 (Recent tab): Clay deep-links the tab via the URL
  // (/home?view=recents&resourceType=Workbooks). Ours kept the tab in local
  // state only, so a shared/refreshed link always landed on All files.
  // applyTab keeps the URL in sync (replaceState — no reload, no history
  // spam) and the mount effect reads it back, so /app?view=recents opens
  // the Recent tab directly. Clay's resourceType=Workbooks has no
  // counterpart in our taxonomy (Companies/People/Sample/Import), so only
  // the view param is synced; other query params are preserved untouched.
  function tabFromView(v: string | null): "all" | "recent" | "favorites" {
    if (v === "recents" || v === "recent") return "recent";
    if (v === "favorites") return "favorites";
    return "all";
  }
  function applyTab(t: "all" | "recent" | "favorites") {
    setTab(t);
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (t === "all") params.delete("view");
    else params.set("view", t === "recent" ? "recents" : "favorites");
    const qs = params.toString();
    window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : ""));
  }
  useEffect(() => {
    const read = () => setTab(tabFromView(new URLSearchParams(window.location.search).get("view")));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [query, setQuery] = useState("");
  const [ownerFilter, setOwnerFilter] = useState<"all" | "me">("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [favOnly, setFavOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterSection, setFilterSection] = useState<"owner" | "type" | "tags" | null>(null);
  // AUD-326/327: Clay-like Owner + Resource-type dropdown menus (clone-map
  // rows 27/28) — searchable menus replacing the native <select>s. They
  // share ownerFilter/typeFilter state with the Filters menu (AUD-192),
  // so the toolbar dropdowns and the Filters sub-pickers stay in sync.
  const [ownerMenuOpen, setOwnerMenuOpen] = useState(false);
  const [typeMenuOpen, setTypeMenuOpen] = useState(false);
  const [ownerSearch, setOwnerSearch] = useState("");
  const [typeSearch, setTypeSearch] = useState("");
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [localFiles, setLocalFiles] = useState(files);
  const [localFolders, setLocalFolders] = useState(folders);
  // AUD-188: folder the list is currently showing (null = All Files root).
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);
  // AUD-191: Clay's All Files headers are sort buttons ("Name ↓" arrow on
  // sort). Null = server order (updated desc); clicking a header sorts.
  type SortKey = "name" | "favorite" | "created" | "updated" | "owner";
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
  }
  // AUD-188/189: menus + dialogs.
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [folderDialogOpen, setFolderDialogOpen] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [renameTarget, setRenameTarget] = useState<{ kind: "table" | "folder"; id: string; name: string } | null>(null);
  const [renameName, setRenameName] = useState("");
  const [detailsTable, setDetailsTable] = useState<FileRow | null>(null);
  const [tagTarget, setTagTarget] = useState<FileRow | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [moveTarget, setMoveTarget] = useState<FileRow | null>(null);
  const [creditTarget, setCreditTarget] = useState<FileRow | null>(null);
  const [creditData, setCreditData] = useState<{ runs: Array<{ type: string; label: string; count: number; creditsPerRun: number; credits: number }>; totalCredits: number; orders: Array<{ id: string; type: string; personName: string; companyName: string; credits: number }> } | null>(null);
  const [folderMenuId, setFolderMenuId] = useState<string | null>(null);
  // AUD-356 (LAND-37): the All Files table scrolls horizontally at narrow
  // widths (overflow-x-auto wrapper below), and a scroll wrapper computes
  // overflow-y:auto — an absolute row menu inside it is clipped at the
  // wrapper's edge (same lesson as AUD-200 in ConnectionsClient). The
  // row menus are therefore fixed-positioned, anchored to the •••
  // button's viewport rect at open time, flipping up near the bottom.
  // (Menu delta from loop branch fix-x-aud355-20261202 @ 56025cd; the
  // branch's scroll hunk is NOT taken — this train already carries its
  // own max-lg scroll wrapper.)
  type MenuAnchor = { top: number; left: number };
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchor | null>(null);
  const [folderMenuAnchor, setFolderMenuAnchor] = useState<MenuAnchor | null>(null);
  function anchorFor(button: HTMLElement, menuHeight: number, menuWidth: number): MenuAnchor {
    const r = button.getBoundingClientRect();
    const below = r.bottom + 4;
    const top = below + menuHeight > window.innerHeight - 8
      ? Math.max(8, r.top - menuHeight - 4)
      : below;
    const left = Math.max(8, Math.min(r.right - menuWidth, window.innerWidth - menuWidth - 8));
    return { top, left };
  }
  function openRowMenu(id: string, e: React.MouseEvent<HTMLButtonElement>) {
    if (menuId === id) { setMenuId(null); setMenuAnchor(null); return; }
    setMoveTarget(null);
    setMenuAnchor(anchorFor(e.currentTarget, 320, 192));
    setMenuId(id);
  }
  function openFolderMenu(id: string, e: React.MouseEvent<HTMLButtonElement>) {
    if (folderMenuId === id) { setFolderMenuId(null); setFolderMenuAnchor(null); return; }
    setFolderMenuAnchor(anchorFor(e.currentTarget, 100, 176));
    setFolderMenuId(id);
  }
  // A fixed menu detaches from its button on scroll/resize — close it.
  useEffect(() => {
    if (!menuId && !folderMenuId) return;
    const close = () => { setMenuId(null); setMenuAnchor(null); setFolderMenuId(null); setFolderMenuAnchor(null); };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => { window.removeEventListener("scroll", close, true); window.removeEventListener("resize", close); };
  }, [menuId, folderMenuId]);

  const allTags = useMemo(() => {
    const s = new Set<string>();
    for (const f of localFiles) for (const t of f.tags) s.add(t);
    return [...s].sort((a, b) => a.localeCompare(b));
  }, [localFiles]);

  const visible = useMemo(() => {
    let out = [...localFiles];
    if (currentFolder) out = out.filter((f) => f.folderId === currentFolder);
    else out = out.filter((f) => !f.folderId);
    if (tab === "favorites" || favOnly) out = out.filter((f) => f.favorite);
    if (tab === "recent") out = out.sort((a, b) => +new Date(b.updated) - +new Date(a.updated)).slice(0, 5);
    if (ownerFilter === "me") out = out; // single-user workspace: all files are the owner's
    if (typeFilter !== "all") out = out.filter((f) => f.sourceType === typeFilter);
    if (tagFilter) out = out.filter((f) => f.tags.includes(tagFilter));
    if (query) out = out.filter((f) => f.name.toLowerCase().includes(query.toLowerCase()));
    if (sortKey) {
      const dir = sortDir === "asc" ? 1 : -1;
      const by: Record<SortKey, (f: FileRow) => string | number> = {
        name: (f) => f.name.toLowerCase(),
        favorite: (f) => (f.favorite ? 0 : 1),
        created: (f) => +new Date(f.created),
        updated: (f) => +new Date(f.updated),
        owner: (f) => f.ownerName.toLowerCase(),
      };
      const get = by[sortKey];
      out = [...out].sort((a, b) => {
        const va = get(a); const vb = get(b);
        return (typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb))) * dir;
      });
    }
    return out;
  }, [localFiles, currentFolder, tab, query, typeFilter, tagFilter, favOnly, ownerFilter, sortKey, sortDir]);

  // Folders show as rows at the All Files root, like Clay's file list.
  const visibleFolders = useMemo(() => {
    if (currentFolder || tab !== "all" || typeFilter !== "all" || tagFilter || query || favOnly) return [];
    return localFolders;
  }, [localFolders, currentFolder, tab, typeFilter, tagFilter, query, favOnly]);

  async function patchTable(id: string, body: Record<string, unknown>) {
    const res = await fetch(`/api/tables/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.ok;
  }

  async function toggleFavorite(f: FileRow) {
    const next = !f.favorite;
    setLocalFiles((fs) => fs.map((x) => (x.id === f.id ? { ...x, favorite: next } : x)));
    await fetch(`/api/tables/${f.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ favorite: next }),
    });
  }

  // SP-23: the Home row-menu Delete used the native confirm(), which
  // embedded/automated browsing contexts silently dismiss — the menu
  // closed and nothing happened (the SP-01 dead-control class, caught
  // on the live site). It now opens the SAME in-app strong-confirm
  // flow as Table settings → Delete table: type the table name, the
  // Delete button stays disabled until it matches, toast + list update
  // on success, plain error (dialog stays open) on failure.
  const [deleteTarget, setDeleteTarget] = useState<FileRow | null>(null);
  const [deleteName, setDeleteName] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const deleteBusyRef = useRef(false);

  function requestDeleteTable(f: FileRow) {
    setMenuId(null);
    setDeleteName("");
    setDeleteTarget(f);
  }

  async function confirmDeleteTable() {
    const f = deleteTarget;
    if (!f || deleteBusyRef.current) return;
    if (deleteName.trim().toLowerCase() !== f.name.toLowerCase()) return;
    deleteBusyRef.current = true;
    setDeleteBusy(true);
    try {
      const res = await fetch(`/api/tables/${f.id}`, { method: "DELETE" });
      if (res.ok) {
        setLocalFiles((fs) => fs.filter((x) => x.id !== f.id));
        setDeleteTarget(null);
        push("Table deleted", `“${f.name}” has been deleted.`);
        router.refresh();
      } else {
        const j = await res.json().catch(() => ({}));
        push("Delete failed", j.error || "The table could not be deleted.");
      }
    } catch {
      push("Delete failed", "The table could not be deleted.");
    } finally {
      deleteBusyRef.current = false;
      setDeleteBusy(false);
    }
  }

  // Folder delete had the same native-confirm() deadness — a plain
  // in-app confirm (folders are recoverable in effect: their tables
  // move back to All Files, so no type-the-name gate).
  const [folderDeleteTarget, setFolderDeleteTarget] = useState<FolderRow | null>(null);
  const [folderDeleteBusy, setFolderDeleteBusy] = useState(false);
  const folderDeleteBusyRef = useRef(false);

  function requestDeleteFolder(folder: FolderRow) {
    setFolderMenuId(null);
    setFolderDeleteTarget(folder);
  }

  async function confirmDeleteFolder() {
    const folder = folderDeleteTarget;
    if (!folder || folderDeleteBusyRef.current) return;
    folderDeleteBusyRef.current = true;
    setFolderDeleteBusy(true);
    try {
      const res = await fetch(`/api/folders/${folder.id}`, { method: "DELETE" });
      if (res.ok) {
        setLocalFolders((fs) => fs.filter((x) => x.id !== folder.id));
        setLocalFiles((fs) => fs.map((x) => (x.folderId === folder.id ? { ...x, folderId: null } : x)));
        if (currentFolder === folder.id) setCurrentFolder(null);
        setFolderDeleteTarget(null);
        push("Folder deleted", `“${folder.name}” was deleted; its tables are in All Files.`);
      } else push("Delete failed", "");
    } catch {
      push("Delete failed", "");
    } finally {
      folderDeleteBusyRef.current = false;
      setFolderDeleteBusy(false);
    }
  }

  // AUD-322: the Import data card opens Clay's in-place dropdown instead
  // of navigating away. Every item lands on a flow that exists today:
  // CSV into a new table or the saved store, and the CRM door
  // (AUD-325). AUD-323 (owner decision 2 Dec): Clay's "Add to
  // Audiences" is our stores — "Add to People" / "Add to Companies";
  // no Audiences item is shipped.
  const [importMenuOpen, setImportMenuOpen] = useState(false);
  useEffect(() => {
    if (!importMenuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setImportMenuOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [importMenuOpen]);

  // AUD-188: "+ New → Workbook" creates a blank workbook and opens it.
  async function createWorkbook() {
    setNewMenuOpen(false);
    const res = await fetch("/api/tables", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Untitled workbook", sourceType: "companies", ...(currentFolder ? { folderId: currentFolder } : {}) }),
    });
    if (!res.ok) { push("Could not create workbook", ""); return; }
    const { table } = await res.json();
    router.push(`/app/tables/${table.id}`);
  }

  async function createFolder() {
    const name = folderName.trim();
    if (!name) return;
    const res = await fetch("/api/folders", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) { push("Could not create folder", ""); return; }
    const { folder } = await res.json();
    setLocalFolders((fs) => [{ id: folder.id, name: folder.name, created: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }), tables: 0 }, ...fs]);
    setFolderDialogOpen(false);
    setFolderName("");
    push("Folder created", `“${name}” is ready — move tables into it from the ••• menu.`);
  }

  async function saveRename() {
    if (!renameTarget) return;
    const name = renameName.trim();
    if (!name) return;
    if (renameTarget.kind === "table") {
      if (await patchTable(renameTarget.id, { name })) {
        setLocalFiles((fs) => fs.map((x) => (x.id === renameTarget.id ? { ...x, name } : x)));
      }
    } else {
      const res = await fetch(`/api/folders/${renameTarget.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (res.ok) setLocalFolders((fs) => fs.map((x) => (x.id === renameTarget.id ? { ...x, name } : x)));
    }
    setRenameTarget(null);
  }

  async function duplicateTable(f: FileRow) {
    setMenuId(null);
    const res = await fetch(`/api/tables/${f.id}/duplicate`, { method: "POST" });
    if (!res.ok) { push("Could not duplicate", ""); return; }
    const { table } = await res.json();
    setLocalFiles((fs) => [{
      id: table.id, name: table.name, sourceType: table.sourceType, favorite: false,
      rows: f.rows, created: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
      updated: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
      ownerName: f.ownerName, tags: [...f.tags], description: f.description, folderId: f.folderId,
    }, ...fs]);
    push("Workbook duplicated", `“Copy of ${f.name}” was created.`);
  }

  async function moveTable(f: FileRow, folderId: string | null) {
    if (await patchTable(f.id, { folderId })) {
      setLocalFiles((fs) => fs.map((x) => (x.id === f.id ? { ...x, folderId } : x)));
      setLocalFolders((ls) => ls.map((x) => ({
        ...x,
        tables: x.tables + (folderId === x.id ? 1 : 0) - (f.folderId === x.id ? 1 : 0),
      })));
      push("Moved", folderId ? `“${f.name}” moved to “${localFolders.find((x) => x.id === folderId)?.name ?? "folder"}”.` : `“${f.name}” moved to All Files.`);
    }
    setMoveTarget(null);
    setMenuId(null);
  }

  async function setTags(f: FileRow, tags: string[]) {
    if (await patchTable(f.id, { tags })) {
      setLocalFiles((fs) => fs.map((x) => (x.id === f.id ? { ...x, tags } : x)));
      setDetailsTable((d) => (d && d.id === f.id ? { ...d, tags } : d));
      setTagTarget((d) => (d && d.id === f.id ? { ...d, tags } : d));
    }
  }

  async function openCreditUsage(f: FileRow) {
    setMenuId(null);
    setCreditTarget(f);
    setCreditData(null);
    const res = await fetch(`/api/tables/${f.id}/credit-usage`);
    if (res.ok) setCreditData(await res.json());
  }

  function clearAllFilters() {
    setFavOnly(false); setTypeFilter("all"); setOwnerFilter("all"); setQuery("");
    setTagFilter(null); setCurrentFolder(null); applyTab("all");
  }

  const currentFolderName = currentFolder ? localFolders.find((f) => f.id === currentFolder)?.name : null;

  // AUD-326/327: menu data. The "(you)" owner is the workspace's own
  // user: HomeFiles receives only firstName as a prop, but every file
  // row carries the full user.name as ownerName (app/app/page.tsx) and
  // this is a single-user workspace, so the first row's ownerName is
  // the current user's full name. Fall back to firstName when the
  // workspace has no files yet, and to "Me" when no name is known.
  const myFullName = localFiles.find((f) => f.ownerName.trim())?.ownerName ?? firstName;
  const ownerLabel = myFullName ? `${myFullName} (you)` : "Me";
  const ownerOptions: Array<{ value: "all" | "me"; label: string }> = [
    { value: "all", label: "All owners" },
    { value: "me", label: ownerLabel },
  ];
  const filteredOwners = ownerOptions.filter((o) => o.label.toLowerCase().includes(ownerSearch.trim().toLowerCase()));
  // AUD-327: our taxonomy (Clay's is Folders / Tables / Workbooks —
  // no Folders/Workbooks model here). Icons match Clay's left-icon
  // menu items (capture: folder/table/workbook glyphs at left).
  const typeOptions: Array<{ value: string; label: string; icon: MenuIconName }> = [
    { value: "all", label: "All resource types", icon: "all-types" },
    { value: "companies", label: "Companies", icon: "companies" },
    { value: "people", label: "People", icon: "people" },
    { value: "demo", label: "Sample", icon: "sample" },
    { value: "import", label: "Import", icon: "import" },
  ];
  const filteredTypes = typeOptions.filter((o) => o.label.toLowerCase().includes(typeSearch.trim().toLowerCase()));
  const typeLabel = typeOptions.find((o) => o.value === typeFilter)?.label ?? "All";
  // Only one toolbar menu open at a time: opening one closes the other
  // and the Filters panel.
  function closeToolbarMenus() {
    setOwnerMenuOpen(false); setTypeMenuOpen(false);
    setFiltersOpen(false); setFilterSection(null);
    setOwnerSearch(""); setTypeSearch("");
  }
  function toggleOwnerMenu() {
    const next = !ownerMenuOpen;
    closeToolbarMenus();
    if (next) setOwnerMenuOpen(true);
  }
  function toggleTypeMenu() {
    const next = !typeMenuOpen;
    closeToolbarMenus();
    if (next) setTypeMenuOpen(true);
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

      {/* BF-04: a fresh workspace sees what its 150 free credits buy —
          the same translation as onboarding, on the first screen. */}
      {showCreditStrip && (
        <p className="mt-3 max-w-xl rounded-lg border border-line bg-[#f9f8f6] px-3 py-2.5 text-sm text-ink dark:bg-[#222221] dark:border-[#2c2c2b] dark:text-[#f2f1ec]">
          Your <span className="font-semibold">150 free credits</span> buy 150 work emails, or 1,500 verifications, or 30 enriched people — mix and match. Anything not found costs nothing.
        </p>
      )}

      {/* BF-10: the return-visit resume point — the most recently opened
          table, surfaced on the Home landing instead of hiding in the
          Recent tab. files arrive ordered by updatedAt desc. */}
      {localFiles.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-white p-4 dark:bg-[#222221] dark:border-[#2c2c2b]">
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold uppercase tracking-wide text-ink-soft dark:text-[#a3a29b]">Continue where you left off</div>
            <div className="mt-1 truncate font-bold">{tableDisplayName(localFiles[0].name)}</div>
            <div className="text-sm text-ink-soft dark:text-[#a3a29b]">Last opened {localFiles[0].updated} · {localFiles[0].rows} {localFiles[0].rows === 1 ? "row" : "rows"}</div>
          </div>
          <Link href={`/app/tables/${localFiles[0].id}`} className="btn-app btn-app-primary shrink-0">Open table</Link>
        </div>
      )}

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
              placeholder="Ask BeeBlast anything…"
              className="flex-1 bg-transparent text-sm outline-none dark:placeholder:text-[#a3a29b]"
            />
            <button onClick={submitAsk} title="Search people with this job title" className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-sm text-white dark:bg-[#f2f1ec] dark:text-[#141413]">↑</button>
          </div>
          {/* Hub-first first run (hub-input Slice 2, brief §2 H1 step
              2): after Skip, Home states the consequence in one line —
              bookings will ask a few questions until the Hub is set
              up — with the way back. Shown only while the Hub is
              still empty; it disappears the moment a draft runs. */}
          {hubSkipped && hubEmpty && (
            <Link href="/app/knowledge-hub" className="mt-4 flex max-w-xl items-center justify-between gap-3 rounded-lg border border-[#bcd8c3] bg-[#f2f8f1] px-4 py-3 text-sm dark:border-[#2c4a34] dark:bg-[#16241a]">
              <span>Your Knowledge Hub is empty — bookings will ask a few questions until it&apos;s set up</span>
              <span className="shrink-0 font-medium text-[#0a7a44] underline">Set up</span>
            </Link>
          )}
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CARDS.map(([icon, title, body, href]) => {
              if (icon !== "import") {
                return (
                  <Link key={title} href={href} className="rounded-lg border border-line bg-[#f9f8f6] p-4 transition hover:border-accent dark:bg-[#222221] dark:border-[#2c2c2b] dark:hover:border-[#4cc38a]">
                    <CardIcon name={icon} />
                    <div className="mt-2 font-bold">{title}</div>
                    <p className="mt-1 text-sm text-ink-soft dark:text-[#a3a29b]">{body}</p>
                  </Link>
                );
              }
              // AUD-322: the Import data card is a menu, like Clay's —
              // it opens in place and never navigates on its own.
              const menuItem = "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]";
              const menuIcon = "h-[18px] w-[18px] shrink-0 text-ink-soft dark:text-[#a3a29b]";
              return (
                <div key={title} className="relative">
                  <button
                    onClick={() => setImportMenuOpen((v) => !v)}
                    aria-haspopup="menu"
                    aria-expanded={importMenuOpen}
                    className="w-full rounded-lg border border-line bg-[#f9f8f6] p-4 text-left transition hover:border-accent dark:bg-[#222221] dark:border-[#2c2c2b] dark:hover:border-[#4cc38a]"
                  >
                    <CardIcon name={icon} />
                    <div className="mt-2 font-bold">{title}</div>
                    <p className="mt-1 text-sm text-ink-soft dark:text-[#a3a29b]">{body}</p>
                  </button>
                  {importMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-30" onClick={() => setImportMenuOpen(false)} aria-hidden="true" />
                      <div role="menu" className="absolute left-0 top-full z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]">
                        <div className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-ink-soft dark:text-[#a3a29b]">Add to table</div>
                        <Link href="/app/import" onClick={() => setImportMenuOpen(false)} className={menuItem}>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={menuIcon} aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /><path d="M9 13h6M9 17h6" /></svg>
                          Import CSV
                        </Link>
                        <Link href="/app/import?section=crm" onClick={() => setImportMenuOpen(false)} className={menuItem}>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={menuIcon} aria-hidden="true"><ellipse cx="12" cy="5.5" rx="7" ry="2.8" /><path d="M5 5.5v6c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8v-6" /><path d="M5 11.5v6c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8v-6" /></svg>
                          Import from CRM
                        </Link>
                        <div className="my-1.5 border-t border-line dark:border-[#2c2c2b]" />
                        <div className="px-3 pb-1 pt-1 text-xs font-semibold uppercase tracking-wide text-ink-soft dark:text-[#a3a29b]">Add to store</div>
                        <Link href="/app/import?destination=people" onClick={() => setImportMenuOpen(false)} className={menuItem}>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={menuIcon} aria-hidden="true"><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" /><circle cx="17" cy="9" r="2.4" /><path d="M16.5 14.7c2.2.3 3.6 1.7 4 4.3" /></svg>
                          Add to People
                        </Link>
                        <Link href="/app/import?destination=companies" onClick={() => setImportMenuOpen(false)} className={menuItem}>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={menuIcon} aria-hidden="true"><path d="M4 21V6a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v15" /><path d="M14 10h5a1 1 0 0 1 1 1v10" /><path d="M2.5 21h19" /><path d="M7.5 9h3M7.5 13h3M7.5 17h3" /></svg>
                          Add to Companies
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      <div className="mt-10 flex flex-wrap items-center gap-3">
        <h2 className="whitespace-nowrap text-xl font-bold">
          {currentFolder ? (
            <>
              <button onClick={() => setCurrentFolder(null)} className="hover:underline">All Files</button>
              <span className="text-ink-soft dark:text-[#a3a29b]"> / </span>
              {currentFolderName ?? "Folder"}
            </>
          ) : "All Files"}
        </h2>
        <div className="relative ml-auto flex items-center gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search files…"
            className="rounded-md border border-line bg-white px-3 py-1.5 text-sm outline-none placeholder:text-ink-soft dark:bg-[#222221] dark:border-[#2c2c2b] dark:placeholder:text-[#a3a29b]"
          />
          {/* AUD-188: "+ New" opens Clay's menu — Workbook or Folder — it
              is not a link to Find. */}
          <button onClick={() => setNewMenuOpen((v) => !v)} className="btn-app btn-app-primary">
            + New
          </button>
          {newMenuOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setNewMenuOpen(false)} aria-hidden="true" />
              <div className="absolute right-0 top-10 z-40 w-44 rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]">
              <button onClick={createWorkbook} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M9 10v10M15 10v10" /></svg>
                Workbook
              </button>
              <button onClick={() => { setNewMenuOpen(false); setFolderDialogOpen(true); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" /></svg>
                Folder
              </button>
              </div>
            </>
          )}
        </div>
      </div>
      <div className="relative mt-3">
        <div className="inline-flex gap-1 rounded-full bg-[#f0f0ea] p-0.5 dark:bg-[#222221]">
          {(["all", "recent", "favorites"] as const).map((t) => (
            <button key={t} onClick={() => applyTab(t)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${tab === t ? "bg-white text-ink shadow-sm dark:bg-[#2c2c2b] dark:text-[#f2f1ec]" : "text-ink-soft dark:text-[#a3a29b]"}`}>
              {t === "all" ? "All files" : t === "recent" ? "Recent" : "Favorites"}
            </button>
          ))}
        </div>
        <div className="relative mt-2 flex flex-wrap items-center gap-2"
          onKeyDown={(e) => { if (e.key === "Escape") closeToolbarMenus(); }}>
        {/* AUD-326: Owner dropdown — Clay's searchable menu (clone-map
            row 27). Trigger keeps the old select's wording; the menu
            lists "All owners" + the current user, with a check on the
            active item. Picks write the shared ownerFilter state.
            Items + search use text-base: in the app's .q-app scale
            that is 14px (text-sm is 13px) — Clay's menu text measures
            ~14px in the captures. */}
        <div className="relative">
          <button onClick={toggleOwnerMenu} aria-haspopup="menu" aria-expanded={ownerMenuOpen}
            className="rounded-md border border-line bg-white px-2.5 py-1.5 text-sm outline-none dark:bg-[#222221] dark:border-[#2c2c2b]">
            Owner · {ownerFilter === "me" ? "Me" : "All"} ▾
          </button>
          {ownerMenuOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => { setOwnerMenuOpen(false); setOwnerSearch(""); }} aria-hidden="true" />
              <div role="menu" className="absolute left-0 top-10 z-40 w-60 rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]">
                {/* Clay's search field: magnifier at left, placeholder
                    "Search" (capture, not "Search Owners"). */}
                <div className="relative">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft dark:text-[#a3a29b]" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                  <input
                    autoFocus
                    value={ownerSearch}
                    onChange={(e) => setOwnerSearch(e.target.value)}
                    placeholder="Search"
                    className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-base outline-none placeholder:text-ink-soft focus:border-accent dark:bg-[#1d1d1c] dark:border-[#2c2c2b] dark:placeholder:text-[#a3a29b]"
                  />
                </div>
                <div className="mt-1">
                  {filteredOwners.map((o) => (
                    <button key={o.value} role="menuitem" onClick={() => { setOwnerFilter(o.value); setOwnerMenuOpen(false); setOwnerSearch(""); }}
                      className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-base hover:bg-cream dark:hover:bg-[#2c2c2b] ${ownerFilter === o.value ? "bg-[#f5f9fa] dark:bg-[#2c2c2b]" : ""}`}>
                      {/* Clay: "All owners" has a people glyph; the user
                          row has a teal avatar with the initial. */}
                      {o.value === "me" && myFullName ? (
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0199a6] text-[11px] font-bold text-white">{myFullName.charAt(0)}</span>
                      ) : (
                        <MenuIcon name="people" />
                      )}
                      <span className="flex-1">{o.label}</span>
                      {ownerFilter === o.value && <span aria-hidden="true">✓</span>}
                    </button>
                  ))}
                  {filteredOwners.length === 0 && (
                    <p className="px-3 py-2 text-sm text-ink-soft dark:text-[#a3a29b]">No owners match &ldquo;{ownerSearch.trim()}&rdquo;.</p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
        {/* AUD-327: Resource type dropdown — Clay's searchable menu
            (clone-map row 28) with our own taxonomy (Companies / People /
            Sample / Import — no Folders/Workbooks model). Picks write the
            shared typeFilter state. */}
        <div className="relative">
          <button onClick={toggleTypeMenu} aria-haspopup="menu" aria-expanded={typeMenuOpen}
            className="rounded-md border border-line bg-white px-2.5 py-1.5 text-sm outline-none dark:bg-[#222221] dark:border-[#2c2c2b]">
            {typeFilter === "all" ? "Resource type · All" : typeLabel} ▾
          </button>
          {typeMenuOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => { setTypeMenuOpen(false); setTypeSearch(""); }} aria-hidden="true" />
              <div role="menu" className="absolute left-0 top-10 z-40 w-60 rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]">
                {/* Clay's search field: magnifier at left, placeholder
                    "Search" (capture, not "Search Resource Types"). */}
                <div className="relative">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft dark:text-[#a3a29b]" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                  <input
                    autoFocus
                    value={typeSearch}
                    onChange={(e) => setTypeSearch(e.target.value)}
                    placeholder="Search"
                    className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-base outline-none placeholder:text-ink-soft focus:border-accent dark:bg-[#1d1d1c] dark:border-[#2c2c2b] dark:placeholder:text-[#a3a29b]"
                  />
                </div>
                <div className="mt-1">
                  {filteredTypes.map((o) => (
                    <button key={o.value} role="menuitem" onClick={() => { setTypeFilter(o.value); setTypeMenuOpen(false); setTypeSearch(""); }}
                      className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-base hover:bg-cream dark:hover:bg-[#2c2c2b] ${typeFilter === o.value ? "bg-[#f5f9fa] dark:bg-[#2c2c2b]" : ""}`}>
                      <MenuIcon name={o.icon} />
                      <span className="flex-1">{o.label}</span>
                      {typeFilter === o.value && <span aria-hidden="true">✓</span>}
                    </button>
                  ))}
                  {filteredTypes.length === 0 && (
                    <p className="px-3 py-2 text-sm text-ink-soft dark:text-[#a3a29b]">No resource types match &ldquo;{typeSearch.trim()}&rdquo;.</p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
        {/* AUD-192: Filters is Clay's ADD-FILTER menu (Owner, Resource type,
            Tags) — the panel below picks one filter at a time. */}
        <button onClick={() => { setOwnerMenuOpen(false); setTypeMenuOpen(false); setOwnerSearch(""); setTypeSearch(""); setFiltersOpen((v) => !v); setFilterSection(null); }} className="rounded-md border border-line bg-white px-2.5 py-1.5 text-sm dark:bg-[#222221] dark:border-[#2c2c2b]">⧩ Filters</button>
        {tagFilter && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]">
            Tag: {tagFilter}
            <button onClick={() => setTagFilter(null)} className="text-ink-soft hover:text-ink dark:text-[#a3a29b] dark:hover:text-[#f2f1ec]" title="Clear Tag">×</button>
          </span>
        )}
        {filtersOpen && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => { setFiltersOpen(false); setFilterSection(null); }} aria-hidden="true" />
            <div className="absolute left-0 top-10 z-40 w-60 rounded-3xl bg-white p-1.5 shadow-2xl ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]">
            {!filterSection && (
              <>
                <button onClick={() => setFilterSection("owner")} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">
                  <span className="text-ink-soft dark:text-[#a3a29b]">◯</span> Owner {ownerFilter === "me" ? "· Me ✓" : ""}
                </button>
                <button onClick={() => setFilterSection("type")} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">
                  <span className="text-ink-soft dark:text-[#a3a29b]">▦</span> Resource type {typeFilter !== "all" ? `· ${typeFilter} ✓` : ""}
                </button>
                <button onClick={() => setFilterSection("tags")} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4 text-ink-soft dark:text-[#a3a29b]" aria-hidden="true"><path d="M3 3h7l11 11-7 7L3 10V3z" /><circle cx="8" cy="8" r="1.5" /></svg> Tags {tagFilter ? `· ${tagFilter} ✓` : ""}
                </button>
                {(favOnly || typeFilter !== "all" || ownerFilter !== "all" || tagFilter || query) && (
                  <button onClick={() => { clearAllFilters(); setFiltersOpen(false); }}
                    className="mt-1 w-full rounded-xl px-3 py-2 text-left text-sm font-medium text-accent dark:text-[#4cc38a] hover:bg-cream dark:hover:bg-[#2c2c2b]">Clear all filters</button>
                )}
              </>
            )}
            {filterSection === "owner" && (
              <div className="p-1.5">
                <button onClick={() => setFilterSection(null)} className="mb-1 px-2 text-xs text-ink-soft dark:text-[#a3a29b]">← Filters</button>
                {(["all", "me"] as const).map((o) => (
                  <button key={o} onClick={() => { setOwnerFilter(o); setFiltersOpen(false); }}
                    className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">
                    {o === "all" ? "All owners" : "Me"} {ownerFilter === o ? "✓" : ""}
                  </button>
                ))}
              </div>
            )}
            {filterSection === "type" && (
              <div className="p-1.5">
                <button onClick={() => setFilterSection(null)} className="mb-1 px-2 text-xs text-ink-soft dark:text-[#a3a29b]">← Filters</button>
                {(["all", "companies", "people", "demo", "import"] as const).map((o) => (
                  <button key={o} onClick={() => { setTypeFilter(o); setFiltersOpen(false); }}
                    className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">
                    {o === "all" ? "All types" : o === "demo" ? "Sample" : o.charAt(0).toUpperCase() + o.slice(1)} {typeFilter === o ? "✓" : ""}
                  </button>
                ))}
              </div>
            )}
            {filterSection === "tags" && (
              <div className="p-1.5">
                <button onClick={() => setFilterSection(null)} className="mb-1 px-2 text-xs text-ink-soft dark:text-[#a3a29b]">← Filters</button>
                {allTags.length === 0 && <p className="px-3 py-2 text-sm text-ink-soft dark:text-[#a3a29b]">No tags yet — add one from a workbook&apos;s ••• menu.</p>}
                {allTags.map((t) => (
                  <button key={t} onClick={() => { setTagFilter(t === tagFilter ? null : t); setFiltersOpen(false); }}
                    className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">
                    {t} {tagFilter === t ? "✓" : ""}
                  </button>
                ))}
                {tagFilter && (
                  <button onClick={() => { setTagFilter(null); setFiltersOpen(false); }}
                    className="mt-1 w-full rounded-xl px-3 py-2 text-left text-sm font-medium text-accent dark:text-[#4cc38a] hover:bg-cream dark:hover:bg-[#2c2c2b]">Clear Tag</button>
                )}
              </div>
            )}
            </div>
          </>
        )}
        </div>
      </div>

      <div className="mt-3 border-t border-line bg-white dark:border-[#2c2c2b] dark:bg-[#1d1d1c]">
        {visible.length === 0 && visibleFolders.length === 0 ? (
          // AUD-190: Clay's Favorites empty state — copy + "View all files"
          // button — instead of the generic "No results" line.
          tab === "favorites" || favOnly ? (
            <div className="py-16 text-center">
              <p className="text-sm text-ink-soft dark:text-[#a3a29b]">You haven&apos;t favorited anything in this workspace yet!</p>
              <button
                onClick={clearAllFilters}
                className="mt-4 rounded-full border border-line bg-white px-4 py-1.5 text-sm font-medium hover:bg-[#f4f4f2] dark:bg-[#222221] dark:border-[#2c2c2b] dark:hover:bg-[#2c2c2b]"
              >
                View all files
              </button>
            </div>
          ) : (
            <EmptyLine>No results</EmptyLine>
          )
        ) : (
          // AUD-355: the 8-column table is ~712px wide; below the lg
          // breakpoint its container is narrower, so it was clipped by the
          // root overflow-x:clip with no scroll ancestor, leaving Owner /
          // Access / ••• unreachable. Below lg the table region scrolls
          // horizontally on its own (the page never scrolls sideways); at
          // lg and up the wrapper is inert. The row menus are fixed
          // (AUD-356) so the scroll region can never clip them.
          <div className="max-lg:overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-soft dark:border-[#2c2c2b] dark:text-[#a3a29b]">
                {/* AUD-191: headers are sort buttons, like Clay's ("Name ↓"). */}
                {([
                  ["Name", "name"], ["Favorite", "favorite"], ["Tags", null],
                  ["Created", "created"], ["Last opened by me", "updated"],
                  ["Owner", "owner"], ["Access", null],
                ] as Array<[string, SortKey | null]>).map(([label, key]) => (
                  <th key={label} className="px-5 py-2 font-normal">
                    {key ? (
                      <button
                        onClick={() => toggleSort(key)}
                        className="inline-flex items-center gap-1 hover:text-ink dark:hover:text-[#f2f1ec]"
                        aria-sort={sortKey === key ? (sortDir === "asc" ? "ascending" : "descending") : "none"}
                      >
                        {label}
                        {sortKey === key && <span aria-hidden="true">{sortDir === "asc" ? "↑" : "↓"}</span>}
                      </button>
                    ) : label}
                  </th>
                ))}
                <th className="px-5 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {visibleFolders.map((fo) => (
                <tr key={`folder-${fo.id}`} className="border-b border-line/60 hover:bg-cream/60 dark:border-[#2c2c2b] dark:hover:bg-[#232322]">
                  <td className="px-5 py-2">
                    <button onClick={() => setCurrentFolder(fo.id)} className="font-medium hover:underline">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="mr-1.5 inline h-4 w-4 align-[-2px] text-ink-soft dark:text-[#a3a29b]" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" /></svg>
                      {fo.name}
                    </button>
                    <span className="ml-2 text-xs text-ink-soft dark:text-[#a3a29b]">{fo.tables} {fo.tables === 1 ? "table" : "tables"}</span>
                  </td>
                  <td className="px-5 py-2 text-ink-soft dark:text-[#a3a29b]">-</td>
                  <td className="px-5 py-2 text-ink-soft dark:text-[#a3a29b]">-</td>
                  <td className="px-5 py-2">{fo.created}</td>
                  <td className="px-5 py-2 text-ink-soft dark:text-[#a3a29b]">-</td>
                  <td className="px-5 py-2 text-ink-soft dark:text-[#a3a29b]">-</td>
                  <td className="px-5 py-2 text-ink-soft dark:text-[#a3a29b]">-</td>
                  <td className="relative px-5 py-2">
                    <button onClick={(e) => openFolderMenu(fo.id, e)} className="text-ink-soft dark:text-[#a3a29b]">•••</button>
                    {folderMenuId === fo.id && (
                      <>
                        <div className="fixed inset-0 z-30" onClick={() => { setFolderMenuId(null); setFolderMenuAnchor(null); }} aria-hidden="true" />
                        <div className="fixed z-40 max-h-[calc(100vh-16px)] w-44 overflow-y-auto rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]" style={folderMenuAnchor ? { top: folderMenuAnchor.top, left: folderMenuAnchor.left } : undefined}>
                          <button onClick={() => { setFolderMenuId(null); setRenameName(fo.name); setRenameTarget({ kind: "folder", id: fo.id, name: fo.name }); }} className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">Rename</button>
                          <button onClick={() => requestDeleteFolder(fo)} className="block w-full rounded-xl px-3 py-2 text-left text-sm text-[#b3261e] hover:bg-cream dark:text-[#f28b82] dark:hover:bg-[#2c2c2b]">Delete</button>
                        </div>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {visible.map((t) => (
                <tr key={t.id} className="border-b border-line/60 hover:bg-cream/60 dark:border-[#2c2c2b] dark:hover:bg-[#232322]">
                  <td className="px-5 py-2">
                    <Link href={`/app/tables/${t.id}`} className="font-medium hover:underline">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="mr-1.5 inline h-4 w-4 align-[-2px] text-ink-soft dark:text-[#a3a29b]" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M9 10v10M15 10v10" /></svg>
                      {tableDisplayName(t.name)}
                    </Link>
                    {t.sourceType === "demo" && <span className="tag-beta ml-2">Sample</span>}
                    <span className="ml-2 text-xs text-ink-soft dark:text-[#a3a29b]">{t.rows} rows</span>
                  </td>
                  <td className="px-5 py-2">
                    <button onClick={() => toggleFavorite(t)} title={t.favorite ? "Remove from favorites" : "Add to favorites"} className="text-base">
                      {t.favorite ? "★" : "☆"}
                    </button>
                  </td>
                  {/* AUD-192: Tags column shows the workbook's tags, not "-". */}
                  <td className="px-5 py-2 text-ink-soft dark:text-[#a3a29b]">
                    {t.tags.length === 0 ? "-" : (
                      <span className="inline-flex flex-wrap gap-1">
                        {t.tags.slice(0, 2).map((tag) => (
                          <span key={tag} className="rounded-full bg-[#f0f0ea] px-2 py-0.5 text-xs text-ink dark:bg-[#2c2c2b] dark:text-[#f2f1ec]">{tag}</span>
                        ))}
                        {t.tags.length > 2 && <span className="text-xs">+{t.tags.length - 2}</span>}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-2">{t.created}</td>
                  <td className="px-5 py-2">{t.updated}</td>
                  <td className="px-5 py-2">
                    <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white">{t.ownerName.charAt(0)}</span>
                    {t.ownerName}
                  </td>
                  <td className="px-5 py-2">Edit</td>
                  <td className="relative px-5 py-2">
                    <button onClick={(e) => openRowMenu(t.id, e)} className="text-ink-soft dark:text-[#a3a29b]">•••</button>
                    {menuId === t.id && (
                      <>
                        <div className="fixed inset-0 z-30" onClick={() => { setMenuId(null); setMenuAnchor(null); setMoveTarget(null); }} aria-hidden="true" />
                        {/* AUD-189: Clay's 8-item row menu, in Clay's order. */}
                        <div className="fixed z-40 max-h-[calc(100vh-16px)] w-48 overflow-y-auto rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]" style={menuAnchor ? { top: menuAnchor.top, left: menuAnchor.left } : undefined}>
                        <button onClick={() => { setMenuId(null); setDetailsTable(t); }} className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">Workbook details</button>
                        <button onClick={() => { setMenuId(null); setRenameName(t.name); setRenameTarget({ kind: "table", id: t.id, name: t.name }); }} className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">Rename</button>
                        <button onClick={() => { setMenuId(null); toggleFavorite(t); }} className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">
                          {t.favorite ? "Remove from favorites" : "Add to favorites"}
                        </button>
                        <button onClick={() => duplicateTable(t)} className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">Duplicate</button>
                        <button onClick={() => setMoveTarget(moveTarget?.id === t.id ? null : t)} className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">Move {moveTarget?.id === t.id ? "▴" : "▸"}</button>
                        {moveTarget?.id === t.id && (
                          <div className="ml-3 border-l border-line pl-1 dark:border-[#2c2c2b]">
                            <button onClick={() => moveTable(t, null)} className="block w-full rounded-xl px-3 py-1.5 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">
                              All Files {t.folderId ? "" : "✓"}
                            </button>
                            {localFolders.map((fo) => (
                              <button key={fo.id} onClick={() => moveTable(t, fo.id)} className="block w-full rounded-xl px-3 py-1.5 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">
                                {fo.name} {t.folderId === fo.id ? "✓" : ""}
                              </button>
                            ))}
                            {localFolders.length === 0 && <p className="px-3 py-1.5 text-xs text-ink-soft dark:text-[#a3a29b]">No folders yet — create one from + New.</p>}
                          </div>
                        )}
                        <button onClick={() => openCreditUsage(t)} className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">Credit usage</button>
                        <button onClick={() => { setMenuId(null); setTagInput(""); setTagTarget(t); }} className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">Tag...</button>
                        <button onClick={() => requestDeleteTable(t)} className="block w-full rounded-xl px-3 py-2 text-left text-sm text-[#b3261e] hover:bg-cream dark:text-[#f28b82] dark:hover:bg-[#2c2c2b]">Delete</button>
                        </div>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </div>

      {/* AUD-188: Folder name dialog ("+ New → Folder"). */}
      {folderDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 pt-[10vh]" onClick={() => setFolderDialogOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-[#222221]" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold">New folder</h3>
            <input
              autoFocus
              value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") createFolder(); }}
              placeholder="Folder name"
              className="mt-3 w-full rounded-md border border-line bg-white px-3 py-2 text-sm outline-none dark:bg-[#1d1d1c] dark:border-[#2c2c2b]"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setFolderDialogOpen(false)} className="rounded-md border border-line px-3.5 py-1.5 text-sm font-medium dark:border-[#2c2c2b]">Cancel</button>
              <button onClick={createFolder} className="btn-app btn-app-primary">Create</button>
            </div>
          </div>
        </div>
      )}

      {/* AUD-189: Rename dialog — Clay's "Rename workbook": one pre-filled
          focused field, Cancel / Save; Save renames, Cancel changes nothing. */}
      {renameTarget && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 pt-[10vh]" onClick={() => setRenameTarget(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-[#222221]" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold">Rename {renameTarget.kind === "folder" ? "folder" : "workbook"}</h3>
            <input
              autoFocus
              value={renameName}
              onChange={(e) => setRenameName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") saveRename(); }}
              className="mt-3 w-full rounded-md border border-line bg-white px-3 py-2 text-sm outline-none dark:bg-[#1d1d1c] dark:border-[#2c2c2b]"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setRenameTarget(null)} className="rounded-md border border-line px-3.5 py-1.5 text-sm font-medium dark:border-[#2c2c2b]">Cancel</button>
              <button onClick={saveRename} className="btn-app btn-app-primary">Save</button>
            </div>
          </div>
        </div>
      )}

      {/* SP-23: Delete table — the same strong-confirm flow as Table
          settings (type the name; the button is gated on the match). */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 pt-[10vh]" onClick={() => { if (!deleteBusy) setDeleteTarget(null); }}>
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-[#222221]" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold">Delete “{deleteTarget.name}”?</h3>
            <p className="mt-2 text-sm text-ink-soft dark:text-[#a3a29b]">
              This permanently deletes the table and its {deleteTarget.rows} {deleteTarget.rows === 1 ? "row" : "rows"}. This cannot be undone.
            </p>
            <label className="mt-4 block text-sm">
              <span className="font-semibold">Type the table name to confirm</span>
              <input
                autoFocus
                value={deleteName}
                onChange={(e) => setDeleteName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") void confirmDeleteTable(); }}
                placeholder={deleteTarget.name}
                className="mt-1.5 w-full rounded-md border border-line bg-white px-3 py-2 text-sm outline-none dark:bg-[#1d1d1c] dark:border-[#2c2c2b]"
              />
            </label>
            <div className="mt-5 flex gap-2">
              <button
                onClick={() => void confirmDeleteTable()}
                disabled={deleteBusy || deleteName.trim().toLowerCase() !== deleteTarget.name.toLowerCase()}
                className="flex-1 rounded-md bg-[#e0245e] px-4 py-2 text-sm font-medium text-white hover:bg-[#c81e52] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {deleteBusy ? "Deleting…" : "Delete table"}
              </button>
              <button onClick={() => setDeleteTarget(null)} disabled={deleteBusy} className="rounded-md border border-line px-4 py-2 text-sm font-medium dark:border-[#2c2c2b]">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* SP-23: Delete folder — plain in-app confirm (no native dialog). */}
      {folderDeleteTarget && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 pt-[10vh]" onClick={() => { if (!folderDeleteBusy) setFolderDeleteTarget(null); }}>
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-[#222221]" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold">Delete the folder “{folderDeleteTarget.name}”?</h3>
            <p className="mt-2 text-sm text-ink-soft dark:text-[#a3a29b]">Its tables move back to All Files.</p>
            <div className="mt-5 flex gap-2">
              <button
                onClick={() => void confirmDeleteFolder()}
                disabled={folderDeleteBusy}
                className="flex-1 rounded-md bg-[#e0245e] px-4 py-2 text-sm font-medium text-white hover:bg-[#c81e52] disabled:opacity-50"
              >
                {folderDeleteBusy ? "Deleting…" : "Delete folder"}
              </button>
              <button autoFocus onClick={() => setFolderDeleteTarget(null)} disabled={folderDeleteBusy} className="rounded-md border border-line px-4 py-2 text-sm font-medium dark:border-[#2c2c2b]">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* AUD-189: Tag editor ("Tag..."). */}
      {tagTarget && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 pt-[10vh]" onClick={() => setTagTarget(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-[#222221]" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold">Tag &ldquo;{tagTarget.name}&rdquo;</h3>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {tagTarget.tags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-[#f0f0ea] px-2.5 py-1 text-sm dark:bg-[#2c2c2b]">
                  {tag}
                  <button onClick={() => setTags(tagTarget, tagTarget.tags.filter((x) => x !== tag))} className="text-ink-soft hover:text-ink dark:text-[#a3a29b]" title={`Remove ${tag}`}>×</button>
                </span>
              ))}
              {tagTarget.tags.length === 0 && <p className="text-sm text-ink-soft dark:text-[#a3a29b]">No tags yet.</p>}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && tagInput.trim()) {
                    const next = [...new Set([...tagTarget.tags, tagInput.trim()])];
                    setTagInput("");
                    setTags(tagTarget, next);
                  }
                }}
                placeholder="Add a tag…"
                className="flex-1 rounded-md border border-line bg-white px-3 py-2 text-sm outline-none dark:bg-[#1d1d1c] dark:border-[#2c2c2b]"
              />
              <button
                onClick={() => {
                  if (!tagInput.trim()) return;
                  const next = [...new Set([...tagTarget.tags, tagInput.trim()])];
                  setTagInput("");
                  setTags(tagTarget, next);
                }}
                className="btn-app btn-app-primary"
              >
                Add
              </button>
            </div>
            <div className="mt-4 flex justify-end">
              <button onClick={() => setTagTarget(null)} className="btn-app btn-app-primary">Done</button>
            </div>
          </div>
        </div>
      )}

      {/* AUD-189: Credit usage dialog. */}
      {creditTarget && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 pt-[10vh]" onClick={() => { setCreditTarget(null); setCreditData(null); }}>
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-[#222221]" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold">Credit usage — &ldquo;{creditTarget.name}&rdquo;</h3>
            {!creditData ? (
              <p className="mt-4 py-8 text-center text-sm text-ink-soft dark:text-[#a3a29b]">Loading…</p>
            ) : creditData.runs.length === 0 && creditData.orders.length === 0 ? (
              <p className="mt-4 text-sm text-ink-soft dark:text-[#a3a29b]">No runs yet — credits are charged when a column runs on this workbook.</p>
            ) : (
              <>
                {creditData.runs.length > 0 && (
                  <table className="mt-4 w-full text-sm">
                    <thead>
                      <tr className="border-b border-line text-left text-xs text-ink-soft dark:border-[#2c2c2b] dark:text-[#a3a29b]">
                        <th className="py-1.5 font-normal">Action</th><th className="py-1.5 font-normal">Runs</th><th className="py-1.5 font-normal">Per run</th><th className="py-1.5 text-right font-normal">Credits</th>
                      </tr>
                    </thead>
                    <tbody>
                      {creditData.runs.map((r) => (
                        <tr key={r.type} className="border-b border-line/60 dark:border-[#2c2c2b]">
                          <td className="py-1.5">{r.label}</td><td className="py-1.5">{r.count}</td><td className="py-1.5">{r.creditsPerRun}</td><td className="py-1.5 text-right">{r.credits}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                <p className="mt-3 text-sm"><span className="font-bold">Total: {creditData.totalCredits} credits</span></p>
                {creditData.orders.length > 0 && (
                  <p className="mt-2 text-sm text-ink-soft dark:text-[#a3a29b]">
                    {creditData.orders.length} upgrade {creditData.orders.length === 1 ? "order" : "orders"} on this workbook — 0 credits deducted (billed separately).
                  </p>
                )}
              </>
            )}
            <p className="mt-3 text-xs text-ink-soft dark:text-[#a3a29b]">
              Cached runs are charged 0.5 credits instead of the list price; table-creation charges (Find, 0.1 credits/row) are in the workspace ledger — see Usage for the exact record.
            </p>
            <div className="mt-4 flex justify-end">
              <button onClick={() => { setCreditTarget(null); setCreditData(null); }} className="btn-app btn-app-primary">Done</button>
            </div>
          </div>
        </div>
      )}

      {/* AUD-189: Workbook details panel — Clay's right-side panel: header,
          Workbook settings, Description, Tables, Tags + "+ New tag". */}
      {detailsTable && (
        <>
          <div className="fixed inset-0 z-40 bg-ink/20" onClick={() => setDetailsTable(null)} />
          <aside className="fixed right-0 top-0 z-50 h-full w-[340px] max-w-[85vw] overflow-y-auto border-l border-line bg-white p-5 shadow-2xl dark:bg-[#222221] dark:border-[#2c2c2b]">
            <div className="flex items-start justify-between gap-2">
              <h3 className="flex items-center gap-2 text-base font-bold">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-5 w-5 shrink-0" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M9 10v10M15 10v10" /></svg>
                <span className="break-words">{detailsTable.name}</span>
              </h3>
              <button onClick={() => setDetailsTable(null)} className="rounded-md px-2 py-1 text-ink-soft hover:bg-cream dark:text-[#a3a29b] dark:hover:bg-[#2c2c2b]" title="Close">×</button>
            </div>
            <Link href={`/app/tables/${detailsTable.id}`} className="mt-4 flex w-full items-center justify-center gap-2 rounded-md border border-line px-3 py-2 text-sm font-medium hover:bg-cream dark:border-[#2c2c2b] dark:hover:bg-[#2c2c2b]">
              Workbook settings
            </Link>
            <h4 className="mt-6 text-sm font-bold">Description</h4>
            <textarea
              defaultValue={detailsTable.description ?? ""}
              placeholder="Briefly describe what this workbook contains"
              rows={3}
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v !== (detailsTable.description ?? "")) {
                  patchTable(detailsTable.id, { description: v });
                  setLocalFiles((fs) => fs.map((x) => (x.id === detailsTable.id ? { ...x, description: v || null } : x)));
                  setDetailsTable((d) => (d ? { ...d, description: v || null } : d));
                }
              }}
              className="mt-2 w-full resize-y rounded-md border border-line bg-white px-3 py-2 text-sm outline-none dark:bg-[#1d1d1c] dark:border-[#2c2c2b]"
            />
            <h4 className="mt-6 text-sm font-bold">Tables</h4>
            <Link href={`/app/tables/${detailsTable.id}`} className="mt-2 flex items-center justify-between rounded-md border border-line px-3 py-2 text-sm hover:bg-cream dark:border-[#2c2c2b] dark:hover:bg-[#2c2c2b]">
              <span>{detailsTable.name}</span>
              <span className="text-xs text-ink-soft dark:text-[#a3a29b]">{detailsTable.rows} rows</span>
            </Link>
            <h4 className="mt-6 text-sm font-bold">Tags</h4>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {detailsTable.tags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-[#f0f0ea] px-2.5 py-1 text-sm dark:bg-[#2c2c2b]">
                  {tag}
                  <button onClick={() => setTags(detailsTable, detailsTable.tags.filter((x) => x !== tag))} className="text-ink-soft hover:text-ink dark:text-[#a3a29b]" title={`Remove ${tag}`}>×</button>
                </span>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && tagInput.trim()) {
                    const next = [...new Set([...detailsTable.tags, tagInput.trim()])];
                    setTagInput("");
                    setTags(detailsTable, next);
                  }
                }}
                placeholder="+ New tag"
                className="flex-1 rounded-md border border-line bg-white px-3 py-1.5 text-sm outline-none dark:bg-[#1d1d1c] dark:border-[#2c2c2b]"
              />
              <button
                onClick={() => {
                  if (!tagInput.trim()) return;
                  const next = [...new Set([...detailsTable.tags, tagInput.trim()])];
                  setTagInput("");
                  setTags(detailsTable, next);
                }}
                className="rounded-md border border-line px-3 py-1.5 text-sm font-medium dark:border-[#2c2c2b]"
              >
                Add
              </button>
            </div>
            <p className="mt-6 text-xs text-ink-soft dark:text-[#a3a29b]">
              Created {detailsTable.created} · Last opened {detailsTable.updated} · {detailsTable.rows} rows
            </p>
          </aside>
        </>
      )}
    </div>
  );
}
