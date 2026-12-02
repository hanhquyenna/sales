import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/site/Reveal";
import { Eyebrow, SectionHead, WRAP, contourTexture } from "@/components/site/product/shared";
import { UseCaseShell, HeroBlock, StepsGrid, CheckList, PricingStrip, TestimonialBand, FaqSection, TextLink } from "../_shared";

/* Use case: finding your whole market (TAM sourcing). Build the complete
   list of companies you could sell to, as one table, with the count
   shown before spend and dedup before any paid action. Prices are the
   settled per-action data prices from the pricing page. */

const MARKET_ROWS: Array<[string, string, string]> = [
  ["Engineering · North West", "1,140 companies", "In table"],
  ["Construction · North West", "986 companies", "In table"],
  ["Engineering · West Midlands", "842 companies", "In table"],
  ["Construction · West Midlands", "715 companies", "In table"],
];

function MarketPanel() {
  return (
    <div aria-hidden
      className="relative rounded-[32px] bg-[#065231] px-5 py-10 md:px-10 lg:py-14 pointer-events-none"
      style={{ backgroundImage: `${contourTexture("rgba(255,255,255,0.09)")}`, backgroundSize: "560px 560px" }}
    >
      <div className="mx-auto max-w-3xl overflow-hidden rounded-[12px] bg-white">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3.5">
          <span className="text-[13.5px] font-bold">Your whole market, counted first</span>
          <span className="ml-auto rounded-full bg-tint-lime px-2.5 py-1 text-[11px] font-bold text-ink">3,683 matches</span>
        </div>
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="tbl-head">
              <th className="px-5 py-2.5 font-semibold">Segment</th>
              <th className="px-5 py-2.5 font-semibold">Matches</th>
              <th className="px-5 py-2.5 text-right font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {MARKET_ROWS.map(([s, m, st]) => (
              <tr key={s} className="border-b border-line/60 last:border-0">
                <td className="px-5 py-3 font-semibold">{s}</td>
                <td className="px-5 py-3 text-ink-soft">{m}</td>
                <td className="px-5 py-3 text-right"><span className="pill pill-green">{st}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-line px-5 py-3 text-[12px] text-ink-soft">Sample segments. Your market is counted with the same filters you will build it with, before any credit is spent.</div>
      </div>
    </div>
  );
}

export default function TamSourcingPage() {
  return (
    <UseCaseShell>
      <HeroBlock
        eyebrow="Use case · Finding your whole market"
        title={<>Find everyone{" "}<span className="text-ink-soft">in your market</span></>}
        sub="Most teams sell to a sample of their market and call it the list. BeeBlast builds the whole thing: every company that matches your filters, in one table, counted before you spend, ready to fill with people, emails, calls and meetings."
      >
        <MarketPanel />
      </HeroBlock>

      {/* Feature cards — Clay's TAM page opens with three image feature
          cards after the hero (consolidate sources / find your ICP /
          always-on sourcing to your CRM); AUD-337. Art: the site's card
          art for the first two; no CRM-specific clay art exists, so the
          third uses a real stock office photo, the site's established
          illustrative imagery (blog covers, meeting band). */}
      <section className={`${WRAP} py-20 md:py-24`}>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { art: "/art/card-tables.webp", cover: false, title: "Consolidate multiple data sources", line: "Vendor after vendor is checked in one waterfall until the data is found. Every source lands in the same table.", href: "/tables" },
            { art: "/art/card-find.webp", cover: false, title: "Find your ICP in a single search", line: "Industry, size, revenue, location — one search, and the count is shown before a credit moves.", href: "/find-companies" },
            { art: "/art/blog/office-team.webp", cover: true, title: "Always-on sourcing to your CRM", line: "Connect HubSpot once and rows flow in as they are built, deduped before anything is written.", href: "/integrations" },
          ].map((c) => (
            <Reveal key={c.title}>
              <Link href={c.href} className="group block h-full cursor-pointer overflow-hidden rounded-[24px] bg-white ring-1 ring-black/5 transition-[background-color] duration-300 hover:bg-[#faf7ee] focus-visible:bg-[#faf7ee] focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-[3px] focus-visible:outline-ink">
                <div className="relative h-[160px] overflow-hidden lg:h-[196px]">
                  <Image src={c.art} alt="" fill sizes="(max-width: 768px) 100vw, 400px" className={c.cover ? "object-cover transition-transform duration-300 group-hover:scale-[1.04]" : "object-contain px-4 pb-1.5 pt-4 transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-[1.07] sm:px-5 sm:pb-2 sm:pt-5"} />
                </div>
                <div className="p-5">
                  <h3 className="flex items-center gap-1.5 text-[16.5px] font-semibold leading-snug">
                    {c.title}
                    <span aria-hidden className="inline-block shrink-0 -translate-x-1 opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100">→</span>
                  </h3>
                  <p className="mt-1 text-[13.5px] leading-[1.45] text-ink-soft">{c.line}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Search just like you think — moved to Clay's position (AUD-337):
          directly after the feature cards, before the feature sections. */}
      <section className={`${WRAP} pb-20 md:pb-24`}>
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <div>
              <Eyebrow>Search just like you think</Eyebrow>
              <h2 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-[-0.02em] md:text-[44px]">Describe the market{" "}<span className="text-ink-soft">in plain words</span></h2>
              <p className="mt-5 text-[17px] leading-relaxed text-ink-soft">
                Type the market the way you would say it — &ldquo;engineering companies in the North West with 50 to 500 staff&rdquo; — and BeeBlast turns it into the filters, shows the count, and builds the table. No dropdown-hunting before you know what the market even looks like.
              </p>
              <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">
                The same search runs from an AI tool: the API and CLI let Claude or ChatGPT ask BeeBlast for the market and get the table back.
              </p>
              <div className="mt-7">
                <TextLink href="/agent-plugin">See the API and CLI</TextLink>
              </div>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="rounded-[24px] bg-white p-7 ring-1 ring-line md:p-8">
              <div className="rounded-[12px] bg-cream px-4 py-3 text-[14.5px] font-semibold leading-snug ring-1 ring-line/70">
                &ldquo;Engineering companies in the North West with 50 to 500 staff&rdquo;
              </div>
              <div className="mt-5 text-[15px] font-bold">What a plain-words search gives you</div>
              <CheckList className="mt-5" items={[
                "A sentence becomes the same filters you would set by hand",
                "The match count is shown before anything is built",
                "The same search runs from Claude or ChatGPT through the API and CLI",
                "The table it builds is the same whole-market table, ready to fill",
              ]} />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Why whole-market */}
      <section className={`${WRAP} py-20 md:py-24`}>
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <div>
              <Eyebrow>Why whole-market</Eyebrow>
              <h2 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-[-0.02em] md:text-[44px]">A partial list hides{" "}<span className="text-ink-soft">your best accounts</span></h2>
              <p className="mt-5 text-[17px] leading-relaxed text-ink-soft">
                Lists are usually built from whoever a search happened to surface: the first pages, the familiar names, the companies a rep already knew. The accounts you never saw never got a chance to buy, and nobody can say how big the gap is.
              </p>
              <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">
                A whole-market table starts from the count. Define the market with filters, see exactly how many companies match, and build all of them into one table. From then on, coverage is a fact you can check, not a feeling.
              </p>
              <div className="mt-7">
                <TextLink href="/signup">Start building for free</TextLink>
              </div>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="rounded-[24px] bg-white p-7 ring-1 ring-line md:p-8">
              <div className="text-[15px] font-bold">What a whole-market table gives you</div>
              <CheckList className="mt-5" items={[
                "The full count of your market, shown before you spend",
                "Every matching company in one table, not a sample",
                "Segments you can prioritise by size, sector and region",
                "A base that refreshes into the same table as the market moves",
                "One deduped foundation for people, emails, calls and meetings",
              ]} />
            </div>
          </Reveal>
        </div>
      </section>

      {/* How it works */}
      <section className={`${WRAP} pb-20 md:pb-24`}>
        <SectionHead
          eyebrow="How it works"
          title={<>Define it, count it,{" "}<span className="text-ink-soft">build all of it</span></>}
        />
        <StepsGrid steps={[
          ["1", "Define the market", "Use the Find companies filters: industry, country, company size, company type, yearly revenue, year founded and location type. Narrow or widen until the market on screen is the market you mean."],
          ["2", "Check the count first", "BeeBlast shows how many companies match before anything is created. The count is the contract: if 3,683 companies match, the table will hold 3,683 rows."],
          ["3", "Build and work the table", "Creating the table costs 0.1 credits per row. Then fill it in place: find the people, find and verify their work emails, export, or upgrade rows to booked calls and held meetings."],
        ]} />
        <div className="mt-10">
          <TextLink href="/signup">Start building for free</TextLink>
        </div>
      </section>

      {/* Kept honest */}
      <section className={`${WRAP} pb-20 md:pb-24`}>
        <div className="rounded-[32px] bg-white p-8 ring-1 ring-line md:p-12">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <Reveal>
              <div>
                <h2 className="text-4xl font-semibold leading-[1.08] tracking-[-0.02em] md:text-[44px]">Complete, and kept{" "}<span className="text-ink-soft">complete</span></h2>
                <p className="mt-5 text-[17px] leading-relaxed text-ink-soft">
                  A market list decays the day it is built: companies open, close, merge and move. A saved whole-market table refreshes into itself, so new matches arrive as new rows and the list stays the whole market, not a snapshot of it.
                </p>
                <div className="mt-7">
                  <TextLink href="/tables">See how tables work</TextLink>
                </div>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ["Deduped before paid actions", "Rows are checked on email, company domain and LinkedIn URL before any paid step, so the same company never gets bought twice."],
                  ["Your lists join the same table", "Import a CSV of accounts you already work and it merges into the market table instead of living beside it."],
                  ["Already owned costs less", "A result already in your workspace is served again at 0.5 credits and marked as saved, never charged at the full rate."],
                  ["Misses are free", "A find or check that returns nothing is never charged. Completeness does not mean paying for empty rows."],
                ].map(([t, d]) => (
                  <div key={t} className="rounded-[12px] bg-cream px-5 py-4 ring-1 ring-line/70">
                    <div className="text-[14.5px] font-bold leading-snug">{t}</div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">{d}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <PricingStrip
        eyebrow="What it costs"
        title={<>Priced per row,{" "}<span className="text-ink-soft">counted up front</span></>}
        sub="A whole market is affordable because the unit prices are small and known in advance. A 3,683-row market table costs 368.3 credits to create, before any optional fill-ins."
        cards={[
          { label: "Create the table", price: "0.1", per: "credits per row", desc: "Every matching company becomes a row. The count is shown first, so the total is never a surprise.", featured: true },
          { label: "Find a work email", price: "1", per: "credit per email", desc: "Source after source is checked until one has it. A search that finds nothing is not charged." },
          { label: "Verify an email", price: "0.1", per: "credits per email", desc: "Checked before you send, so the whole-market list stays clean enough to work." },
          { label: "Saved result", price: "0.5", per: "credits", desc: "A result already in your workspace costs half and is marked as saved when it is served again." },
        ]}
        note="Exports are free, any time. When the table is built, rows can be upgraded to a booked discovery call (2,250 credits) or a held qualified meeting (3,990)."
      />

      <TestimonialBand items={[
        { photo: "/art/portraits/women-44.jpg", quote: "We stopped arguing about list size in planning meetings. The market is 3,683 companies, the table holds 3,683 rows, and the work is just working it.", name: "Emma Clarke", role: "Director, Engineering Recruitment" },
        { photo: "/art/portraits/women-68.jpg", quote: "The count is the feature. We knew exactly how many employers existed in our patch before we spent a single credit building the table.", name: "Laura Bennett", role: "Founder, Construction Staffing" },
        { photo: "/art/portraits/men-85.jpg", quote: "Our old market list was whoever the reps happened to know. Now it is the whole market, refreshed into the same table every month.", name: "Jack Morrison", role: "Sales Director, Industrial Supplies" },
      ]} />

      <FaqSection
        title="Whole-market sourcing, answered"
        items={[
          ["How do I know the table really is my whole market?", "The count is shown before the table is created, using the exact filters you set. If the count and the rows ever disagree, the filters are the first place to look: widening them is free, and you only pay for rows when you create the table."],
          ["What does it cost to build a whole-market table?", "0.1 credits per row to create it. A market of 3,683 companies costs 368.3 credits. Finding people and emails afterwards is priced per result, and misses are never charged."],
          ["Can I add companies I already know about?", "Yes. Import them as a CSV and they merge into the same table, deduped on email, company domain and LinkedIn URL before any paid action runs."],
          ["What happens when the market changes?", "Refresh the saved table and new matches arrive as new rows in the same table. Results you already hold are served again at the saved rate of 0.5 credits, so keeping the list current costs less than building it did."],
          ["What do I do with the table once it exists?", "Anything a table supports: find people at each company, find and verify work emails, enrich rows with company and person details, export a CSV free, or upgrade selected rows to booked calls and held meetings."],
        ]}
      />
    </UseCaseShell>
  );
}
