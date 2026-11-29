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

function NavItem({ href, label, active, tag }: { href: string; label: string; active?: boolean; tag?: string }) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ${active ? "bg-cream-dark font-semibold" : "hover:bg-cream-dark/70"}`}
    >
      <span className="flex-1">{label}</span>
      {tag === "Upgrade" && <span className="tag-upgrade">Upgrade</span>}
      {tag === "Beta" && <span className="tag-beta">Beta</span>}
    </Link>
  );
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
      push("Đã nạp credits (demo)", `+${fmtCredits(amount)} credits — không trừ tiền thật. Số dư mới: ${fmtCredits(j.balance)}.`);
      router.refresh();
    } else {
      push("Nạp credits thất bại", j.error || "");
    }
  }

  const demoSoon = (label: string) => push(label, "Mục này chưa có trong bản v1 — đã gỡ khỏi điều hướng chính.");

  return (
    <div className="flex min-h-screen bg-cream">
      {/* Sidebar — Clay layout (inventory 01) */}
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-line bg-panel px-3 py-4">
        <Link href="/app" className="mb-4 flex items-center gap-2 px-1">
          <Image src="/brand/quarry-mark.webp" alt="Quarry" width={26} height={26} className="h-[26px] w-[26px] rounded" />
          <span className="text-lg font-extrabold tracking-tight">Quarry</span>
        </Link>
        <nav className="flex-1 space-y-0.5 overflow-y-auto">
          <NavItem href="/app" label="Home" active={pathname === "/app"} />
          <div className="relative">
            <button
              onClick={() => setFindOpen((v) => !v)}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm hover:bg-cream-dark/70"
            >
              <span className="flex-1">Find leads</span><span>▾</span>
            </button>
            {findOpen && (
              <div className="absolute left-full top-0 z-50 ml-2 w-80 rounded-3xl bg-white p-4 shadow-2xl ring-1 ring-line">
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
          <div className="px-3 pb-1 pt-4 text-[11px] font-bold uppercase tracking-wider text-ink-soft">Audiences</div>
          <NavItem href="/app/people" label="People" active={pathname === "/app/people"} />
          <NavItem href="/app/companies" label="Companies" active={pathname === "/app/companies"} />
          <div className="px-3 pb-1 pt-4 text-[11px] font-bold uppercase tracking-wider text-ink-soft">Orchestration</div>
          <NavItem href="/app/section/signals" label="Signals" tag="Upgrade" />
          <NavItem href="/app/section/ads" label="Ads" tag="Upgrade" />
          <NavItem href="/app/section/sequencer" label="Sequencer" tag="Upgrade" />
          <NavItem href="/app/section/agents" label="Agents" />
          <NavItem href="/app/section/workflows" label="Workflows" tag="Beta" />
          <NavItem href="/app/section/agent-users" label="Agent users" />
          <NavItem href="/app/api-cli" label="API and CLI" active={pathname === "/app/api-cli"} />
          <div className="px-3 pb-1 pt-4 text-[11px] font-bold uppercase tracking-wider text-ink-soft">Workspace</div>
          <NavItem href="/app/orders" label="Upgrade orders" active={pathname === "/app/orders"} />
          <NavItem href="/app/exports" label="Exports" active={pathname === "/app/exports"} />
          <NavItem href="/app/section/trash" label="Trash" />
          <NavItem href="/app/settings" label="Settings" active={pathname === "/app/settings"} />
          <NavItem href="/app/section/ai-context" label="AI context" />
          <button onClick={() => setGuideOpen(true)} className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm hover:bg-cream-dark/70">
            <span className="flex-1">❓ Hướng dẫn</span>
          </button>
          {data.role === "admin" && <NavItem href="/admin" label="Admin" />}
        </nav>

        {/* Credits wallet — always explains where credits come from */}
        <div className="relative mt-3 rounded-3xl bg-cream p-3.5 ring-1 ring-line">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Ví credits</div>
          <button onClick={() => setBillingOpen((v) => !v)} className="mt-1 text-left">
            <span className="text-2xl font-extrabold">{fmtCredits(balance)}</span>{" "}
            <span className="text-sm text-ink-soft">credits</span>
          </button>
          <div className="mt-1 text-xs leading-relaxed text-ink-soft">
            Đến từ: subscription tháng này +{fmtCredits(50000)} credits (demo).
            <br />Hết thì bấm “Mua thêm credits” để nạp thêm.
          </div>
          {balance < LOW_BALANCE_THRESHOLD && (
            <div className="mt-2 rounded-xl bg-[#fdf3d7] px-2.5 py-2 text-[11px] font-medium leading-snug text-ink ring-1 ring-[#d9a514]">
              ⚠ Số dư thấp — dưới {fmtCredits(LOW_BALANCE_THRESHOLD)} credits, tức dưới giá một “{UPGRADES.call.label}”. Nạp thêm để tránh gián đoạn.
            </div>
          )}
          <button onClick={() => setTopupOpen(true)} className="mt-2.5 w-full rounded-full bg-ink py-2 text-sm font-semibold text-white">
            Mua thêm credits
          </button>
          {billingOpen && (
            <div className="absolute bottom-full left-0 z-50 mb-2 w-64 rounded-3xl bg-white p-4 shadow-2xl ring-1 ring-line">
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
          <button onClick={() => setWsOpen((v) => !v)} className="flex w-full items-center gap-2.5 rounded-2xl px-2 py-2 hover:bg-cream-dark/70">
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
            <div className="absolute bottom-full left-0 z-50 mb-2 w-60 rounded-3xl bg-white p-2 shadow-2xl ring-1 ring-line">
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

      {/* Main column */}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-cream/90 px-6 py-3 backdrop-blur">
          <div className="ml-auto flex items-center gap-2">
            <Link href="/pricing" className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-dark">
              Upgrade your plan
            </Link>
            <Link href="/app/api-cli" title="API and CLI" className="flex h-9 w-9 items-center justify-center rounded-full bg-white ring-1 ring-line hover:bg-cream-dark">🔑</Link>
            <button onClick={() => setNotifOpen(true)} title="Notifications" className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white ring-1 ring-line hover:bg-cream-dark">
              🔔
              {data.notifications.length > 0 && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#b3261e]" />}
            </button>
            <button onClick={() => setGuideOpen(true)} title="Help — open the guide" className="flex h-9 w-9 items-center justify-center rounded-full bg-white ring-1 ring-line hover:bg-cream-dark">?</button>
          </div>
        </header>
        <main className="px-6 py-6">{children}</main>
      </div>

      {/* Notifications panel — Clay chrome; content = real ledger + order events */}
      {notifOpen && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-ink/30" onClick={() => setNotifOpen(false)} />
          <div className="absolute right-0 top-0 flex h-full w-96 flex-col bg-white shadow-2xl">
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
            <div className="font-bold">Mua thêm credits</div>
            <p className="mt-1 text-sm text-ink-soft">Bản demo: nạp credits không trừ tiền thật. Thanh toán thật (Stripe) nằm trong roadmap.</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[10000, 50000, 100000].map((a) => (
                <button key={a} onClick={() => topup(a)} className="rounded-2xl bg-cream px-3 py-3 text-sm font-semibold ring-1 ring-line hover:bg-cream-dark">
                  +{fmtCredits(a)}
                </button>
              ))}
            </div>
            <button onClick={() => setTopupOpen(false)} className="mt-4 w-full rounded-full bg-cream-dark py-2 text-sm font-semibold">Đóng</button>
          </div>
        </div>
      )}

      <GuideOverlay forceOpen={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
