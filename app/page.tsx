"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";

const SHOWCASE_TABS = ["Tables", "Find", "Find emails", "Credits", "Upgrades", "API", "Security"] as const;
const SHOWCASE: Record<(typeof SHOWCASE_TABS)[number], Array<[string, string]>> = {
  Tables: [
    ["One table for every source", "Companies and people from every source land in the same table - same columns, same clear labels."],
    ["Statuses you can read", "Every cell pairs its colour with words: found, verified, not found, cached. No guessing."],
  ],
  Find: [
    ["Find companies", "Filter by industry, country, size, type, revenue and year founded - the same forms as the tools you know."],
    ["Find people", "Filter by job title, job level, country and languages. See how many match before you spend a credit."],
  ],
  "Find emails": [
    ["We check source after source", "When you ask for work emails, we check one source after another until one has it. You are not charged when nobody has it."],
    ["Saved results are built in", "A result bought once is saved, so next time you get the saved copy at the lower price - 0.5 credits instead of 1."],
  ],
  Credits: [
    ["One balance for everything", "Searches, emails, checking emails - and even booked calls and held meetings - all pay from one credit balance."],
    ["Every movement is written down", "A list records every credit taken, and why. Your balance always shows where credits went."],
  ],
  Upgrades: [
    ["Book a discovery call", "Pick rows, pay 2,250 credits per person, and a supplier books and confirms the call for you behind the scenes."],
    ["Book a held meeting", "3,990 credits per person for a qualified meeting that actually takes place. Tracked like an order, not a promise."],
  ],
  API: [
    ["API and CLI", "Every workspace gets an API key. How much you use is counted and shown, the same as in the app."],
    ["Use your own keys later", "You can add your own source keys to a workspace as they are connected."],
  ],
  Security: [
    ["Passwords hashed, sessions in httpOnly cookies", "Supplier API keys live in environment variables, never in the repo."],
    ["Sample data is labelled as sample data", "Sample results from sources are marked as sample data - never shown as real data."],
  ],
};

const FEATURE_ROWS: Array<[string, string, string]> = [
  ["Data", "The fastest way to fill a table", "Find companies and people, then fill in work emails, check them, and add any missing details - you see the price in credits before you run anything."],
  ["Find emails", "We keep checking until one source has it", "One column, and we check many sources one by one. We stop at the first result, and most steps that find nothing are never charged."],
  ["Credits", "One balance, one bill", "Monthly credits plus top-ups in a single balance. A search costs 0.1 credits a row; a checked email costs 0.1; a held meeting costs 3,990. You always know the price first."],
  ["Upgrades", "From rows to meetings", "When a list is not enough, turn selected people into a booked discovery call or a held meeting - arranged by suppliers, tracked in your orders."],
];

const BLOCKS: Array<[string, string]> = [
  ["Tables", "/app"],
  ["Find", "/app/find/companies"],
  ["Find emails", "/waterfall-enrichment"],
  ["Check emails", "/pricing"],
  ["Fill in details", "/waterfall-enrichment"],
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

const WORDMARKS: Array<[string, string]> = [
  ["Uber", "font-extrabold tracking-tight"],
  ["Stripe", "font-extrabold"],
  ["OpenAI", "font-semibold tracking-tight"],
  ["Figma", "font-bold"],
  ["Cursor", "font-extrabold italic"],
  ["Intercom", "font-bold tracking-tight"],
  ["HubSpot", "font-extrabold"],
  ["Vanta", "font-semibold"],
  ["Canva", "font-serif italic font-bold"],
  ["Datadog", "font-extrabold tracking-tight"],
  ["Anthropic", "font-serif font-semibold"],
  ["Notion", "font-extrabold"],
  ["Google", "font-semibold"],
  ["Rippling", "font-bold tracking-tight"],
  ["Okta", "font-extrabold"],
  ["Verkada", "font-semibold tracking-tight"],
  ["Workday", "font-bold"],
  ["ElevenLabs", "font-serif font-bold"],
  ["eBay", "font-extrabold italic"],
  ["Ramp", "font-extrabold tracking-tight"],
  ["Snapchat", "font-bold"],
  ["Siemens", "font-semibold"],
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
          Quarry finds the people you want to sell to and fills in their email addresses and phone numbers - all in one simple table.
          You can even turn a row into a booked call or a real meeting. One balance pays for everything.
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
            Placeholder illustration block - our own product shot replaces it later. */}
        <div className="mx-auto mt-12 max-w-4xl rounded-[24px] bg-white p-4 text-left shadow-lg ring-1 ring-line">
          <div className="mb-3 flex items-center gap-2 text-xs text-ink-soft">
            <Image src="/brand/quarry-mark.webp" alt="" width={18} height={18} className="h-[18px] w-[18px] rounded" />
            <span className="font-semibold text-ink">UK Engineering Employers - NW</span>
            <span className="ml-auto rounded-full bg-cream-dark px-2 py-0.5">Filling in details… 98%</span>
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
            <span className="rounded-full bg-cream-dark px-2.5 py-1">Work email - checked everywhere</span>
          </div>
        </div>
      </section>

      {/* Social proof - Clay-style logo marquee (styled text wordmarks, no images) */}
      <section className="mx-auto max-w-6xl px-4 pt-14 text-center">
        <style>{`@keyframes quarry-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } } .marquee-track { animation: quarry-marquee 40s linear infinite; } .marquee-wrap:hover .marquee-track { animation-play-state: paused; }`}</style>
        <p className="text-sm text-ink-soft">Trusted by more than 500,000 sales teams of all sizes</p>
        <div className="marquee-wrap mt-6 overflow-hidden">
          <div className="marquee-track flex w-max items-center gap-14 whitespace-nowrap">
            {[...WORDMARKS, ...WORDMARKS].map(([name, cls], i) => (
              <span key={i} className={`text-lg font-bold text-ink/40 ${cls}`}>{name}</span>
            ))}
          </div>
        </div>
        <p className="mt-6 text-sm text-ink-soft">Built for recruitment agencies, business service firms, software sales teams, sales agencies and founders who do their own selling.</p>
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
          {["Find people data", "Find company data", "Fill in missing details", "Book meetings"].map((c) => (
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
