"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

const PRODUCT_MENU: Array<[string, string, string]> = [
  ["Tables", "Every list in one simple table", "/tables"],
  ["Find companies", "Search every company by the filters you pick", "/find-companies"],
  ["Find people", "Search every person by the filters you pick", "/find-people"],
  ["Waterfall enrichment", "We check source after source for you", "/waterfall-enrichment"],
  ["Audiences", "Your saved lists of people and companies", "/audiences"],
  ["Agent plugin & API", "Let your agent use Quarry", "/agent-plugin"],
  ["Integrations", "The sources behind the table", "/integrations"],
  ["Pricing", "One balance pays for everything", "/pricing"],
];

const RESOURCES_MENU: Array<[string, string, string]> = [
  ["Blog", "Notes on finding customers and booking meetings", "/blog"],
  ["Docs", "Guides and API docs", "/docs"],
  ["FAQ", "How credits and guarantees work", "/faq"],
  ["About", "Why Quarry exists", "/about"],
  ["Contact", "Talk to us", "/contact"],
];

const PALETTE: Array<[string, string]> = [
  ...PRODUCT_MENU.map(([l, , h]) => [l, h] as [string, string]),
  ...RESOURCES_MENU.map(([l, , h]) => [l, h] as [string, string]),
  ["Log in", "/login"],
  ["Start free trial", "/signup"],
];

export default function Nav() {
  const [menu, setMenu] = useState<"product" | "resources" | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === "Escape") setPaletteOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = PALETTE.filter(([label]) => label.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="sticky top-3 z-40 flex justify-center px-4">
      <nav className="relative flex w-full max-w-6xl items-center gap-1 rounded-full bg-white/95 py-2 pl-4 pr-2 shadow-md ring-1 ring-line">
        <Link href="/" className="mr-3 flex items-center" aria-label="Quarry home">
          <Image src="/brand/quarry-logo.webp" alt="Quarry" width={110} height={30} className="h-7 w-auto" priority />
        </Link>
        <div className="relative">
          <button onClick={() => setMenu(menu === "product" ? null : "product")} className="rounded-full px-3 py-1.5 text-sm font-medium hover:bg-cream-dark">
            Product ▾
          </button>
          {menu === "product" && (
            <div className="absolute left-0 top-11 w-80 rounded-3xl bg-white p-3 shadow-xl ring-1 ring-line">
              {PRODUCT_MENU.map(([label, desc, href]) => (
                <Link key={label} href={href} onClick={() => setMenu(null)} className="block rounded-2xl px-3 py-2 hover:bg-cream">
                  <span className="block text-sm font-medium">{label}</span>
                  <span className="block text-xs text-ink-soft">{desc}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
        <div className="relative">
          <button onClick={() => setMenu(menu === "resources" ? null : "resources")} className="rounded-full px-3 py-1.5 text-sm font-medium hover:bg-cream-dark">
            Resources ▾
          </button>
          {menu === "resources" && (
            <div className="absolute left-0 top-11 w-72 rounded-3xl bg-white p-3 shadow-xl ring-1 ring-line">
              {RESOURCES_MENU.map(([label, desc, href]) => (
                <Link key={label} href={href} onClick={() => setMenu(null)} className="block rounded-2xl px-3 py-2 hover:bg-cream">
                  <span className="block text-sm font-medium">{label}</span>
                  <span className="block text-xs text-ink-soft">{desc}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
        <Link href="/pricing" className="rounded-full px-3 py-1.5 text-sm font-medium hover:bg-cream-dark">
          Pricing
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => setPaletteOpen(true)} className="hidden rounded-full bg-cream-dark px-2.5 py-1 text-xs text-ink-soft hover:bg-line sm:block" title="Search (⌘K)">
            ⌘ K
          </button>
          <Link href="/login" className="rounded-full px-3 py-1.5 text-sm font-medium hover:bg-cream-dark">
            Log in
          </Link>
          <Link href="/contact" className="rounded-full bg-cream-dark px-3.5 py-1.5 text-sm font-medium hover:bg-line">
            Get a demo
          </Link>
          <Link href="/signup" className="rounded-full bg-ink px-3.5 py-1.5 text-sm font-medium text-white hover:bg-black">
            Start free trial
          </Link>
        </div>
      </nav>

      {/* ⌘K palette - built from prose capture, pending screenshot reconciliation */}
      {paletteOpen && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center bg-ink/40 p-4 pt-24" onClick={() => setPaletteOpen(false)}>
          <div className="w-full max-w-lg overflow-hidden rounded-[24px] bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Quarry…"
              className="w-full border-b border-line px-5 py-4 text-sm outline-none"
            />
            <div className="max-h-80 overflow-y-auto p-2">
              {results.length === 0 ? (
                <div className="px-3 py-8 text-center text-sm text-ink-soft">No results</div>
              ) : (
                results.map(([label, href]) => (
                  <Link key={label + href} href={href} onClick={() => setPaletteOpen(false)} className="block rounded-2xl px-3 py-2.5 text-sm font-medium hover:bg-cream">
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
