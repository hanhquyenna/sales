"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import Reveal from "@/components/site/Reveal";

/* Pricing page rebuilt to Clay's measured layout: hero, Monthly / Annual
   toggle, four plan cards with saturated colour bands and overlapping icon
   tiles, packages strip, per-action price table, top-up packs, trust tiles,
   FAQ accordion, final CTA. All figures are decided facts (credit price book
   at the divided-by-10 unit; subscription prices approved by Ivy 29 Nov 2026).
   Copy is clean public copy: no supplier names, no internal notes. */

const WRAP = "mx-auto w-full max-w-[1328px] px-4 sm:px-6";

const PLANS = [
  {
    name: "Free", band: "bg-[#3859F9]", icon: "/art/icon-credits.webp",
    monthly: 0, annual: 0, blurb: "Try every action on a real table.",
    features: ["150 credits on sign-up", "Every action available", "Sample data clearly marked", "1 workspace"],
    cta: "Start free", dark: false, recommended: false,
  },
  {
    name: "Launch", band: "bg-[#02693E]", icon: "/art/icon-find-companies.webp",
    monthly: 149, annual: 134, blurb: "For a team building its first lists.",
    features: ["2,000 credits every month", "Everything in Free, plus:", "Find companies and people", "Find and verify work emails", "Exports and audiences"],
    cta: "Start free trial", dark: false, recommended: false,
  },
  {
    name: "Growth", band: "bg-[#CC089E]", icon: "/art/icon-verified-email.webp",
    monthly: 399, annual: 359, blurb: "For teams filling tables every week.",
    features: ["5,500 credits every month", "Everything in Launch, plus:", "Upgrade orders: calls and meetings", "API and CLI access", "Priority run queue"],
    cta: "Start free trial", dark: true, recommended: true,
  },
  {
    name: "Enterprise", band: "bg-[#6040D0]", icon: "/art/icon-trust-shield.webp",
    monthly: -1, annual: -1, blurb: "For high volume and custom terms.",
    features: ["Custom credit volume", "Everything in Growth, plus:", "Custom dispute windows", "Dedicated support", "Invoicing by arrangement"],
    cta: "Talk to us", dark: false, recommended: false,
  },
];

const PACKAGES = [
  { label: "UK leads, 25 verified", price: "£99" },
  { label: "UK leads, 25 premium checks", price: "£149" },
  { label: "UK booked discovery call", price: "£175" },
  { label: "UK held meeting", price: "£325" },
  { label: "US leads, 25 verified", price: "$129" },
  { label: "US leads, 25 premium", price: "$189" },
  { label: "US booked discovery call", price: "$225" },
  { label: "US held meeting", price: "$399" },
];

const ACTIONS: Array<[string, string, string]> = [
  ["Find a company", "0.1 credits per row", "Search companies by industry, size and area."],
  ["Find a person", "0.1 credits per row", "Search people by title, seniority and location."],
  ["Find a work email", "1 credit per email", "We check source after source and stop at the first hit."],
  ["Find a work email, saved result", "0.5 credits", "A result we already hold costs half."],
  ["Verify an email", "0.1 credits per email", "Checked before you send, so lists stay clean."],
  ["Fill in person details", "5 credits per row", "Role, seniority, location and profile links."],
  ["Fill in company details", "2.5 credits per row", "Size, industry, website and contact routes."],
  ["Find a mobile number", "15 credits", "NOT ON SALE YET"],
  ["Booked discovery call", "2,250 credits", "An invite sent and accepted, with proof."],
  ["Held meeting", "3,990 credits", "You pay the full price only when it happens."],
];

const PACKS: Array<[string, string, string]> = [
  ["1,000 credits", "$100", "For a first paid run over a real list."],
  ["5,000 credits", "$500", "For weekly table building across a team."],
  ["10,000 credits", "$1,000", "For high-volume searches and upgrades."],
];

/* Same three facts for every pack, all stated elsewhere on this page:
   top-up credits do not expire (FAQ), upgrade orders are paid from
   top-up credits (plan-comparison fence line + FAQ), and packs are
   one-off for any workspace (section intro above). */
const PACK_FEATURES = [
  "Credits never expire",
  "Also pays for booked calls and held meetings",
  "No subscription needed",
];

const TRUST = [
  ["Every credit movement recorded", "Adds, spends and refunds are written down with their reason."],
  ["No charge on a miss", "A check that finds nothing is never charged."],
  ["Sample data is labelled", "Anything not pulled live is marked as sample data."],
  ["7-day dispute window", "Held meetings can be disputed for seven days."],
];

/* PLACEHOLDER PEOPLE - same standing decision as the homepage carousel
   (29 Nov 2026): stock photos and placeholder quotes fill the band until
   Ivy writes the real customer copy. Portraits use the same uniform
   .photo-grade treatment as the homepage set. */
const CUSTOMERS = [
  { photo: "/art/portraits/women-44.jpg", quote: "We built our client list for the whole North West in one afternoon. The price was on screen before we ran anything.", name: "Emma Clarke", role: "Director, Engineering Recruitment" },
  { photo: "/art/portraits/men-32.jpg", quote: "One balance for data and meetings is the part I keep coming back to. No second bill, no second tool.", name: "Daniel Osei", role: "Head of Sales, B2B Software" },
  { photo: "/art/portraits/women-68.jpg", quote: "The checks that find nothing cost nothing. That one rule changed how much we trust the numbers.", name: "Laura Bennett", role: "Founder, Construction Staffing" },
];

/* Security facts only: each line describes behaviour the product actually
   implements today. No certifications or compliance claims. */
const SECURITY = [
  ["Keys are shown only as a mask", "Provider keys you add are stored on our servers. After saving, a key is only ever displayed masked, and a connection reads Connected only when a key is really saved."],
  ["Card numbers never reach us", "Payments are handled by our payment provider at checkout. We keep only the card brand and the last four digits, never the full number."],
  ["Passwords are hashed", "Account passwords are stored as hashes, never in plain text, and sign-in sessions use httpOnly cookies."],
  ["Every credit is on the record", "Adds, spends and refunds are listed in your credit movements, each with its reason. Open Usage at any time and audit the full history yourself."],
];

const FAQS: Array<[string, string]> = [
  ["How do I get started?", "Start on the free workspace: it comes with 150 credits so you can run every action and see exactly what each one costs. When you need more, add a top-up pack or subscribe. Every price is on this page."],
  ["What are credits? How do they work?", "Credits are the single balance for everything on Quarry. A search costs 0.1 credits per row, finding a work email costs 1, verifying one costs 0.1, filling in details costs 2.5 to 5, and upgrades cost 2,250 for a booked call and 3,990 for a held meeting. 1 credit = $0.10."],
  ["Do unused credits expire?", "Top-up credits do not expire. Subscription credits are granted monthly. The free sign-up grant is valid for 30 days; any unused part is then removed, and that removal is written in the same list of credit movements, so your balance always explains itself."],
  ["Do subscription credits pay for upgrade orders?", "No. Subscription credits pay for data actions: searches, emails, checks and enrichment. Upgrade orders for booked calls and held meetings are paid from top-up credits, so a monthly plan can never be drained by one meeting."],
  ["Will I be charged when nothing is found?", "No. A check or a fill-in that returns no result is not charged. A result we already hold is charged at the lower saved rate of 0.5 credits and marked as saved."],
  ["How do upgrades work?", "You select people in a table, set who counts as a good match (job titles, seniority, area, people to exclude, and your calendar link) and pay in credits. The order is then worked on by hand. Its status only changes on confirmation: received, in progress, booked (invite sent and accepted, with proof), then held (the meeting actually happened). Booked is not held: your charge is only final at Held. If a booked meeting does not happen, you choose a free replacement booking or a full credit refund. A 7-day dispute window runs from the Held time."],
  ["Can I use my own provider keys?", "Yes. In Settings, under Connections, you can add your own provider API key. Your runs then use your key, and the connection only shows as connected once a key is actually saved."],
];

type CmpVal = boolean | string;
const COMPARE_ROWS: Array<{ label: string; values: [CmpVal, CmpVal, CmpVal, CmpVal] }> = [
  { label: "Credits included", values: ["150 on sign-up", "2,000 / month", "5,500 / month", "Custom volume"] },
  { label: "Find companies and people", values: [true, true, true, true] },
  { label: "Find and verify work emails", values: [true, true, true, true] },
  { label: "Exports and audiences", values: [false, true, true, true] },
  { label: "Upgrade orders: calls and meetings", values: [false, false, true, true] },
  { label: "API and CLI access", values: [false, false, true, true] },
  { label: "Priority run queue", values: [false, false, true, true] },
  { label: "Custom dispute windows", values: [false, false, false, true] },
  { label: "Dedicated support", values: [false, false, false, true] },
  { label: "Invoicing by arrangement", values: [false, false, false, true] },
];

export default function PricingPage() {
  const [annual, setAnnual] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);
  const [compareOpen, setCompareOpen] = useState(false);
  return (
    <div className="site-page min-h-screen bg-white">
      <Nav />
      {/* Hero */}
      <section className={`${WRAP} pt-14 text-center md:pt-20`}>
        <Reveal>
          <h1 className="mx-auto max-w-[820px] text-[44px] font-semibold leading-[1.04] tracking-[-0.03em] md:text-[56px]">
            One balance for data,{" "}<span className="text-ink/45">calls and meetings</span>
          </h1>
          <p className="mx-auto mt-5 max-w-[620px] text-[19px] leading-relaxed text-ink-soft">
            Subscribe for monthly credits, top up when you need more, and pay per result. Every price is on this page, in credits, before you run anything.
          </p>
          <div className="mt-8 inline-flex items-center rounded-[6px] bg-white p-1 ring-1 ring-black/5">
            <button onClick={() => setAnnual(false)} className={`rounded-[6px] px-4 py-1.5 text-[13.5px] font-semibold transition duration-200 ${!annual ? "bg-ink text-white" : "text-ink-soft hover:text-ink"}`}>
              Monthly
            </button>
            <button onClick={() => setAnnual(true)} className={`rounded-[6px] px-4 py-1.5 text-[13.5px] font-semibold transition duration-200 ${annual ? "bg-ink text-white" : "text-ink-soft hover:text-ink"}`}>
              Annual · Save 10%
            </button>
          </div>
        </Reveal>
      </section>

      {/* Plan cards */}
      <section className={`${WRAP} pt-12`}>
        <Reveal>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {PLANS.map((p) => (
              <article key={p.name} className="relative flex flex-col rounded-[28px] bg-white ring-1 ring-black/5 transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)]">
                <div className={`relative mx-3 mt-3 h-[164px] shrink-0 rounded-[22px] ${p.band}`}>
                  <span className="absolute -top-7 left-6 block h-14 w-14 overflow-hidden rounded-[16px] bg-cream ring-1 ring-black/5">
                    <Image src={p.icon} alt="" fill className="object-contain p-1.5" sizes="56px" />
                  </span>
                  {p.recommended && (
                    <span className="absolute right-5 top-5 rounded-full bg-white px-3 py-1 text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#CC089E]">Recommended</span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 px-6 pb-5">
                    <h2 className="text-[20px] font-semibold text-white">{p.name}</h2>
                    <p className="mt-1 text-[14px] leading-snug text-white/85">{p.blurb}</p>
                  </div>
                </div>
                <div className="flex flex-1 flex-col px-6 pb-6 pt-6">
                  <div className="flex items-baseline gap-1.5">
                    {p.monthly === -1 ? (
                      <span className="text-[34px] font-semibold tracking-tight">Custom</span>
                    ) : (
                      <>
                        <span className="text-[34px] font-semibold tracking-tight">${annual ? p.annual : p.monthly}</span>
                        <span className="text-[14.5px] text-ink-soft">/ month{annual && p.monthly > 0 ? ", billed annually" : ""}</span>
                      </>
                    )}
                  </div>
                  <Link href={p.name === "Enterprise" ? "/contact" : "/signup"} className={`mt-5 rounded-full py-3 text-center text-[15.5px] font-semibold transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] ${p.dark ? "bg-ink text-white hover:bg-black" : "bg-white ring-1 ring-black/15 hover:bg-cream"}`}>
                    {p.cta}
                  </Link>
                  {(p.name === "Launch" || p.name === "Growth") && (
                    <Link href="#packs" className="mt-2.5 text-center text-[13.5px] font-medium text-ink-soft underline underline-offset-2">
                      or buy now
                    </Link>
                  )}
                  <ul className="mt-6 space-y-2.5 border-t border-line pt-5">
                    {p.features.map((f) => (
                      <li key={f} className={`flex gap-2.5 text-[14.5px] leading-snug ${f.endsWith("plus:") ? "font-medium italic text-ink-soft" : ""}`}>
                        {!f.endsWith("plus:") && (
                          <svg className="mt-0.5 shrink-0 text-green" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden><path d="M4 12.5 9.5 18 20 6.5" /></svg>
                        )}
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
          <button
            onClick={() => setCompareOpen((v) => !v)}
            aria-expanded={compareOpen}
            aria-controls="plan-compare"
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-white py-3.5 text-[15px] font-semibold ring-1 ring-black/5 transition duration-200 hover:bg-cream"
          >
            See full plan comparison
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden className={`transition-transform duration-300 ${compareOpen ? "rotate-180" : ""}`}><path d="M12 5v14m-6-6 6 6 6-6" /></svg>
          </button>
          <div
            id="plan-compare"
            className={`grid transition-all duration-500 [transition-timing-function:cubic-bezier(0.22,0.9,0.28,1)] ${compareOpen ? "mt-6 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
          >
            <div className="overflow-hidden">
              <div className="overflow-x-auto rounded-[26px] bg-white ring-1 ring-black/5">
                <table className="w-full min-w-[720px] text-left text-[15px]">
                  <thead>
                    <tr className="border-b border-line">
                      <th className="px-6 py-5 text-[13px] font-semibold uppercase tracking-[0.1em] text-ink-soft">Compare plans</th>
                      {PLANS.map((p) => (
                        <th key={p.name} className="px-6 py-5">
                          <span className="flex items-center gap-2 text-[16px] font-semibold normal-case tracking-normal text-ink">
                            <span className={`h-3 w-3 rounded-full ${p.band}`} />
                            {p.name}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-line/70">
                      <td className="px-6 py-4 font-medium">Price</td>
                      {PLANS.map((p) => (
                        <td key={p.name} className="px-6 py-4">
                          {p.monthly === -1 ? (
                            <span className="font-semibold">Custom</span>
                          ) : (
                            <>
                              <span className="font-semibold">${annual ? p.annual : p.monthly}</span>
                              <span className="text-ink-soft"> / month{annual && p.monthly > 0 ? ", billed annually" : ""}</span>
                            </>
                          )}
                        </td>
                      ))}
                    </tr>
                    {COMPARE_ROWS.map((row) => (
                      <tr key={row.label} className="border-b border-line/70 transition-colors duration-150 last:border-0 hover:bg-cream/60">
                        <td className="px-6 py-4 font-medium">{row.label}</td>
                        {row.values.map((v, i) => (
                          <td key={i} className="px-6 py-4">
                            {v === true ? (
                              <svg className="text-green" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-label="Included"><path d="M4 12.5 9.5 18 20 6.5" /></svg>
                            ) : v === false ? (
                              <span className="text-ink/30" aria-label="Not included">—</span>
                            ) : (
                              <span>{v}</span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-center text-[14.5px] text-ink-soft">
                Subscription credits pay for data actions. Upgrade orders are paid from top-up credits.
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Packages strip */}
      <section className={`${WRAP} pt-20`}>
        <Reveal>
          <h2 className="text-center text-[34px] font-semibold tracking-[-0.02em] md:text-[42px]">
            Prefer to pay per result? <span className="text-ink/45">Fixed packages</span>
          </h2>
          <p className="mx-auto mt-3 max-w-[560px] text-center text-[17px] text-ink-soft">
            The same results as fixed-price packages for the UK and the US. No subscription needed.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {PACKAGES.map((p) => (
              <div key={p.label} className="rounded-[22px] bg-white p-5 ring-1 ring-black/5 transition duration-300">
                <div className="text-[26px] font-semibold tracking-tight">{p.price}</div>
                <div className="mt-1 text-[14px] leading-snug text-ink-soft">{p.label}</div>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Per-action prices */}
      <section className={`${WRAP} pt-20`}>
        <Reveal>
          <h2 className="text-center text-[34px] font-semibold tracking-[-0.02em] md:text-[42px]">
            What each action costs
          </h2>
          <div className="mx-auto mt-8 max-w-[920px] overflow-hidden rounded-[28px] bg-white ring-1 ring-black/5">
            <table className="w-full text-left text-[15px]">
              <thead>
                <tr className="border-b border-line bg-[#F9F8F6] text-[12px] uppercase tracking-[0.1em] text-ink-soft">
                  <th className="px-6 py-4 font-semibold">Action</th>
                  <th className="px-6 py-4 font-semibold">Price</th>
                  <th className="hidden px-6 py-4 font-semibold md:table-cell">Good to know</th>
                </tr>
              </thead>
              <tbody>
                {ACTIONS.map(([name, price, note]) => (
                  <tr key={name} className="border-b border-line/70 transition-colors duration-150 last:border-0 hover:bg-cream/60">
                    <td className="px-6 py-4 font-medium">{name}</td>
                    <td className="px-6 py-4">
                      {price}
                      {note === "NOT ON SALE YET" && (
                        <span className="ml-2 rounded-[6px] bg-tint-peach px-2.5 py-0.5 align-middle text-[11px] font-bold uppercase tracking-[0.06em] text-ink">Not on sale yet</span>
                      )}
                    </td>
                    <td className="hidden px-6 py-4 text-ink-soft md:table-cell">{note === "NOT ON SALE YET" ? "Listed so the full price list stays honest." : note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-center text-[14.5px] text-ink-soft">1 credit = $0.10. A check that finds nothing is never charged.</p>
        </Reveal>
      </section>

      {/* Top-up packs */}
      <section id="packs" className={`${WRAP} pt-20`}>
        <Reveal>
          <h2 className="text-center text-[34px] font-semibold tracking-[-0.02em] md:text-[42px]">
            Top-up packs
          </h2>
          <p className="mx-auto mt-3 max-w-[520px] text-center text-[17px] text-ink-soft">
            One-off credit packs for any workspace. Credits never expire.
          </p>
          <div className="mx-auto mt-8 grid max-w-[920px] gap-5 md:grid-cols-3">
            {PACKS.map(([credits, price, line]) => (
              <article key={credits} className="relative flex flex-col rounded-[28px] bg-white ring-1 ring-black/5 transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)]">
                <div className="relative mx-3 mt-3 h-[164px] shrink-0 rounded-[22px] bg-[#035D44]">
                  <span className="absolute -top-7 left-6 block h-14 w-14 overflow-hidden rounded-[16px] bg-cream ring-1 ring-black/5">
                    <Image src="/art/icon-credits.webp" alt="" fill className="object-contain p-1.5" sizes="56px" />
                  </span>
                  <div className="absolute inset-x-0 bottom-0 px-6 pb-5">
                    <h3 className="text-[20px] font-semibold text-white">{credits}</h3>
                    <p className="mt-1 text-[14px] leading-snug text-white/85">Credits never expire.</p>
                  </div>
                </div>
                <div className="flex flex-1 flex-col px-6 pb-6 pt-6">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[34px] font-semibold tracking-tight">{price}</span>
                  </div>
                  <p className="mt-2 text-[13.5px] leading-snug text-ink-soft">{line}</p>
                  <Link href="/signup" className="mt-5 rounded-full bg-white py-3 text-center text-[15.5px] font-semibold ring-1 ring-black/15 transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-cream">
                    Add credits
                  </Link>
                  <ul className="mt-6 space-y-2.5 border-t border-line pt-5">
                    {PACK_FEATURES.map((f) => (
                      <li key={f} className="flex gap-2.5 text-[14.5px] leading-snug">
                        <svg className="mt-0.5 shrink-0 text-green" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden><path d="M4 12.5 9.5 18 20 6.5" /></svg>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Trust tiles */}
      <section className={`${WRAP} pt-20`}>
        <Reveal>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {TRUST.map(([title, line]) => (
              <div key={title} className="rounded-[28px] bg-tint-blue/60 p-6 ring-1 ring-black/5 transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)]">
                <span className="relative block h-11 w-11 overflow-hidden rounded-[13px] bg-cream ring-1 ring-black/5">
                  <Image src="/art/icon-trust-shield.webp" alt="" fill className="object-contain p-1" sizes="44px" />
                </span>
                <h3 className="mt-4 text-[16.5px] font-semibold leading-snug">{title}</h3>
                <p className="mt-1.5 text-[14px] leading-snug text-ink-soft">{line}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Customers band (Clay's oat band between plans and FAQ) */}
      <section className="mt-20 bg-[#F9F8F6] py-16 md:py-20">
        <div className={WRAP}>
          <Reveal>
            <p className="text-center text-[12px] font-semibold uppercase tracking-[0.14em] text-accent">Customers</p>
            <h2 className="mt-3 text-center text-[34px] font-semibold tracking-[-0.02em] md:text-[42px]">
              Teams that fill tables{" "}<span className="text-ink/45">every week</span>
            </h2>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {CUSTOMERS.map((c) => (
                <article key={c.name} className="overflow-hidden rounded-[26px] bg-white ring-1 ring-black/5 transition duration-300">
                  <div className="relative h-[190px]">
                    <Image src={c.photo} alt="" fill className="photo-grade object-cover" sizes="(max-width: 768px) 100vw, 400px" />
                    <div className="photo-veil absolute inset-0" />
                  </div>
                  <div className="p-6">
                    <p className="text-[16.5px] leading-relaxed">&ldquo;{c.quote}&rdquo;</p>
                    <div className="mt-5 text-[15px] font-semibold">{c.name}</div>
                    <div className="text-[13.5px] text-ink-soft">{c.role}</div>
                  </div>
                </article>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Security band: plain, verifiable facts about how data and money
          are handled. No badges, no invented certifications. */}
      <section className={`${WRAP} pt-20`}>
        <Reveal>
          <p className="text-center text-[12px] font-semibold uppercase tracking-[0.14em] text-accent">Security</p>
          <h2 className="mt-3 text-center text-[34px] font-semibold tracking-[-0.02em] md:text-[42px]">
            Security,{" "}<span className="text-ink/45">in plain terms</span>
          </h2>
          <p className="mx-auto mt-3 max-w-[560px] text-center text-[17px] text-ink-soft">
            No badges and no fine print. Just how your keys, your card and your credits are actually handled.
          </p>
          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {SECURITY.map(([title, line]) => (
              <div key={title} className="rounded-[24px] bg-[#F9F8F6] p-6 ring-1 ring-black/5 transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)]">
                <span className="relative block h-11 w-11 overflow-hidden rounded-[13px] bg-cream ring-1 ring-black/5">
                  <Image src="/art/icon-trust-shield.webp" alt="" fill className="object-contain p-1" sizes="44px" />
                </span>
                <h3 className="mt-4 text-[16.5px] font-semibold leading-snug">{title}</h3>
                <p className="mt-1.5 text-[14px] leading-snug text-ink-soft">{line}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* FAQ */}
      <section className={`${WRAP} pt-20`}>
        <Reveal>
          <h2 className="text-center text-[34px] font-semibold tracking-[-0.02em] md:text-[42px]">Frequently asked questions</h2>
          <div className="mx-auto mt-8 max-w-[820px] space-y-3">
            {FAQS.map(([q, a], i) => (
              <div key={q} className="overflow-hidden rounded-[12px] bg-white ring-1 ring-black/5">
                <button onClick={() => setOpenFaq(openFaq === i ? -1 : i)} aria-expanded={openFaq === i} className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-[16.5px] font-semibold transition-colors duration-150 hover:bg-cream/60">
                  {q}
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cream text-[18px] transition-transform duration-300 ${openFaq === i ? "rotate-45" : ""}`}>+</span>
                </button>
                <div className={`grid transition-[grid-template-rows] duration-[350ms] [transition-timing-function:cubic-bezier(0.22,0.9,0.28,1)] ${openFaq === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`} aria-hidden={openFaq !== i}>
                  <div className="min-h-0 overflow-hidden">
                    <p className="px-6 pb-5 text-[15.5px] leading-relaxed text-ink-soft">{a}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Final CTA + footer */}
      <section className={`${WRAP} pb-10 pt-20`}>
        <Reveal>
          <div className="band-gradient rounded-[36px] px-6 py-14 text-center text-white md:py-16">
            <h2 className="mx-auto max-w-[640px] text-[36px] font-semibold leading-[1.06] tracking-[-0.025em] md:text-[48px]">
              Start with 150 free credits
            </h2>
            <p className="mx-auto mt-4 max-w-[480px] text-[17px] text-white/85">
              Build your first table today. No card needed.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/signup" className="cta-cream rounded-full bg-white px-6 py-3 text-[16px] font-semibold text-ink">
                Start free trial →
              </Link>
              <Link href="/contact" className="rounded-full bg-lime px-6 py-3 text-[16px] font-semibold text-ink transition-[background-color] duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-[#c2d63d]">
                Get a demo →
              </Link>
            </div>
          </div>
        </Reveal>
        <div className="mt-6">
          <Footer />
        </div>
      </section>
    </div>
  );
}
