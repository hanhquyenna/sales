import Link from "next/link";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import Reveal from "@/components/site/Reveal";
import { Eyebrow, HeroCtas, FinalCta, SectionHead, Check, WRAP, contourTexture } from "@/components/site/product/shared";
import Faq from "@/components/site/product/Faq";

/* Tables - full product page in the waterfall/audiences structure family:
   centred hero with a table mock on a textured sand panel, how-it-works
   split with the Tools panel visual, capability rows, feature grid,
   pricing strip, FAQ, final CTA. Copy covers real table features only:
   columns, views, runs, Tools panel, Sandbox Mode, Sculptor, dedup. */

function Pill({ value }: { value: string }) {
  const cls = value === "Found" || value === "Valid" ? "pill-green"
    : value === "CACHE" ? "pill-cache"
    : value === "Merged" ? "pill-yellow"
    : value === "Not found" ? "pill-red" : "pill-grey";
  return <span className={`pill ${cls}`}>{value}</span>;
}

function HeroTableMock() {
  const rows: Array<[string, string, string, string]> = [
    ["Northgate Engineering", "northgate.co.uk", "amelia@northgate.co.uk", "Found"],
    ["Berg Logistics", "berglogistics.nl", "j.berg@berglogistics.nl", "CACHE"],
    ["Ellery Builds", "ellerybuilds.co.uk", "No address found", "Not found"],
    ["Lind Partners", "lindpartners.se", "sara@lindpartners.se", "Found"],
  ];
  return (
    <div aria-hidden className="overflow-hidden rounded-[32px] bg-[#f3eee0] p-4 md:p-8 pointer-events-none" style={{ backgroundImage: contourTexture("rgba(22,21,15,0.05)"), backgroundSize: "560px 560px" }}>
      <div className="overflow-hidden rounded-[12px] bg-white ring-1 ring-black/5">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3.5">
          <span className="rounded-full bg-cream px-3 py-1.5 text-[13.5px] font-semibold ring-1 ring-line">Manual view</span>
          <span className="rounded-full bg-cream px-3 py-1.5 text-[13.5px] font-semibold ring-1 ring-line">4/4 columns</span>
          <span className="rounded-full bg-cream px-3 py-1.5 text-[13.5px] font-semibold ring-1 ring-line">4/4 rows</span>
          <span className="ml-auto rounded-full bg-accent px-4 py-1.5 text-[13.5px] font-semibold text-white">Tools</span>
        </div>
        <table className="w-full text-left text-[12.5px] max-sm:table-fixed sm:text-[13.5px]">
          <thead>
            <tr className="tbl-head">
              <th className="px-3 py-3 font-semibold sm:px-5 sm:py-3">Company</th>
              <th className="hidden px-3 py-3 font-semibold sm:px-5 sm:py-3 md:table-cell">Domain</th>
              <th className="px-3 py-3 font-semibold sm:px-5 sm:py-3">Work email</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold sm:px-5 sm:py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([c, d, e, s]) => (
              <tr key={c} className="border-b border-line/60 last:border-0">
                <td className="px-3 py-3.5 font-semibold sm:px-5">{c}</td>
                <td className="hidden px-3 py-3.5 text-ink-soft max-sm:break-words sm:px-5 md:table-cell">{d}</td>
                <td className="px-3 py-3.5 text-ink-soft max-sm:break-words sm:px-5">{e}</td>
                <td className="px-3 py-3.5 sm:px-5"><Pill value={s} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-3.5">
          <span className="text-[13.5px] font-medium text-ink-soft">4 rows · every price shown before the run</span>
          <span className="ml-auto btn-site btn-site-primary btn-site-sm">Run columns</span>
        </div>
      </div>
    </div>
  );
}

function ToolsPanelMock() {
  const rows: Array<[string, string, string]> = [
    ["Find work email", "Per email found", "1 credit"],
    ["Verify email", "Per address checked", "0.1 credits"],
    ["Enrich company", "Per company", "2.5 credits"],
    ["Enrich person", "Per person", "5 credits"],
    ["Book discovery call", "Per call booked", "2,250 credits"],
  ];
  return (
    <div aria-hidden className="overflow-hidden rounded-[24px] bg-[#f3eee0] p-4 md:p-6 pointer-events-none" style={{ backgroundImage: contourTexture("rgba(22,21,15,0.05)"), backgroundSize: "560px 560px" }}>
      <div className="mx-auto max-w-[430px] rounded-[12px] bg-white ring-1 ring-black/5">
        <div className="flex items-center gap-2.5 border-b border-line px-5 py-4">
          <span className="text-[15px] font-bold">Tools</span>
          <span className="ml-auto rounded-full bg-tint-lime px-2.5 py-1 text-[11px] font-bold text-ink">Price per row, up front</span>
        </div>
        <div className="space-y-2 px-5 py-4">
          {rows.map(([name, note, price]) => (
            <div key={name} className="flex items-center gap-3 rounded-[8px] bg-cream px-3.5 py-3 ring-1 ring-line/70">
              <span className="text-[13.5px] font-semibold">{name}</span>
              <span className="ml-auto text-right">
                <span className="block text-[13.5px] font-bold">{price}</span>
                <span className="block text-[11px] text-ink-soft">{note}</span>
              </span>
            </div>
          ))}
        </div>
        <p className="border-t border-line px-5 py-4 text-[13.5px] leading-relaxed text-ink-soft">
          Add any of these as a column. The price sits on the column before you run it, and a row that comes back empty is never charged.
        </p>
      </div>
    </div>
  );
}

function RunProgressMock() {
  const rows: Array<[string, string, string]> = [
    ["Forge and Beam", "k.okafor@forgeandbeam.co.uk", "Found"],
    ["Pennine Construction", "d.webb@pennineconstruction.co.uk", "CACHE"],
    ["Harbourline Group", "No address found", "Not found"],
    ["Crestmoor Ltd", "r.patel@crestmoor.co.uk", "Found"],
  ];
  return (
    <div aria-hidden className="overflow-hidden rounded-[12px] bg-white ring-1 ring-black/5 pointer-events-none">
      <div className="flex items-center gap-2 border-b border-line px-5 py-3.5">
        <span className="text-[13px] font-bold">Work email · run finished</span>
        <span className="ml-auto rounded-full bg-accent px-3 py-1 text-[12px] font-semibold text-white">Run columns</span>
      </div>
      <table className="w-full text-left text-[12.5px] max-sm:table-fixed sm:text-[13.5px]">
        <thead>
          <tr className="tbl-head">
            <th className="px-3 py-3 font-semibold sm:px-5 sm:py-3">Company</th>
            <th className="px-3 py-3 font-semibold sm:px-5 sm:py-3">Work email</th>
            <th className="whitespace-nowrap px-3 py-3 font-semibold sm:px-5 sm:py-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([c, e, s]) => (
            <tr key={c} className="border-b border-line/60 last:border-0">
              <td className="px-3 py-3 font-semibold sm:px-5 sm:py-3.5">{c}</td>
              <td className="px-3 py-3 text-ink-soft max-sm:break-words sm:px-5 sm:py-3.5">{e}</td>
              <td className="px-3 py-3 sm:px-5 sm:py-3.5"><Pill value={s} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-line px-5 py-3.5 text-[13.5px] text-ink-soft">2 found · 1 served from CACHE · 1 empty, never charged.</div>
    </div>
  );
}

function DedupMock() {
  return (
    <div aria-hidden className="overflow-hidden rounded-[12px] bg-white ring-1 ring-black/5 pointer-events-none">
      <div className="border-b border-line px-5 py-3.5 text-[13px] font-bold">Import: 120 rows from CSV</div>
      <div className="space-y-2.5 px-5 py-4">
        {[
          ["Matched on LinkedIn URL", "18 rows already in this table", "pill-cache"],
          ["Matched on email + domain", "9 rows already owned, not charged", "pill-cache"],
          ["Duplicate inside the file", "3 rows merged into one", "pill-yellow"],
          ["New rows added", "90 rows, ready to run", "pill-green"],
        ].map(([t, s, cls]) => (
          <div key={t} className="flex items-center gap-3 rounded-[8px] bg-cream px-3.5 py-3 ring-1 ring-line/70">
            <span className={`pill ${cls}`}>{t.split(" ")[0]}</span>
            <span className="text-[13px]">
              <span className="font-semibold">{t}</span>
              <span className="block text-[12px] text-ink-soft">{s}</span>
            </span>
          </div>
        ))}
      </div>
      <div className="border-t border-line px-5 py-3.5 text-[13.5px] text-ink-soft">Dedup runs before any paid action, on every import and every run.</div>
    </div>
  );
}

function SandboxMock() {
  return (
    <div aria-hidden className="overflow-hidden rounded-[12px] bg-white ring-1 ring-black/5 pointer-events-none">
      <div className="flex items-center gap-2.5 border-b border-line px-5 py-3.5">
        <span className="rounded-full bg-tint-peach px-2.5 py-1 text-[11px] font-bold text-ink">Sandbox Mode</span>
        <span className="text-[13px] font-bold">Test copy of your table</span>
      </div>
      <div className="px-5 py-4">
        <div className="rounded-[8px] bg-cream px-4 py-3.5 ring-1 ring-line/70">
          <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">Sculptor</div>
          <p className="mt-1.5 text-[13.5px] font-medium">“Add a column with the hiring manager's work email, then verify it.”</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold ring-1 ring-line">Find work email · 1 credit</span>
            <span className="rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold ring-1 ring-line">Verify email · 0.1 credits</span>
          </div>
        </div>
        <p className="mt-3.5 text-[13.5px] leading-relaxed text-ink-soft">Runs in the sandbox spend nothing. Publish the copy when the columns do what you wanted.</p>
      </div>
    </div>
  );
}

const ROWS: Array<{ eyebrow: string; title: string; body: string; points: string[]; visual: React.ReactNode; flip?: boolean }> = [
  {
    eyebrow: "Columns",
    title: "Columns that do the work, not just hold text",
    body: "A BeeBlast column is an action. Add one from the Tools panel, pick what it should find, and the price per row is printed on the column before anything runs. Press run and the cells fill in row by row, each with its status in plain words next to the value.",
    points: ["Every action is a column: find, verify, enrich, book", "The price per row is shown before the run, never after", "Found, Not found, CACHE: the status is always in words"],
    visual: <ToolsPanelMock />,
  },
  {
    eyebrow: "Views and dedup",
    title: "Filter the view, never pay for a duplicate",
    body: "Views let you filter, sort and group the same table without copying it. And before any paid action, on imports and on runs, rows are checked against the table on email, company domain and LinkedIn URL. Duplicates are merged or skipped, so the same contact is never bought twice.",
    points: ["Saved views for every cut of the same table", "Dedup on email + company domain + LinkedIn URL", "Contacts you already own are never charged again"],
    visual: <DedupMock />,
    flip: true,
  },
  {
    eyebrow: "Sandbox and Sculptor",
    title: "Test the run on a copy, build columns by describing them",
    body: "Sandbox Mode makes a safe copy of your table where you can try columns and runs without spending a credit. Sculptor is the AI panel beside the table: describe the column you want in plain words and it builds it for you, ready to check before you run it for real.",
    points: ["Sandbox copies spend nothing while you test", "Sculptor turns a sentence into a working column", "Publish the copy, or throw it away, your call"],
    visual: <SandboxMock />,
  },
];

const FEATURES: Array<[string, string, string]> = [
  ["Prices up front", "bg-accent", "Every column shows its price per row before you run it. Nothing is charged for a row that comes back empty."],
  ["Results you can read", "bg-accent", "Each cell says what happened in plain words, Found, Not found, Running, next to the value itself. No guessing from colours."],
  ["One balance", "bg-accent", "Searches, email lookups and booked meetings all pay from the same credit balance. One wallet, one bill."],
  ["Start from anything", "bg-accent", "Start from a search, upload a CSV file, or copy rows from a table you already have. Every list lands in the same place."],
  ["Saved results cost half", "bg-accent", "A result you already paid for is served from your workspace for 0.5 credits and tagged CACHE, so repeats are cheap and visible."],
  ["Free CSV export", "bg-accent", "Export any table as a clean CSV at no cost, any time. Your data leaves with you, ready for your sequencer or CRM."],
];

const PRICE_ROWS: Array<[string, string, string]> = [
  ["Create a table", "0.1 credits", "Per row, from a search or a CSV import."],
  ["Find work email", "1 credit", "Per email found. No hit, no charge."],
  ["Verify email", "0.1 credits", "Per address checked: Valid, Risky or Invalid."],
  ["Enrich company", "2.5 credits", "Size, industry, location and more per company."],
  ["Enrich person", "5 credits", "Role, seniority and profile facts per person."],
  ["Saved result (CACHE)", "0.5 credits", "A result already in your workspace, served again."],
];

export default function TablesPage() {
  return (
    <div className="min-h-screen bg-white">
      <Nav />
      <main>
        {/* Hero */}
        <section className={`${WRAP} pt-16 md:pt-20`}>
          <Reveal>
            <div className="text-center">
              <h1 className="mx-auto max-w-5xl text-5xl font-semibold leading-none tracking-[-0.025em] md:text-[76px]">
                One simple table for every list
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-[18px] leading-relaxed text-ink-soft">
                Every list you build or import lands in the same table. Add a column, pick what you want to find, and the results fill in row by row, with the price shown before anything runs.
              </p>
              <HeroCtas secondary={null} />
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="mt-14">
              <HeroTableMock />
            </div>
          </Reveal>
        </section>

        {/* How it works */}
        <section className={`${WRAP} py-20 md:py-24`}>
          <div className="grid items-center gap-10 rounded-[32px] bg-white p-7 ring-1 ring-black/5 md:grid-cols-2 md:p-12">
            <Reveal>
              <div>
                <Eyebrow>How it works</Eyebrow>
                <h2 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-[-0.02em] md:text-[44px]">From an empty grid to a finished list</h2>
                <p className="mt-5 text-[17px] leading-relaxed text-ink-soft">
                  Start a table from a company search, a people search, or a CSV you already have. Creating it costs 0.1 credits per row, and the rows are deduped against everything you own as they land.
                </p>
                <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">
                  Then open the Tools panel and add action columns: find work emails, verify them, enrich the companies, or turn rows into booked calls. Each column carries its price, and you run one column or the whole table.
                </p>
                <ul className="mt-6 space-y-3">
                  {["Prices are printed on the column before the run", "A row that comes back empty is never charged", "Every result stays in the table, ready for the next step"].map((t) => (
                    <li key={t} className="flex items-start gap-2.5 text-[15.5px] font-medium"><Check />{t}</li>
                  ))}
                </ul>
                <Link href="/signup" className="mt-8 inline-flex btn-site btn-site-primary">
                  Start free trial <span aria-hidden className="ml-1">→</span>
                </Link>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <RunProgressMock />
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
            eyebrow="Why one table"
            title={<>Built so a list is never{" "}<span className="text-ink-soft">a dead end</span></>}
            sub="Most tools hand you a file. BeeBlast hands you a table that keeps working: every next step happens on the same rows, paid from the same balance."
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
                  <h2 className="mt-4 text-3xl font-semibold leading-[1.12] tracking-[-0.02em] md:text-4xl">The table is cheap to make. Results are what you pay for.</h2>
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
          <SectionHead eyebrow="Questions" title="Tables, answered" />
          <div className="mt-10">
            <Faq items={[
              ["What can I start a table from?", "Three things: a company search, a people search, or a CSV file you upload. However it starts, every row lands in the same table format, deduped against what you already own, for 0.1 credits per row."],
              ["When am I charged for a column run?", "Only when a row gets a result. The price per row is printed on the column before you run it, a row that comes back empty costs nothing, and a result you already own is served from your saved results for 0.5 credits instead of being bought again."],
              ["What happens when my import has duplicates?", "Before any paid action, rows are matched against the table on email, company domain and LinkedIn URL. Matches are merged or skipped and you see the counts up front, so the same contact is never paid for twice."],
              ["What is Sandbox Mode?", "A safe copy of your table where you can add columns and run them without spending credits. When the copy does what you wanted, publish it over the original, or delete it and nothing has changed."],
              ["What does Sculptor do?", "Sculptor is the AI panel beside your table. Describe the column you want in plain words, for example finding and verifying the hiring manager's email, and it builds the columns for you to review before a real run."],
              ["Can I take my table out of BeeBlast?", "Yes. Export any table as a CSV, free, any time, with every column and status included. There is no export fee and no locked format."],
            ]} />
          </div>
        </section>
      </main>
      <FinalCta />
      <Footer />
    </div>
  );
}
