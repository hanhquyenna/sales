"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PROVIDERS, providerMonogram, type ProviderDef } from "@/lib/connections";
import { Modal } from "./settings/controls";
import { useToasts } from "./Toasts";
import { usePopoverDismiss } from "./usePopoverDismiss";

export interface ConnectionView {
  id: string;
  provider: string;
  name: string;
  accountType: string;
  secretMask: string;
  isDefault: boolean;
  addedBy: string;
  createdAt: string;
  status: "Connected";
}

const SPEND_PERIODS = ["Last 30 days", "Last 7 days", "Last 90 days"] as const;

/* AUD-159: a logo tile used to be a blank white box until its image
   arrived (seconds on a cold first paint). Show the provider's
   coloured monogram in the slot until the logo loads, and fall back
   to it permanently if the logo fails — the slot never reads blank. */
function Tile({ provider, size = 34 }: { provider: ProviderDef; size?: number }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  // AUD-171: with SSR the <img> is in the initial HTML and a tiny local
  // logo can finish loading BEFORE hydration attaches onLoad, so the
  // load event is missed, `loaded` stays false forever, and the monogram
  // overlay never unmounts — the logo then paints over the coloured tile
  // with the white monogram letters bleeding through its transparent
  // areas (every tile read as a "coloured monogram tile"). Catch the
  // already-complete case on mount; onLoad/onError still cover the rest.
  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete) {
      if (el.naturalWidth > 0) setLoaded(true);
      else setFailed(true);
    }
  }, []);
  if (provider.logo && !failed) {
    return (
      <span
        className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-line"
        style={{ width: size, height: size, padding: Math.max(3, Math.round(size * 0.14)) }}
        aria-hidden
      >
        {!loaded && (
          <span
            className="absolute inset-0 flex items-center justify-center font-bold text-white"
            style={{ background: provider.hue, fontSize: size * 0.36 }}
          >
            {providerMonogram(provider.name)}
          </span>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={provider.logo}
          alt=""
          width={size}
          height={size}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className="relative max-h-full max-w-full object-contain"
          draggable={false}
        />
      </span>
    );
  }
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-lg font-bold text-white"
      style={{ background: provider.hue, width: size, height: size, fontSize: size * 0.36 }}
      aria-hidden
    >
      {providerMonogram(provider.name)}
    </span>
  );
}

function Chevron() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="text-ink-soft">
      <path d="M3 4.5 6 7.5 9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/* Row actions menu - one implementation shared by the desktop table cell
   and the mobile stacked card (AUD-163/RA-03): the same ••• menu, the
   same handlers, so the two layouts can never drift apart.
   AUD-197: exactly Clay's 2 items (Set as default / Edit, with Clay's
   icons) - Disconnect moved into the Edit dialog (its own confirm flow),
   because Clay's Clay-managed row menu has no Disconnect item.
   AUD-200: the menu flips UPWARD when the row sits near the bottom of the
   table - the table wrapper's overflow-x-auto computes overflow-y:auto,
   so a downward menu on a bottom row is clipped at the wrapper's edge
   and its lower items are invisible + unclickable with a real mouse.
   Flip-up alone is NOT enough (v4 screenshot: the upward menu is then
   clipped at the wrapper's TOP edge on a 1-row table) - the wrapper
   carries pb-28 so a downward menu always has room below the last row. */
function RowActions({
  provider,
  connection,
  openMenu,
  setOpenMenu,
  rowAction,
  openEdit,
  openConnect,
  setPickerOpen,
  onTest,
}: {
  provider: ProviderDef;
  connection: ConnectionView | null;
  openMenu: string | null;
  setOpenMenu: (id: string | null) => void;
  rowAction: (c: ConnectionView, action: "default" | "disconnect") => void;
  openEdit: (c: ConnectionView, p: ProviderDef) => void;
  openConnect: (p: ProviderDef) => void;
  setPickerOpen: (v: boolean) => void;
  onTest?: (c: ConnectionView) => void;
}) {
  const menuId = connection ? connection.id : `new-${provider.key}`;
  return (
    <div className="relative inline-block" data-popover>
      <button
        onClick={() => setOpenMenu(openMenu === menuId ? null : menuId)}
        className="rounded-md px-2 py-1 text-ink-soft hover:bg-cream-dark"
        aria-label={`Actions for ${connection?.name ?? provider.name}`}
      >
        •••
      </button>
      {openMenu === menuId && (
        <div className="animate-pop absolute right-0 top-full z-50 mt-1 w-44 menu-panel">
          {connection ? (
            <>
              {provider.key === "hubspot" && onTest && (
                <button onClick={() => { setOpenMenu(null); onTest(connection); }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] hover:bg-cream">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0 text-ink-soft"><path d="M3 12h4l2.5-6 4 12L16 12h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  Test connection
                </button>
              )}
              <button onClick={() => rowAction(connection, "default")} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] hover:bg-cream">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0 text-ink-soft"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" /><path d="m8.5 12.2 2.4 2.4 4.6-4.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                Set as default
              </button>
              <button onClick={() => openEdit(connection, provider)} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] hover:bg-cream">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0 text-ink-soft"><path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="m13.5 6.5 3 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                Edit
              </button>
            </>
          ) : (
            <button
              onClick={() => { setOpenMenu(null); setPickerOpen(true); openConnect(provider); }}
              className="block w-full rounded-lg px-2.5 py-1.5 text-[13px] hover:bg-cream"
            >
              Connect
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function ConnectionsClient({ initial, autoConnect }: { initial: ConnectionView[]; autoConnect?: string }) {
  const router = useRouter();
  const { push } = useToasts();
  const [connections, setConnections] = useState<ConnectionView[]>(initial);
  const [search, setSearch] = useState("");
  const [providerFilter, setProviderFilter] = useState<string>("All");
  const [accountFilter, setAccountFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [spendPeriod, setSpendPeriod] = useState<string>("Last 30 days");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [selected, setSelected] = useState<ProviderDef | null>(null);
  const [editing, setEditing] = useState<ConnectionView | null>(null);
  const [formName, setFormName] = useState("");
  const [formSecret, setFormSecret] = useState("");
  const [saving, setSaving] = useState(false);
  // Provider column sort (AUD-088): the header wears a sort arrow, so it
  // must sort - asc by provider name by default, click toggles direction.
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  // Disconnect confirm (AUD-085): Disconnect never fires DELETE directly;
  // it opens this confirm first, mirroring the Team revoke pattern.
  const [disconnectFor, setDisconnectFor] = useState<ConnectionView | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);
  // Live connection test (HubSpot): the result of calling the provider's
  // API with the stored key, keyed by connection id. Saving a key alone
  // no longer claims more than it proves - the test shows the truth.
  const [testState, setTestState] = useState<Record<string, { busy: boolean; ok?: boolean; text?: string }>>({});

  async function testConnection(c: ConnectionView) {
    setTestState((prev) => ({ ...prev, [c.id]: { busy: true } }));
    try {
      const res = await fetch(`/api/settings/connections/${c.id}/test`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (data.ok) {
        const bits = [`HubSpot account ${data.portalId}`];
        if (data.accountType) bits.push(String(data.accountType).toLowerCase().replace(/_/g, " "));
        if (data.dataHostingLocation) bits.push(String(data.dataHostingLocation).toUpperCase());
        setTestState((prev) => ({ ...prev, [c.id]: { busy: false, ok: true, text: bits.join(" · ") } }));
      } else {
        setTestState((prev) => ({
          ...prev,
          [c.id]: { busy: false, ok: false, text: data.error ?? "Connection test failed." },
        }));
      }
    } catch {
      setTestState((prev) => ({ ...prev, [c.id]: { busy: false, ok: false, text: "Connection test failed." } }));
    }
  }

  function testResultLine(c: ConnectionView) {
    const t = testState[c.id];
    if (!t) return null;
    if (t.busy) return <span className="mt-1 block text-xs text-ink-soft">Testing connection…</span>;
    return (
      <span className={`mt-1 block text-xs ${t.ok ? "text-[#1a7f37]" : "text-red-700"}`}>
        {t.ok ? `✓ ${t.text}` : `✕ ${t.text}`}
      </span>
    );
  }
  // All dropdowns on this page (filter chips, Filters, row actions) share
  // the one openMenu state; give them the app-wide popover behaviour too:
  // Escape and outside clicks close an open menu instead of leaving it up.
  usePopoverDismiss(openMenu !== null, () => setOpenMenu(null));

  const byProvider = useMemo(() => {
    const map = new Map<string, ConnectionView[]>();
    for (const c of connections) {
      const arr = map.get(c.provider) ?? [];
      arr.push(c);
      map.set(c.provider, arr);
    }
    return map;
  }, [connections]);

  interface Row { provider: ProviderDef; connection: ConnectionView | null }
  const rows: Row[] = useMemo(() => {
    const out: Row[] = [];
    const sorted = [...PROVIDERS].sort((a, b) =>
      sortDir === "asc" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name),
    );
    for (const p of sorted) {
      const saved = byProvider.get(p.key) ?? [];
      if (saved.length === 0) out.push({ provider: p, connection: null });
      else for (const c of saved) out.push({ provider: p, connection: c });
    }
    return out.filter(({ provider, connection }) => {
      if (statusFilter === "Connected" && !connection) return false;
      if (statusFilter === "Disconnected" && connection) return false;
      if (providerFilter !== "All" && provider.name !== providerFilter) return false;
      if (accountFilter !== "All") {
        const t = connection ? connection.accountType : "Personal account";
        if (t !== accountFilter) return false;
      }
      if (search) {
        const q = search.toLowerCase();
        const hay = `${provider.name} ${connection?.name ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [byProvider, providerFilter, accountFilter, statusFilter, search, sortDir]);

  const pickerProviders = useMemo(() => {
    const sorted = [...PROVIDERS].sort((a, b) => a.name.localeCompare(b.name));
    if (!pickerSearch) return sorted;
    const q = pickerSearch.toLowerCase();
    return sorted.filter((p) => p.name.toLowerCase().includes(q));
  }, [pickerSearch]);

  function openConnect(p: ProviderDef) {
    setSelected(p);
    setEditing(null);
    setFormName(`${p.name} account`);
    setFormSecret("");
  }

  function openEdit(c: ConnectionView, p: ProviderDef) {
    setSelected(p);
    setEditing(c);
    setFormName(c.name);
    setFormSecret("");
    setOpenMenu(null);
  }

  // Deep link (?connect=<provider key>, e.g. from Workspace settings'
  // "Connect to Slack"): open that provider's connect form on arrival -
  // or its edit form when a connection already exists.
  const autoConnectDone = useRef(false);
  useEffect(() => {
    if (!autoConnect || autoConnectDone.current) return;
    const provider = PROVIDERS.find((p) => p.key === autoConnect);
    if (!provider) return;
    autoConnectDone.current = true;
    const existing = initial.find((c) => c.provider === provider.key);
    if (existing) openEdit(existing, provider);
    else openConnect(provider);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoConnect]);

  async function save() {
    if (!selected) return;
    setSaving(true);
    try {
      if (editing) {
        const res = await fetch(`/api/settings/connections/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: formName, secret: formSecret || undefined }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Save failed");
        setConnections((prev) => prev.map((c) => (c.id === editing.id ? data.connection : c)));
        push("Connection updated", `${selected.name} connection saved.`);
      } else {
        const res = await fetch("/api/settings/connections", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ provider: selected.key, name: formName, secret: formSecret }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Save failed");
        setConnections((prev) => [...prev, data.connection]);
        push("Connected", `${selected.name} is now connected.`);
      }
      setSelected(null);
      setPickerOpen(false);
      router.refresh();
    } catch (e) {
      push("Could not save", e instanceof Error ? e.message : "");
    } finally {
      setSaving(false);
    }
  }

  async function rowAction(c: ConnectionView, action: "default" | "disconnect") {
    setOpenMenu(null);
    if (action === "default") {
      const res = await fetch(`/api/settings/connections/${c.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ setDefault: true }),
      });
      if (res.ok) {
        setConnections((prev) => prev.map((x) => ({ ...x, isDefault: x.id === c.id })));
        push("Default set", `${c.name} is now the default connection.`);
        router.refresh();
      }
    } else {
      // Confirm first (AUD-085) - the DELETE only fires from the dialog.
      setDisconnectFor(c);
    }
  }

  async function confirmDisconnect() {
    if (!disconnectFor) return;
    setDisconnecting(true);
    const res = await fetch(`/api/settings/connections/${disconnectFor.id}`, { method: "DELETE" });
    setDisconnecting(false);
    if (res.ok) {
      setConnections((prev) => prev.filter((x) => x.id !== disconnectFor.id));
      push("Disconnected", `${disconnectFor.name} was disconnected and its key removed.`);
      setDisconnectFor(null);
      setEditing(null);
      setSelected(null);
      router.refresh();
    } else {
      push("Could not disconnect", "");
    }
  }

  const filterChip = (
    label: string,
    value: string,
    options: string[],
    set: (v: string) => void,
    id: string,
  ) => (
    <div className="relative" data-popover>
      <button
        onClick={() => setOpenMenu(openMenu === id ? null : id)}
        className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-1.5 text-[13px]"
      >
        <span className="text-ink-soft">{label}</span>
        <span className="font-medium">{value}</span>
        <Chevron />
      </button>
      {openMenu === id && (
        <div className="animate-pop absolute left-0 top-full z-50 mt-1 max-h-64 w-52 overflow-auto menu-panel">
          {options.map((o) => (
            <button
              key={o}
              onClick={() => { set(o); setOpenMenu(null); }}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] hover:bg-cream ${o === value ? "font-semibold" : ""}`}
            >
              {o}
              {o === value && <span aria-hidden>✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div onClick={() => { /* menus close via their own toggles and selection */ }}>
      <h1 className="text-[22px] font-semibold leading-tight">Connections</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Manage integrations and connected services for your workspace.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {filterChip("Provider", providerFilter, ["All", ...PROVIDERS.map((p) => p.name).sort()], setProviderFilter, "provider")}
        {filterChip("Account type", accountFilter, ["All", "Personal account"], setAccountFilter, "account")}
        {filterChip("Spend period", spendPeriod, [...SPEND_PERIODS], setSpendPeriod, "spend")}
        <div className="relative" data-popover>
          <button
            onClick={() => setOpenMenu(openMenu === "filters" ? null : "filters")}
            className="flex items-center gap-1.5 px-2 py-1.5 text-[13px] font-medium text-ink-soft hover:text-ink"
            aria-expanded={openMenu === "filters"}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M4 6h16M7 12h10m-7 6h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Filters
            {statusFilter !== "All" && (
              <span className="rounded-full bg-accent px-1.5 py-px text-[11px] font-semibold text-white">1</span>
            )}
          </button>
          {openMenu === "filters" && (
            <div className="animate-pop absolute left-0 top-full z-50 mt-1 w-52 menu-panel">
              <div className="px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-ink-soft">Status</div>
              {["All", "Connected", "Disconnected"].map((o) => (
                <button
                  key={o}
                  onClick={() => { setStatusFilter(o); setOpenMenu(null); }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] hover:bg-cream ${o === statusFilter ? "font-semibold" : ""}`}
                >
                  {o === "All" ? "All statuses" : o}
                  {o === statusFilter && <span aria-hidden>✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>
        <span className="ml-1 text-sm text-ink-soft">{rows.length} connection{rows.length === 1 ? "" : "s"}</span>
        <div className="ml-auto flex items-center gap-2">
          <div className="relative">
            <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" /><path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search"
              className="h-8 w-56 rounded-md border border-line bg-white pl-9 pr-3 text-sm outline-none placeholder:text-ink-soft/70 focus:border-[#b9b7b0]"
            />
          </div>
          <button
            onClick={() => { setPickerOpen(true); setSelected(null); setPickerSearch(""); }}
            className="btn-app btn-app-primary"
          >
            Create
          </button>
        </div>
      </div>

      {/* Desktop table (md+): the 880px min-width table scrolls inside
          this local container. Below md it is replaced by the stacked
          cards below (AUD-163/RA-03) - at 420px the wide table forced
          page-level horizontal overflow (scrollWidth 857 vs 420) and hid
          Status / Credit spend / row actions behind a sideways page
          scroll; the cards show every field with zero page hscroll. */}
      <div className="mt-4 hidden overflow-x-auto pb-28 md:block">
        <table className="w-full min-w-[880px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line text-left text-[13px] text-ink-soft">
              <th className="py-2 pr-3 font-medium">
                <button
                  type="button"
                  onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
                  className="flex items-center gap-1 hover:text-ink"
                  aria-label={`Sort providers ${sortDir === "asc" ? "descending" : "ascending"}`}
                >
                  Provider <span aria-hidden>{sortDir === "asc" ? "↑" : "↓"}</span>
                </button>
              </th>
              <th className="py-2 pr-3 font-medium">Connection name</th>
              <th className="whitespace-nowrap py-2 pr-3 font-medium">Account type</th>
              <th className="py-2 pr-3 font-medium">Status</th>
              <th className="whitespace-nowrap py-2 pr-3 font-medium">Credit spend (30d)</th>
              <th className="py-2 pr-3 font-medium">Resources</th>
              <th className="py-2 pr-3 font-medium">Added by</th>
              <th className="py-2 font-medium"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ provider, connection }) => (
              <tr key={provider.key + (connection?.id ?? "-new")} className="border-b border-line/70 hover:bg-cream/60">
                <td className="py-3 pr-3">
                  <span className="flex items-center gap-2.5 font-semibold">
                    <Tile provider={provider} />
                    {provider.name}
                  </span>
                </td>
                <td className="py-3 pr-3 text-ink-soft">
                  {connection ? (
                    <span className="flex items-center gap-2">
                      <span className="text-ink">{connection.name}</span>
                      {connection.isDefault && <span className="pill pill-grey">Default</span>}
                    </span>
                  ) : (
                    <span>{provider.name} account</span>
                  )}
                </td>
                <td className="whitespace-nowrap py-3 pr-3">Personal account</td>
                <td className="py-3 pr-3">
                  {connection ? (
                    <span className="pill pill-green">● Connected</span>
                  ) : (
                    <span className="pill pill-grey">● Disconnected</span>
                  )}
                  {connection && testResultLine(connection)}
                </td>
                <td className="py-3 pr-3">
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-line bg-[#f9f8f6] px-2 py-0.5 text-xs text-ink-soft">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden>
                      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2" />
                      <circle cx="12" cy="12" r="3.5" stroke="currentColor" strokeWidth="2" />
                    </svg>
                    0
                  </span>
                </td>
                <td className="py-3 pr-3 text-ink-soft">—</td>
                <td className="py-3 pr-3 text-ink-soft">{connection ? connection.addedBy : "—"}</td>
                <td className="py-3 text-right">
                  <RowActions
                    provider={provider}
                    connection={connection}
                    openMenu={openMenu}
                    setOpenMenu={setOpenMenu}
                    rowAction={rowAction}
                    openEdit={openEdit}
                    openConnect={openConnect}
                    setPickerOpen={setPickerOpen}
                    onTest={testConnection}
                  />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="py-10 text-center text-ink-soft">
                  No connections match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile stacked layout (below md): one card per provider with
          every table field visible - provider, connection name, account
          type, status, credit spend, added by, actions - so nothing at
          420px needs a sideways scroll (AUD-163/RA-03). */}
      <div className="mt-4 space-y-3 md:hidden">
        {rows.map(({ provider, connection }) => (
          <div key={provider.key + (connection?.id ?? "-new")} className="rounded-xl bg-white px-4 py-3.5 ring-1 ring-line">
            <div className="flex items-center gap-2.5">
              <Tile provider={provider} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{provider.name}</div>
                <div className="flex items-center gap-2 truncate text-[13px] text-ink-soft">
                  <span className="truncate">{connection ? connection.name : `${provider.name} account`}</span>
                  {connection?.isDefault && <span className="pill pill-grey shrink-0">Default</span>}
                </div>
              </div>
              {connection ? (
                <span className="pill pill-green shrink-0">● Connected</span>
              ) : (
                <span className="pill pill-grey shrink-0">● Disconnected</span>
              )}
              <RowActions
                provider={provider}
                connection={connection}
                openMenu={openMenu}
                setOpenMenu={setOpenMenu}
                rowAction={rowAction}
                openEdit={openEdit}
                openConnect={openConnect}
                setPickerOpen={setPickerOpen}
                onTest={testConnection}
              />
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line/60 pt-2.5 text-[13px] text-ink-soft">
              <span>Personal account</span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-line bg-[#f9f8f6] px-2 py-0.5 text-xs">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2" />
                  <circle cx="12" cy="12" r="3.5" stroke="currentColor" strokeWidth="2" />
                </svg>
                0 credits · {spendPeriod}
              </span>
              <span>Added by {connection ? connection.addedBy : "—"}</span>
            </div>
            {connection && testState[connection.id] && (
              <div className="mt-1.5">{testResultLine(connection)}</div>
            )}
          </div>
        ))}
        {rows.length === 0 && (
          <p className="py-10 text-center text-sm text-ink-soft">No connections match your filters.</p>
        )}
      </div>

      {disconnectFor && (
        <Modal title="Disconnect connection" onClose={() => setDisconnectFor(null)} width="max-w-[440px]">
          <p className="text-sm leading-relaxed text-[#4d4a41] dark:text-[#c9c8c2]">
            Disconnect <span className="font-medium text-[#16150f] dark:text-white">{disconnectFor.name}</span>? Its saved key will be removed and this provider will show as Disconnected until a new key is added.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => setDisconnectFor(null)} className="rounded-lg px-4 py-2 text-sm font-medium ring-1 ring-[#d4d4d0] hover:bg-[#f4f4f2] dark:ring-[#3a3a38] dark:hover:bg-[#2c2c2b]">Cancel</button>
            <button
              type="button" onClick={confirmDisconnect} disabled={disconnecting}
              className="rounded-lg bg-[#b3261e] px-4 py-2 text-sm font-medium text-white hover:bg-[#8c1d18] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {disconnecting ? "Disconnecting…" : "Disconnect"}
            </button>
          </div>
        </Modal>
      )}

      {(pickerOpen || selected) && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 pt-[12vh]" onClick={() => { setPickerOpen(false); setSelected(null); }}>
          <div
            className="animate-pop w-[min(520px,92vw)] rounded-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            {!selected ? (
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Connect an account</h2>
                  <button onClick={() => setPickerOpen(false)} className="rounded-md px-2 py-1 text-ink-soft hover:bg-cream" aria-label="Close">✕</button>
                </div>
                <input
                  autoFocus
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Search"
                  className="mt-4 h-8 w-full rounded-md border border-line bg-white px-2.5 text-sm outline-none focus:border-[#b9b7b0]"
                />
                <div className="mt-3 max-h-[46vh] overflow-auto">
                  {pickerProviders.map((p) => (
                    <button
                      key={p.key}
                      onClick={() => openConnect(p)}
                      className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-cream"
                    >
                      <Tile provider={p} size={28} />
                      <span className="text-sm font-medium">{p.name}</span>
                      {/* AUD-196: Clay's picker rows end in a chevron ›, not a
                          category label. */}
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden className="ml-auto shrink-0 text-ink-soft"><path d="m9 5 7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </button>
                  ))}
                  {pickerProviders.length === 0 && (
                    <p className="py-6 text-center text-sm text-ink-soft">No providers match your search.</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {/* AUD-198: Clay's step-2 header is "← [logo] Add X account" -
                        a back arrow returning to the picker + the provider logo.
                        (Edit mode keeps the X close; there is no picker to go back to.) */}
                    {!editing && (
                      <button
                        onClick={() => { setSelected(null); setPickerOpen(true); }}
                        className="rounded-md px-1.5 py-1 text-ink-soft hover:bg-cream"
                        aria-label="Back to providers"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M19 12H5m6-7-7 7 7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      </button>
                    )}
                    <Tile provider={selected} size={28} />
                    <h2 className="text-lg font-semibold">Add {selected.name} account</h2>
                  </div>
                  <button onClick={() => { setSelected(null); if (!editing) setPickerOpen(true); }} className="rounded-md px-2 py-1 text-ink-soft hover:bg-cream" aria-label="Close">✕</button>
                </div>
                <div className="mt-4 space-y-4">
                  <label className="block">
                    <span className="text-sm font-semibold">Connection name</span>
                    <input
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      className="mt-1.5 h-8 w-full rounded-md border border-line bg-white px-2.5 text-sm outline-none focus:border-[#b9b7b0]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-semibold">{selected.keyLabel}</span>
                    <input
                      type="password"
                      autoComplete="off"
                      value={formSecret}
                      onChange={(e) => setFormSecret(e.target.value)}
                      placeholder={editing ? `Current key: ${editing.secretMask}. Leave blank to keep it.` : `Paste your ${selected.name} ${selected.keyLabel.toLowerCase()}`}
                      className="mt-1.5 h-8 w-full rounded-md border border-line bg-white px-2.5 text-sm outline-none focus:border-[#b9b7b0]"
                    />
                    <span className="mt-1.5 block text-[13px] text-ink-soft">{selected.hint}</span>
                  </label>
                  <p className="text-[13px] text-ink-soft">
                    Your key is stored on the server and never shown in full after you save it.
                  </p>
                </div>
                <div className="mt-6 flex items-center justify-between gap-2">
                  {/* AUD-197: Disconnect lives here now, not in the row menu -
                      Clay's row menu has no Disconnect item. The form must close
                      first: the disconnect confirm renders earlier in the tree, so
                      the picker dialog would otherwise paint above it. */}
                  {editing ? (
                    <button
                      type="button"
                      onClick={() => { const c = editing; setSelected(null); setEditing(null); rowAction(c, "disconnect"); }}
                      className="rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                    >
                      Disconnect
                    </button>
                  ) : (
                    <span />
                  )}
                  <div className="flex gap-2">
                  <button
                    onClick={() => { setSelected(null); setEditing(null); }}
                    className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium hover:bg-cream"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={save}
                    disabled={saving || (!editing && !formSecret.trim()) || Boolean(editing && !formName.trim())}
                    className="btn-app btn-app-primary"
                  >
                    {saving ? "Saving…" : "Save"}
                  </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
