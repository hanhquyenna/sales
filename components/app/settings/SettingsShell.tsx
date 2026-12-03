"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// Settings shell, after Clay's settings chrome: pale blue-grey rail
// (#f7f9fc, 224px), workspace switcher chip on top, grouped items, and a
// breadcrumb bar (back arrow, "Settings", current page) above the content.

type Item = { href: string; label: string; icon: React.ReactNode; aliases?: string[] };

const ic = (paths: React.ReactNode) => (
  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths}</svg>
);

const ICONS = {
  workspace: ic(<><path d="M3 21h18" /><path d="M5 21V8l7-5 7 5v13" /><path d="M9 21v-6h6v6" /></>),
  ai: ic(<><path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3L12 3z" /><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" /></>),
  team: ic(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5" /><path d="M16 5.5a3.5 3.5 0 0 1 0 6.5M17.5 15.4c2 .6 3.5 2 4 4.6" /></>),
  connections: ic(<><path d="M9 7V3.5M15 7V3.5" /><path d="M6 7h12v4a6 6 0 0 1-12 0V7z" /><path d="M12 17v4" /></>),
  webIntent: ic(<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.7 2.6 4 5.7 4 9s-1.3 6.4-4 9c-2.7-2.6-4-5.7-4-9s1.3-6.4 4-9z" /></>),
  billing: ic(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18" /><path d="M7 15h4" /></>),
  usage: ic(<><path d="M4 20V12M10 20V4M16 20v-7M2 20h20" /></>),
  referrals: ic(<><rect x="3" y="8" width="18" height="4" /><path d="M5 12v9h14v-9M12 8v13" /><path d="M12 8s-4.5.2-4.5-2.4C7.5 3.4 11 3.3 12 8zM12 8s4.5.2 4.5-2.4C16.5 3.4 13 3.3 12 8z" /></>),
  enrichments: ic(<><path d="m12 3 9 5-9 5-9-5 9-5z" /><path d="m3 13 9 5 9-5" /></>),
  skills: ic(<><path d="m6 8-4 4 4 4M18 8l4 4-4 4" /><path d="m13 4-2 16" /></>),
  ads: ic(<><path d="M4 10v4h3l5 5V5l-5 5H4z" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /></>),
  sequencer: ic(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m10 9.5 5 2.5-5 2.5v-5z" /></>),
  account: ic(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="9.5" r="3" /><path d="M5.5 19.5c1.2-3 3.7-4.5 6.5-4.5s5.3 1.5 6.5 4.5" /></>),
  appearance: ic(<><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 0 18V3z" fill="currentColor" stroke="none" /></>),
  help: ic(<><circle cx="12" cy="12" r="9" /><path d="M9.5 9.3A2.6 2.6 0 1 1 12 12.4v1.4" /><path d="M12 17.2h.01" /></>),
  changelog: ic(<><path d="M5 3h13a1 1 0 0 1 1 1v16l-3-2-2.5 2L11 18l-3 2V4a1 1 0 0 1 1-1" /><path d="M9 8h6M9 12h6" /></>),
  gear: ic(<><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z" /></>),
};

// AUD-292 (owner, 1 Dec): Settings holds everything that is not one of
// the app's three working parts — Usage, API & CLI, Help, Billing,
// Connections, Team, Referrals, Enrichments. The Knowledge Hub is NOT
// here: it is a top-level part of the app (/app/knowledge-hub).
const WORKSPACE_ITEMS: Item[] = [
  { href: "/app/settings/general", label: "Workspace", icon: ICONS.workspace, aliases: ["/app/settings"] },
  { href: "/app/settings/team", label: "Team", icon: ICONS.team },
  { href: "/app/settings/connections", label: "Connections", icon: ICONS.connections },
  { href: "/app/settings/calendar", label: "Calendar", icon: ICONS.connections },
  { href: "/app/settings/billing", label: "Plan & billing", icon: ICONS.billing },
  // AUD-292: Usage has exactly ONE home — this page. /app/usage and
  // /app/settings/credit-usage redirect here.
  { href: "/app/settings/usage", label: "Usage", icon: ICONS.usage },
  { href: "/app/settings/api-cli", label: "API & CLI", icon: ICONS.skills },
  { href: "/app/settings/referrals", label: "Referrals", icon: ICONS.referrals },
  { href: "/app/settings/enrichments", label: "Enrichments", icon: ICONS.enrichments },
  { href: "/app/settings/support", label: "Help", icon: ICONS.help },
];

const ACCOUNT_ITEMS: Item[] = [
  { href: "/app/settings/account", label: "Account", icon: ICONS.account },
  { href: "/app/settings/appearance", label: "Appearance", icon: ICONS.appearance },
];

const ALL_ITEMS = [...WORKSPACE_ITEMS, ...ACCOUNT_ITEMS];

function RailItem({ item, active }: { item: Item; active: boolean }) {
  return (
    <Link
      href={item.href}
      className={`flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-sm ${
        active
          ? "bg-[#e9edf3] font-medium text-[#1a1a1a] dark:bg-[#2c2c2b] dark:text-white"
          : "text-[#3c3b36] hover:bg-[#eef1f6] dark:text-[#c9c8c2] dark:hover:bg-[#232322]"
      }`}
    >
      {item.icon}
      <span>{item.label}</span>
    </Link>
  );
}

export interface SettingsNotification {
  id: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
  // SP-17 (1 Dec 2026): same href as lib/shell-data ShellNotification -
  // an order opens its order page, low-balance / ledger opens Usage.
  href: string;
}

export default function SettingsShell({
  workspaceName, workspaceInitials, workspaceAvatar, userName, userInitials, notifications, children,
}: {
  workspaceName: string; workspaceInitials: string; workspaceAvatar: string | null;
  userName: string; userInitials: string; notifications: SettingsNotification[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [wsOpen, setWsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  // Same persisted read state as the app shell panel (NotificationRead via
  // /api/notifications/read); the filter really filters All/Unread/Read.
  const [notifs, setNotifs] = useState(notifications);
  useEffect(() => { setNotifs(notifications); }, [notifications]);
  const [notifFilter, setNotifFilter] = useState<"All" | "Unread" | "Read">("All");
  const [notifFilterOpen, setNotifFilterOpen] = useState(false);
  const unreadCount = notifs.filter((n) => !n.read).length;
  const visibleNotifs = notifs.filter((n) =>
    notifFilter === "All" ? true : notifFilter === "Unread" ? !n.read : n.read,
  );
  async function markAllRead() {
    const ids = notifs.filter((n) => !n.read).map((n) => n.id);
    if (ids.length === 0) return;
    setNotifs((prev) => prev.map((n) => ({ ...n, read: true })));
    await fetch("/api/notifications/read", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    }).catch(() => { /* resyncs on next load */ });
  }
  // SP-17 (1 Dec 2026): opening a notification marks it read AND takes
  // the user where it points. The settings list used to render plain text
  // that did nothing on click - a dead end, same as the app shell's.
  async function openNotification(n: SettingsNotification) {
    if (!n.read) {
      setNotifs((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      await fetch("/api/notifications/read", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [n.id] }),
      }).catch(() => { /* resyncs on next load */ });
    }
    setNotifOpen(false);
    router.push(n.href);
  }
  const wsRef = useRef<HTMLDivElement>(null);
  const helpRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<HTMLSpanElement>(null);

  // Theme is applied at the app root (ThemeApplier toggles .dark on <html>
  // from the saved preference); this shell only consumes dark: variants.
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (wsRef.current && !wsRef.current.contains(e.target as Node)) setWsOpen(false);
      if (helpRef.current && !helpRef.current.contains(e.target as Node)) setHelpOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      // The filter menu inside the notifications panel closes on any
      // pointerdown outside its own subtree, like every other popover.
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) setNotifFilterOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  // Escape closes the topmost open surface first (the filter menu), then
  // whichever shell popover is open - the same layered contract as the
  // app shell and the table view.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (notifFilterOpen) { setNotifFilterOpen(false); return; }
      setWsOpen(false);
      setHelpOpen(false);
      setNotifOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [notifFilterOpen]);

  // The filter menu never survives its panel closing.
  useEffect(() => { if (!notifOpen) setNotifFilterOpen(false); }, [notifOpen]);

  // AUD-169: aliases resolve ONE exact path each and must NOT prefix-match
  // — the Workspace alias "/app/settings" used to claim every subpage via
  // startsWith(p + "/"), so the rail + breadcrumb showed "Workspace" on
  // Connections, Billing, Team, etc. Hrefs keep prefix matching so
  // sub-routes (e.g. /billing/plan-selector) still resolve to their parent
  // section; /app/settings itself still renders Workspace directly (AUD-159).
  const current = ALL_ITEMS.find((i) =>
    pathname === i.href ||
    pathname.startsWith(i.href + "/") ||
    (i.aliases ?? []).includes(pathname),
  ) ?? WORKSPACE_ITEMS[0];

  return (
    <div>
      <div className="flex min-h-screen bg-white text-[#1a1a1a] dark:bg-[#141413] dark:text-[#f2f1ec]">
        {/* Left rail — hidden below md: at 420px the 224px rail + the
            breadcrumb chrome overflowed the viewport (AUD-145); mobile gets
            the horizontal settings nav below the breadcrumb instead. */}
        <aside className="sticky top-0 hidden h-screen w-[224px] shrink-0 flex-col overflow-y-auto border-r border-[#e7e7e4] bg-white px-3 py-3 md:flex dark:border-[#2c2c2b] dark:bg-[#191918]">
          <div ref={wsRef} className="relative">
            <button
              type="button" onClick={() => setWsOpen((v) => !v)}
              className="flex w-full items-center gap-2 rounded-md px-1.5 py-1.5 text-left hover:bg-[#eef1f6] dark:hover:bg-[#232322]"
            >
              {workspaceAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={workspaceAvatar} alt="" className="h-6 w-6 rounded-md object-cover" />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#16150f] text-[10px] font-bold text-white">{workspaceInitials}</span>
              )}
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{workspaceName}</span>
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[#73726c]" fill="none" stroke="currentColor" strokeWidth={2}><path d="m8 9 4-4 4 4M8 15l4 4 4-4" /></svg>
            </button>
            {wsOpen && (
              <div className="animate-pop absolute left-0 top-full z-40 mt-1 w-full min-w-[210px] menu-panel">
                <div className="px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-[#73726c]">Workspaces</div>
                <div className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm">
                  {workspaceAvatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={workspaceAvatar} alt="" className="h-5 w-5 rounded object-cover" />
                  ) : (
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-[#16150f] text-[9px] font-bold text-white">{workspaceInitials}</span>
                  )}
                  <span className="flex-1 truncate font-medium">{workspaceName}</span>
                  <svg viewBox="0 0 24 24" className="h-4 w-4 text-accent" fill="none" stroke="currentColor" strokeWidth={2.4}><path d="m5 13 4 4L19 7" /></svg>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 px-2.5 text-xs text-[#73726c] dark:text-[#a3a29b]">Workspace settings</div>
          <nav className="mt-1.5 space-y-0.5">
            {WORKSPACE_ITEMS.map((i) => <RailItem key={i.href} item={i} active={current.href === i.href} />)}
          </nav>
          <div className="mt-5 px-2.5 text-xs text-[#73726c] dark:text-[#a3a29b]">Account settings</div>
          <nav className="mt-1.5 space-y-0.5">
            {ACCOUNT_ITEMS.map((i) => <RailItem key={i.href} item={i} active={current.href === i.href} />)}
          </nav>
          <nav className="mt-5 space-y-0.5 border-t border-[#e7e7e4] pt-3 dark:border-[#2c2c2b]">
            <div ref={helpRef} className="relative">
              <button
                type="button" onClick={() => setHelpOpen((v) => !v)}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-[7px] text-left text-sm text-[#3c3b36] hover:bg-[#eef1f6] dark:text-[#c9c8c2] dark:hover:bg-[#232322]"
              >
                {ICONS.help}
                <span>Help & support</span>
              </button>
              {helpOpen && (
                <div className="animate-pop absolute bottom-full left-0 z-40 mb-1 w-[220px] menu-panel">
                  <Link href="/app/settings/support" className="block rounded-lg px-2.5 py-2 text-sm hover:bg-[#f4f4f2] dark:hover:bg-[#2c2c2b]">Contact support</Link>
                  <Link href="/docs" className="block rounded-lg px-2.5 py-2 text-sm hover:bg-[#f4f4f2] dark:hover:bg-[#2c2c2b]">Learn more at BeeBlast University</Link>
                  <Link href="/contact" className="block rounded-lg px-2.5 py-2 text-sm hover:bg-[#f4f4f2] dark:hover:bg-[#2c2c2b]">Request a demo</Link>
                </div>
              )}
            </div>
            <Link
              href="/changelog" target="_blank"
              className="flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-sm text-[#3c3b36] hover:bg-[#eef1f6] dark:text-[#c9c8c2] dark:hover:bg-[#232322]"
            >
              {ICONS.changelog}
              <span>Changelog</span>
            </Link>
          </nav>
        </aside>

        {/* Content column */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 border-b border-[#e7e7e4] px-3 py-2.5 sm:px-6 dark:border-[#2c2c2b]">
            <Link href="/app" aria-label="Go back" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#d9d9d6] hover:bg-[#f7f7f5] dark:border-[#3a3a38] dark:hover:bg-[#1d1d1c]">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}><path d="M15 5l-7 7 7 7" /></svg>
            </Link>
            <span className="hidden text-[#73726c] min-[400px]:inline">{ICONS.gear}</span>
            <span className="hidden text-sm font-medium min-[400px]:inline">Settings</span>
            <svg viewBox="0 0 24 24" className="hidden h-4 w-4 text-[#a3a29b] min-[400px]:block" fill="none" stroke="currentColor" strokeWidth={2}><path d="m9 6 6 6-6 6" /></svg>
            <span className="shrink-0 text-[#73726c]">{current.icon}</span>
            <span className="min-w-0 truncate text-sm font-medium">{current.label}</span>

            {/* Right-side actions - the settings top bar carries its own
                chrome now that the app shell no longer renders above it. */}
            <div className="ml-auto flex shrink-0 items-center gap-2">
              <span className="hidden sm:inline">
                <Link
                  href="/app/settings/billing/plan-selector"
                  className="btn-app btn-app-primary"
                >
                  Upgrade your plan
                </Link>
              </span>
              <div ref={notifRef} className="relative">
                <button
                  type="button" onClick={() => setNotifOpen((v) => !v)} title="Notifications" aria-label="Notifications"
                  className="relative flex h-8 w-8 items-center justify-center rounded-md border border-[#d9d9d6] hover:bg-[#f7f7f5] dark:border-[#3a3a38] dark:hover:bg-[#1d1d1c]"
                >
                  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6" /><path d="M10 19a2 2 0 0 0 4 0" /></svg>
                  {unreadCount > 0 && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#b3261e]" />}
                </button>
                {notifOpen && (
                  <div className="animate-pop absolute right-0 top-full z-50 mt-2 w-[350px] max-w-[calc(100vw-24px)] rounded-2xl bg-white p-2 shadow-2xl ring-1 ring-black/10 dark:bg-[#222221] dark:ring-white/10">
                    <div className="flex items-center gap-2 px-3 py-2">
                      <span className="text-sm font-semibold">Notifications</span>
                      <span className="relative" ref={filterRef}>
                        <button type="button" onClick={() => setNotifFilterOpen((v) => !v)} className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[13px] text-[#73726c] hover:bg-[#f4f4f2] dark:text-[#a3a29b] dark:hover:bg-[#2c2c2b]" aria-expanded={notifFilterOpen}>
                          {notifFilter} <span aria-hidden>⌄</span>
                        </button>
                        {notifFilterOpen && (
                          <span className="animate-pop absolute left-0 top-full z-10 mt-1 block w-32 rounded-xl bg-white p-1 shadow-lg ring-1 ring-line dark:bg-[#2c2c2b] dark:ring-[#3a3a38]">
                            {(["All", "Unread", "Read"] as const).map((f) => (
                              <button key={f} type="button" onClick={() => { setNotifFilter(f); setNotifFilterOpen(false); }} className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] hover:bg-[#f4f4f2] dark:hover:bg-[#3a3a38] ${f === notifFilter ? "font-semibold" : ""}`}>
                                {f}
                                {f === notifFilter && <span aria-hidden>✓</span>}
                              </button>
                            ))}
                          </span>
                        )}
                      </span>
                      <button type="button" onClick={markAllRead} disabled={unreadCount === 0} className="ml-auto text-[13px] font-medium text-[#73726c] hover:text-[#1a1a1a] disabled:cursor-default disabled:opacity-40 dark:text-[#a3a29b] dark:hover:text-white">
                        Mark all as read
                      </button>
                    </div>
                    {visibleNotifs.length === 0 ? (
                      <div className="px-3 py-6 text-center text-sm text-[#73726c] dark:text-[#a3a29b]">
                        {notifFilter === "All" ? "No notifications yet" : notifFilter === "Unread" ? "No unread notifications" : "No read notifications"}
                      </div>
                    ) : (
                      <ul className="max-h-[50vh] space-y-1 overflow-y-auto">
                        {visibleNotifs.map((n) => (
                          <li key={n.id}>
                            <button
                              type="button"
                              onClick={() => void openNotification(n)}
                              className="block w-full rounded-xl bg-[#f7f7f5] px-3 py-2.5 text-left hover:bg-[#efefec] dark:bg-[#2c2c2b] dark:hover:bg-[#343432]"
                            >
                              <div className={`text-sm ${n.read ? "font-medium" : "font-semibold"}`}>{n.title}</div>
                              <div className="mt-0.5 text-xs text-[#73726c] dark:text-[#a3a29b]">{n.body}</div>
                              <div className="mt-1 text-[11px] text-[#73726c] dark:text-[#a3a29b]">{n.at}</div>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
              <Link
                href="/app/settings/account" title={userName} aria-label="Your account settings"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0a7a44] text-sm font-bold text-white"
              >
                {userInitials}
              </Link>
            </div>
          </div>
          {/* Mobile settings nav (AUD-145): the left rail is hidden below
              md, so the sections live here as a horizontal scroll row. */}
          <nav className="flex gap-1 overflow-x-auto border-b border-[#e7e7e4] px-3 py-2 md:hidden dark:border-[#2c2c2b]" aria-label="Settings sections">
            {ALL_ITEMS.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm ${
                  current.href === i.href
                    ? "bg-[#e9edf3] font-medium text-[#1a1a1a] dark:bg-[#2c2c2b] dark:text-white"
                    : "text-[#3c3b36] hover:bg-[#eef1f6] dark:text-[#c9c8c2] dark:hover:bg-[#232322]"
                }`}
              >
                {i.label}
              </Link>
            ))}
          </nav>
          <div className="px-3 py-5 sm:px-6">
            <div className="max-w-[1000px]">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
