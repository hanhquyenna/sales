import Link from "next/link";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import Reveal from "@/components/site/Reveal";
import { Eyebrow, HeroCtas, FinalCta, SectionHead, Check, WRAP, contourTexture } from "@/components/site/product/shared";
import Faq from "@/components/site/product/Faq";

/* Find companies - full product page in the waterfall/audiences structure
   family: centred hero with a filter-and-results mock on a textured green
   panel, how-it-works split, capability rows (filters, the live UK
   register, companies to people), feature grid, pricing strip, FAQ, CTA. */

function FilterChips({ rows }: { rows: Array<[string, string]> }) {
  return (
    <div className="space-y-3">
      {rows.map(([label, value]) => (
        <div key={label} className="flex flex-wrap items-center gap-3">
          <span className="w-[104px] shrink-0 text-[12.5px] font-semibold text-ink-soft">{label}</span>
          <span className="rounded-full bg-cream px-3.5 py-1.5 text-[13px] font-semibold ring-1 ring-line">{value}</span>
        </div>
      ))}
    </div>
  );
}

function HeroSearchMock() {
  return (
    <div className="relative rounded-[32px] bg-[#065231] px-5 py-10 shadow-[0_24px_60px_rgba(4,61,36,0.3)] md:px-10" style={{ backgroundImage: `${contourTexture("rgba(255,255,255,0.09)")}, radial-gradient(ellipse 70% 55% at 50% 0%, rgba(215,233,79,0.16), transparent 65%)`, backgroundSize: "560px 560px, 100% 100%" }}>
      <div className="relative grid items-start gap-6 lg:grid-cols-[340px_1fr]">
        <div className="rounded-[20px] bg-white p-5 shadow-[0_18px_40px_rgba(0,0,0,0.22)]">
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-bold">Find companies</span>
            <span className="pill pill-grey">Filters</span>
          </div>
          <div className="mt-4">
            <FilterChips rows={[
              ["Industry", "Engineering, Construction"],
              ["Company size", "11 - 200 employees"],
              ["Location", "North West, West Midlands"],
              ["Domain", "Has a website domain"],
            ]} />
          </div>
          <div className="mt-5 border-t border-line pt-4">
            <span className="text-[13px] font-semibold text-accent">1,284 companies match</span>
            <span className="block text-[12px] text-ink-soft">The count updates as you set the filters. Searching is free.</span>
          </div>
        </div>
        <div className="overflow-hidden rounded-[20px] bg-white shadow-[0_18px_40px_rgba(0,0,0,0.22)]">
          <div className="flex items-center gap-2 border-b border-line px-5 py-3.5">
            <span className="text-[13.5px] font-bold">Matching companies</span>
            <span className="ml-auto rounded-full bg-ink px-4 py-1.5 text-[12px] font-semibold text-white">Create table · 0.1 credits / row</span>
          </div>
          <table className="w-full text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-line text-[11px] uppercase tracking-wide text-ink-soft">
                <th className="px-5 py-3 font-semibold">Company</th>
                <th className="hidden px-5 py-3 font-semibold md:table-cell">Domain</th>
                <th className="px-5 py-3 font-semibold">Size</th>
                <th className="hidden px-5 py-3 font-semibold lg:table-cell">Location</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Northgate Engineering", "northgate.co.uk", "51-200", "Manchester"],
                ["Pennine Construction", "pennine.co.uk", "11-50", "Leeds"],
                ["Forge and Beam Structures", "forgeandbeam.co.uk", "11-50", "Sheffield"],
                ["Midland Precision Works", "midlandprecision.co.uk", "51-200", "Birmingham"],
              ].map(([c, d, s, l]) => (
                <tr key={c} className="border-b border-line/60 last:border-0">
                  <td className="px-5 py-3.5 font-semibold">{c}</td>
                  <td className="hidden px-5 py-3.5 text-ink-soft md:table-cell">{d}</td>
                  <td className="px-5 py-3.5 text-ink-soft">{s}</td>
                  <td className="hidden px-5 py-3.5 text-ink-soft lg:table-cell">{l}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-line px-5 py-3 text-[12px] text-ink-soft">Sample rows · save the search as a table when the list looks right</div>
        </div>
      </div>
    </div>
  );
}

function RegisterMock() {
  return (
    <div className="overflow-hidden rounded-[18px] bg-white shadow-[0_16px_36px_rgba(22,21,15,0.10)] ring-1 ring-black/5">
      <div className="flex items-center gap-2.5 border-b border-line px-5 py-3.5">
        <span className="text-[13px] font-bold">Northgate Engineering Ltd</span>
        <span className="pill pill-green ml-auto">Active</span>
      </div>
      <div className="grid grid-cols-2 gap-x-5 gap-y-3.5 px-5 py-4 text-[13px]">
        {[
          ["Register", "Companies House, queried live"],
          ["Industry", "Engineering services"],
          ["Employees", "51-200"],
          ["Registered office", "Manchester, North West"],
          ["Domain", "northgate.co.uk"],
          ["Status", "Active, still trading"],
        ].map(([k, v]) => (
          <div key={k}>
            <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">{k}</div>
            <div className="mt-0.5 font-semibold">{v}</div>
          </div>
        ))}
      </div>
      <div className="border-t border-line px-5 py-3.5 text-[12.5px] text-ink-soft">Register facts land as columns on the row, ready to filter and write to.</div>
    </div>
  );
}

function PeopleNextMock() {
  return (
    <div className="overflow-hidden rounded-[18px] bg-white shadow-[0_16px_36px_rgba(22,21,15,0.10)] ring-1 ring-black/5">
      <div className="border-b border-line px-5 py-3.5 text-[13px] font-bold">Northgate Engineering · people</div>
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="border-b border-line text-[11px] uppercase tracking-wide text-ink-soft">
            <th className="px-5 py-2.5 font-semibold">Name</th>
            <th className="px-5 py-2.5 font-semibold">Title</th>
            <th className="px-5 py-2.5 font-semibold">Work email</th>
          </tr>
        </thead>
        <tbody>
          {[
            ["Amelia Hart", "HR Director", "Found"],
            ["Tom Ellery", "Operations Director", "Found"],
            ["Priya Nair", "Hiring Manager", "CACHE"],
          ].map(([n, t, s]) => (
            <tr key={n} className="border-b border-line/60 last:border-0">
              <td className="px-5 py-3 font-semibold">{n}</td>
              <td className="px-5 py-3 text-ink-soft">{t}</td>
              <td className="px-5 py-3"><span className={`pill ${s === "Found" ? "pill-green" : "pill-cache"}`}>{s}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-line px-5 py-3.5 text-[12.5px] text-ink-soft">Same table, one step further: companies in, people and emails out.</div>
    </div>
  );
}

const ROWS: Array<{ eyebrow: string; title: string; body: string; points: string[]; visual: React.ReactNode; flip?: boolean }> = [
  {
    eyebrow: "Filters",
    title: "Filters that match how you actually sell",
    body: "Set industry, company size, location and domain with simple forms, no code and no training. The match count updates while you work, so you can widen or narrow the list until it is the market you meant, before a single credit moves.",
    points: ["Industry, size, location and domain filters", "Live match count while you set the filters", "Save the search and rerun it any time"],
    visual: (
      <div className="rounded-[18px] bg-white p-6 shadow-[0_16px_36px_rgba(22,21,15,0.10)] ring-1 ring-black/5">
        <div className="text-[13px] font-bold">Refine the list</div>
        <div className="mt-4">
          <FilterChips rows={[
            ["Industry", "Engineering"],
            ["Company size", "51 - 200 employees"],
            ["Location", "Manchester, Leeds, Sheffield"],
            ["Domain", "Ends in .co.uk"],
          ]} />
        </div>
        <div className="mt-5 border-t border-line pt-4 text-[13px] font-semibold text-accent">412 companies match this cut</div>
      </div>
    ),
  },
  {
    eyebrow: "UK register",
    title: "UK companies checked against the live register",
    body: "For UK companies, Quarry queries the Companies House register live, so the facts on the row are current: the company is registered, still active, and filed under the industry and address shown. Dead companies and wrong industries are easy to filter out before you spend anything on people or emails.",
    points: ["Companies House queried live for UK companies", "Registration status, industry and address on the row", "Filter out inactive companies before you pay for more"],
    visual: <RegisterMock />,
    flip: true,
  },
  {
    eyebrow: "Next step",
    title: "From a company list to the people inside it",
    body: "Save the search as a table and the next step is one column away: find the people who work at these companies, then their work emails. It all happens on the same rows, so the company context, the person and the email stay together instead of scattering across files.",
    points: ["One click turns the search into a table", "Find people at exactly these companies", "Emails found on the same rows, 1 credit per find"],
    visual: <PeopleNextMock />,
  },
];

const FEATURES: Array<[string, string, string]> = [
  ["See matches as you type", "bg-accent", "The preview and the count update while you set your filters, so you know the list is right before you save it."],
  ["Straight into a table", "bg-pop-blue", "One click turns your search into a table at 0.1 credits per row, ready for people, email addresses or booked calls."],
  ["Deduped on arrival", "bg-pop-purple", "Companies already in your workspace are matched on domain as the table is created. You never pay to add the same company twice."],
  ["Facts filled in", "bg-pop-peach", "Enrich a company row for 2.5 credits and it gains size, industry, location and founding facts as readable columns."],
  ["Counts before credits", "bg-pop-pink", "Searching and counting matches is free. Credits only move when you create the table or run a paid column."],
  ["Free CSV export", "bg-pop-lime", "Export the company table as a clean CSV at no cost, any time, with every column included."],
];

const PRICE_ROWS: Array<[string, string, string]> = [
  ["Create a table", "0.1 credits", "Per company row saved from your search."],
  ["Enrich company", "2.5 credits", "Size, industry, location and more per company."],
  ["Find work email", "1 credit", "For the people step, per email found."],
  ["Verify email", "0.1 credits", "Per address checked: Valid, Risky or Invalid."],
  ["Saved result (CACHE)", "0.5 credits", "A result already in your workspace, served again."],
];

export default function FindCompaniesPage() {
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      <main>
        {/* Hero */}
        <section className={`${WRAP} pt-16 md:pt-20`}>
          <Reveal>
            <div className="text-center">
              <h1 className="mx-auto max-w-5xl text-5xl font-extrabold leading-[1.04] tracking-[-0.025em] md:text-[76px]">
                Find companies that fit
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-[18px] leading-relaxed text-ink-soft">
                Pick the filters, where a company is, how big it is, what it does, and see matching companies right away. Save the ones you like as a table and find the people who work there next.
              </p>
              <HeroCtas secondary={null} />
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="mt-14">
              <HeroSearchMock />
            </div>
          </Reveal>
        </section>

        {/* How it works */}
        <section className={`${WRAP} py-20 md:py-24`}>
          <div className="grid items-center gap-10 rounded-[32px] bg-white p-7 ring-1 ring-black/5 md:grid-cols-2 md:p-12">
            <Reveal>
              <div>
                <Eyebrow tone="text-pop-blue">How it works</Eyebrow>
                <h2 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-[-0.02em] md:text-[44px]">Four steps from filters to a working list</h2>
                <p className="mt-5 text-[17px] leading-relaxed text-ink-soft">
                  Set the filters and watch the count. When the list looks like your market, save it as a table for 0.1 credits per row. The companies land deduped, with their domains attached, ready for whatever comes next.
                </p>
                <ul className="mt-6 space-y-3">
                  {["Set industry, size, location and domain filters", "Check the live match count, searching costs nothing", "Save as a table, then find people and emails on the same rows"].map((t) => (
                    <li key={t} className="flex items-start gap-2.5 text-[15.5px] font-medium"><Check />{t}</li>
                  ))}
                </ul>
                <Link href="/signup" className="mt-8 inline-flex rounded-full bg-ink px-6 py-3 text-[15px] font-semibold text-white transition hover:-translate-y-0.5">
                  Start free trial <span aria-hidden className="ml-1">→</span>
                </Link>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <div className="overflow-hidden rounded-[24px] bg-[#f3eee0] p-4 md:p-6" style={{ backgroundImage: contourTexture("rgba(22,21,15,0.05)"), backgroundSize: "560px 560px" }}>
                <div className="mx-auto max-w-[430px] rounded-[18px] bg-white p-6 shadow-[0_20px_44px_rgba(22,21,15,0.14)] ring-1 ring-black/5">
                  <div className="text-[14px] font-bold">Build the search</div>
                  <div className="mt-4">
                    <FilterChips rows={[
                      ["Industry", "Construction"],
                      ["Company size", "11 - 50 employees"],
                      ["Location", "West Midlands"],
                      ["Domain", "Has a website domain"],
                    ]} />
                  </div>
                  <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
                    <span className="rounded-full bg-ink px-5 py-2.5 text-[13.5px] font-semibold text-white">Create table</span>
                    <span className="text-[12.5px] text-ink-soft">638 matches · 63.8 credits to save them all</span>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Capability rows */}
        <section className={`${WRAP} space-y-6 pb-6`}>
          {ROWS.map((d) => (
            <Reveal key={d.title}>
              <div className={`grid items-center gap-10 rounded-[32px] bg-white p-7 ring-1 ring-black/5 md:grid-cols-2 md:p-12 ${d.flip ? "md:[&>*:first-child]:order-2" : ""}`}>
                <div>
                  <Eyebrow tone="text-pop-purple">{d.eyebrow}</Eyebrow>
                  <h3 className="mt-5 text-3xl font-extrabold leading-[1.12] tracking-[-0.02em] md:text-4xl">{d.title}</h3>
                  <p className="mt-4 text-[16.5px] leading-relaxed text-ink-soft">{d.body}</p>
                  <ul className="mt-6 space-y-3">
                    {d.points.map((t) => (
                      <li key={t} className="flex items-start gap-2.5 text-[15.5px] font-medium"><Check />{t}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-[24px] bg-cream-dark/60 p-5 md:p-7">{d.visual}</div>
              </div>
            </Reveal>
          ))}
        </section>

        {/* Feature grid */}
        <section className={`${WRAP} py-20 md:py-24`}>
          <SectionHead
            eyebrow="Why start with companies"
            title={<>The list is the market, <span className="text-ink-soft">defined once</span></>}
            sub="Define the companies once and every later step, people, emails, calls, meetings, works from the same definition instead of a fresh guess each time."
          />
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(([name, dot, body]) => (
              <Reveal key={name}>
                <div className="h-full rounded-[24px] bg-white p-7 ring-1 ring-line transition hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(22,21,15,0.10)]">
                  <span className={`block h-3 w-3 rounded-full ${dot}`} aria-hidden />
                  <div className="mt-4 text-xl font-bold">{name}</div>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-ink-soft">{body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Pricing strip */}
        <section className={`${WRAP} pb-20 md:pb-24`}>
          <Reveal>
            <div className="overflow-hidden rounded-[32px] bg-[#065231] text-white shadow-[0_24px_60px_rgba(4,61,36,0.3)]">
              <div className="grid gap-10 p-8 md:grid-cols-[1fr_1.2fr] md:p-12">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-lime">Pay per result</div>
                  <h2 className="mt-4 text-3xl font-extrabold leading-[1.12] tracking-[-0.02em] md:text-4xl">Searching is free. Keeping the list is nearly free.</h2>
                  <p className="mt-4 text-[16px] leading-relaxed text-white/80">
                    1 credit = $0.10. Credits come with your plan or in top-up packs, they pay for data actions only, and a step that finds nothing is always free.
                  </p>
                  <Link href="/pricing" className="mt-7 inline-flex rounded-full bg-white px-6 py-3 text-[15px] font-semibold text-ink transition hover:-translate-y-0.5">
                    See full pricing <span aria-hidden className="ml-1">→</span>
                  </Link>
                </div>
                <div className="divide-y divide-white/12 rounded-[20px] bg-white/[0.07] px-6 ring-1 ring-white/15">
                  {PRICE_ROWS.map(([action, price, note]) => (
                    <div key={action} className="flex flex-wrap items-baseline gap-x-4 py-4">
                      <span className="text-[15px] font-bold">{action}</span>
                      <span className="text-[15px] font-extrabold text-lime">{price}</span>
                      <span className="w-full text-[13.5px] text-white/70 sm:w-auto sm:flex-1 sm:text-right">{note}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        {/* FAQ */}
        <section className={`${WRAP} pb-24`}>
          <SectionHead eyebrow="Questions" title="Finding companies, answered" />
          <div className="mt-10">
            <Faq items={[
              ["Where does the company data come from?", "From public company registers and data sources, queried when you search. For UK companies the Companies House register is checked live, so registration status, industry and address are current rather than copied from an old snapshot."],
              ["Do I pay to search for companies?", "No. Setting filters and seeing how many companies match is free. Credits move only when you save the list as a table, at 0.1 credits per row, or run a paid column like enrichment afterwards."],
              ["Can I filter by domain?", "Yes. Domain is a first-class filter and a first-class column: require a website domain, match a suffix like .co.uk, or exclude domains you already work with. Domains are also how companies are deduped."],
              ["What if a company is already in one of my tables?", "It is matched on its domain as the new table is created and skipped, so you never pay 0.1 credits to add a company you already own, and your existing data on it is kept."],
              ["What do I do with the list once I have it?", "Find the people who work at those companies, find and verify their work emails, or turn rows into booked discovery calls and held qualified meetings. Every step runs on the same table and the same credit balance."],
            ]} />
          </div>
        </section>
      </main>
      <FinalCta />
      <Footer />
    </div>
  );
}
