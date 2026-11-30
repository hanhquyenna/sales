"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// Marketing nav, rebuilt to Clay's measured chrome (Nov 2026 captures):
// a floating white pill, ~56px tall, nearly full width; Product opens a
// wide mega-menu panel (grouped columns + one featured card), the other
// items open slim dropdowns. Menu content is BeeBlast's own product set only.

type Item = { label: string; desc: string; href: string; icon?: string };
type Group = { title: string; items: Item[] };

const PRODUCT_GROUPS: Group[] = [
  {
    title: "Find & fill",
    items: [
      { label: "Find companies", desc: "Search every company by the filters you pick", href: "/find-companies", icon: "/art/icon-find-companies.webp" },
      { label: "Find people", desc: "Search every person by the filters you pick", href: "/find-people", icon: "/art/icon-find-people.webp" },
      { label: "Waterfall enrichment", desc: "We check source after source until one has it", href: "/waterfall-enrichment", icon: "/art/icon-verified-email.webp" },
      { label: "Tables", desc: "Every list in one simple table", href: "/tables", icon: "/art/icon-credits.webp" },
    ],
  },
  {
    title: "Organise & act",
    items: [
      { label: "Audiences", desc: "Your saved lists of people and companies", href: "/audiences", icon: "/art/icon-find-people.webp" },
      { label: "Upgrade orders", desc: "Turn rows into booked calls and held meetings", href: "/use-cases/booked-discovery-calls", icon: "/art/icon-booked-meeting.webp" },
      { label: "Integrations", desc: "The sources behind the table", href: "/integrations", icon: "/art/icon-trust-shield.webp" },
    ],
  },
  {
    title: "Build",
    items: [
      { label: "API and CLI", desc: "Let your agent use BeeBlast", href: "/agent-plugin", icon: "/art/icon-trust-shield.webp" },
      { label: "Pricing", desc: "One balance pays for everything", href: "/pricing", icon: "/art/icon-credits.webp" },
      { label: "Docs", desc: "Guides and API docs", href: "/docs", icon: "/art/icon-verified-email.webp" },
    ],
  },
];

const SOLUTIONS_MENU: Item[] = [
  { label: "Finding your whole market", desc: "Build the full list of companies you could sell to", href: "/use-cases/tam-sourcing" },
  { label: "Recruitment agencies", desc: "Leads and meetings with hiring managers", href: "/use-cases/recruitment-agencies" },
  { label: "Booked discovery calls", desc: "Pay per booked call, not per seat", href: "/use-cases/booked-discovery-calls" },
  { label: "Held qualified meetings", desc: "Pay the full price only when the meeting happens", href: "/use-cases/held-qualified-meetings" },
  { label: "Business services", desc: "Lead packs and meetings for service firms", href: "/use-cases/business-services" },
  { label: "SaaS teams", desc: "Pipeline priced per result, not per seat", href: "/use-cases/saas-teams" },
];

const RESOURCES_MENU: Item[] = [
  { label: "Docs", desc: "Guides and API docs", href: "/docs" },
  { label: "FAQ", desc: "How credits and guarantees work", href: "/faq" },
  { label: "Changelog", desc: "What changed, week by week", href: "/changelog" },
];

const COMPANY_MENU: Item[] = [
  { label: "About", desc: "Why BeeBlast exists", href: "/about" },
  { label: "Contact", desc: "Talk to us", href: "/contact" },
  { label: "Blog", desc: "Notes on finding customers", href: "/blog" },
];

const PALETTE: Array<[string, string]> = [
  ...PRODUCT_GROUPS.flatMap((g) => g.items.map((i) => [i.label, i.href] as [string, string])),
  ...RESOURCES_MENU.map((i) => [i.label, i.href] as [string, string]),
  ["Blog", "/blog"],
  ["About", "/about"],
  ["Contact", "/contact"],
  ["Pricing", "/pricing"],
  ["Log in", "/login"],
  ["Start free trial", "/signup"],
];

type MenuKind = "product" | "solutions" | "resources" | "company" | null;

export default function Nav() {
  const [menu, setMenu] = useState<MenuKind>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setPaletteOpen(false);
        setMenu(null);
        setMobileOpen(false);
      }
    }
    function onClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) { setMenu(null); setMobileOpen(false); }
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, []);

  const results = PALETTE.filter(([label]) => label.toLowerCase().includes(query.toLowerCase()));
  const toggle = (k: Exclude<MenuKind, null>) => setMenu(menu === k ? null : k);

  const navBtn = (active: boolean) =>
    `rounded-full px-3.5 py-2 text-[15px] font-medium transition-colors duration-150 hover:bg-cream-dark ${active ? "bg-cream-dark" : ""}`;

  return (
    <div ref={rootRef} className="sticky top-3 z-40 flex justify-center px-3 sm:px-4">
      <nav className="relative flex w-full max-w-[1408px] items-center gap-0.5 rounded-full bg-white py-2 pl-4 pr-2 ring-1 ring-black/5">
        <Link href="/" className="mr-2 flex items-center gap-2" aria-label="BeeBlast home">
          <span className="block h-8 w-8 overflow-hidden">
            <Image src="/brand/quarry-mark.webp" alt="" width={128} height={128} className="h-8 w-8 scale-[1.12] object-contain" priority />
          </span>
          <span className="text-[23px] font-bold leading-none tracking-[-0.02em]">BeeBlast</span>
        </Link>

        <div className="hidden items-center gap-0.5 lg:flex">
          <button onClick={() => toggle("product")} className={navBtn(menu === "product")} aria-expanded={menu === "product"}>
            Product
          </button>
          <button onClick={() => toggle("solutions")} className={navBtn(menu === "solutions")} aria-expanded={menu === "solutions"}>
            Solutions
          </button>
          <button onClick={() => toggle("resources")} className={navBtn(menu === "resources")} aria-expanded={menu === "resources"}>
            Resources
          </button>
          <button onClick={() => toggle("company")} className={navBtn(menu === "company")} aria-expanded={menu === "company"}>
            Company
          </button>
          <Link href="/pricing" className={navBtn(false)}>
            Pricing
          </Link>
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            onClick={() => { setMobileOpen((v) => !v); setMenu(null); }}
            className="flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-150 hover:bg-cream-dark lg:hidden"
            aria-expanded={mobileOpen}
            aria-label="Menu"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
              {mobileOpen ? (
                <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              ) : (
                <path d="M3 5.5h14M3 10h14M3 14.5h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              )}
            </svg>
          </button>
          <button
            onClick={() => setPaletteOpen(true)}
            className="hidden items-center gap-1.5 rounded-full px-2.5 py-2 text-[13px] font-medium text-ink-soft transition-colors duration-150 hover:bg-cream-dark hover:text-ink sm:flex"
            title="Search (⌘K)"
          >
            <span aria-hidden>⌘</span> K
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.8-3.8" />
            </svg>
          </button>
          <Link href="/login" className="hidden rounded-full px-3.5 py-2 text-[15px] font-medium transition-colors duration-150 hover:bg-cream-dark sm:block">
            Log in
          </Link>
          <Link href="/contact" className="cta-cream hidden rounded-full bg-[#f3f2ed] px-4 py-2 text-[15px] font-medium sm:block">
            Get a demo
          </Link>
          <Link href="/signup" className="rounded-full bg-ink px-4 py-2 text-[15px] font-medium text-white transition-colors duration-150 hover:bg-black">
            Start free trial
          </Link>
        </div>

        {/* Product mega-menu: full-width white panel, grouped columns + featured card */}
        {menu === "product" && (
          <div className="absolute inset-x-0 top-[calc(100%+10px)] bg-white opacity-100 hidden rounded-[28px] bg-white p-7 ring-1 ring-black/5 lg:block">
            <div className="grid grid-cols-[1fr_1fr_1fr_1.15fr] gap-8">
              {PRODUCT_GROUPS.map((g) => (
                <div key={g.title}>
                  <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft">{g.title}</div>
                  <ul className="space-y-1">
                    {g.items.map((i) => (
                      <li key={i.label}>
                        <Link
                          href={i.href}
                          onClick={() => setMenu(null)}
                          className="group flex items-start gap-3 rounded-2xl px-2 py-2 transition-colors duration-150 hover:bg-cream"
                        >
                          {i.icon && (
                            <span className="mt-0.5 block h-8 w-8 shrink-0 overflow-hidden rounded-[9px] ring-1 ring-black/5">
                              <Image src={i.icon} alt="" width={64} height={64} className="h-full w-full object-contain p-[3px]" />
                            </span>
                          )}
                          <span>
                            <span className="block text-[15px] font-medium leading-snug">{i.label}</span>
                            <span className="block text-[13px] leading-snug text-ink-soft">{i.desc}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <Link href="/use-cases/booked-discovery-calls" onClick={() => setMenu(null)} className="group block overflow-hidden rounded-[22px] bg-cream ring-1 ring-black/5">
                <span className="relative block h-[132px] overflow-hidden">
                  <Image src="/art/hero-landscape.png" alt="" fill className="object-cover object-[50%_62%] transition-transform duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] group-hover:scale-[1.04]" sizes="320px" />
                </span>
                <span className="block p-4">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft">New: Upgrade orders</span>
                  <span className="mt-1 block text-[16px] font-semibold leading-snug">Turn rows into booked calls and held meetings</span>
                </span>
              </Link>
            </div>
          </div>
        )}

        {/* Slim dropdowns for Solutions / Resources / Company */}
        {menu !== null && menu !== "product" && (
          <div className="absolute left-24 top-[calc(100%+10px)] bg-white opacity-100 hidden w-80 rounded-[24px] bg-white p-3 ring-1 ring-black/5 lg:block">
            {(menu === "solutions" ? SOLUTIONS_MENU : menu === "resources" ? RESOURCES_MENU : COMPANY_MENU).map((i) => (
              <Link key={i.label} href={i.href} onClick={() => setMenu(null)} className="block rounded-2xl px-3 py-2 transition-colors duration-150 hover:bg-cream">
                <span className="block text-[15px] font-medium">{i.label}</span>
                <span className="block text-[13px] text-ink-soft">{i.desc}</span>
              </Link>
            ))}
          </div>
        )}

        {/* Mobile menu (AUD-131): below lg the desktop nav is hidden, so the
            pill gets a hamburger opening the same sections as a flat list. */}
        {mobileOpen && (
          <div className="absolute inset-x-0 top-[calc(100%+10px)] max-h-[70vh] overflow-y-auto rounded-[24px] bg-white p-3 ring-1 ring-black/5 lg:hidden">
            {[{ title: "Product", items: PRODUCT_GROUPS.flatMap((g) => g.items) }, { title: "Solutions", items: SOLUTIONS_MENU }, { title: "Resources", items: RESOURCES_MENU }, { title: "Company", items: COMPANY_MENU }].map((s) => (
              <div key={s.title} className="mt-2 first:mt-0">
                <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft">{s.title}</div>
                {s.items.map((i) => (
                  <Link key={i.label} href={i.href} onClick={() => setMobileOpen(false)} className="block rounded-2xl px-3 py-2 text-[15px] font-medium transition-colors duration-150 hover:bg-cream">
                    {i.label}
                  </Link>
                ))}
              </div>
            ))}
            <div className="mt-2 border-t border-line pt-2">
              <Link href="/pricing" onClick={() => setMobileOpen(false)} className="block rounded-2xl px-3 py-2 text-[15px] font-medium transition-colors duration-150 hover:bg-cream">Pricing</Link>
              <Link href="/login" onClick={() => setMobileOpen(false)} className="block rounded-2xl px-3 py-2 text-[15px] font-medium transition-colors duration-150 hover:bg-cream">Log in</Link>
              <Link href="/contact" onClick={() => setMobileOpen(false)} className="block rounded-2xl px-3 py-2 text-[15px] font-medium transition-colors duration-150 hover:bg-cream">Get a demo</Link>
            </div>
          </div>
        )}
      </nav>

      {paletteOpen && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center bg-ink/40 p-4 pt-24" onClick={() => setPaletteOpen(false)}>
          <div className="w-full max-w-lg overflow-hidden rounded-[24px] bg-white ring-1 ring-black/10" onClick={(e) => e.stopPropagation()}>
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search BeeBlast…"
              className="w-full border-b border-line px-5 py-4 text-[15px] outline-none"
            />
            <div className="max-h-80 overflow-y-auto p-2">
              {results.length === 0 ? (
                <div className="px-3 py-8 text-center text-sm text-ink-soft">No results</div>
              ) : (
                results.map(([label, href]) => (
                  <Link key={label + href} href={href} onClick={() => setPaletteOpen(false)} className="block rounded-2xl px-3 py-2.5 text-[15px] font-medium transition-colors duration-150 hover:bg-cream">
                    {label}
                    <span className="ml-2 text-xs font-normal text-ink-soft">{href}</span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
