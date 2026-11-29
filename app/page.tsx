"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";

const SHOWCASE_TABS = ["Tables", "Find", "Waterfall", "Credits", "Upgrades", "API", "Security"] as const;
const SHOWCASE: Record<(typeof SHOWCASE_TABS)[number], Array<[string, string]>> = {
  Tables: [
    ["One table for every source", "Companies and people from every supplier land in the same grid — same columns, same statuses."],
    ["Statuses you can read", "Every cell pairs its colour with words: found, verified, not found, cached. No guessing."],
  ],
  Find: [
    ["Find companies", "Filter by industry, country, size, type, revenue and year founded — the same forms as the tools you know."],
    ["Find people", "Filter by job title, seniority, country and languages. Preview the count before you spend a credit."],
  ],
  Waterfall: [
    ["Many suppliers, one column", "A find-email column runs supplier after supplier until one returns a result. You are not charged when nobody finds anything."],
    ["Cache is built in", "A record bought once is served from cache next time at the cached price — 5 credits instead of 10."],
  ],
  Credits: [
    ["One balance for everything", "Searches, emails, verification, enrichment — and even booked calls and held meetings — all pay from one credit wallet."],
    ["Every movement is written down", "A ledger records each deduction with its reason. The wallet always explains where credits came from."],
  ],
  Upgrades: [
    ["Book a discovery call", "Select rows, pay 22,500 credits per person, and a supplier books and confirms the call behind the scenes."],
    ["Book a held meeting", "39,900 credits per person for a qualified meeting that actually takes place. Tracked like an order, not a promise."],
  ],
  API: [
    ["API and CLI", "Every workspace gets an API key. Usage is metered and shown, the same as in the app."],
    ["Bring your own keys later", "Supplier keys can be plugged in per workspace as they are connected."],
  ],
  Security: [
    ["Passwords hashed, sessions in httpOnly cookies", "Supplier API keys live in environment variables, never in the repo."],
    ["Demo data is labelled demo", "Simulated supplier results are marked as simulated — never dressed up as live data."],
  ],
};

const FEATURE_ROWS: Array<[string, string, string]> = [
  ["Data", "The fastest way to fill a table", "Find companies and people, then run waterfall columns for work emails, verification and enrichment — each action priced in credits before you run it."],
  ["Waterfall", "Let the waterfall do the heavy lifting", "One column, many suppliers in sequence. The run stops at the first result, and most no-result steps are never charged."],
  ["Credits", "One wallet, one bill", "Subscription grant plus top-ups in a single balance. Searches cost 1 credit a row; a verified email costs 1; a held meeting costs 39,900. Always known in advance."],
  ["Upgrades", "From rows to meetings", "When a list is not enough, upgrade selected people to a booked discovery call or a held qualified meeting — arranged by suppliers, tracked in your orders."],
];

const BLOCKS: Array<[string, string]> = [
  ["Tables", "/app"],
  ["Find", "/app/find/companies"],
  ["Waterfall", "/waterfall-enrichment"],
  ["Verify", "/pricing"],
  ["Enrich", "/waterfall-enrichment"],
  ["Credits", "/pricing"],
  ["Upgrades", "/pricing"],
  ["API", "/agent-plugin"],
];

const FEATURE_IMAGES = [
  "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?auto=format&fit=crop&w=1200&q=80",
];

export default function Home() {
  const [tab, setTab] = useState<(typeof SHOWCASE_TABS)[number]>("Tables");
  const [prompt, setPrompt] = useState("");
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pt-16 text-center">
        <h1 className="text-5xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">
          Every source.
          <br />
          <span className="text-ink-soft">One table.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-ink-soft">
          Quarry finds, enriches and verifies B2B contacts from many suppliers in a single table —
          and upgrades the best rows to booked calls and held meetings. One credit balance pays for all of it.
        </p>
        <div className="mt-7 flex justify-center gap-3">
          <Link href="/signup" className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white hover:bg-black">
            Start free trial
          </Link>
          <Link href="/contact" className="rounded-full bg-white px-6 py-3 text-sm font-semibold ring-1 ring-line hover:bg-cream-dark">
            Get a demo
          </Link>
        </div>
        {/* Hero visual: product-UI block in the position Clay puts its table visual.
            Placeholder illustration block — our own product shot replaces it later. */}
        <div className="mx-auto mt-12 max-w-4xl rounded-[24px] bg-white p-4 text-left shadow-lg ring-1 ring-line">
          <div className="mb-3 flex items-center gap-2 text-xs text-ink-soft">
            <Image src="/brand/quarry-mark.webp" alt="" width={18} height={18} className="h-[18px] w-[18px] rounded" />
            <span className="font-semibold text-ink">UK Engineering Employers — NW</span>
            <span className="ml-auto rounded-full bg-cream-dark px-2 py-0.5">Enrich in progress 98%</span>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-soft">
                <th className="py-2 pr-3">First name</th><th className="py-2 pr-3">Last name</th>
                <th className="py-2 pr-3">Work email</th><th className="py-2 pr-3">Job title</th>
                <th className="py-2 pr-3">Company</th><th className="py-2">Location</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Sarah", "Whitfield", "sarah.whitfield@…", "HR Director", "Northgate Engineering", "Manchester"],
                ["James", "O'Connell", "james.oconnell@…", "Hiring Manager", "Pennine Construction", "Leeds"],
                ["Priya", "Kaur", "priya.kaur@…", "Head of People", "Forge & Beam", "Sheffield"],
              ].map((r) => (
                <tr key={r[0]} className="border-b border-line/60">
                  {r.map((c, i) => (
                    <td key={i} className="py-2 pr-3">{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 flex gap-2 text-xs">
            <span className="rounded-full bg-cream-dark px-2.5 py-1">Build a workflow</span>
            <span className="rounded-full bg-cream-dark px-2.5 py-1">Work email waterfall</span>
          </div>
        </div>
      </section>

      {/* Social proof */}
      <section className="mx-auto max-w-6xl px-4 pt-14 text-center">
        <p className="text-sm text-ink-soft">Built for the teams who live in lead lists</p>
        <div className="mt-4 flex flex-wrap justify-center gap-x-8 gap-y-2 text-base font-semibold text-ink/60">
          {["Recruitment agencies", "B2B services", "SaaS sales teams", "Outbound agencies", "Founder-led sales"].map((n) => (
            <span key={n}>{n}</span>
          ))}
        </div>
      </section>

      {/* Prompt */}
      <section className="mx-auto max-w-6xl px-4 pt-16">
        <h2 className="text-center text-3xl font-bold">What do you want to build?</h2>
        <div className="mx-auto mt-6 flex max-w-2xl items-center gap-2 rounded-full bg-white p-2 shadow ring-1 ring-line">
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask Quarry to build a table…"
            className="flex-1 bg-transparent px-4 text-sm outline-none"
          />
          <Link href="/signup" className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">Build</Link>
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {["Find people data", "Find company data", "Enrich data", "Book meetings"].map((c) => (
            <button key={c} onClick={() => setPrompt(c)} className="rounded-full bg-white px-3.5 py-1.5 text-sm ring-1 ring-line hover:bg-cream-dark">
              {c}
            </button>
          ))}
        </div>
      </section>

      {/* Tabbed showcase */}
      <section className="mx-auto max-w-6xl px-4 pt-16">
        <div className="flex flex-wrap justify-center gap-1 rounded-full bg-white p-1 ring-1 ring-line">
          {SHOWCASE_TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === t ? "bg-ink text-white" : "hover:bg-cream-dark"}`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {SHOWCASE[tab].map(([h, b]) => (
            <div key={h} className="rounded-[24px] bg-white p-6 ring-1 ring-line">
              <div className="text-lg font-bold">{h}</div>
              <p className="mt-2 text-sm text-ink-soft">{b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Feature rows */}
      <section className="mx-auto max-w-6xl space-y-4 px-4 pt-16">
        {FEATURE_ROWS.map(([eyebrow, h, b], i) => (
          <div key={h} className={`grid items-center gap-6 rounded-[24px] bg-white p-8 ring-1 ring-line md:grid-cols-2 ${i % 2 ? "md:[&>*:first-child]:order-2" : ""}`}>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">{eyebrow}</div>
              <h3 className="mt-2 text-2xl font-bold">{h}</h3>
              <p className="mt-3 text-ink-soft">{b}</p>
            </div>
            <div className="relative h-48 overflow-hidden rounded-[24px]">
              <Image src={FEATURE_IMAGES[i]} alt={h} fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" />
            </div>
          </div>
        ))}
      </section>

      {/* Building blocks */}
      <section className="mx-auto max-w-6xl px-4 pt-16">
        <h2 className="text-center text-3xl font-bold">All the building blocks</h2>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {BLOCKS.map(([b, href]) => (
            <div key={b} className="rounded-[24px] bg-white p-5 ring-1 ring-line">
              <div className="font-bold">Quarry {b}</div>
              <p className="mt-1 text-sm text-ink-soft">Part of the one-table platform.</p>
              <Link href={href} className="mt-3 inline-block text-sm font-semibold text-accent">Learn more →</Link>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h2 className="text-4xl font-extrabold">Turn your lead lists into meetings today</h2>
        <p className="mt-3 text-ink-soft">Start for free today. No credit card required.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/signup" className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white">Start free trial</Link>
          <Link href="/contact" className="rounded-full bg-white px-6 py-3 text-sm font-semibold ring-1 ring-line">Get a demo</Link>
        </div>
      </section>
      <Footer />
    </div>
  );
}
