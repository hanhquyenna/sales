import Reveal from "@/components/site/Reveal";
import { SectionHead, WRAP, contourTexture } from "@/components/site/product/shared";
import { UseCaseShell, HeroBlock, StepsGrid, PricingStrip, TestimonialBand, FaqSection } from "../_shared";

/* Use case: SaaS sales teams, US framing. Settled US packages:
   $129 / $189 lead packs, $225 booked call, $399 held meeting, with the
   credit equivalents (2,250 / 3,990) used inside the app. */

const ROWS: Array<[string, string, string]> = [
  ["VP of Sales", "Northbeam Logistics Software", "Verified"],
  ["Head of Revenue Operations", "Castline Analytics", "Verified"],
  ["Founder", "Fieldset Systems", "Verified"],
  ["Director of Growth", "Harborline Cloud", "Verified"],
];

function SaasPanel() {
  return (
    <div
      className="relative rounded-[32px] bg-[#065231] px-5 py-10 shadow-[0_24px_60px_rgba(4,61,36,0.3)] md:px-10 lg:py-14"
      style={{ backgroundImage: `${contourTexture("rgba(255,255,255,0.09)")}, radial-gradient(ellipse 70% 55% at 50% 0%, rgba(215,233,79,0.16), transparent 65%)`, backgroundSize: "560px 560px, 100% 100%" }}
    >
      <div className="mx-auto max-w-3xl overflow-hidden rounded-[20px] bg-white shadow-[0_18px_40px_rgba(0,0,0,0.22)]">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3.5">
          <span className="text-[13.5px] font-bold">US target accounts · Revenue leaders</span>
          <span className="ml-auto rounded-full bg-tint-lime px-2.5 py-1 text-[11px] font-bold text-pop-lime">Sample rows</span>
        </div>
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-line text-[11px] uppercase tracking-wide text-ink-soft">
              <th className="px-5 py-2.5 font-semibold">Role</th>
              <th className="px-5 py-2.5 font-semibold">Company</th>
              <th className="px-5 py-2.5 text-right font-semibold">Work email</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([r, c, s]) => (
              <tr key={c} className="border-b border-line/60 last:border-0">
                <td className="px-5 py-3 font-semibold">{r}</td>
                <td className="px-5 py-3 text-ink-soft">{c}</td>
                <td className="px-5 py-3 text-right"><span className="pill pill-green">{s}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-line px-5 py-3 text-[12px] text-ink-soft">Your ICP as one table: accounts, people and verified emails together, priced per result.</div>
      </div>
    </div>
  );
}

export default function SaasTeamsPage() {
  return (
    <UseCaseShell>
      <HeroBlock
        eyebrow="Use case · SaaS teams"
        title={<>Pipeline priced <span className="text-ink-soft">per result</span></>}
        sub="For US SaaS teams: turn your ICP into one table of accounts and revenue leaders with verified work emails, then pay for booked calls and held meetings instead of seats your reps never open."
      >
        <SaasPanel />
      </HeroBlock>

      <section className={`${WRAP} py-20 md:py-24`}>
        <SectionHead
          eyebrow="How it works"
          title={<>From ICP to meetings <span className="text-ink-soft">in one balance</span></>}
          sub="Data and meetings usually live in three tools with three bills. On Quarry the table is the product, and everything after it, from an email check to a held meeting, spends from the same credits."
        />
        <StepsGrid steps={[
          ["1", "Build the account table", "Search US companies by industry, size, revenue and location type. Creating the table costs 0.1 credits per row, and you see the match count before a credit moves."],
          ["2", "Fill in the people", "Find the VP of Sales, the RevOps lead, the founder, then find and verify work emails in place: 1 credit per email found, 0.1 to verify, and nothing charged on a miss."],
          ["3", "Upgrade rows to meetings", "Select the accounts that matter and order a booked discovery call or a held qualified meeting. Your qualification criteria and exclusion list are set once, on the order."],
        ]} />
      </section>

      <section className={`${WRAP} pb-20 md:pb-24`}>
        <Reveal>
          <div className="rounded-[32px] bg-white p-8 ring-1 ring-line md:p-12">
            <div className="grid gap-8 md:grid-cols-3">
              {[
                ["No seat maths", "Reps, RevOps and founders share one workspace and one balance. The bill follows results, not headcount."],
                ["Counts before spend", "Every search shows its match count first, and every action shows its price on the row. Pipeline planning stops being a guess."],
                ["Your stack, your keys", "Export any table as a clean CSV free, push rows to your sequencer, or connect your own provider keys in Settings."],
              ].map(([t, d]) => (
                <div key={t}>
                  <div className="text-[19px] font-bold leading-snug">{t}</div>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-ink-soft">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      <PricingStrip
        eyebrow="US packages"
        title={<>Dollar prices, <span className="text-ink-soft">no surprises</span></>}
        sub="Lead packs and meetings at fixed US prices. Inside the app the same work runs on credits: 2,250 for a booked call, 3,990 for a held meeting."
        cards={[
          { label: "25 verified leads", price: "$129", per: "per pack", desc: "25 named revenue leaders at ICP accounts, each with a work email found and verified." },
          { label: "25 leads, premium checks", price: "$189", per: "per pack", desc: "The same 25-lead pack with premium checks on every row, for the campaigns that have to land." },
          { label: "Booked discovery call", price: "$225", per: "per call", desc: "An invite sent and accepted, with proof. 2,250 credits in the app.", featured: true },
          { label: "Held qualified meeting", price: "$399", per: "per meeting", desc: "Paid in full only when the meeting happens and qualifies. 3,990 credits in the app." },
        ]}
        note="Subscription credits pay for data actions only. Upgrade orders run on top-up credits or fixed-price packages, so a monthly plan is never drained by one meeting."
      />

      <TestimonialBand items={[
        { photo: "/art/portraits/men-32.jpg", quote: "We cancelled two data seats and moved the budget into credits. The reps work one table, and I pay for meetings when they happen, not for logins.", name: "Daniel Osei", role: "Head of Sales, B2B Software" },
        { photo: "/art/portraits/men-85.jpg", quote: "The count-before-spend rule is what our RevOps lead quotes in planning. We know the size of a segment before finance hears about it.", name: "Jack Morrison", role: "Sales Director, Industrial Supplies" },
        { photo: "/art/portraits/women-44.jpg", quote: "Booked calls for breadth, held meetings for the accounts that matter. Same table, same balance, two promises at two prices.", name: "Emma Clarke", role: "Director, Engineering Recruitment" },
      ]} />

      <FaqSection
        title="SaaS teams, answered"
        items={[
          ["How is this different from a data subscription?", "A subscription charges for access and seats. Quarry charges per result: per row created, per email found, per meeting held. The prices are on the pricing page before you run anything, and a check that finds nothing is not charged."],
          ["Can we use our own provider keys?", "Yes. Connect your own keys in Settings under Connections, and runs can spend through them. A connection only reads as connected once a key is really saved."],
          ["Does Quarry replace our sequencer?", "No. Tables export as clean CSVs at no charge, ready for the sequencer you already run. Quarry is the table and the meeting order, not another sending tool."],
          ["How do we start?", "Sign up free and build your first ICP table with the 150 sign-up credits. Order a first booked call from rows you already trust, and scale from what comes back."],
        ]}
      />
    </UseCaseShell>
  );
}
