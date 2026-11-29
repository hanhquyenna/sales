import Image from "next/image";
import Link from "next/link";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import Reveal from "@/components/site/Reveal";

const WRAP = "mx-auto w-full max-w-[1328px] px-4 sm:px-6";

const STEPS: Array<[string, string, string]> = [
  ["1", "Build a table", "Find people or companies with filters, or import a list from a CSV or your CRM. Every row lands in one table, and duplicates are removed on arrival, matched on email, company domain and LinkedIn URL."],
  ["2", "Add the columns you need", "Add a find work email column, a verify column or an enrich column. Each action runs across the sources behind Quarry, one after another, until one returns a result."],
  ["3", "Pay per result, not per attempt", "Results land in the table and are charged from your one credit balance at the price shown before you run. A lookup that returns nothing costs nothing. A repeat lookup served from cache costs less."],
  ["4", "Upgrade a row into a meeting", "Select rows and place an upgrade order: a booked discovery call, or a held qualified meeting. You set the rules for what counts as booked or held up front. The charge is final only when the meeting is held."],
];

const MODEL: Array<[string, string]> = [
  ["No data inventory", "Quarry does not buy contact data in bulk and keep it in stock. Nothing sits in a warehouse file going out of date. When you run an action, the data is pulled live, per request, from the sources that hold it."],
  ["One balance for everything", "Searches, email finds, verifications, enrichments, booked calls and held meetings all draw on a single credit balance, priced in credits before you run anything. One wallet, one bill, no second currency for outcomes."],
  ["Outcomes carry a guarantee", "Upgrade orders are checked against the rules you set. A status only changes when the result is confirmed with evidence, and a held meeting opens a 7-day dispute window before its charge becomes final."],
  ["Dedup before spend", "Imports and results are deduplicated against your table on email, company domain and LinkedIn URL before any paid action runs, so you never pay twice for the same contact."],
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-cream">
      <Nav />

      {/* Hero */}
      <section className={`${WRAP} pt-16 text-center`}>
        <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Company</div>
        <h1 className="mx-auto mt-3 max-w-3xl text-5xl font-semibold tracking-tight md:text-6xl">Every source. One table.</h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
          Quarry exists because buying business data meant juggling five subscriptions, three credit systems and a
          spreadsheet, and still not knowing what one finished lead really cost. Quarry is one platform that sells
          leads: every source sits behind one table, and everything on it, from a single email lookup to a held
          meeting, is paid from one credit balance.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/signup" className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white">Start free trial</Link>
          <Link href="/pricing" className="rounded-full bg-white px-6 py-3 text-sm font-semibold ring-1 ring-line">See pricing</Link>
        </div>
      </section>

      {/* Brand band */}
      <section className={`${WRAP} pt-14`}>
        <Reveal>
          <div className="group relative overflow-hidden rounded-[40px]">
            <div className="relative h-[380px] md:h-[460px]">
              <Image src="/art/hero-landscape.png" alt="Layered clay strata terraces around a glowing table, the Quarry brand landscape" fill className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" sizes="1328px" priority />
              <div className="cta-gradient absolute inset-0" />
              <div className="absolute inset-x-0 bottom-0 p-8 text-white md:p-12">
                <div className="max-w-xl text-[26px] font-semibold leading-snug tracking-[-0.02em] md:text-[32px]">
                  One platform selling leads, run on sources we aggregate so you do not have to.
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* What Quarry is */}
      <section className={`${WRAP} py-20`}>
        <div className="max-w-3xl">
          <h2 className="text-[32px] font-semibold leading-tight tracking-[-0.02em] md:text-[40px]">What Quarry is</h2>
          <p className="mt-4 text-[16.5px] leading-relaxed text-ink-soft">
            Quarry is a self-serve platform for building lists of people and companies you want to sell to. You sign
            up, build a table, set your filters, add find, verify and enrich columns, and press run. Results land in
            the table, priced per result in credits. When a list is ready, the same table can go further: selected
            rows become upgrade orders for a booked discovery call or a held qualified meeting, paid from the same
            balance.
          </p>
          <p className="mt-4 text-[16.5px] leading-relaxed text-ink-soft">
            Behind each run, Quarry checks the sources across the market live, one at a time, and you pay the
            published credit price only for results that land in your table. Behind each upgrade order, a call or
            meeting is marked booked or held only when the evidence matches the rules you set. You see one
            platform, one credit balance and one bill — the checking happens behind the table, not in your
            spreadsheet.
          </p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            ["Every source, one table", "Company registers, people and email sources, verification and enrichment sit behind a single table interface. You set filters once; Quarry translates them for each source."],
            ["Credits for everything", "A find costs 1 credit. A verification costs 0.1 credits. A booked call costs 2,250 credits and a held meeting 3,990. One credit is $0.10, and every price is published before you run."],
            ["Outcomes are products too", "Most data tools stop at the list. Quarry sells the next step as well: a call that is booked and confirmed, or a meeting that actually happens, each with its status tracked in your workspace."],
          ].map(([h, b]) => (
            <div key={h} className="rounded-[24px] bg-white p-6 ring-1 ring-line">
              <div className="text-lg font-bold">{h}</div>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className={`${WRAP} pb-20`}>
        <h2 className="text-[32px] font-semibold leading-tight tracking-[-0.02em] md:text-[40px]">How it works</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {STEPS.map(([n, h, b]) => (
            <div key={n} className="rounded-[24px] bg-white p-7 ring-1 ring-line">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-band text-sm font-bold text-white">{n}</div>
              <div className="mt-4 text-lg font-bold">{h}</div>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* The model */}
      <section className={`${WRAP} pb-20`}>
        <div className="rounded-[40px] bg-band px-7 py-12 text-white md:px-12 md:py-16">
          <div className="text-[11px] font-bold uppercase tracking-wider text-white/70">The model</div>
          <h2 className="mt-3 max-w-2xl text-[32px] font-semibold leading-tight tracking-[-0.02em] md:text-[40px]">
            We aggregate sources. We do not stockpile data.
          </h2>
          <div className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2">
            {MODEL.map(([h, b]) => (
              <div key={h}>
                <div className="text-lg font-bold">{h}</div>
                <p className="mt-2 text-[15px] leading-relaxed text-white/85">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who it is for */}
      <section className={`${WRAP} pb-20`}>
        <h2 className="text-[32px] font-semibold leading-tight tracking-[-0.02em] md:text-[40px]">Who Quarry is built for</h2>
        <p className="mt-4 max-w-3xl text-[16.5px] leading-relaxed text-ink-soft">
          Quarry is built first for recruitment agencies: small and mid-sized firms that need hiring managers at the
          companies they want to place into, without a data team or a stack of separate subscriptions. The first
          shelf of the platform, its sample tables and its upgrade definitions, is shaped around that job: find the
          employers, find the people who hire, verify the emails, then turn the right rows into calls and meetings.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-[24px] bg-white p-7 ring-1 ring-line">
            <div className="text-lg font-bold">Recruitment agencies</div>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
              Build a table of employers in your patch, add the hiring managers, and pay only for the emails that are
              found and verified. When a client brief lands, the same table is already there, and rows can be upgraded
              into booked calls with hiring managers instead of starting from a blank search.
            </p>
          </div>
          <div className="rounded-[24px] bg-white p-7 ring-1 ring-line">
            <div className="text-lg font-bold">Sales and marketing teams</div>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
              Any team that builds its own market can use the same flow: define the audience once, keep it refreshed
              in one table, and measure spend in a single balance instead of reconciling seats, actions and data
              credits across tools.
            </p>
          </div>
        </div>
        <div className="mt-10 rounded-[24px] bg-white p-7 ring-1 ring-line">
          <div className="text-lg font-bold">Honest by default</div>
          <div className="mt-3 grid gap-4 text-[15px] leading-relaxed text-ink-soft md:grid-cols-3">
            <p>Every price on this site is a real, decided price, shown in credits before anything runs. There are no placeholder numbers.</p>
            <p>Sample data is clearly marked as sample data, in the product and on this site. Simulated results are labelled as simulated wherever they appear.</p>
            <p>A status only changes when the evidence confirms it. Booked is not held, connected means a key you saved, and every credit movement on your balance is listed with its reason, line by line.</p>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className={`${WRAP} pb-24`}>
        <Reveal>
          <div className="group relative overflow-hidden rounded-[40px]">
            <div className="relative h-[420px] md:h-[480px]">
              <Image src="/art/hero-cta.webp" alt="Terraced clay strata steps rising toward a warm horizon, with a small lime flag on the top terrace" fill className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" sizes="1328px" />
              <div className="cta-gradient absolute inset-0" />
              <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-white">
                <h2 className="max-w-[760px] text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] md:text-[56px]">
                  Turn your lead lists into meetings today
                </h2>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <Link href="/signup" className="cta-cream rounded-full bg-white px-6 py-3 text-[16px] font-semibold text-ink">
                    Start free trial →
                  </Link>
                  <Link href="/contact" className="rounded-full bg-lime px-6 py-3 text-[16px] font-semibold text-ink transition-[background-color] duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-[#c2d63d]">
                    Get a demo →
                  </Link>
                </div>
                <p className="mt-5 text-[14.5px] text-white/85">150 credits on sign-up. No card needed.</p>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <Footer />
    </div>
  );
}
