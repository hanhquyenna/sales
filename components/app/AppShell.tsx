"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { fmtCredits, LOW_BALANCE_THRESHOLD, UPGRADES } from "@/lib/pricing";
import { GuideOverlay } from "./Guide";
import { useToasts } from "./Toasts";

export interface ShellData {
  userName: string;
  userEmail: string;
  role: string;
  workspaceName: string;
  balance: number;
  planName: string;
  notifications: Array<{ id: string; title: string; body: string; at: string }>;
}

type IconName =
  | "home"
  | "find"
  | "people"
  | "companies"
  | "signals"
  | "ads"
  | "sequencer"
  | "agents"
  | "workflows"
  | "agentUsers"
  | "api"
  | "orders"
  | "exports"
  | "trash"
  | "settings"
  | "aiContext"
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
  signals: <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" />,
  ads: (
    <>
      <path d="m3 11 18-6-4 14-6-4-3 5v-6l-5-3z" />
      <path d="M11 15l-3 5" />
    </>
  ),
  sequencer: (
    <>
      <path d="M4 6h13M4 12h13M4 18h9" />
      <path d="m15 15 3 3-3 3" />
    </>
  ),
  agents: (
    <>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" />
      <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
    </>
  ),
  workflows: (
    <>
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="9" r="2.5" />
      <path d="M6 8.5v7M18 11.5c0 3-5 2-8 3.5" />
    </>
  ),
  agentUsers: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5" />
      <circle cx="17.5" cy="9" r="2.5" />
      <path d="M16 14.7c3 .3 5.5 2 5.5 5.3" />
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
  trash: (
    <>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14" />
      <path d="M10 11v6M14 11v6" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z" />
    </>
  ),
  aiContext: (
    <>
      <path d="M6 2h9l5 5v15H6z" />
      <path d="M14 2v6h6M9 13h6M9 17h6" />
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
      strokeWidth={1.8}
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
      className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ${active ? "bg-[#e2f4e8] font-semibold" : "hover:bg-[#f4f4f0]"}`}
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
  const [findOpen, setFindOpen] = useState(false);
  const [billingOpen, setBillingOpen] = useState(false);
  const [wsOpen, setWsOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [topupOpen, setTopupOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [balance, setBalance] = useState(data.balance);

  const isRail =
    pathname.startsWith("/app/tables/") || pathname.startsWith("/app/find") || pathname === "/app/api-cli";
  const hideHeader = pathname.startsWith("/app/find");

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
    if (res.ok) {
      setBalance(j.balance);
      setTopupOpen(false);
      push("Credits added (demo)", `+${fmtCredits(amount)} credits — no real money was charged. New balance: ${fmtCredits(j.balance)}.`);
      router.refresh();
    } else {
      push("Could not add credits", j.error || "");
    }
  }

  const demoSoon = (label: string) => push(label, "This section isn't part of v1 — it has been removed from the main navigation.");

  const railItems: RailItem[] = [
    { href: "/app", label: "Home", icon: "home", active: pathname === "/app" },
    { href: "/app/find/companies", label: "Find leads", icon: "find", active: pathname.startsWith("/app/find") },
    { href: "/app/people", label: "People", icon: "people", active: pathname === "/app/people" },
    { href: "/app/companies", label: "Companies", icon: "companies", active: pathname === "/app/companies" },
    { href: "/app/section/signals", label: "Signals", icon: "signals" },
    { href: "/app/section/ads", label: "Ads", icon: "ads" },
    { href: "/app/section/sequencer", label: "Sequencer", icon: "sequencer" },
    { href: "/app/section/agents", label: "Agents", icon: "agents" },
    { href: "/app/section/workflows", label: "Workflows", icon: "workflows" },
    { href: "/app/section/agent-users", label: "Agent users", icon: "agentUsers" },
    { href: "/app/api-cli", label: "API and CLI", icon: "api", active: pathname === "/app/api-cli" },
    { href: "/app/orders", label: "Upgrade orders", icon: "orders", active: pathname === "/app/orders" },
    { href: "/app/exports", label: "Exports", icon: "exports", active: pathname === "/app/exports" },
    { href: "/app/section/trash", label: "Trash", icon: "trash" },
    { href: "/app/settings", label: "Settings", icon: "settings", active: pathname === "/app/settings" },
    { href: "/app/section/ai-context", label: "AI context", icon: "aiContext" },
    ...(data.role === "admin" ? [{ href: "/admin", label: "Admin", icon: "admin" as IconName }] : []),
  ];

  return (
    <div className="flex min-h-screen bg-white">
      {isRail ? (
        <aside className="sticky top-0 flex h-screen w-[52px] shrink-0 flex-col items-center border-r border-line bg-white py-3">
          <Link href="/app" title="Quarry" className="mb-3 flex items-center justify-center">
            <Image src="/brand/quarry-mark.webp" alt="Quarry" width={26} height={26} className="h-[26px] w-[26px] rounded" />
          </Link>
          <nav className="flex flex-1 flex-col items-center gap-0.5 overflow-y-auto">
            {railItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                title={item.label}
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${item.active ? "bg-[#e2f4e8]" : "hover:bg-[#f4f4f0]"}`}
              >
                <Icon name={item.icon} />
              </Link>
            ))}
            <button
              onClick={() => setGuideOpen(true)}
              title="Help"
              className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[#f4f4f0]"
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
        <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-line bg-white px-3 py-4">
          <Link href="/app" className="mb-4 flex items-center gap-2 px-1">
            <Image src="/brand/quarry-mark.webp" alt="Quarry" width={26} height={26} className="h-[26px] w-[26px] rounded" />
            <span className="text-lg font-extrabold tracking-tight">Quarry</span>
          </Link>
          <nav className="flex-1 space-y-0.5 overflow-y-auto">
            <NavItem href="/app" label="Home" icon="home" active={pathname === "/app"} />
            <div className="relative">
              <button
                onClick={() => setFindOpen((v) => !v)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm hover:bg-[#f4f4f0]"
              >
                <Icon name="find" />
                <span className="flex-1">Find leads</span><span>▾</span>
              </button>
              {findOpen && (
                <div className="animate-pop absolute left-full top-0 z-50 ml-2 w-80 rounded-3xl bg-white p-4 shadow-2xl ring-1 ring-line">
                  <div className="text-xs font-bold uppercase tracking-wider text-ink-soft">Get started with Audiences</div>
                  <div className="mt-1 font-semibold">Find, add, or import data</div>
                  <div className="mt-3 space-y-1">
                    <Link href="/app/find/companies" onClick={() => setFindOpen(false)} className="block rounded-2xl px-3 py-2 hover:bg-cream">
                      <div className="text-sm font-semibold">Find companies</div>
                      <div className="text-xs text-ink-soft">Build a one-time list of companies that match your filters.</div>
                    </Link>
                    <Link href="/app/find/people" onClick={() => setFindOpen(false)} className="block rounded-2xl px-3 py-2 hover:bg-cream">
                      <div className="text-sm font-semibold">Find people</div>
                      <div className="text-xs text-ink-soft">Build a one-time list of people that match your filters.</div>
                    </Link>
                    <Link href="/app/import" onClick={() => setFindOpen(false)} className="block rounded-2xl px-3 py-2 hover:bg-cream">
                      <div className="text-sm font-semibold">CSV file</div>
                      <div className="text-xs text-ink-soft">Upload a CSV of people or companies and turn it into a table.</div>
                    </Link>
                    <Link href="/app/import" onClick={() => setFindOpen(false)} className="block rounded-2xl px-3 py-2 hover:bg-cream">
                      <div className="text-sm font-semibold">Quarry table</div>
                      <div className="text-xs text-ink-soft">Pull rows from an existing table as a one-time import.</div>
                    </Link>
                    <Link href="/integrations" onClick={() => setFindOpen(false)} className="block rounded-2xl px-3 py-2 hover:bg-cream">
                      <div className="text-sm font-semibold">Browse all sources</div>
                      <div className="text-xs text-ink-soft">Every data source Quarry routes to, on the integrations page.</div>
                    </Link>
                  </div>
                  <div className="mt-3 border-t border-line pt-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-ink-soft">Search directly</div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Link href="/app/find/people" onClick={() => setFindOpen(false)} className="rounded-full bg-cream-dark px-3 py-1 text-xs font-medium">People</Link>
                      <Link href="/app/find/companies" onClick={() => setFindOpen(false)} className="rounded-full bg-cream-dark px-3 py-1 text-xs font-medium">Companies</Link>
                      <Link href="/app/find/companies?variant=jobs" onClick={() => setFindOpen(false)} className="rounded-full bg-cream-dark px-3 py-1 text-xs font-medium">Jobs</Link>
                      <Link href="/app/find/companies?variant=local" onClick={() => setFindOpen(false)} className="rounded-full bg-cream-dark px-3 py-1 text-xs font-medium">Local businesses</Link>
                      <Link href="/app/find/companies?variant=lookalikes" onClick={() => setFindOpen(false)} className="rounded-full bg-cream-dark px-3 py-1 text-xs font-medium">Company lookalikes</Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="px-3 pb-1 pt-4 text-[11px] font-bold text-ink-soft">Audiences</div>
            <NavItem href="/app/people" label="People" icon="people" active={pathname === "/app/people"} />
            <NavItem href="/app/companies" label="Companies" icon="companies" active={pathname === "/app/companies"} />
            <div className="px-3 pb-1 pt-4 text-[11px] font-bold text-ink-soft">Orchestration</div>
            <NavItem href="/app/section/signals" label="Signals" icon="signals" tag="Upgrade" />
            <NavItem href="/app/section/ads" label="Ads" icon="ads" tag="Upgrade" />
            <NavItem href="/app/section/sequencer" label="Sequencer" icon="sequencer" tag="Upgrade" />
            <NavItem href="/app/section/agents" label="Agents" icon="agents" />
            <NavItem href="/app/section/workflows" label="Workflows" icon="workflows" tag="Beta" />
            <NavItem href="/app/section/agent-users" label="Agent users" icon="agentUsers" />
            <NavItem href="/app/api-cli" label="API and CLI" icon="api" active={pathname === "/app/api-cli"} />
            <div className="px-3 pb-1 pt-4 text-[11px] font-bold text-ink-soft">Workspace</div>
            <NavItem href="/app/orders" label="Upgrade orders" icon="orders" active={pathname === "/app/orders"} />
            <NavItem href="/app/exports" label="Exports" icon="exports" active={pathname === "/app/exports"} />
            <NavItem href="/app/section/trash" label="Trash" icon="trash" />
            <NavItem href="/app/settings" label="Settings" icon="settings" active={pathname === "/app/settings"} />
            <NavItem href="/app/section/ai-context" label="AI context" icon="aiContext" />
            <button onClick={() => setGuideOpen(true)} className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm hover:bg-[#f4f4f0]">
              <Icon name="help" />
              <span className="flex-1">Help</span>
            </button>
            {data.role === "admin" && <NavItem href="/admin" label="Admin" icon="admin" />}
          </nav>

          {/* Credits wallet */}
          <div className="relative mt-3 rounded-3xl bg-cream p-3.5 ring-1 ring-line">
            <div className="text-[11px] font-bold text-ink-soft">Credits</div>
            <button onClick={() => setBillingOpen((v) => !v)} className="mt-1 text-left">
              <span className="text-2xl font-extrabold">{fmtCredits(balance)}</span>{" "}
              <span className="text-sm text-ink-soft">credits</span>
            </button>
            <div className="mt-1 text-xs leading-relaxed text-ink-soft">
              From this month&apos;s subscription: +{fmtCredits(50000)} credits (demo). Top up any time with Buy more credits.
            </div>
            {balance < LOW_BALANCE_THRESHOLD && (
              <div className="mt-2 rounded-xl bg-[#fdf3d7] px-2.5 py-2 text-[11px] font-medium leading-snug text-ink ring-1 ring-[#d9a514]">
                Low balance — under {fmtCredits(LOW_BALANCE_THRESHOLD)} credits, less than one {UPGRADES.call.label}. Top up to avoid interruptions.
              </div>
            )}
            <button onClick={() => setTopupOpen(true)} className="mt-2.5 w-full rounded-full bg-ink py-2 text-sm font-semibold text-white">
              Buy more credits
            </button>
            {billingOpen && (
              <div className="animate-pop absolute bottom-full left-0 z-50 mb-2 w-64 rounded-3xl bg-white p-4 shadow-2xl ring-1 ring-line">
                <div className="font-semibold">{data.workspaceName}</div>
                <div className="mt-1 text-sm text-ink-soft">{fmtCredits(balance)} / {fmtCredits(50000)} credits available</div>
                <div className="mt-3 space-y-1">
                  <Link href="/app/usage" onClick={() => setBillingOpen(false)} className="block rounded-xl px-2 py-1.5 text-sm hover:bg-cream">View usage</Link>
                  <Link href="/pricing" onClick={() => setBillingOpen(false)} className="block rounded-xl px-2 py-1.5 text-sm hover:bg-cream">View plan options</Link>
                </div>
              </div>
            )}
          </div>

          {/* Workspace switcher / user menu */}
          <div className="relative mt-3">
            <button onClick={() => setWsOpen((v) => !v)} className="flex w-full items-center gap-2.5 rounded-2xl px-2 py-2 hover:bg-[#f4f4f0]">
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
              <div className="animate-pop absolute bottom-full left-0 z-50 mb-2 w-60 rounded-3xl bg-white p-2 shadow-2xl ring-1 ring-line">
                <div className="px-3 py-2">
                  <div className="text-sm font-semibold">{data.userName}</div>
                  <div className="text-xs text-ink-soft">{data.userEmail}</div>
                </div>
                <Link href="/app/settings" onClick={() => setWsOpen(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-cream">Settings</Link>
                <Link href="/app/usage" onClick={() => setWsOpen(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-cream">View usage</Link>
                <Link href="/pricing" onClick={() => setWsOpen(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-cream">View plan options</Link>
                {data.role === "admin" && (
                  <Link href="/admin" onClick={() => setWsOpen(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-cream">Admin</Link>
                )}
                <button onClick={logout} className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream">Log out</button>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Main column */}
      <div className="min-w-0 flex-1">
        {!hideHeader && (
          <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-white/90 px-6 py-3 backdrop-blur">
            <div className="ml-auto flex items-center gap-2">
              <Link href="/pricing" className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-dark">
                Upgrade your plan
              </Link>
              <Link href="/app/api-cli" title="API and CLI" className="flex h-9 w-9 items-center justify-center rounded-full bg-white ring-1 ring-line hover:bg-cream-dark">
                <Icon name="key" />
              </Link>
              <button onClick={() => setNotifOpen(true)} title="Notifications" className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white ring-1 ring-line hover:bg-cream-dark">
                <Icon name="bell" />
                {data.notifications.length > 0 && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#b3261e]" />}
              </button>
              <button onClick={() => setGuideOpen(true)} title="Help — open the guide" className="flex h-9 w-9 items-center justify-center rounded-full bg-white ring-1 ring-line hover:bg-cream-dark">?</button>
            </div>
          </header>
        )}
        <main className="px-6 py-6">{children}</main>
      </div>

      {/* Notifications panel — Clay chrome; content = real ledger + order events */}
      {notifOpen && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-ink/30" onClick={() => setNotifOpen(false)} />
          <div className="animate-slide-in absolute right-0 top-0 flex h-full w-96 flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="font-bold">Notifications</div>
              <button onClick={() => setNotifOpen(false)} className="rounded-full bg-cream-dark px-3 py-1 text-sm">Close</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {data.notifications.length === 0 ? (
                <div className="py-16 text-center text-sm text-ink-soft">No notifications</div>
              ) : (
                <ul className="space-y-2">
                  {data.notifications.map((n) => (
                    <li key={n.id} className="rounded-2xl bg-cream p-3.5 ring-1 ring-line">
                      <div className="text-sm font-semibold">{n.title}</div>
                      <div className="mt-0.5 text-xs text-ink-soft">{n.body}</div>
                      <div className="mt-1 text-[11px] text-ink-soft">{n.at}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Top-up modal (demo — no payment) */}
      {topupOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-sm rounded-[24px] bg-white p-6 shadow-2xl">
            <div className="font-bold">Buy more credits</div>
            <p className="mt-1 text-sm text-ink-soft">Demo: adding credits does not charge real money. Real payments (Stripe) are on the roadmap.</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[10000, 50000, 100000].map((a) => (
                <button key={a} onClick={() => topup(a)} className="rounded-2xl bg-cream px-3 py-3 text-sm font-semibold ring-1 ring-line hover:bg-cream-dark">
                  +{fmtCredits(a)}
                </button>
              ))}
            </div>
            <button onClick={() => setTopupOpen(false)} className="mt-4 w-full rounded-full bg-cream-dark py-2 text-sm font-semibold">Close</button>
          </div>
        </div>
      )}

      <GuideOverlay forceOpen={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
