import Link from "next/link";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import Reveal from "@/components/site/Reveal";
import { Eyebrow, HeroCtas, FinalCta, SectionHead, Check, WRAP } from "@/components/site/product/shared";
import WaterfallDiagram from "@/components/site/product/WaterfallDiagram";
import Faq from "@/components/site/product/Faq";

/* Waterfall enrichment - rebuilt to Clay's page structure: centred hero,
   bespoke diagram, "how it works" split with the real Tools-panel visual,
   per-data-point rows, source grid, pricing strip, FAQ, final CTA.
   Copy is Quarry's own and names no supplier as our supply. */

function ToolsPanelMock() {
  const rows: Array<[string, string, string]> = [
    ["Saved results", "Checked first", "0.5 credits"],
    ["First try", "Email finder", "1 credit"],
    ["Then try", "Second finder", "1 credit"],
    ["Then try", "Third finder", "1 credit"],
  ];
  return (
    <div className="overflow-hidden rounded-[24px] bg-[#f1ecdf] p-4 md:p-6" style={{ backgroundImage: "radial-gradient(rgba(22,21,15,0.05) 1px, transparent 1px)", backgroundSize: "22px 22px" }}>
      <div className="mx-auto max-w-[430px] rounded-[18px] bg-white shadow-[0_20px_44px_rgba(22,21,15,0.14)] ring-1 ring-black/5">
        <div className="flex items-center gap-2.5 border-b border-line px-5 py-4">
          <svg viewBox="0 0 24 24" className="h-5 w-5 text-ink" fill="none" aria-hidden><rect x="3" y="5.5" width="18" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.7" /><path d="M4 7.5l8 6 8-6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span className="text-[15px] font-bold">Find work email</span>
          <span className="ml-auto rounded-full bg-tint-lime px-2.5 py-1 text-[11px] font-bold text-pop-lime">1 credit / found</span>
        </div>
        <div className="px-5 py-4">
          <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">Waterfall</div>
          <div className="mt-3 space-y-2">
            {rows.map(([label, name, price], i) => (
              <div key={label + name} className="flex items-center gap-3 rounded-[12px] bg-cream px-3.5 py-3 ring-1 ring-line/70">
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0 text-ink-soft" fill="none" aria-hidden><path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                <span className="w-[86px] shrink-0 text-[12px] text-ink-soft">{label}</span>
                <span className="flex items-center gap-2 text-[13.5px] font-semibold">
                  <span className={`flex h-5 w-5 items-center justify-center rounded-[6px] text-[10px] font-extrabold text-white ${["bg-accent", "bg-pop-blue", "bg-pop-purple", "bg-pop-peach"][i]}`} aria-hidden>{i + 1}</span>
                  {name}
                </span>
                <span className="ml-auto text-[12px] font-medium text-ink-soft">{price}</span>
              </div>
            ))}
          </div>
          <p className="mt-3.5 text-[12.5px] leading-relaxed text-ink-soft">The run stops at the first hit. A row with no hit anywhere is marked Not found and costs nothing.</p>
        </div>
        <div className="flex items-center justify-between border-t border-line px-5 py-4">
          <span className="text-[12.5px] font-medium text-ink-soft">250 rows selected</span>
          <span className="rounded-full bg-pop-blue px-4 py-2 text-[13px] font-semibold text-white">Save and run</span>
        </div>
      </div>
    </div>
  );
}

function StatusTable({ title, head, rows }: { title: string; head: string[]; rows: Array<string[]> }) {
  return (
    <div className="overflow-hidden rounded-[18px] bg-white shadow-[0_16px_36px_rgba(22,21,15,0.10)] ring-1 ring-black/5">
      <div className="border-b border-line px-5 py-3.5 text-[13px] font-bold">{title}</div>
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="border-b border-line text-[11px] uppercase tracking-wide text-ink-soft">
            {head.map((h) => <th key={h} className="px-5 py-2.5 font-semibold">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-b border-line/60 last:border-0">
              {r.map((c, i) => (
                <td key={i} className="px-5 py-3">
                  {i === r.length - 1 ? <StatusPill value={c} /> : <span className={i === 0 ? "font-semibold" : "text-ink-soft"}>{c}</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StatusPill({ value }: { value: string }) {
  const cls = value === "Found" || value === "Valid" ? "pill-green"
    : value === "CACHE" ? "pill-cache"
    : value === "Risky" ? "pill-yellow"
    : value === "Not found" || value === "Invalid" ? "pill-red" : "pill-grey";
  return <span className={`pill ${cls}`}>{value}</span>;
}

const DATA_POINTS: Array<{ eyebrow: string; title: string; body: string; points: string[]; visual: React.ReactNode; flip?: boolean }> = [
  {
    eyebrow: "Work email",
    title: "Emails found one source at a time",
    body: "Add a Find work email column and Quarry checks your saved results first, then each finder in order. The first hit wins, the rest are never asked, and the winning value lands in the cell with its status in words.",
    points: ["1 credit per found email, never per row tried", "Saved results come back at 0.5 credits, tagged CACHE", "Duplicates are skipped before any paid step runs"],
    visual: <StatusTable title="Find work email" head={["Person", "Company", "Work email"]} rows={[
      ["Amelia Hart", "Northgate Engineering", "Found"],
      ["Jonas Berg", "Berg Logistics", "CACHE"],
      ["Tom Ellery", "Ellery Builds", "Not found"],
    ]} />,
  },
  {
    eyebrow: "Verification",
    title: "Checked separately, so labels mean one thing",
    body: "Found is not the same as safe to send. Verification is its own step at 0.1 credits, so every cell says exactly what happened: the address exists, it is risky, or it is dead. Run it on a whole table in one go.",
    points: ["0.1 credits per address checked", "Valid, Risky and Invalid, always in words next to the colour", "Verify before you export or push to your sequencer"],
    visual: <StatusTable title="Verify email" head={["Email", "Checked", "Result"]} rows={[
      ["amelia@northgate.co.uk", "Just now", "Valid"],
      ["j.berg@berglogistics.nl", "Just now", "Risky"],
      ["old@ellerybuilds.co.uk", "Just now", "Invalid"],
    ]} />,
    flip: true,
  },
  {
    eyebrow: "Enrichment",
    title: "Company details filled in behind the row",
    body: "Enrich a company column and each row gains the facts you filter and write to: size, industry, location, founding year. Enrichment runs through the same waterfall, so a fact already saved is never bought twice.",
    points: ["2.5 credits per company enriched", "People enrichment at 5 credits per person", "Every field lands as its own readable column"],
    visual: <StatusTable title="Enrich company" head={["Company", "Employees", "Status"]} rows={[
      ["Northgate Engineering", "51-200", "Found"],
      ["Berg Logistics", "11-50", "CACHE"],
      ["Lind Partners", "1-10", "Found"],
    ]} />,
  },
];

const SOURCE_KINDS: Array<[string, string, string]> = [
  ["Saved results", "bg-accent", "Every result you have already paid for is kept. The waterfall checks here first, so repeat lookups cost half and arrive instantly."],
  ["Email finders", "bg-pop-blue", "Several independent finders, asked one at a time in a set order. Different finders hold different data, which is why coverage stacks."],
  ["Verification services", "bg-pop-purple", "Dedicated checkers confirm an address is real and safe to send before it ever reaches your sequencer."],
  ["Public registers", "bg-pop-peach", "Open company registers are queried live for company facts: registration, status, industry and address."],
  ["Enrichment sources", "bg-pop-pink", "Firmographic and people data that fills in the columns around an email: role, seniority, company size, location."],
  ["Your own accounts", "bg-pop-lime", "Bring your own provider keys in Settings and the waterfall can spend your credits there too. One table, one bill, your choice of supply."],
];

const PRICE_ROWS: Array<[string, string, string]> = [
  ["Find work email", "1 credit", "Per email found. No hit, no charge."],
  ["Saved result (CACHE)", "0.5 credits", "A result already in your workspace, served again."],
  ["Verify email", "0.1 credits", "Per address checked: Valid, Risky or Invalid."],
  ["Enrich company", "2.5 credits", "Size, industry, location and more per company."],
  ["Enrich person", "5 credits", "Role, seniority and profile facts per person."],
];

export default function WaterfallPage() {
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      <main>
        {/* Hero */}
        <section className={`${WRAP} pt-16 md:pt-20`}>
          <Reveal>
            <div className="text-center">
              <Eyebrow>Waterfall enrichment</Eyebrow>
              <h1 className="mx-auto mt-6 max-w-4xl text-5xl font-extrabold leading-[1.04] tracking-[-0.025em] md:text-[64px]">
                The best contact data, <span className="text-ink-soft">from every source in one table</span>
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-[18px] leading-relaxed text-ink-soft">
                A waterfall checks your saved results and then source after source until one has the answer. Every record comes from the first source that actually holds it, so coverage stacks instead of overlapping.
              </p>
              <HeroCtas />
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="mt-14">
              <WaterfallDiagram />
            </div>
          </Reveal>
        </section>

        {/* How it works */}
        <section className={`${WRAP} py-20 md:py-24`}>
          <div className="grid items-center gap-10 rounded-[32px] bg-white p-7 ring-1 ring-black/5 md:grid-cols-2 md:p-12">
            <Reveal>
              <div>
                <Eyebrow tone="text-pop-blue">How it works</Eyebrow>
                <h2 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-[-0.02em] md:text-[44px]">How waterfall enrichment works</h2>
                <p className="mt-5 text-[17px] leading-relaxed text-ink-soft">
                  Search multiple sources one at a time to maximise quality and coverage. Looking for valid emails, company facts, or any other data point?
                </p>
                <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">
                  Waterfall enrichment keeps asking down the line until a source returns a valid match, then stops. Because each source holds different data, asking several in order routinely multiplies the share of rows you fill.
                </p>
                <ul className="mt-6 space-y-3">
                  {["You pay for found results, never for attempts", "The order of sources is a setting, not fixed in code", "Every cell shows its status in words, not just colour"].map((t) => (
                    <li key={t} className="flex items-start gap-2.5 text-[15.5px] font-medium"><Check />{t}</li>
                  ))}
                </ul>
                <Link href="/signup" className="mt-8 inline-flex rounded-full bg-ink px-6 py-3 text-[15px] font-semibold text-white transition hover:-translate-y-0.5">
                  Start free trial <span aria-hidden className="ml-1">→</span>
                </Link>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <ToolsPanelMock />
            </Reveal>
          </div>
        </section>

        {/* Per-data-point rows */}
        <section className={`${WRAP} space-y-6 pb-6`}>
          {DATA_POINTS.map((d) => (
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

        {/* Source kinds */}
        <section className={`${WRAP} py-20 md:py-24`}>
          <SectionHead
            eyebrow="Behind the waterfall"
            title={<>Many kinds of sources, <span className="text-ink-soft">one run</span></>}
            sub="Quarry is an aggregator. A single column run can draw on all of these, in the order you set, and you see one price and one bill."
          />
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {SOURCE_KINDS.map(([name, dot, body]) => (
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
            <div className="overflow-hidden rounded-[32px] bg-band text-white shadow-[0_24px_60px_rgba(4,61,36,0.3)]">
              <div className="grid gap-10 p-8 md:grid-cols-[1fr_1.2fr] md:p-12">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-lime">Pay per result</div>
                  <h2 className="mt-4 text-3xl font-extrabold leading-[1.12] tracking-[-0.02em] md:text-4xl">One credit balance pays for every step</h2>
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
          <SectionHead eyebrow="Questions" title="Waterfall enrichment, answered" />
          <div className="mt-10">
            <Faq items={[
              ["Why not just use one provider?", "Because no single source holds everyone. One finder has the address, another does not, and the pattern changes by country and industry. Asking several sources in order fills far more rows than any one of them alone."],
              ["What do I pay when nothing is found?", "Nothing. A row that no source can fill is marked Not found and your balance does not move. You only pay for results that land in the table."],
              ["What is a saved result?", "Any result you have already paid for is kept in your workspace. Next time the same person or company comes up, the waterfall serves the saved copy for 0.5 credits and tags it CACHE, so you can see it happened."],
              ["Can I change the order of sources?", "Yes. The order is a setting on the column, not fixed in code. Put the source you trust first, or the cheapest first, and change it whenever you like."],
              ["Will I pay twice for the same contact?", "No. Imports and runs are checked against your table first, on email, company domain and LinkedIn URL. Duplicates are skipped or served from your saved results, never bought again."],
            ]} />
          </div>
        </section>
      </main>
      <FinalCta />
      <Footer />
    </div>
  );
}
