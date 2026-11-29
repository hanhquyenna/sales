import Image from "next/image";
import Link from "next/link";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import Reveal from "@/components/site/Reveal";
import { Eyebrow, HeroCtas, FinalCta, SectionHead, Check, WRAP, contourTexture } from "@/components/site/product/shared";
import Faq from "@/components/site/product/Faq";

/* Audiences - Clay's structure translated to Quarry: hero, an
   input -> table -> output connector diagram over a textured green panel,
   a segment-builder mock, steps, a Capabilities section built like Clay's
   (three deep alternating cards over textured orange panels), testimonials,
   FAQ, CTA. */

function ConnectorDiagram() {
  return (
    <div className="relative rounded-[32px] bg-[#065231] px-5 py-10 shadow-[0_24px_60px_rgba(4,61,36,0.3)] md:px-10 lg:pb-14 lg:pt-24" style={{ backgroundImage: `${contourTexture("rgba(255,255,255,0.09)")}, radial-gradient(ellipse 70% 55% at 50% 0%, rgba(215,233,79,0.16), transparent 65%)`, backgroundSize: "560px 560px, 100% 100%" }}>
      {/* floating tags on the connector paths */}
      <span className="absolute left-[10%] top-[7%] z-20 hidden items-center gap-1.5 rounded-full bg-lime px-3 py-1.5 text-[11px] font-bold text-ink shadow-[0_8px_20px_rgba(0,0,0,0.25)] lg:inline-flex" aria-hidden>
        Saved searches <span className="h-1.5 w-1.5 rounded-full bg-ink" />
      </span>
      <span className="absolute right-[6%] top-[7%] z-20 hidden items-center gap-1.5 rounded-full bg-lime px-3 py-1.5 text-[11px] font-bold text-ink shadow-[0_8px_20px_rgba(0,0,0,0.25)] lg:inline-flex" aria-hidden>
        <span className="h-1.5 w-1.5 rounded-full bg-ink" /> Verified emails
      </span>
      {/* dashed connector paths */}
      <svg className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block" viewBox="0 0 1200 430" preserveAspectRatio="none" aria-hidden>
        <path d="M300 215 C 420 215, 430 120, 560 120" fill="none" stroke="#d7e94f" strokeWidth="2.5" strokeDasharray="7 8" opacity="0.95" />
        <path d="M300 215 C 420 215, 430 320, 560 320" fill="none" stroke="#d7e94f" strokeWidth="2.5" strokeDasharray="7 8" opacity="0.7" />
        <path d="M640 120 C 770 120, 790 215, 905 215" fill="none" stroke="#d7e94f" strokeWidth="2.5" strokeDasharray="7 8" opacity="0.95" />
        <path d="M640 320 C 770 320, 790 215, 905 215" fill="none" stroke="#d7e94f" strokeWidth="2.5" strokeDasharray="7 8" opacity="0.7" />
      </svg>
      <div className="relative grid items-start gap-6 lg:grid-cols-[280px_1fr_280px]">
        {/* Input card */}
        <div className="rounded-[20px] bg-white p-5 shadow-[0_18px_40px_rgba(0,0,0,0.22)] lg:mt-14">
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Input</div>
          <div className="mt-3.5 space-y-2.5">
            {[
              ["Filters", "Industry, size, title, country"],
              ["Your lists", "CSV imports, deduped on arrival"],
              ["Saved searches", "Find forms you run again"],
            ].map(([t, s]) => (
              <div key={t} className="rounded-[12px] bg-cream px-3.5 py-3 ring-1 ring-line/70">
                <div className="flex items-center gap-2 text-[13.5px] font-bold"><span className="h-2 w-2 rounded-full bg-pop-peach" aria-hidden />{t}</div>
                <div className="mt-0.5 pl-4 text-[12px] text-ink-soft">{s}</div>
              </div>
            ))}
          </div>
          <span className="mt-4 inline-flex rounded-full bg-tint-peach px-3 py-1 text-[11.5px] font-bold text-pop-peach">Your market, defined once</span>
        </div>
        {/* Table mock - straddles the panel's top edge, hub badge on its rim */}
        <div className="relative lg:-mt-36">
          <span className="absolute -top-7 left-1/2 z-20 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full bg-white shadow-[0_12px_28px_rgba(0,0,0,0.28)] ring-1 ring-black/5" aria-hidden>
            <span className="inline-block h-6 w-6 rounded-[6px] bg-[linear-gradient(180deg,#7a9a01_0_33%,#e8913a_33%_66%,#065231_66%)]" />
          </span>
          <div className="overflow-hidden rounded-[20px] bg-white shadow-[0_18px_40px_rgba(0,0,0,0.22)]">
          <div className="flex items-center gap-2 border-b border-line px-5 py-3.5">
            <span className="text-[13.5px] font-bold">North West hiring managers</span>
            <span className="ml-auto rounded-full bg-tint-lime px-2.5 py-1 text-[11px] font-bold text-pop-lime">Audience</span>
          </div>
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-line text-[11px] uppercase tracking-wide text-ink-soft">
                <th className="px-5 py-2.5 font-semibold">Name</th>
                <th className="px-5 py-2.5 font-semibold">Company</th>
                <th className="px-5 py-2.5 font-semibold">Fit</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Amelia Hart", "Northgate Engineering", "92"],
                ["Jonas Berg", "Berg Logistics", "87"],
                ["Priya Nair", "Nair and Co", "85"],
                ["Tom Ellery", "Ellery Builds", "81"],
              ].map(([n, c, f]) => (
                <tr key={n} className="border-b border-line/60 last:border-0">
                  <td className="px-5 py-3 font-semibold">{n}</td>
                  <td className="px-5 py-3 text-ink-soft">{c}</td>
                  <td className="px-5 py-3"><span className="pill pill-green">{f}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-line px-5 py-3 text-[12px] text-ink-soft">Sample rows · 1,284 people match this audience</div>
          </div>
        </div>
        {/* Output card */}
        <div className="rounded-[20px] bg-white p-5 shadow-[0_18px_40px_rgba(0,0,0,0.22)] lg:mt-14">
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Output</div>
          <div className="mt-3.5 space-y-2.5">
            {[
              ["Enrich", "Emails found and verified in place"],
              ["Export", "Clean CSV, ready for your sequencer"],
              ["Upgrade", "Rows become calls and meetings"],
            ].map(([t, s]) => (
              <div key={t} className="rounded-[12px] bg-cream px-3.5 py-3 ring-1 ring-line/70">
                <div className="flex items-center gap-2 text-[13.5px] font-bold"><span className="h-2 w-2 rounded-full bg-accent" aria-hidden />{t}</div>
                <div className="mt-0.5 pl-4 text-[12px] text-ink-soft">{s}</div>
              </div>
            ))}
          </div>
          <span className="mt-4 inline-flex rounded-full bg-tint-lime px-3 py-1 text-[11.5px] font-bold text-pop-lime">Same table, every next step</span>
        </div>
      </div>
    </div>
  );
}

function SegmentBuilderMock() {
  const chips: Array<[string, string]> = [
    ["Job title", "Hiring Manager, Operations Director"],
    ["Industry", "Engineering, Construction"],
    ["Company size", "11 - 200 employees"],
    ["Country", "United Kingdom"],
    ["Region", "North West, West Midlands"],
  ];
  return (
    <div className="overflow-hidden rounded-[24px] bg-white shadow-[0_20px_44px_rgba(22,21,15,0.12)] ring-1 ring-black/5">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-6 py-4">
        <span className="text-[15px] font-bold">Build a segment</span>
        <span className="pill pill-grey">People</span>
        <span className="ml-auto text-[13px] font-semibold text-accent">1,284 matches</span>
      </div>
      <div className="space-y-3 px-6 py-5">
        {chips.map(([label, value]) => (
          <div key={label} className="flex flex-wrap items-center gap-3">
            <span className="w-[110px] shrink-0 text-[12.5px] font-semibold text-ink-soft">{label}</span>
            <span className="rounded-full bg-cream px-3.5 py-1.5 text-[13px] font-semibold ring-1 ring-line">{value}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t border-line px-6 py-4">
        <span className="rounded-full bg-ink px-5 py-2.5 text-[13.5px] font-semibold text-white">Create table</span>
        <span className="text-[13px] text-ink-soft">You see the match count before a single credit is spent.</span>
      </div>
    </div>
  );
}

/* ---------- Trusted mosaic (same tiles, treatment and placeholder
   customer logos as the homepage band; stat tiles carry product facts,
   never invented customer numbers). ---------- */
function LogoTile({ name, wide = false }: { name: string; wide?: boolean }) {
  return (
    <div className={`flex h-[104px] shrink-0 items-center justify-center rounded-[22px] bg-white px-6 shadow-[0_2px_12px_rgba(22,21,15,0.05)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(22,21,15,0.10)] ${wide ? "w-[300px]" : "w-[196px]"}`}>
      <span className="whitespace-nowrap text-[21px] font-semibold tracking-[-0.01em] text-ink/55">{name}</span>
    </div>
  );
}

function StatTile({ big, label, wide = false }: { big: string; label: string; wide?: boolean }) {
  return (
    <div className={`flex h-[104px] shrink-0 flex-col items-start justify-center rounded-[22px] bg-white px-6 shadow-[0_2px_12px_rgba(22,21,15,0.05)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(22,21,15,0.10)] ${wide ? "w-[300px]" : "w-[196px]"}`}>
      <span className="text-[32px] font-semibold leading-none tracking-tight">{big}</span>
      <span className="mt-1.5 text-[10px] font-semibold uppercase leading-tight tracking-[0.12em] text-ink-soft">{label}</span>
    </div>
  );
}

function TrustedMosaic() {
  const rowA: React.ReactNode[] = [
    <LogoTile key="a1" name="HubSpot" />,
    <StatTile key="a2" big="0.1" label="Credits per row to create a table" />,
    <LogoTile key="a3" name="Stripe" wide />,
    <LogoTile key="a4" name="Notion" />,
    <LogoTile key="a5" name="Figma" />,
    <StatTile key="a6" big="0" label="Charged for contacts you already own" wide />,
    <LogoTile key="a7" name="Intercom" />,
    <LogoTile key="a8" name="Vanta" />,
  ];
  const rowB: React.ReactNode[] = [
    <LogoTile key="b1" name="Canva" />,
    <LogoTile key="b2" name="Datadog" wide />,
    <StatTile key="b3" big="1" label="Table for every next step" />,
    <LogoTile key="b4" name="Anthropic" wide />,
    <LogoTile key="b5" name="Okta" />,
    <StatTile key="b6" big="Free" label="CSV export, any time" wide />,
    <LogoTile key="b7" name="Ramp" />,
    <LogoTile key="b8" name="Google" />,
  ];
  return (
    <section className={`${WRAP} mt-16 md:mt-20`}>
      <Reveal>
        <div className="marquee-paused overflow-hidden rounded-[40px] bg-[#f3efe3] px-0 py-10 shadow-[0_24px_56px_rgba(22,21,15,0.10)] ring-1 ring-black/5">
          <p className="mx-auto max-w-[560px] px-6 text-center text-[24px] leading-snug text-ink/70 md:text-[26px]">
            Trusted by teams who build their market once. Inspired by our <span className="font-semibold text-ink">customers</span>. Built with love.
          </p>
          <div className="relative mt-9 space-y-4 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
            <div className="marquee-track flex w-max gap-4 pr-4">
              {[...rowA, ...rowA]}
            </div>
            <div className="marquee-track marquee-rev marquee-track-fast flex w-max gap-4 pr-4">
              {[...rowB, ...rowB]}
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/* ---------- Testimonials (homepage card language on the oat band;
   same fictional placeholder people as the homepage set, with
   audiences-specific placeholder quotes until real copy lands). ---------- */
const TESTIMONIALS = [
  { photo: "/art/portraits/women-44.jpg", quote: "We defined our North West market once and saved it. Every Monday the same table refreshes, and nobody rebuilds the list from scratch.", name: "Emma Clarke", role: "Director, Engineering Recruitment" },
  { photo: "/art/portraits/women-68.jpg", quote: "The match count is the feature. We knew exactly how many hiring managers existed in our patch before we spent a single credit.", name: "Laura Bennett", role: "Founder, Construction Staffing" },
  { photo: "/art/portraits/men-85.jpg", quote: "Our old lists lived in five spreadsheets and three inboxes. Now the whole market is one audience, and every row says what it cost.", name: "Jack Morrison", role: "Sales Director, Industrial Supplies" },
];

function TestimonialBand() {
  return (
    <section className="bg-[#F9F8F6] py-20 md:py-24">
      <div className={WRAP}>
        <Reveal>
          <h2 className="text-[40px] font-semibold tracking-[-0.02em] md:text-[48px]">
            Hear it from <span className="text-ink/45">the teams using it</span>
          </h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <article key={t.name} className="overflow-hidden rounded-[28px] bg-white shadow-[0_14px_36px_rgba(22,21,15,0.08)] ring-1 ring-black/5">
                <div className="relative h-[300px]">
                  <Image src={t.photo} alt="" fill className="photo-grade object-cover" sizes="400px" />
                  <div className="photo-veil absolute inset-0" />
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 shadow-lg">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
                    </span>
                  </span>
                </div>
                <div className="p-8">
                  <p className="text-[18px] leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                  <div className="mt-6 text-[15px] font-semibold">{t.name}</div>
                  <div className="text-[13.5px] text-ink-soft">{t.role}</div>
                </div>
              </article>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const STEPS: Array<[string, string, string]> = [
  ["1", "Define the segment", "Use the same simple forms as Find: job title and level for people; industry, size, revenue, founded year and location type for companies."],
  ["2", "Check the count first", "Quarry shows how many people or companies match before you create anything. Too broad or too narrow, you adjust the filters, not your budget."],
  ["3", "Work the table", "The audience is a table like any other: add find and verify columns, export a CSV, or select rows and upgrade them to booked calls and held meetings."],
];

/* ---------- Capabilities (Clay's structure: a plain 44px H2, then three
   deep white cards, each with a textured orange visual panel on one side
   and eyebrow / H3 / paragraph / text link on the other, alternating).
   Every mock below is built from Quarry's real features only. ---------- */

const AUD_ORANGE = "#F07010";

function HubMark({ className = "h-14 w-14" }: { className?: string }) {
  return (
    <span className={`flex ${className} items-center justify-center rounded-full bg-white shadow-[0_12px_28px_rgba(0,0,0,0.25)] ring-1 ring-black/5`} aria-hidden>
      <span className="inline-block h-6 w-6 rounded-[6px] bg-[linear-gradient(180deg,#7a9a01_0_33%,#e8913a_33%_66%,#065231_66%)]" />
    </span>
  );
}

function OrangePanel({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="relative flex min-h-[540px] flex-col overflow-hidden rounded-[24px] p-5 md:p-6 lg:h-[584px]"
      style={{
        backgroundColor: AUD_ORANGE,
        backgroundImage: `${contourTexture("rgba(255,255,255,0.10)")}, radial-gradient(ellipse 85% 55% at 50% 0%, rgba(255,255,255,0.20), transparent 62%)`,
        backgroundSize: "560px 560px, 100% 100%",
      }}
    >
      {children}
    </div>
  );
}

/* Card 1 visual: every way a list enters Quarry, drawn into one table. */
function SourcesVisual() {
  const sources: Array<[string, string]> = [
    ["CSV import", "Your existing lists, uploaded as a file"],
    ["Find people", "Job title, level, country, languages"],
    ["Find companies", "Industry, size, revenue, founded year"],
  ];
  const rows: Array<[string, string, string]> = [
    ["Amelia Hart", "Northgate Engineering", "Find people"],
    ["Jonas Berg", "Berg Logistics", "CSV import"],
    ["Priya Nair", "Nair and Co", "Saved search"],
    ["Tom Ellery", "Ellery Builds", "Find companies"],
    ["Hannah Cole", "Cole Interiors", "CSV import"],
  ];
  return (
    <OrangePanel>
      <div className="grid gap-3 sm:grid-cols-3">
        {sources.map(([t, s]) => (
          <div key={t} className="rounded-[14px] bg-white p-3.5 shadow-[0_10px_24px_rgba(120,45,0,0.25)]">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[13.5px] font-bold leading-tight">{t}</span>
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cream text-[13px] font-bold ring-1 ring-line" aria-hidden>+</span>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-snug text-ink-soft">{s}</p>
          </div>
        ))}
      </div>
      <div className="relative h-[104px] shrink-0" aria-hidden>
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 600 104" preserveAspectRatio="none">
          <path d="M100 0 C 100 62, 268 58, 300 96" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="2" />
          <path d="M300 0 C 300 40, 300 60, 300 96" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="2" />
          <path d="M500 0 C 500 62, 332 58, 300 96" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="2" />
        </svg>
        <span className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2">
          <HubMark />
        </span>
      </div>
      <div className="relative z-10 mt-7 flex-1 overflow-hidden rounded-[16px] bg-white shadow-[0_16px_36px_rgba(120,45,0,0.28)]">
        <div className="flex items-center gap-2 border-b border-line px-5 py-3">
          <span className="text-[13px] font-bold">People</span>
          <span className="rounded-full bg-tint-peach px-2.5 py-0.5 text-[11px] font-bold text-pop-peach">One table</span>
          <span className="ml-auto text-[12px] text-ink-soft">Deduped on arrival</span>
        </div>
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-line text-[11px] uppercase tracking-wide text-ink-soft">
              <th className="px-5 py-2.5 font-semibold">Name</th>
              <th className="px-5 py-2.5 font-semibold">Company</th>
              <th className="hidden px-5 py-2.5 font-semibold sm:table-cell">Source</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([n, c, s]) => (
              <tr key={n} className="border-b border-line/60 last:border-0">
                <td className="px-5 py-3 font-semibold">{n}</td>
                <td className="px-5 py-3 text-ink-soft">{c}</td>
                <td className="hidden px-5 py-3 text-ink-soft sm:table-cell">{s}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </OrangePanel>
  );
}

/* Card 2 visual: filter chips flowing into a live records panel. */
function FiltersVisual() {
  const chips: Array<[string, string]> = [
    ["Job title", "contains 'Hiring Manager'"],
    ["Industry", "contains 'Engineering'"],
    ["Company size", "11 to 200"],
    ["Region", "North West"],
    ["Work email", "is not empty"],
  ];
  const rows: Array<[string, string]> = [
    ["Amelia Hart", "Northgate Engineering"],
    ["Tom Ellery", "Ellery Builds"],
    ["Hannah Cole", "Cole Interiors"],
    ["Jonas Berg", "Berg Logistics"],
  ];
  return (
    <OrangePanel>
      <div className="flex flex-1 flex-col gap-5 sm:flex-row">
        <div className="flex flex-col justify-center gap-3 sm:w-[46%]">
          {chips.map(([a, b], i) => (
            <div key={a} className={`flex items-center gap-2 self-start rounded-full bg-white py-2 pl-4 pr-3 shadow-[0_8px_20px_rgba(120,45,0,0.22)] ${i === chips.length - 1 ? "opacity-60" : ""}`}>
              <span className="whitespace-nowrap text-[12.5px] font-bold">{a}</span>
              <span className="whitespace-nowrap rounded-full bg-cream px-2.5 py-1 text-[11.5px] font-semibold text-ink-soft ring-1 ring-line/70">{b}</span>
            </div>
          ))}
          <div className="mt-2 hidden items-center gap-3 sm:flex" aria-hidden>
            <span className="h-px flex-1 bg-white/70" />
            <HubMark className="h-11 w-11" />
            <span className="h-px flex-1 bg-white/70" />
          </div>
          <p className="text-[12.5px] font-semibold leading-snug text-white/90">
            Saved once. A refresh lands in this same table, never a new one.
          </p>
        </div>
        <div className="flex flex-1 flex-col overflow-hidden rounded-[16px] bg-white shadow-[0_16px_36px_rgba(120,45,0,0.28)]">
          <div className="flex items-center gap-4 border-b border-line px-5 py-3 text-[12.5px] font-semibold">
            <span className="border-b-2 border-ink pb-0.5">Records</span>
            <span className="text-ink-soft">Sources</span>
            <span className="text-ink-soft">Exports</span>
          </div>
          <div className="flex items-end justify-between px-5 pt-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">Total matches</div>
              <div className="mt-0.5 text-[26px] font-extrabold leading-none">1,284</div>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">Last refreshed</div>
              <div className="mt-0.5 text-[14px] font-bold">Today</div>
            </div>
          </div>
          <div className="px-5 pt-3">
            <span className="inline-flex rounded-full bg-ink px-3.5 py-1.5 text-[12px] font-semibold text-white">Filters</span>
          </div>
          <table className="mt-3 w-full text-left text-[13px]">
            <thead>
              <tr className="border-y border-line text-[11px] uppercase tracking-wide text-ink-soft">
                <th className="px-5 py-2.5 font-semibold">Name</th>
                <th className="px-5 py-2.5 font-semibold">Company</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([n, c]) => (
                <tr key={n} className="border-b border-line/60 last:border-0">
                  <td className="px-5 py-3 font-semibold">{n}</td>
                  <td className="px-5 py-3 text-ink-soft">{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-auto border-t border-line px-5 py-3 text-[12px] text-ink-soft">Count shown before a single credit is spent</div>
        </div>
      </div>
    </OrangePanel>
  );
}

/* Card 3 visual: the actions one row can run, over the deduped table. */
function ActionsVisual() {
  const actions: Array<[string, string]> = [
    ["Find work emails", "1 credit per row"],
    ["Verify emails", "0.1 credits per row"],
    ["Enrich people", "5 credits per row"],
    ["Export CSV", "Free"],
    ["Book discovery calls", "2,250 credits per person"],
    ["Book held meetings", "3,990 credits per person"],
  ];
  const chips: Array<[string, boolean]> = [
    ["Matched on LinkedIn URL", false],
    ["Already owned: not charged", false],
    ["Deduped on email + domain", true],
  ];
  return (
    <OrangePanel>
      <div className="flex flex-1 gap-4">
        <div className="hidden w-[196px] shrink-0 flex-col justify-center gap-3 lg:flex" aria-hidden>
          {chips.map(([c, lime]) => (
            <span key={c} className={`self-start whitespace-nowrap rounded-full px-3.5 py-2 text-[11px] font-bold shadow-[0_10px_24px_rgba(120,45,0,0.28)] ${lime ? "bg-lime text-ink" : "bg-white"}`}>
              {c}
            </span>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="overflow-hidden rounded-[18px] bg-white shadow-[0_20px_44px_rgba(120,45,0,0.32)]">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <span className="text-[13.5px] font-bold">Actions</span>
              <span className="text-[12px] font-semibold text-ink-soft">1 row selected</span>
            </div>
            <ul className="divide-y divide-line/60 px-5">
              {actions.map(([a, b]) => (
                <li key={a} className="flex items-center justify-between gap-3 py-3 text-[13px]">
                  <span className="font-semibold">{a}</span>
                  <span className="whitespace-nowrap text-ink-soft">{b}</span>
                </li>
              ))}
            </ul>
            <div className="border-t border-line px-5 py-4">
              <span className="flex items-center justify-center rounded-full bg-ink py-2.5 text-[13.5px] font-semibold text-white">Run action</span>
            </div>
          </div>
          <div className="mt-auto overflow-hidden rounded-[16px] bg-white shadow-[0_16px_36px_rgba(120,45,0,0.28)]">
            <table className="w-full text-left text-[13px]">
              <tbody>
                <tr className="border-b border-line/60">
                  <td className="px-5 py-3 font-semibold">Jonas Berg</td>
                  <td className="px-5 py-3 text-ink-soft">Berg Logistics</td>
                  <td className="px-5 py-3 text-right"><span className="pill pill-green">Merged</span></td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-semibold">Priya Nair</td>
                  <td className="px-5 py-3 text-ink-soft">Nair and Co</td>
                  <td className="px-5 py-3 text-right"><span className="pill pill-grey">1 row</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </OrangePanel>
  );
}

function CapabilityCard({ eyebrow, title, body, linkLabel, linkHref, flip = false, visual }: {
  eyebrow: string; title: string; body: string; linkLabel: string; linkHref: string; flip?: boolean; visual: React.ReactNode;
}) {
  return (
    <Reveal>
      <div className="grid items-stretch gap-6 rounded-[32px] bg-white p-5 shadow-[0_20px_44px_rgba(22,21,15,0.07)] ring-1 ring-line md:p-6 lg:grid-cols-[1.12fr_0.88fr] lg:gap-12">
        <div className={flip ? "lg:order-2" : ""}>{visual}</div>
        <div className="flex flex-col px-1 py-3 md:px-3 lg:py-8">
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink">{eyebrow}</span>
          <h3 className="mt-4 text-[34px] font-extrabold leading-[1.06] tracking-[-0.02em] md:text-[40px]">{title}</h3>
          <div className="mt-auto pt-10">
            <p className="max-w-[46ch] text-[17px] leading-relaxed text-ink-soft">{body}</p>
            <Link href={linkHref} className="mt-5 inline-flex items-center gap-1.5 text-[15.5px] font-semibold text-ink underline decoration-2 underline-offset-[6px] transition hover:gap-2.5">
              {linkLabel} <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </div>
    </Reveal>
  );
}

export default function AudiencesPage() {
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      <main>
        {/* Hero */}
        <section className={`${WRAP} pt-16 md:pt-20`}>
          <Reveal>
            <div className="text-center">
              <h1 className="mx-auto max-w-5xl text-5xl font-extrabold leading-[1.03] tracking-[-0.025em] md:text-[80px]">
                Your whole market, saved as one audience
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-[18px] leading-relaxed text-ink-soft">
                Build a list once with the same simple forms as Find, keep it as a table, and fill in details or turn rows into calls and meetings whenever you need. No re-searching, no re-buying the same people.
              </p>
              <HeroCtas secondary={null} />
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="mt-20">
              <ConnectorDiagram />
            </div>
          </Reveal>
        </section>

        {/* Trusted mosaic, directly under the hero as on Clay */}
        <TrustedMosaic />

        {/* Segment builder */}
        <section className={`${WRAP} py-20 md:py-24`}>
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <Reveal>
              <div>
                <Eyebrow tone="text-pop-peach">Segments</Eyebrow>
                <h2 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-[-0.02em] md:text-[44px]">Filters in, <span className="text-ink-soft">a working list out</span></h2>
                <p className="mt-5 text-[17px] leading-relaxed text-ink-soft">
                  A segment is just a saved set of filters. For people: job title, job level from Board member to Manager, country and languages. For companies: industry, country, company size, company type, yearly revenue, year founded and location type.
                </p>
                <ul className="mt-6 space-y-3">
                  {["Match counts shown before you spend anything", "Imports are deduped on email, domain and LinkedIn URL", "A saved audience refreshes into the same table, not a new one"].map((t) => (
                    <li key={t} className="flex items-start gap-2.5 text-[15.5px] font-medium"><Check />{t}</li>
                  ))}
                </ul>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <SegmentBuilderMock />
            </Reveal>
          </div>
        </section>

        {/* Steps */}
        <section className={`${WRAP} pb-20 md:pb-24`}>
          <SectionHead
            eyebrow="How audiences work"
            title={<>From filters to a table <span className="text-ink-soft">in three steps</span></>}
          />
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {STEPS.map(([n, title, body]) => (
              <Reveal key={n}>
                <div className="h-full rounded-[24px] bg-white p-7 ring-1 ring-line transition hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(22,21,15,0.10)]">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-band text-[16px] font-extrabold text-white">{n}</span>
                  <div className="mt-5 text-xl font-bold">{title}</div>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-ink-soft">{body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Capabilities: Clay's three deep alternating cards */}
        <section className={`${WRAP} pb-20 md:pb-24`}>
          <Reveal>
            <h2 className="text-[44px] font-semibold leading-[1.1] tracking-[-0.02em]">Capabilities</h2>
          </Reveal>
          <div className="mt-10 space-y-6">
            <CapabilityCard
              eyebrow="Unified context"
              title="Access all your market data in one place"
              body="Import a CSV of the accounts you already work, run a Find search, or reopen a saved search. Everything lands in the same table and is checked against your workspace as it arrives, so you get one unified view of every company and contact, not five spreadsheets and three inboxes."
              linkLabel="Bring in your first list"
              linkHref="/signup"
              visual={<SourcesVisual />}
            />
            <CapabilityCard
              eyebrow="Dynamic audiences"
              title="Build dynamic, reusable audiences"
              body="Create audiences like North West hiring managers or West Midlands site managers with simple filters, for people and for companies. The match count is shown before you spend anything, and a saved audience refreshes into the same table, so there are no manual exports and no outdated prospect lists."
              linkLabel="Build an audience"
              linkHref="/signup"
              flip
              visual={<FiltersVisual />}
            />
            <CapabilityCard
              eyebrow="One row per person"
              title="The same person, once, ready for every next step"
              body="Rows are unified on email, company domain and LinkedIn URL before any paid action runs, so a duplicate never becomes a second charge. Build the audience once, then work that single row everywhere: find and verify emails in place, export a clean CSV for your sequencer, or upgrade it to booked calls and held meetings."
              linkLabel="See what a row can do"
              linkHref="/pricing"
              visual={<ActionsVisual />}
            />
          </div>
        </section>

        {/* Testimonials */}
        <TestimonialBand />

        {/* FAQ */}
        <section className={`${WRAP} pt-20 md:pt-24 pb-24`}>
          <SectionHead eyebrow="Questions" title="Audiences, answered" />
          <div className="mt-10">
            <Faq items={[
              ["What is the difference between Find and an audience?", "Find is the search you run once. An audience is that search, saved: the filters and the resulting table stay in your workspace, ready to enrich, export or upgrade whenever you come back."],
              ["Do I pay to create an audience?", "Creating the table costs 0.1 credits per row. You see the match count first, and paid actions like finding emails only run when you add those columns yourself."],
              ["Can I import my own list instead?", "Yes. Upload a CSV and it becomes a table, deduped against your workspace on email, company domain and LinkedIn URL before any paid action runs."],
              ["Can an audience become calls or meetings?", "Yes. Select rows and choose an upgrade: a booked discovery call at 2,250 credits per person, or a held qualified meeting at 3,990. You define what counts as qualified before anything is charged."],
            ]} />
          </div>
        </section>
      </main>
      <FinalCta />
      <Footer />
    </div>
  );
}
