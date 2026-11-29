import Reveal from "@/components/site/Reveal";
import { SectionHead, WRAP, contourTexture } from "@/components/site/product/shared";
import { UseCaseShell, HeroBlock, StepsGrid, CheckList, PricingStrip, TestimonialBand, FaqSection, TextLink } from "../_shared";

/* Use case: UK permanent-placement recruitment agencies (5 to 49 staff).
   Leads and meetings with hiring managers at engineering and
   construction employers, North West and West Midlands. Prices are the
   settled UK packages from the pricing page. */

const LEAD_ROWS: Array<[string, string, string, string]> = [
  ["Sarah Whitfield", "HR Director", "Northgate Engineering Ltd", "Manchester · North West"],
  ["James O'Connell", "Hiring Manager", "Pennine Construction Group", "Leeds · North West"],
  ["Priya Kaur", "Head of People", "Forge & Beam Structures", "Sheffield · North West"],
  ["Tom Ellery", "Operations Director", "Midland Precision Works", "Birmingham · West Midlands"],
  ["Laura Baines", "Talent Acquisition Manager", "Atlas Civils Ltd", "Liverpool · North West"],
];

function LeadsPanel() {
  return (
    <div
      className="relative rounded-[32px] bg-[#065231] px-5 py-10 shadow-[0_24px_60px_rgba(4,61,36,0.3)] md:px-10 lg:py-14"
      style={{ backgroundImage: `${contourTexture("rgba(255,255,255,0.09)")}, radial-gradient(ellipse 70% 55% at 50% 0%, rgba(215,233,79,0.16), transparent 65%)`, backgroundSize: "560px 560px, 100% 100%" }}
    >
      <div className="mx-auto max-w-3xl overflow-hidden rounded-[20px] bg-white shadow-[0_18px_40px_rgba(0,0,0,0.22)]">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3.5">
          <span className="text-[13.5px] font-bold">Hiring managers · Engineering and construction</span>
          <span className="ml-auto rounded-full bg-tint-lime px-2.5 py-1 text-[11px] font-bold text-pop-lime">Sample rows</span>
        </div>
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-line text-[11px] uppercase tracking-wide text-ink-soft">
              <th className="px-5 py-2.5 font-semibold">Name</th>
              <th className="px-5 py-2.5 font-semibold">Title</th>
              <th className="hidden px-5 py-2.5 font-semibold md:table-cell">Company</th>
              <th className="hidden px-5 py-2.5 text-right font-semibold lg:table-cell">Work email</th>
            </tr>
          </thead>
          <tbody>
            {LEAD_ROWS.map(([n, t, c, r]) => (
              <tr key={n} className="border-b border-line/60 last:border-0">
                <td className="px-5 py-3 font-semibold">{n}</td>
                <td className="px-5 py-3 text-ink-soft">{t}</td>
                <td className="hidden px-5 py-3 text-ink-soft md:table-cell">{c}<span className="block text-[11.5px]">{r}</span></td>
                <td className="hidden px-5 py-3 text-right lg:table-cell"><span className="pill pill-green">Verified</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-line px-5 py-3 text-[12px] text-ink-soft">Every row is a named hiring manager with a checked work email, ready to work or upgrade.</div>
      </div>
    </div>
  );
}

export default function RecruitmentAgenciesPage() {
  return (
    <UseCaseShell>
      <HeroBlock
        eyebrow="Use case · Recruitment agencies"
        title={<>Hiring managers, <span className="text-ink-soft">not job boards</span></>}
        sub="For UK permanent-placement agencies of 5 to 49 staff: build the full list of engineering and construction employers in your patch, put a named hiring manager with a verified work email on every row, and turn the best rows into booked calls and held meetings."
      >
        <LeadsPanel />
      </HeroBlock>

      {/* The problem */}
      <section className={`${WRAP} py-20 md:py-24`}>
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <div>
              <SectionHeadAlign />
              <p className="mt-5 text-[17px] leading-relaxed text-ink-soft">
                Winning a new client means reaching the person who signs off hiring, and that person is rarely on a job board. Consultants end up working stale lists, guessing email formats, and rebuilding the same patch from scratch for every campaign.
              </p>
              <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">
                Quarry builds the employer list once, in one table: every engineering and construction company in the North West and West Midlands that matches your size and sector filters, with the hiring manager found and their work email checked before you spend anything on outreach.
              </p>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="rounded-[24px] bg-white p-7 ring-1 ring-line md:p-8">
              <div className="text-[15px] font-bold">What changes for your consultants</div>
              <CheckList className="mt-5" items={[
                "The whole patch in one table, not five spreadsheets",
                "A named hiring manager on every row that has one",
                "Work emails verified before they are exported or sent to",
                "Duplicates removed on email, domain and LinkedIn URL, so nobody is contacted twice",
                "Rows upgrade to booked calls and held meetings in the same place",
              ]} />
            </div>
          </Reveal>
        </div>
      </section>

      {/* How it works */}
      <section className={`${WRAP} pb-20 md:pb-24`}>
        <SectionHead
          eyebrow="How it works"
          title={<>From a patch to a pipeline <span className="text-ink-soft">in three steps</span></>}
        />
        <StepsGrid steps={[
          ["1", "Build the employer table", "Search companies by industry, size and place: engineering and construction employers across the North West and West Midlands. Creating the table costs 0.1 credits per row, and you see the match count before you spend."],
          ["2", "Put hiring managers on the rows", "Find the people who own hiring at each employer, then find and verify their work emails in place: 1 credit per email found, 0.1 to verify. A check that finds nothing is never charged."],
          ["3", "Work the rows, or upgrade them", "Export a clean CSV for your own outreach, or select rows and order a booked discovery call or a held qualified meeting. You set who counts as qualified before anything is charged."],
        ]} />
      </section>

      {/* Coverage */}
      <section className={`${WRAP} pb-20 md:pb-24`}>
        <div className="rounded-[32px] bg-white p-8 ring-1 ring-line md:p-12">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <Reveal>
              <div>
                <h2 className="text-4xl font-extrabold leading-[1.08] tracking-[-0.02em] md:text-[44px]">Built for the patch <span className="text-ink-soft">you actually place in</span></h2>
                <p className="mt-5 text-[17px] leading-relaxed text-ink-soft">
                  The first shelf is deliberately narrow: permanent placement, engineering and construction, two regions. Narrow means the filters, the titles and the qualification criteria are all tuned to the employers your consultants already know by name.
                </p>
                <div className="mt-7">
                  <TextLink href="/use-cases/tam-sourcing">See how the whole-market list is built</TextLink>
                </div>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ["Regions", "North West · West Midlands"],
                  ["Sectors", "Engineering · Construction"],
                  ["Employer size", "11 to 500 staff"],
                  ["Titles", "HR Director · Hiring Manager · Head of People · Operations Director"],
                  ["Placement type", "Permanent roles"],
                  ["Agency size", "5 to 49 staff"],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-[16px] bg-cream px-5 py-4 ring-1 ring-line/70">
                    <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">{k}</div>
                    <div className="mt-1.5 text-[14.5px] font-semibold leading-snug">{v}</div>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <PricingStrip
        eyebrow="Packages for agencies"
        title={<>Fixed prices, <span className="text-ink-soft">in pounds</span></>}
        sub="Start with a pack of leads, or skip straight to conversations. Every price is fixed before you order, and the same work is available in credits inside the app."
        cards={[
          { label: "25 verified leads", price: "£99", per: "per pack", desc: "25 named hiring managers at employers in your patch, each with a work email found and verified." },
          { label: "25 leads, premium checks", price: "£149", per: "per pack", desc: "The same 25-lead pack with premium checks on every row, for campaigns where every address has to be right." },
          { label: "Booked discovery call", price: "£175", per: "per call", desc: "An invite sent and accepted by the hiring manager, with proof. In the app: 2,250 credits.", featured: true },
          { label: "Held qualified meeting", price: "£325", per: "per meeting", desc: "You pay the full price only when the meeting happens and the person matches your criteria. In the app: 3,990 credits." },
        ]}
        note="Subscription credits pay for data actions only. Upgrade orders are paid from top-up credits or as fixed-price packages, so a monthly plan is never drained by one meeting."
      />

      <TestimonialBand items={[
        { photo: "/art/portraits/women-44.jpg", quote: "We mapped every engineering employer in the North West in one table. The hiring managers were already on the rows, with emails checked. My consultants just worked the list.", name: "Emma Clarke", role: "Director, Engineering Recruitment" },
        { photo: "/art/portraits/women-68.jpg", quote: "The held meeting is the honest product. We set who counts as qualified, and we only pay when that person actually sits down with us.", name: "Laura Bennett", role: "Founder, Construction Staffing" },
        { photo: "/art/portraits/men-85.jpg", quote: "Our clients sell into the same employers these agencies place into. One table for the whole patch, and every row shows what it cost to fill.", name: "Jack Morrison", role: "Sales Director, Industrial Supplies" },
      ]} />

      <FaqSection
        title="Recruitment agencies, answered"
        items={[
          ["Which employers can I target?", "Engineering and construction companies in the North West and West Midlands, filtered by size and sector. You see the match count before the table is created, so the patch is exactly the one you place in."],
          ["What counts as a verified lead?", "A named person in a hiring role at a matching employer, with a work email that has been found and then verified. A check that finds nothing is not charged, and rows are deduped on email, company domain and LinkedIn URL before any paid action runs."],
          ["What is the difference between a booked call and a held meeting?", "A booked discovery call means an invite has been sent and accepted, with proof. A held qualified meeting means the meeting actually happened and the person matched the criteria you set. Booked is not held: if a booked meeting does not happen, you choose a free replacement booking or a full credit refund."],
          ["Can my consultants keep using our CRM?", "Yes. Every table exports as a clean CSV at no charge, and your own provider keys can be connected in Settings. The table is the working list; where the rows go next is up to you."],
          ["How do we start?", "Sign up free and build the employer table for your patch with the 150 sign-up credits. When you are ready for volume, take a lead pack or order upgrades from the rows you already have."],
        ]}
      />
    </UseCaseShell>
  );
}

function SectionHeadAlign() {
  return (
    <div>
      <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-accent ring-1 ring-line">
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        The problem
      </span>
      <h2 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-[-0.02em] md:text-[44px]">Client acquisition runs on <span className="text-ink-soft">who you know</span></h2>
    </div>
  );
}
