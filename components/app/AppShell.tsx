"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { fmtCredits, LOW_BALANCE_THRESHOLD, TOPUP_PACKS, UPGRADES } from "@/lib/pricing";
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
  notifications: Array<{ id: string; title: string; body: string; at: string }>;
  guideDismissed: boolean;
}

type IconName =
  | "home"
  | "find"
  | "people"
  | "companies"
  | "api"
  | "orders"
  | "exports"
  | "usage"
  | "settings"
  | "help"
  | "admin"
  | "key"
  | "bell";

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
  api: (
    <>
      <path d="m8 6-6 6 6 6M16 6l6 6-6 6" />
    </>
  ),
  orders: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
      <path d="m9 16 2 2 4-4" />
    </>
  ),
  exports: (
    <>
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M4 19h16v2H4z" />
    </>
  ),
  usage: (
    <>
      <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5A2.5 2.5 0 1 1 12 12.5V14" />
      <path d="M12 17.5h.01" />
    </>
  ),
  admin: (
    <>
      <path d="M12 3l8 3v6c0 4.5-3.2 7.7-8 9-4.8-1.3-8-4.5-8-9V6l8-3z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15" r="4.5" />
      <path d="m11.2 11.8 9-9M17 6l3 3M14 9l2.5 2.5" />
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
      className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm ${active ? "bg-[#f0efec] font-medium dark:bg-[#2c2c2b]" : "hover:bg-[#f4f4f0] dark:hover:bg-[#232322]"}`}
    >
      <Icon name={icon} />
      <span className="flex-1">{label}</span>
      {tag === "Upgrade" && <span className="tag-upgrade">Upgrade</span>}
      {tag === "Beta" && <span className="tag-beta">Beta</span>}
    </Link>
  );
}

interface RailItem {
  href: string;
  label: string;
  icon: IconName;
  active?: boolean;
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

  const isAudiences =
    pathname === "/app/companies" || pathname === "/app/people" || pathname === "/app/segments";
  const isRail =
    pathname.startsWith("/app/tables/") || pathname.startsWith("/app/find") || pathname === "/app/api-cli" || isAudiences;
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

  const railItems: RailItem[] = [
    { href: "/app", label: "Home", icon: "home", active: pathname === "/app" },
    { href: "/app/find/companies", label: "Find leads", icon: "find", active: pathname.startsWith("/app/find") },
    { href: "/app/people", label: "People", icon: "people", active: pathname === "/app/people" },
    { href: "/app/companies", label: "Companies", icon: "companies", active: pathname === "/app/companies" },
    { href: "/app/api-cli", label: "API and CLI", icon: "api", active: pathname === "/app/api-cli" },
    { href: "/app/orders", label: "Upgrade orders", icon: "orders", active: pathname === "/app/orders" },
    { href: "/app/exports", label: "Exports", icon: "exports", active: pathname === "/app/exports" },
    { href: "/app/usage", label: "Usage", icon: "usage", active: pathname === "/app/usage" },
    { href: "/app/settings", label: "Settings", icon: "settings", active: pathname === "/app/settings" },
    ...(data.role === "admin" ? [{ href: "/admin", label: "Admin", icon: "admin" as IconName }] : []),
  ];

  if (isSettings) {
    return <div className="q-app min-h-screen bg-white dark:bg-[#141413]">{children}</div>;
  }

  return (
    <div className="q-app flex min-h-screen bg-white dark:bg-[#141413] dark:text-[#f2f1ec]">
      {isRail ? (
        <aside className="sticky top-0 flex h-screen w-[52px] shrink-0 flex-col items-center border-r border-line bg-white py-3 dark:border-[#2c2c2b] dark:bg-[#191918]">
          <Link href="/app" title="Quarry" className="mb-3 flex items-center justify-center">
            <Image src="/brand/quarry-mark.webp" alt="Quarry" width={26} height={26} className="h-[26px] w-[26px] rounded" />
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
            <button
              onClick={() => { setPanel(null); setGuideOpen(true); }}
              title="Help"
              className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-[#f4f4f0] dark:hover:bg-[#232322]"
            >
              <Icon name="help" />
            </button>
          </nav>
          <Link
            href="/app/settings"
            title={data.userName}
            className="mt-3 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-bold text-white"
          >
            {data.userName.charAt(0).toUpperCase()}
          </Link>
        </aside>
      ) : (
        <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-line bg-white px-3 py-4 dark:border-[#2c2c2b] dark:bg-[#191918]">
          <Link href="/app" className="mb-4 flex items-center gap-2 px-1">
            <Image src="/brand/quarry-mark.webp" alt="Quarry" width={26} height={26} className="h-[26px] w-[26px] rounded" />
            <span className="text-lg font-extrabold tracking-tight">Quarry</span>
          </Link>
          <nav className="flex-1 space-y-0.5 overflow-y-auto">
            <NavItem href="/app" label="Home" icon="home" active={pathname === "/app"} />
            <div data-popover>
              <button
                ref={findBtnRef}
                onClick={toggleFind}
                className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-sm hover:bg-[#f4f4f0] dark:hover:bg-[#232322]"
              >
                <Icon name="find" />
                <span className="flex-1">Find leads</span><span>▾</span>
              </button>
            </div>
            <div className="px-3 pb-1 pt-4 text-[11px] font-bold text-ink-soft dark:text-[#a3a29b]">Audiences</div>
            <NavItem href="/app/people" label="People" icon="people" active={pathname === "/app/people"} />
            <NavItem href="/app/companies" label="Companies" icon="companies" active={pathname === "/app/companies"} />
            <div className="px-3 pb-1 pt-4 text-[11px] font-bold text-ink-soft dark:text-[#a3a29b]">Workspace</div>
            <NavItem href="/app/orders" label="Upgrade orders" icon="orders" active={pathname === "/app/orders"} />
            <NavItem href="/app/exports" label="Exports" icon="exports" active={pathname === "/app/exports"} />
            <NavItem href="/app/api-cli" label="API and CLI" icon="api" active={pathname === "/app/api-cli"} />
            <NavItem href="/app/usage" label="Usage" icon="usage" active={pathname === "/app/usage"} />
            <NavItem href="/app/settings" label="Settings" icon="settings" active={pathname === "/app/settings"} />
            <button onClick={() => { setPanel(null); setGuideOpen(true); }} className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-sm hover:bg-[#f4f4f0] dark:hover:bg-[#232322]">
              <Icon name="help" />
              <span className="flex-1">Help</span>
            </button>
            {data.role === "admin" && <NavItem href="/admin" label="Admin" icon="admin" />}
          </nav>

          {/* Credits - compact balance line + popover (PROVISIONAL: Clay billing popover not yet captured) */}
          <div className="relative mt-3 px-1" data-popover>
            <button onClick={() => togglePanel("billing")} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-[#f4f4f0] dark:hover:bg-[#232322]">
              <span className="text-sm font-semibold">{fmtCredits(balance)} credits</span>
              {balance < LOW_BALANCE_THRESHOLD && <span className="text-[11px] font-semibold text-[#b3261e]">Low balance</span>}
              <span className="ml-auto text-ink-soft">⌄</span>
            </button>
            {billingOpen && (
              <div className="animate-pop absolute bottom-full left-0 z-50 mb-2 w-72 rounded-3xl bg-white p-4 shadow-2xl ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]">
                <div className="break-words font-semibold">{data.workspaceName}</div>
                <div className="mt-1 text-sm text-ink-soft dark:text-[#a3a29b]">{fmtCredits(balance)} credits available</div>
                <div className="mt-3 space-y-1">
                  <button onClick={() => setPanel("topup")} className="block w-full rounded-xl px-2 py-1.5 text-left text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">Buy more credits</button>
                  <Link href="/app/usage" onClick={() => setPanel(null)} className="block rounded-xl px-2 py-1.5 text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">View usage</Link>
                  <Link href="/pricing" onClick={() => setPanel(null)} className="block rounded-xl px-2 py-1.5 text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">View plan options</Link>
                </div>
              </div>
            )}
          </div>

          {/* Workspace switcher / user menu */}
          <div className="relative mt-3" data-popover>
            <button onClick={() => togglePanel("ws")} className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 hover:bg-[#f4f4f0] dark:hover:bg-[#232322]">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-bold text-white">
                {data.userName.charAt(0).toUpperCase()}
              </span>
              <span className="min-w-0 text-left">
                <span className="block truncate text-sm font-semibold">{data.userName}</span>
                <span className="block truncate text-xs text-ink-soft">{data.workspaceName}</span>
              </span>
              <span className="ml-auto text-ink-soft">⌄</span>
            </button>
            {wsOpen && (
              <div className="animate-pop absolute bottom-full left-0 z-50 mb-2 w-72 rounded-3xl bg-white p-2 shadow-2xl ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]">
                <div className="min-w-0 px-3 py-2">
                  <div className="break-words text-sm font-semibold">{data.userName}</div>
                  <div className="break-all text-xs text-ink-soft dark:text-[#a3a29b]">{data.userEmail}</div>
                  <div className="mt-0.5 break-words text-xs text-ink-soft dark:text-[#a3a29b]">{data.workspaceName}</div>
                </div>
                <Link href="/app/settings" onClick={() => setPanel(null)} className="block rounded-xl px-3 py-2 text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">Settings</Link>
                <Link href="/app/usage" onClick={() => setPanel(null)} className="block rounded-xl px-3 py-2 text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">View usage</Link>
                <Link href="/pricing" onClick={() => setPanel(null)} className="block rounded-xl px-3 py-2 text-sm hover:bg-cream dark:hover:bg-[#2c2c2b]">View plan options</Link>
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
          <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-white px-5 py-2 dark:border-[#2c2c2b] dark:bg-[#141413]">
            <div className="ml-auto flex items-center gap-2">
              <Link href="/pricing" className="rounded-md bg-accent px-3.5 py-1.5 text-sm font-medium text-white hover:bg-accent-dark">
                Upgrade your plan
              </Link>
              <Link href="/app/api-cli" title="API and CLI" className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-white hover:bg-[#f7f7f5] dark:bg-[#222221] dark:border-[#2c2c2b] dark:hover:bg-[#2c2c2b]">
                <Icon name="key" />
              </Link>
              <button data-popover onClick={() => togglePanel("notif")} title="Notifications" className="relative flex h-8 w-8 items-center justify-center rounded-md border border-line bg-white hover:bg-[#f7f7f5] dark:bg-[#222221] dark:border-[#2c2c2b] dark:hover:bg-[#2c2c2b]">
                <Icon name="bell" />
                {data.notifications.length > 0 && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#b3261e]" />}
              </button>
              <button onClick={() => { setPanel(null); setGuideOpen(true); }} title="Help - open the guide" className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-white hover:bg-[#f7f7f5] dark:bg-[#222221] dark:border-[#2c2c2b] dark:hover:bg-[#2c2c2b]">?</button>
            </div>
          </header>
        )}
        <main className={isAudiences ? "" : "px-5 py-5"}>{children}</main>
      </div>

      {/* Notifications panel - Clay chrome; content = real ledger + order events */}
      {notifOpen && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-ink/30" onClick={() => setPanel(null)} />
          <div data-popover className="animate-slide-in absolute right-0 top-0 flex h-full w-96 flex-col bg-white shadow-2xl dark:bg-[#1d1d1c]">
            <div className="flex items-center justify-between border-b border-line px-5 py-4 dark:border-[#2c2c2b]">
              <div className="font-bold">Notifications</div>
              <button onClick={() => setPanel(null)} className="rounded-md border border-line bg-white px-3 py-1 text-sm dark:bg-[#2c2c2b] dark:border-[#3a3a38]">Close</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {data.notifications.length === 0 ? (
                <div className="py-16 text-center text-sm text-ink-soft dark:text-[#a3a29b]">No notifications</div>
              ) : (
                <ul className="space-y-2">
                  {data.notifications.map((n) => (
                    <li key={n.id} className="rounded-2xl bg-cream p-3.5 ring-1 ring-line dark:bg-[#222221] dark:ring-[#2c2c2b]">
                      <div className="text-sm font-semibold">{n.title}</div>
                      <div className="mt-0.5 text-xs text-ink-soft dark:text-[#a3a29b]">{n.body}</div>
                      <div className="mt-1 text-[11px] text-ink-soft dark:text-[#a3a29b]">{n.at}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Top-up modal - packs from lib/pricing.ts TOPUP_PACKS; payment goes
          through Stripe Checkout and credits land via the webhook. */}
      {topupOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setPanel(null)} />
          <div data-popover className="relative w-full max-w-sm rounded-[24px] bg-white p-6 shadow-2xl dark:bg-[#222221]">
            <div className="font-bold">Buy more credits</div>
            <p className="mt-1 text-sm text-ink-soft dark:text-[#a3a29b]">1 credit = $0.10. You pay through secure checkout and the credits are added as soon as the payment completes.</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {TOPUP_PACKS.map((p) => (
                <button key={p.credits} onClick={() => topup(p.credits)} className="rounded-2xl bg-cream px-3 py-3 text-sm font-semibold ring-1 ring-line hover:bg-cream-dark dark:bg-[#2c2c2b] dark:ring-[#3a3a38] dark:hover:bg-[#3a3a38]">
                  +{fmtCredits(p.credits)}
                </button>
              ))}
            </div>
            <button onClick={() => setPanel(null)} className="mt-4 w-full rounded-md border border-line bg-white py-1.5 text-sm font-medium dark:bg-[#2c2c2b] dark:border-[#3a3a38]">Close</button>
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
                <div className="text-sm font-semibold">Quarry table</div>
                <div className="text-xs text-ink-soft dark:text-[#a3a29b]">Pull rows from an existing table as a one-time import.</div>
              </Link>
              <Link href="/integrations" onClick={() => setPanel(null)} className="block rounded-2xl px-3 py-2 hover:bg-cream dark:hover:bg-[#2c2c2b]">
                <div className="text-sm font-semibold">Browse all sources</div>
                <div className="text-xs text-ink-soft dark:text-[#a3a29b]">Every data source Quarry routes to, on the integrations page.</div>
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
