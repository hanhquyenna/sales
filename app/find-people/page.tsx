import Link from "next/link";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import Reveal from "@/components/site/Reveal";
import { Eyebrow, HeroCtas, FinalCta, SectionHead, Check, WRAP, contourTexture } from "@/components/site/product/shared";
import Faq from "@/components/site/product/Faq";

/* Find people - full product page in the waterfall/audiences structure
   family: centred hero with a search-and-results mock on a textured green
   panel, how-it-works split, capability rows (search by role, dedup
   before you pay, every next step on the row), feature grid, pricing
   strip, FAQ, CTA. */

function HeroSearchMock() {
  return (
    <div aria-hidden className="relative rounded-[32px] bg-[#065231] px-5 py-10 md:px-10 pointer-events-none" style={{ backgroundImage: `${contourTexture("rgba(255,255,255,0.09)")}`, backgroundSize: "560px 560px" }}>
      <div className="relative grid items-start gap-6 lg:grid-cols-[340px_1fr]">
        <div className="rounded-[12px] bg-white p-5">
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-bold">Find people</span>
            <span className="pill pill-grey">Filters</span>
          </div>
          <div className="mt-4 space-y-3">
            {[
              ["Job title", "is similar to: Hiring Manager, HR Director"],
              ["Seniority", "Manager, Director, Head"],
              ["Location", "North West, West Midlands"],
              ["Company", "Engineering, Construction"],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-wrap items-center gap-3">
                <span className="w-[76px] shrink-0 text-[13.5px] font-semibold text-ink-soft">{label}</span>
                <span className="rounded-full bg-cream px-3.5 py-1.5 text-[13px] font-semibold ring-1 ring-line">{value}</span>
              </div>
            ))}
          </div>
          <div className="mt-5 border-t border-line pt-4">
            <span className="text-[13px] font-semibold text-accent">1,284 people match</span>
            <span className="block text-[13px] text-ink-soft">The count updates as you set the filters. Searching is free.</span>
          </div>
        </div>
        <div className="overflow-hidden rounded-[12px] bg-white">
          <div className="flex items-center gap-2 border-b border-line px-5 py-3.5">
            <span className="text-[13.5px] font-bold">Matching people</span>
            <span className="ml-auto rounded-full bg-ink px-4 py-1.5 text-[13px] font-semibold text-white">Create table · 0.1 credits / row</span>
          </div>
          <table className="w-full text-left text-[13.5px]">
            <thead>
              <tr className="tbl-head">
                <th className="px-5 py-3 font-semibold">Name</th>
                <th className="px-5 py-3 font-semibold">Title</th>
                <th className="hidden px-5 py-3 font-semibold md:table-cell">Company</th>
                <th className="px-5 py-3 font-semibold">Seniority</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Amelia Hart", "HR Director", "Northgate Engineering", "Director"],
                ["James O'Connell", "Hiring Manager", "Pennine Construction", "Manager"],
                ["Priya Nair", "Head of People", "Forge and Beam", "Head"],
                ["Tom Ellery", "Operations Director", "Ellery Builds", "Director"],
              ].map(([n, t, c, s]) => (
                <tr key={n} className="border-b border-line/60 last:border-0">
                  <td className="px-5 py-3.5 font-semibold">{n}</td>
                  <td className="px-5 py-3.5 text-ink-soft">{t}</td>
                  <td className="hidden px-5 py-3.5 text-ink-soft md:table-cell">{c}</td>
                  <td className="px-5 py-3.5"><span className="pill pill-grey">{s}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-line px-5 py-3 text-[13px] text-ink-soft">Sample rows · save the search as a table, then find work emails on the same rows</div>
        </div>
      </div>
    </div>
  );
}

function SeniorityMock() {
  const levels: Array<[string, string, boolean]> = [
    ["Owner", "Founders and business owners", true],
    ["C-suite", "Chief officers and partners", false],
    ["Director", "Directors and VPs", true],
    ["Head", "Heads of department", true],
    ["Manager", "Team and hiring managers", true],
    ["Individual", "Individual contributors", false],
  ];
  return (
    <div aria-hidden className="overflow-hidden rounded-[12px] bg-white ring-1 ring-black/5 pointer-events-none">
      <div className="border-b border-line px-5 py-3.5 text-[13px] font-bold">Seniority</div>
      <div className="grid grid-cols-2 gap-2.5 px-5 py-4">
        {levels.map(([name, note, on]) => (
          <div key={name} className={`rounded-[8px] px-3.5 py-3 ring-1 ${on ? "bg-tint-lime ring-pop-lime/40" : "bg-cream ring-line/70"}`}>
            <div className="flex items-center gap-2 text-[13.5px] font-bold">
              <span className={`flex h-[18px] w-[18px] items-center justify-center rounded-[5px] text-[11px] text-white ${on ? "bg-accent" : "bg-line"}`} aria-hidden>{on ? "✓" : ""}</span>
              {name}
            </div>
            <div className="mt-1 text-[13px] text-ink-soft">{note}</div>
          </div>
        ))}
      </div>
      <div className="border-t border-line px-5 py-3.5 text-[13.5px] text-ink-soft">Pick levels, not keywords, so the list matches who actually decides.</div>
    </div>
  );
}

function FlowStepsMock() {
  const steps: Array<[string, string, string]> = [
    ["1", "Set the filters", "Job title, seniority, location, company"],
    ["2", "See the count", "1,284 people match — searching is free"],
    ["3", "Save as a table", "Create table · 0.1 credits / row"],
  ];
  return (
    <div aria-hidden className="overflow-hidden rounded-[12px] bg-white ring-1 ring-black/5 pointer-events-none">
      <div className="border-b border-line px-5 py-3.5 text-[13px] font-bold">From filters to people you can contact</div>
      <div className="px-5 py-4">
        {steps.map(([n, t, s], i) => (
          <div key={n} className="relative flex gap-3.5 pb-5 last:pb-0">
            {i < steps.length - 1 && <span aria-hidden className="absolute left-[15px] top-[34px] h-[calc(100%-34px)] w-px bg-line" />}
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-[13px] font-bold text-white">{n}</span>
            <span className="pt-0.5">
              <span className="block text-[14px] font-bold">{t}</span>
              <span className="mt-0.5 block text-[13px] text-ink-soft">{s}</span>
            </span>
          </div>
        ))}
      </div>
      <div className="border-t border-line px-5 py-3.5 text-[13.5px] text-ink-soft">The table takes over from here: find emails, verify them, book calls.</div>
    </div>
  );
}

function DedupMock() {
  return (
    <div aria-hidden className="overflow-hidden rounded-[12px] bg-white ring-1 ring-black/5 pointer-events-none">
      <div className="border-b border-line px-5 py-3.5 text-[13px] font-bold">Before the run: 250 rows selected</div>
      <div className="space-y-2.5 px-5 py-4">
        {[
          ["Already in your table", "31 people matched on LinkedIn URL", "Skipped, no charge"],
          ["Email already owned", "12 people matched on email + domain", "Served as CACHE, 0.5 credits"],
          ["Clear to run", "207 people with no match anywhere", "Charged only on a find"],
        ].map(([t, s, r]) => (
          <div key={t} className="flex flex-wrap items-center gap-3 rounded-[8px] bg-cream px-3.5 py-3 ring-1 ring-line/70">
            <span className="text-[13px]">
              <span className="font-semibold">{t}</span>
              <span className="block text-[13px] text-ink-soft">{s}</span>
            </span>
            <span className="ml-auto text-[13.5px] font-bold text-accent">{r}</span>
          </div>
        ))}
      </div>
      <div className="border-t border-line px-5 py-3.5 text-[13.5px] text-ink-soft">The check runs before any paid action, on every import and every run.</div>
    </div>
  );
}

function ActionsMock() {
  const rows: Array<[string, string]> = [
    ["Find work email", "1 credit per find"],
    ["Verify email", "0.1 credits per check"],
    ["Enrich person", "5 credits per person"],
    ["Book discovery call", "2,250 credits per call"],
    ["Held qualified meeting", "3,990 credits per meeting"],
  ];
  return (
    <div aria-hidden className="overflow-hidden rounded-[12px] bg-white ring-1 ring-black/5 pointer-events-none">
      <div className="flex items-center gap-2.5 border-b border-line px-5 py-3.5">
        <span className="text-[13px] font-bold">Actions for this row</span>
        <span className="ml-auto rounded-full bg-tint-lime px-2.5 py-1 text-[11px] font-bold text-ink">One balance</span>
      </div>
      <div className="space-y-2 px-5 py-4">
        {rows.map(([name, price]) => (
          <div key={name} className="flex items-center gap-3 rounded-[8px] bg-cream px-3.5 py-3 ring-1 ring-line/70">
            <span className="text-[13.5px] font-semibold">{name}</span>
            <span className="ml-auto text-[13.5px] font-bold">{price}</span>
          </div>
        ))}
      </div>
      <div className="border-t border-line px-5 py-3.5 text-[13.5px] text-ink-soft">Data actions and upgrades sit on the same row, paid from the same credits.</div>
    </div>
  );
}

const ROWS: Array<{ eyebrow: string; title: string; body: string; points: string[]; visual: React.ReactNode; flip?: boolean }> = [
  {
    eyebrow: "Search by role",
    title: "Search by the job title, matched your way",
    body: "Start with the job title and pick how it matches: is similar to finds synonyms and variations, contains needs your words in the title, is exactly matches only the precise title. Seniority levels, location and company narrow the list further, so you get the people who actually decide, instead of everyone whose profile happens to contain a word.",
    points: ["Job title with three match modes: is similar to, contains, is exactly", "Seniority levels narrow the list further", "Live match count before you save anything"],
    visual: <SeniorityMock />,
  },
  {
    eyebrow: "Dedup first",
    title: "Never pay twice for the same person",
    body: "Before any paid action, on imports and on runs, people are matched against your tables on email, company domain and LinkedIn URL. People you already own are skipped or served from your saved results, so a name that shows up in three searches still costs you once.",
    points: ["Matched on email + company domain + LinkedIn URL", "Already owned means skipped, never charged again", "Saved results come back as CACHE at 0.5 credits"],
    visual: <DedupMock />,
    flip: true,
  },
  {
    eyebrow: "Next steps",
    title: "Every next step happens on the same row",
    body: "A person in a BeeBlast table is not a dead record. Find their work email, verify it, enrich the row with role and profile facts, or upgrade the row into a booked discovery call or a held qualified meeting. Each action shows its price first and pays from the same balance.",
    points: ["Find work email at 1 credit per find, no hit, no charge", "Verify at 0.1 credits before anything is sent", "Calls and meetings are actions on the row, not a new tool"],
    visual: <ActionsMock />,
  },
];

const FEATURES: Array<[string, string, string]> = [
  ["Only pay for what you get", "bg-accent", "Finding a person's email costs credits only when it is found. Empty rows are free, always."],
  ["Real people, current roles", "bg-accent", "Results are people in the role now, at companies that match your filters, ready to save as a table."],
  ["From list to meeting", "bg-accent", "Any row can become a booked discovery call or a held meeting, paid from the same balance as the data."],
  ["Counts before credits", "bg-accent", "Searching and counting matches is free. Credits move only when you create the table or run a paid column."],
  ["Deduped on arrival", "bg-accent", "People already in your workspace are matched on email, domain and LinkedIn URL as the table is created."],
  ["Free CSV export", "bg-accent", "Export the people table as a clean CSV at no cost, any time, with emails and statuses included."],
];

const PRICE_ROWS: Array<[string, string, string]> = [
  ["Create a table", "0.1 credits", "Per person row saved from your search."],
  ["Find work email", "1 credit", "Per email found. No hit, no charge."],
  ["Verify email", "0.1 credits", "Per address checked: Valid, Risky or Invalid."],
  ["Enrich person", "5 credits", "Role, seniority and profile facts per person."],
  ["Book discovery call", "2,250 credits", "An upgrade on the row, booked for you."],
  ["Held qualified meeting", "3,990 credits", "An upgrade on the row, held for you."],
];

export default function FindPeoplePage() {
  return (
    <div className="min-h-screen bg-white">
      <Nav />
      <main>
        {/* Hero */}
        <section className={`${WRAP} pt-16 md:pt-20`}>
          <Reveal>
            <div className="text-center">
              <h1 className="mx-auto max-w-5xl text-5xl font-semibold leading-none tracking-[-0.025em] md:text-[76px]">
                Find the right people
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-[18px] leading-relaxed text-ink-soft">
                Search by job title, seniority, location and company. You get real people who match, ready to check for a work email, or to turn into a booked call.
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
                <Eyebrow>How it works</Eyebrow>
                <h2 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-[-0.02em] md:text-[44px]">From filters to people you can contact</h2>
                <p className="mt-5 text-[17px] leading-relaxed text-ink-soft">
                  Set who you are looking for: the job title, the seniority, where they are, the kind of company they work at. The count updates as you go, and saving the list as a table costs 0.1 credits per person.
                </p>
                <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">
                  From there the table takes over: add a Find work email column, verify the results, and the list is ready to work. People already in your workspace are deduped as the table is created, so you start clean.
                </p>
                <ul className="mt-6 space-y-3">
                  {["Searching and counting matches costs nothing", "The table is deduped against everything you own", "Emails are found on the same rows, 1 credit per find"].map((t) => (
                    <li key={t} className="flex items-start gap-2.5 text-[15.5px] font-medium"><Check />{t}</li>
                  ))}
                </ul>
                <Link href="/signup" className="mt-8 inline-flex btn-site btn-site-primary">
                  Start free trial <span aria-hidden className="ml-1">→</span>
                </Link>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <FlowStepsMock />
            </Reveal>
          </div>
        </section>

        {/* Capability rows */}
        <section className={`${WRAP} space-y-6 pb-6`}>
          {ROWS.map((d) => (
            <Reveal key={d.title}>
              <div className={`grid items-center gap-10 rounded-[32px] bg-white p-7 ring-1 ring-black/5 md:grid-cols-2 md:p-12 ${d.flip ? "md:[&>*:first-child]:order-2" : ""}`}>
                <div>
                  <Eyebrow>{d.eyebrow}</Eyebrow>
                  <h3 className="mt-5 text-3xl font-semibold leading-[1.12] tracking-[-0.02em] md:text-4xl">{d.title}</h3>
                  <p className="mt-4 text-[16.5px] leading-relaxed text-ink-soft">{d.body}</p>
                  <ul className="mt-6 space-y-3">
                    {d.points.map((t) => (
                      <li key={t} className="flex items-start gap-2.5 text-[15.5px] font-medium"><Check />{t}</li>
                    ))}
                  </ul>
                </div>
                {d.visual}
              </div>
            </Reveal>
          ))}
        </section>

        {/* Feature grid */}
        <section className={`${WRAP} py-20 md:py-24`}>
          <SectionHead
            eyebrow="Why start with people"
            title={<>The right names,{" "}<span className="text-ink-soft">not the most names</span></>}
            sub="A shorter list of the people who actually decide beats a long list of everyone. Filters, dedup and pay-per-find keep the list honest."
          />
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(([name, dot, body]) => (
              <Reveal key={name}>
                <div className="h-full rounded-[24px] bg-white p-7 ring-1 ring-line transition">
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
            <div className="overflow-hidden rounded-[32px] bg-[#065231] text-white">
              <div className="grid gap-10 p-8 md:grid-cols-[1fr_1.2fr] md:p-12">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-lime">Pay per result</div>
                  <h2 className="mt-4 text-3xl font-semibold leading-[1.12] tracking-[-0.02em] md:text-4xl">People are cheap to list. Contact details are what you pay for.</h2>
                  <p className="mt-4 text-[16px] leading-relaxed text-white/80">
                    1 credit = $0.10. Credits come with your plan or in top-up packs, they pay for data actions only, and a step that finds nothing is always free.
                  </p>
                  <Link href="/pricing" className="mt-7 inline-flex rounded-full bg-white px-6 py-3 text-[15px] font-semibold text-ink transition">
                    See full pricing <span aria-hidden className="ml-1">→</span>
                  </Link>
                </div>
                <div className="divide-y divide-white/12 rounded-[12px] bg-white/[0.07] px-6 ring-1 ring-white/15">
                  {PRICE_ROWS.map(([action, price, note]) => (
                    <div key={action} className="flex flex-wrap items-baseline gap-x-4 py-4">
                      <span className="text-[15px] font-bold">{action}</span>
                      <span className="text-[15px] font-semibold text-lime">{price}</span>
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
          <SectionHead eyebrow="Questions" title="Finding people, answered" />
          <div className="mt-10">
            <Faq items={[
              ["How is seniority worked out?", "People are grouped into plain levels: owner, C-suite, director, head, manager and individual contributor, based on their current role. You pick the levels from a list instead of guessing at keyword combinations, and you can combine levels with exact job titles."],
              ["Do I pay to search for people?", "No. Setting filters and seeing how many people match is free. Credits move only when you save the list as a table, at 0.1 credits per person, or run a paid column like Find work email afterwards."],
              ["What if a person is already in one of my tables?", "They are matched on email, company domain and LinkedIn URL before any paid action. People you already own are skipped or served from your saved results as CACHE, so the same person is never bought twice."],
              ["How do work emails get found?", "The Find work email column checks your saved results first, then asks source after source until one has the address. You pay 1 credit per email found, nothing for a person no source can find, and verification is a separate 0.1 credit step so the labels stay honest."],
              ["Can a row really become a meeting?", "Yes. Booked discovery calls and held qualified meetings are upgrade actions on the row itself, at 2,250 and 3,990 credits. You give the details once, calendar link, proof points, who to exclude, and the booking is arranged from there while the row tracks its status."],
            ]} />
          </div>
        </section>
      </main>
      <FinalCta />
      <Footer />
    </div>
  );
}
