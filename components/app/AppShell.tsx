"use client";
import Image from "next/image";
import { PackChip } from "@/components/billing/PackCard";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { creditWord, fmtCredits, isLowBalance, TOPUP_PACKS, UPGRADES } from "@/lib/pricing";
import type { ShellNotification } from "@/lib/shell-data";
import { BALANCE_UPDATED_EVENT } from "@/lib/shell-data";
import { GuideOverlay } from "./Guide";
import { useToasts } from "./Toasts";
import { usePopoverDismiss } from "./usePopoverDismiss";

export interface ShellData {
  userName: string;
  userEmail: string;
  role: string;
  workspaceName: string;
  balance: number;
  planName: string;
  monthlyGrant: number;
  notifications: ShellNotification[];
  guideDismissed: boolean;
}

type IconName =
  | "home"
  | "find"
  | "people"
  | "companies"
  | "orders"
  | "hub"
  | "calls"
  | "tasks"
  | "bell" | "conversations";

const ICON_PATHS: Record<IconName, React.ReactNode> = {
  home: (
    <>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M9 21v-6h6v6" />
    </>
  ),
  find: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  people: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />
    </>
  ),
  companies: (
    <>
      <path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" />
      <path d="M16 9h3a1 1 0 0 1 1 1v11" />
      <path d="M2 21h20" />
      <path d="M8 7h2M8 11h2M8 15h2M12 7h1M12 11h1M12 15h1" />
    </>
  ),
  orders: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
      <path d="m9 16 2 2 4-4" />
    </>
  ),
  hub: (
    <>
      <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z" />
      <path d="M18.5 15l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9.9-2.3z" />
    </>
  ),
  calls: (
    <>
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
    </>
  ),
  conversations: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </>
  ),
  tasks: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  bell: (
    <>
      <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </>
  ),
};

function Icon({ name, className = "h-4 w-4 shrink-0" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

function NavItem({ href, label, active, tag, icon }: { href: string; label: string; active?: boolean; tag?: string; icon: IconName }) {
  return (
    <Link
      href={href}
      title={label}
      className={`flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm md:justify-start ${active ? "bg-[#f0efec] font-medium dark:bg-[#2c2c2b]" : "hover:bg-[#f4f4f0] dark:hover:bg-[#232322]"}`}
    >
      <Icon name={icon} />
      <span className="hidden flex-1 md:inline">{label}</span>
      {tag === "Upgrade" && <span className="tag-upgrade hidden md:inline">Upgrade</span>}
      {tag === "Beta" && <span className="tag-beta hidden md:inline">Beta</span>}
    </Link>
  );
}

interface RailItem {
  href: string;
  label: string;
  icon: IconName;
  active?: boolean;
}

// AUD-266 SP-08 — the billing popover, shared by the full sidebar and
// the icon rail: avatar + workspace name, "X / Y credits available" +
// progress bar, two side-by-side actions (View usage / Upgrade to a
// paid plan). One component so the two shells can never drift apart.
function BillingPopover({ balance, monthlyGrant, workspaceName, planName, onClose, onTopup }: {
  balance: number; monthlyGrant: number; workspaceName: string; planName: string;
  onClose: () => void; onTopup: () => void;
}) {
  return (
    <div className="animate-pop absolute bottom-full left-0 z-50 mb-2 w-72 rounded-3xl bg-white p-4 shadow-2xl ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-[13px] font-bold text-white">
          {workspaceName.split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("")}
        </span>
        <div className="min-w-0">
          <div className="break-words font-semibold leading-tight">{workspaceName}</div>
          <div className="text-xs text-ink-soft dark:text-[#a3a29b]">{planName} plan</div>
        </div>
      </div>
      <div className="mt-3 text-sm">
        <span className="font-semibold">{fmtCredits(balance)}</span>
        <span className="text-ink-soft dark:text-[#a3a29b]"> / {fmtCredits(monthlyGrant)} credits available</span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-cream-dark dark:bg-[#2c2c2b]">
        <span
          className="block h-full rounded-full bg-accent"
          style={{ width: `${monthlyGrant > 0 ? Math.min(100, Math.max(0, (balance / monthlyGrant) * 100)) : 0}%` }}
        />
      </div>
      {balance > monthlyGrant && (
        <div className="mt-1.5 text-[13px] text-ink-soft dark:text-[#a3a29b]">
          Includes {fmtCredits(balance - monthlyGrant)} above your plan&apos;s {fmtCredits(monthlyGrant)} monthly credits.
        </div>
      )}
      <div className="mt-4 flex gap-2">
        <Link href="/app/settings/usage" onClick={onClose} className="flex-1 rounded-lg border border-line px-3 py-2 text-center text-sm font-medium hover:bg-cream dark:border-[#3a3a38] dark:hover:bg-[#2c2c2b]">View usage</Link>
        <Link href="/app/settings/billing/plan-selector" onClick={onClose} className="flex-1 rounded-lg bg-accent px-3 py-2 text-center text-sm font-medium text-white hover:bg-accent-dark">⚡ Upgrade to a paid plan</Link>
      </div>
      <button onClick={onTopup} className="mt-3 block w-full px-1 text-left text-[13px] font-medium text-accent hover:underline dark:text-[#4cc38a]">Buy more credits</button>
    </div>
  );
}

export default function AppShell({ data, children }: { data: ShellData; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { push } = useToasts();
  // One shared piece of state for every shell popover (find-leads flyout,
  // credits popover, profile menu, notifications panel, top-up modal):
  // opening one closes the others by construction, and usePopoverDismiss
  // gives all of them Escape + outside-click close.
  type Panel = "find" | "billing" | "ws" | "notif" | "topup";
  const [panel, setPanel] = useState<Panel | null>(null);
  const togglePanel = (p: Panel) => setPanel((cur) => (cur === p ? null : p));
  const findOpen = panel === "find";
  const billingOpen = panel === "billing";
  const wsOpen = panel === "ws";
  const notifOpen = panel === "notif";
  const topupOpen = panel === "topup";
  usePopoverDismiss(panel !== null, () => setPanel(null));
  const [findPos, setFindPos] = useState<{ top: number; left: number }>({ top: 96, left: 248 });
  const findBtnRef = useRef<HTMLButtonElement>(null);
  function toggleFind() {
    if (!findOpen) {
      const r = findBtnRef.current?.getBoundingClientRect();
      if (r) setFindPos({ top: r.top, left: r.right + 8 });
    }
    togglePanel("find");
  }
  const [guideOpen, setGuideOpen] = useState(false);
  const [balance, setBalance] = useState(data.balance);
  useEffect(() => { setBalance(data.balance); }, [data.balance]);
  // OBS-3: the sidebar balance is a page-load snapshot — a run charges
  // in a child view without re-rendering the shell, so the sidebar kept
  // showing the pre-run value until a reload. Runs publish the fresh
  // balance on BALANCE_UPDATED_EVENT; the shell applies it at once.
  useEffect(() => {
    const onBalance = (e: Event) => {
      const b = (e as CustomEvent<{ balance?: unknown }>).detail?.balance;
      if (typeof b === "number" && Number.isFinite(b)) setBalance(b);
    };
    window.addEventListener(BALANCE_UPDATED_EVENT, onBalance);
    return () => window.removeEventListener(BALANCE_UPDATED_EVENT, onBalance);
  }, []);
  // AUD-185: low = nearly exhausted relative to the plan's monthly grant
  // (lib/pricing isLowBalance). A fresh signup grant is never "low".
  const lowBalance = isLowBalance(balance, data.monthlyGrant);
  // Notifications carry persisted per-workspace read state (server-derived
  // list + NotificationRead rows); the panel filter and mark-as-read act on
  // this local copy and persist through /api/notifications/read.
  const [notifs, setNotifs] = useState(data.notifications);
  useEffect(() => { setNotifs(data.notifications); }, [data.notifications]);
  const [notifFilter, setNotifFilter] = useState<"All" | "Unread" | "Read">("All");
  const [notifFilterOpen, setNotifFilterOpen] = useState(false);
  // The filter menu is a popover inside the notifications popover: it gets
  // the same dismiss contract (Escape + outside pointerdown) scoped to its
  // own group, and it never survives the panel closing.
  usePopoverDismiss(notifFilterOpen, () => setNotifFilterOpen(false), "notif-filter");
  useEffect(() => { if (!notifOpen) setNotifFilterOpen(false); }, [notifOpen]);
  // Layered Escape (the TableView standard): with the filter menu open,
  // Escape closes only the menu; the panel's own Escape handler runs on
  // the next press. Capture phase + stopImmediatePropagation keeps the
  // shell-level dismiss listeners from also firing on the same press.
  useEffect(() => {
    if (!notifFilterOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopImmediatePropagation(); setNotifFilterOpen(false); }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [notifFilterOpen]);
  const unreadCount = notifs.filter((n) => !n.read).length;
  const visibleNotifs = notifs.filter((n) =>
    notifFilter === "All" ? true : notifFilter === "Unread" ? !n.read : n.read,
  );

  async function markRead(ids: string[]) {
    if (ids.length === 0) return;
    setNotifs((prev) => prev.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n)));
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    }).catch(() => { /* local state already reflects the action; server state resyncs on next load */ });
  }

  const isAudiences =
    pathname === "/app/companies" || pathname === "/app/people" || pathname === "/app/segments";
  const isRail =
    pathname.startsWith("/app/tables/") || pathname.startsWith("/app/find") || isAudiences;
  const hideHeader = pathname.startsWith("/app/find");
  // Settings is its own root chrome (Clay parity): under /app/settings the
  // shell renders no sidebar, no header and no guide - the settings layout's
  // own rail + top bar take over the whole viewport.
  const isSettings = pathname === "/app/settings" || pathname.startsWith("/app/settings/");
  // The onboarding guide only auto-opens on the surfaces it teaches.
  const guideSurface = pathname === "/app" || pathname.startsWith("/app/tables/");

  // Popovers never survive navigation - a panel left open on one page must
  // not sit over the next page intercepting its clicks.
  useEffect(() => { setPanel(null); }, [pathname ]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function topup(amount: number) {
    const res = await fetch("/api/workspace/topup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.ok && j.url) {
      // Credits are granted by the Stripe webhook once payment completes.
      window.location.href = j.url as string;
      return;
    }
    if (res.ok && typeof j.balance === "number") {
      setBalance(j.balance);
      setPanel(null);
      push("Credits added", `+${fmtCredits(amount)} credits. New balance: ${fmtCredits(j.balance)}.`);
      router.refresh();
    } else {
      push("Checkout not available", j.message || j.error || "Checkout is not available yet.");
    }
  }

  // AUD-292 (owner, 1 Dec): the customer rail holds ONLY the three
  // parts of the app — Find leads (which leads to Companies and
  // People), Meetings, Knowledge Hub — plus Home. Everything else
  // lives under Settings; Admin stays out of the customer app
  // entirely (owner-only at /admin, reached from the account menu).
  const railItems: RailItem[] = [
    { href: "/app", label: "Home", icon: "home", active: pathname === "/app" },
    { href: "/app/find/companies", label: "Find leads", icon: "find", active: pathname.startsWith("/app/find") },
    { href: "/app/companies", label: "Companies", icon: "companies", active: pathname === "/app/companies" },
    { href: "/app/people", label: "People", icon: "people", active: pathname === "/app/people" },
    { href: "/app/orders", label: "Meetings", icon: "orders", active: pathname.startsWith("/app/orders") },
    { href: "/app/calls", label: "Calls", icon: "calls", active: pathname.startsWith("/app/calls") },
    { href: "/app/conversations", label: "Conversations", icon: "conversations", active: pathname.startsWith("/app/conversations") },
    { href: "/app/tasks", label: "Tasks", icon: "tasks", active: pathname.startsWith("/app/tasks") },
    { href: "/app/knowledge-hub", label: "Knowledge Hub", icon: "hub", active: pathname.startsWith("/app/knowledge-hub") },
  ];

  if (isSettings) {
    return <div className="q-app min-h-screen bg-white dark:bg-[#141413]">{children}</div>;
  }

  return (
    <div className="q-app flex min-h-screen overflow-x-clip bg-white dark:bg-[#141413] dark:text-[#f2f1ec]">
      {isRail ? (
        <aside className="sticky top-0 z-40 flex h-screen w-[52px] shrink-0 flex-col items-center border-r border-line bg-white py-3 dark:border-[#2c2c2b] dark:bg-[#191918]">
          <Link href="/app" title="BeeBlast" className="mb-3 flex items-center justify-center">
            {/* AUD-173: the rail mark is above the fold on every app page — preload it. */}
            <Image src="/brand/quarry-mark.webp" alt="BeeBlast" width={64} height={58} className="h-[26px] w-[26px] rounded object-contain" priority />
          </Link>
          <nav className="flex flex-1 flex-col items-center gap-0.5 overflow-y-auto">
            {railItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                title={item.label}
                className={`flex h-9 w-9 items-center justify-center rounded-md ${item.active ? "bg-[#f0efec] dark:bg-[#2c2c2b]" : "hover:bg-[#f4f4f0] dark:hover:bg-[#232322]"}`}
              >
                <Icon name={item.icon} />
              </Link>
            ))}
          </nav>
          {/* AUD-266 SP-08 — the rail hid the balance entirely: table and
              audience pages showed only "Upgrade your plan". The rail
              carries the same credits button + billing popover as the
              full sidebar (one shared BillingPopover, above). */}
          <div className="relative mt-3 px-1" data-popover>
            <button
              onClick={() => togglePanel("billing")}
              title={`${fmtCredits(balance)} ${creditWord(balance)}${lowBalance ? " — Low balance" : ""}`}
              className="flex w-full flex-col items-center rounded-md px-0.5 py-1.5 hover:bg-[#f4f4f0] dark:hover:bg-[#232322]"
            >
              <span className={`text-[11px] font-semibold leading-tight ${lowBalance ? "text-[#b3261e]" : ""}`}>{fmtCredits(balance)}</span>
              <span className="text-[9px] leading-tight text-ink-soft dark:text-[#a3a29b]">credits</span>
            </button>
            {billingOpen && (
              <BillingPopover balance={balance} monthlyGrant={data.monthlyGrant} workspaceName={data.workspaceName} planName={data.planName} onClose={() => setPanel(null)} onTopup={() => setPanel("topup")} />
            )}
          </div>
          <Link
            href="/app/settings"
            title={data.userName}
            className="mt-3 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-bold text-white"
          >
            {data.userName.charAt(0).toUpperCase()}
          </Link>
        </aside>
      ) : (
        <aside className="sticky top-0 z-40 flex h-screen w-[52px] shrink-0 flex-col border-r border-line bg-white px-1.5 py-4 dark:border-[#2c2c2b] dark:bg-[#191918] md:w-[224px] md:px-3">
          <Link href="/app" className="mb-4 flex items-center justify-center gap-2 px-1 md:justify-start">
            {/* AUD-173: the sidebar mark is above the fold on every app page — preload it. */}
            <Image src="/brand/quarry-mark.webp" alt="BeeBlast" width={64} height={58} className="h-[26px] w-[26px] rounded object-contain" priority />
            <span className="hidden text-lg font-extrabold tracking-tight md:inline">BeeBlast</span>
          </Link>
          <nav className="flex-1 space-y-0.5 overflow-y-auto">
            <NavItem href="/app" label="Home" icon="home" active={pathname === "/app"} />
            <div data-popover>
              <button
                ref={findBtnRef}
                onClick={toggleFind}
                title="Find leads"
                className="flex w-full items-center justify-center gap-2 rounded-md px-3 py-1.5 text-left text-sm hover:bg-[#f4f4f0] dark:hover:bg-[#232322] md:justify-start"
              >
                <Icon name="find" />
                <span className="hidden flex-1 md:inline">Find leads</span><span className="hidden md:inline">▾</span>
              </button>
            </div>
            {/* AUD-292: one flat list — the three parts of the app.
                Find leads leads to Companies and People; Meetings and
                the Knowledge Hub are their own parts. Settings is
                reached from the account menu below; Help lives under
                Settings; Admin is not part of the customer app. */}
            <NavItem href="/app/companies" label="Companies" icon="companies" active={pathname === "/app/companies"} />
            <NavItem href="/app/people" label="People" icon="people" active={pathname === "/app/people"} />
            <NavItem href="/app/orders" label="Meetings" icon="orders" active={pathname.startsWith("/app/orders")} />
            <NavItem href="/app/calls" label="Calls" icon="calls" active={pathname.startsWith("/app/calls")} />
            <NavItem href="/app/conversations" label="Conversations" icon="conversations" active={pathname.startsWith("/app/conversations")} />
            <NavItem href="/app/tasks" label="Tasks" icon="tasks" active={pathname.startsWith("/app/tasks")} />
            <NavItem href="/app/knowledge-hub" label="Knowledge Hub" icon="hub" active={pathname.startsWith("/app/knowledge-hub")} />
          </nav>

          {/* Credits button + shared BillingPopover (Clay billing-popover
              structure: avatar + workspace name, "X / Y credits
              available" + progress bar, two side-by-side actions). */}
          <div className="relative mt-3 px-1" data-popover>
            <button onClick={() => togglePanel("billing")} title={`${fmtCredits(balance)} ${creditWord(balance)}`} className="flex w-full items-center justify-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-[#f4f4f0] dark:hover:bg-[#232322] md:justify-start">
              <span className="hidden text-sm font-semibold md:inline">{fmtCredits(balance)} {creditWord(balance)}</span>
              <span className="text-sm font-semibold md:hidden">{fmtCredits(balance)}</span>
              {lowBalance && <span className="hidden text-[11px] font-semibold text-[#b3261e] md:inline">Low balance</span>}
              <span className="ml-auto hidden text-ink-soft md:inline">⌄</span>
            </button>
            {billingOpen && (
              <BillingPopover balance={balance} monthlyGrant={data.monthlyGrant} workspaceName={data.workspaceName} planName={data.planName} onClose={() => setPanel(null)} onTopup={() => setPanel("topup")} />
            )}
          </div>

          {/* Workspace switcher / user menu */}
          <div className="relative mt-3" data-popover>
            <button onClick={() => togglePanel("ws")} className="flex w-full items-center justify-center gap-2.5 rounded-md px-2 py-2 hover:bg-[#f4f4f0] dark:hover:bg-[#232322] md:justify-start">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-white">
                {data.userName.charAt(0).toUpperCase()}
              </span>
              <span className="hidden min-w-0 text-left md:block">
                <span className="block truncate text-sm font-semibold">{data.userName}</span>
                <span className="block truncate text-xs text-ink-soft">{data.workspaceName}</span>
              </span>
              <span className="ml-auto hidden text-ink-soft md:inline">⌄</span>
            </button>
            {wsOpen && (
              <div className="animate-pop absolute bottom-full left-0 z-50 mb-2 w-72 rounded-3xl bg-white p-2 shadow-2xl ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]">
                <div className="min-w-0 px-3 py-2">
                  <div className="break-words text-sm font-semibold">{data.userName}</div>
                  <div className="break-all text-xs text-ink-soft dark:text-[#a3a29b]">{data.userEmail}</div>
                  <div className="mt-0.5 break-words text-xs text-ink-soft dark:text-[#a3a29b]">{data.workspaceName}</div>
                </div>
                <Link href="/app/settings" onClick={() => setPanel(null)} className="block rounded-xl px-3 py-2 text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">Settings</Link>
                <Link href="/app/settings/usage" onClick={() => setPanel(null)} className="block rounded-xl px-3 py-2 text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">View usage</Link>
                <Link href="/app/settings/billing" onClick={() => setPanel(null)} className="block rounded-xl px-3 py-2 text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">View plan options</Link>
                {data.role === "admin" && (
                  <Link href="/admin" onClick={() => setPanel(null)} className="block rounded-xl px-3 py-2 text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">Admin</Link>
                )}
                <button onClick={logout} className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">Log out</button>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Main column */}
      <div className="min-w-0 flex-1">
        {!hideHeader && (
          <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-white px-3 py-2 dark:border-[#2c2c2b] dark:bg-[#141413] sm:px-5">
            <div className="ml-auto flex items-center gap-2">
              {/* SP-21(b): this header is the signed-in app shell — a plan
                  upgrade goes to in-app Plan & billing, never the public
                  /pricing page (which shows "Log in" and no way back). */}
              <Link href="/app/settings/billing" className="whitespace-nowrap rounded-md bg-accent px-2.5 py-1.5 text-[13px] font-medium text-white hover:bg-accent-dark sm:px-3.5 sm:text-sm">
                Upgrade your plan
              </Link>
              <button data-popover onClick={() => togglePanel("notif")} title="Notifications" className="relative flex h-8 w-8 items-center justify-center rounded-md border border-line bg-white hover:bg-[#f7f7f5] dark:bg-[#222221] dark:border-[#2c2c2b] dark:hover:bg-[#2c2c2b]">
                <Icon name="bell" />
                {unreadCount > 0 && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#b3261e]" />}
              </button>
              <button onClick={() => { setPanel(null); setGuideOpen(true); }} title="Help - open the guide" className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-white hover:bg-[#f7f7f5] dark:bg-[#222221] dark:border-[#2c2c2b] dark:hover:bg-[#2c2c2b]">?</button>
            </div>
          </header>
        )}
        <main className={isAudiences ? "" : "px-3 py-5 sm:px-5"}>{children}</main>
      </div>

      {/* Notifications panel - Clay structure (Addendum 3): a ~350px card
          anchored top-right under the header, an "All ⌄" filter that really
          filters (All / Unread / Read) and "Mark all as read" that persists
          per-workspace read state. Content = real ledger + order events. */}
      {notifOpen && (
        <>
          {/* SW-07: no full-screen backdrop here. The old invisible
              inset-0 layer sat above the header (z-30), so while the
              panel was open the bell and the "?" button were not
              clickable as themselves — clicks landed on the backdrop
              and the toggle looked dead. Dismissal is already the
              shared contract: usePopoverDismiss closes on Escape and
              on any click outside [data-popover], and the bell carries
              data-popover, so the bell now toggles the panel open AND
              closed and "?" stays reachable. */}
          <div data-popover className="animate-pop fixed right-3 top-[52px] z-[70] flex max-h-[min(560px,calc(100vh-64px))] w-[350px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]">
            <div className="flex items-center gap-2 px-4 pb-2 pt-3.5">
              <div className="text-sm font-semibold">Notifications</div>
              <div className="relative" data-popover="notif-filter">
                <button
                  onClick={() => setNotifFilterOpen((v) => !v)}
                  className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[13px] text-ink-soft hover:bg-cream dark:text-[#a3a29b] dark:hover:bg-[#2c2c2b]"
                  aria-expanded={notifFilterOpen}
                >
                  {notifFilter} <span aria-hidden>⌄</span>
                </button>
                {notifFilterOpen && (
                  <div className="animate-pop absolute left-0 top-full z-10 mt-1 w-32 rounded-xl bg-white p-1 shadow-lg ring-1 ring-line dark:bg-[#2c2c2b] dark:ring-[#3a3a38]">
                    {(["All", "Unread", "Read"] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => { setNotifFilter(f); setNotifFilterOpen(false); }}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] hover:bg-cream dark:hover:bg-[#3a3a38] ${f === notifFilter ? "font-semibold" : ""}`}
                      >
                        {f}
                        {f === notifFilter && <span aria-hidden>✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                onClick={() => markRead(notifs.filter((n) => !n.read).map((n) => n.id))}
                disabled={unreadCount === 0}
                className="ml-auto text-[13px] font-medium text-ink-soft hover:text-ink disabled:cursor-default disabled:opacity-40 dark:text-[#a3a29b] dark:hover:text-white"
              >
                Mark all as read
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
              {visibleNotifs.length === 0 ? (
                notifFilter === "All" ? (
                  <div className="px-4 py-14 text-center">
                    <div className="text-sm font-semibold">No notifications yet</div>
                    <div className="mt-1 text-[13px] text-ink-soft dark:text-[#a3a29b]">We&apos;ll let you know when we&apos;ve got something new for you.</div>
                  </div>
                ) : (
                  <div className="px-4 py-14 text-center text-sm text-ink-soft dark:text-[#a3a29b]">
                    {notifFilter === "Unread" ? "No unread notifications" : "No read notifications"}
                  </div>
                )
              ) : (
                <ul className="space-y-1">
                  {visibleNotifs.map((n) => (
                    <li key={n.id}>
                      <button
                        // SP-17 (1 Dec 2026): a notification takes the user
                        // where it points (order -> its order page,
                        // low-balance / ledger -> Usage). Clicking one used
                        // to only mark it read and go nowhere - a dead end.
                        onClick={() => { if (!n.read) void markRead([n.id]); setPanel(null); router.push(n.href); }}
                        className="block w-full rounded-xl px-3 py-2.5 text-left hover:bg-cream dark:hover:bg-[#2c2c2b]"
                      >
                        <span className="flex items-start gap-2">
                          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-[#b3261e]"}`} aria-hidden />
                          <span className="min-w-0">
                            <span className={`block text-sm ${n.read ? "font-medium" : "font-semibold"}`}>{n.title}</span>
                            <span className="mt-0.5 block text-xs text-ink-soft dark:text-[#a3a29b]">{n.body}</span>
                            <span className="mt-1 block text-[11px] text-ink-soft dark:text-[#a3a29b]">{n.at}</span>
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}

      {/* Top-up modal - packs from lib/pricing.ts TOPUP_PACKS; payment goes
          through Stripe Checkout and credits land via the webhook. */}
      {topupOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setPanel(null)} />
          <div data-popover className="modal-panel relative w-full max-w-sm p-6">
            <div className="font-bold">Buy more credits</div>
            <p className="mt-1 text-sm text-ink-soft dark:text-[#a3a29b]">1 credit = $0.10. You pay through secure checkout and the credits are added as soon as the payment completes.</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {TOPUP_PACKS.map((p) => (
                <PackChip key={p.credits} pack={p} onAction={topup} />
              ))}
            </div>
            <button onClick={() => setPanel(null)} className="btn-app mt-4 w-full">Close</button>
          </div>
        </div>
      )}

      {/* Find leads flyout - Clay shot 06. Rendered at root level with fixed
          positioning: inside the scrolling nav it would be clipped. */}
      {findOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setPanel(null)} />
          <div
            data-popover
            className="animate-pop fixed z-50 w-80 rounded-3xl bg-white p-4 shadow-2xl ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]"
            style={{ top: findPos.top, left: findPos.left }}
          >
            <div className="text-xs font-bold uppercase tracking-wider text-ink-soft dark:text-[#a3a29b]">Get started with Audiences</div>
            <div className="mt-1 font-semibold">Find, add, or import data</div>
            <div className="mt-3 space-y-1">
              <Link href="/app/find/companies" onClick={() => setPanel(null)} className="block rounded-2xl px-3 py-2 hover:bg-cream dark:hover:bg-[#2c2c2b]">
                <div className="text-sm font-semibold">Find companies</div>
                <div className="text-xs text-ink-soft dark:text-[#a3a29b]">Build a one-time list of companies that match your filters.</div>
              </Link>
              <Link href="/app/find/people" onClick={() => setPanel(null)} className="block rounded-2xl px-3 py-2 hover:bg-cream dark:hover:bg-[#2c2c2b]">
                <div className="text-sm font-semibold">Find people</div>
                <div className="text-xs text-ink-soft dark:text-[#a3a29b]">Build a one-time list of people that match your filters.</div>
              </Link>
              <Link href="/app/import" onClick={() => setPanel(null)} className="block rounded-2xl px-3 py-2 hover:bg-cream dark:hover:bg-[#2c2c2b]">
                <div className="text-sm font-semibold">CSV file</div>
                <div className="text-xs text-ink-soft dark:text-[#a3a29b]">Upload a CSV of people or companies and turn it into a table.</div>
              </Link>
              <Link href="/app/import" onClick={() => setPanel(null)} className="block rounded-2xl px-3 py-2 hover:bg-cream dark:hover:bg-[#2c2c2b]">
                <div className="text-sm font-semibold">BeeBlast table</div>
                <div className="text-xs text-ink-soft dark:text-[#a3a29b]">Pull rows from an existing table as a one-time import.</div>
              </Link>
              <Link href="/integrations" onClick={() => setPanel(null)} className="block rounded-2xl px-3 py-2 hover:bg-cream dark:hover:bg-[#2c2c2b]">
                <div className="text-sm font-semibold">Browse all sources</div>
                <div className="text-xs text-ink-soft dark:text-[#a3a29b]">Every data source BeeBlast routes to, on the integrations page.</div>
              </Link>
            </div>
            <div className="mt-3 border-t border-line pt-3 dark:border-[#2c2c2b]">
              <div className="text-xs font-bold uppercase tracking-wider text-ink-soft dark:text-[#a3a29b]">Search directly</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Link href="/app/find/people" onClick={() => setPanel(null)} className="rounded-md bg-[#efede8] px-2.5 py-1 text-xs font-medium dark:bg-[#2c2c2b]">People</Link>
                <Link href="/app/find/companies" onClick={() => setPanel(null)} className="rounded-md bg-[#efede8] px-2.5 py-1 text-xs font-medium dark:bg-[#2c2c2b]">Companies</Link>
                <Link href="/app/find/companies?variant=jobs" onClick={() => setPanel(null)} className="rounded-md bg-[#efede8] px-2.5 py-1 text-xs font-medium dark:bg-[#2c2c2b]">Jobs</Link>
                <Link href="/app/find/companies?variant=local" onClick={() => setPanel(null)} className="rounded-md bg-[#efede8] px-2.5 py-1 text-xs font-medium dark:bg-[#2c2c2b]">Local businesses</Link>
                <Link href="/app/find/companies?variant=lookalikes" onClick={() => setPanel(null)} className="rounded-md bg-[#efede8] px-2.5 py-1 text-xs font-medium dark:bg-[#2c2c2b]">Company lookalikes</Link>
              </div>
            </div>
          </div>
        </>
      )}

      <GuideOverlay
        forceOpen={guideOpen}
        onClose={() => setGuideOpen(false)}
        dismissed={data.guideDismissed}
        surfaceAllowed={guideSurface}
      />
    </div>
  );
}
