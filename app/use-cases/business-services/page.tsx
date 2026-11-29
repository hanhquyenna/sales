import Reveal from "@/components/site/Reveal";
import { SectionHead, WRAP, contourTexture } from "@/components/site/product/shared";
import { UseCaseShell, HeroBlock, StepsGrid, PricingStrip, TestimonialBand, FaqSection } from "../_shared";

/* Use case: business services firms (consultancies, agencies, accountants,
   IT and professional services) selling to other businesses. The full
   settled package grid applies; framing is the services sale: long
   cycles, named decision-makers, meetings over volume. */

const ROWS: Array<[string, string, string]> = [
  ["Operations Director", "Hartley Logistics Group", "Verified"],
  ["Finance Director", "Beacon Retail Group", "Verified"],
  ["Managing Director", "Coleman Facilities", "Verified"],
  ["Head of Operations", "Summit Care Group", "Verified"],
];

function ServicesPanel() {
  return (
    <div
      className="relative rounded-[32px] bg-[#065231] px-5 py-10 shadow-[0_24px_60px_rgba(4,61,36,0.3)] md:px-10 lg:py-14"
      style={{ backgroundImage: `${contourTexture("rgba(255,255,255,0.09)")}, radial-gradient(ellipse 70% 55% at 50% 0%, rgba(215,233,79,0.16), transparent 65%)`, backgroundSize: "560px 560px, 100% 100%" }}
    >
      <div className="mx-auto max-w-3xl overflow-hidden rounded-[20px] bg-white shadow-[0_18px_40px_rgba(0,0,0,0.22)]">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3.5">
          <span className="text-[13.5px] font-bold">Decision-makers at target accounts</span>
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
        <div className="border-t border-line px-5 py-3 text-[12px] text-ink-soft">One table of accounts, the decision-maker on every row, ready to work or upgrade to a meeting.</div>
      </div>
    </div>
  );
}

export default function BusinessServicesPage() {
  return (
    <UseCaseShell>
      <HeroBlock
        eyebrow="Use case · Business services"
        title={<>Win clients the way <span className="text-ink-soft">you sell to them</span></>}
        sub="For consultancies, agencies, accountants and professional services firms: build the list of companies you want as clients, put the decision-maker with a verified work email on every row, and pay for conversations, not for attempts."
      >
        <ServicesPanel />
      </HeroBlock>

      <section className={`${WRAP} py-20 md:py-24`}>
        <SectionHead
          eyebrow="How it works"
          title={<>From target accounts <span className="text-ink-soft">to held meetings</span></>}
          sub="Services are sold in conversations with named people. Quarry is built backwards from that meeting: the list, the person and the email are one table, and the meeting is an order away."
        />
        <StepsGrid steps={[
          ["1", "Build the account list", "Search companies by industry, size, revenue and location. Creating the table costs 0.1 credits per row, and the match count is shown before you spend anything."],
          ["2", "Name the decision-maker", "Find the operations, finance or managing director who buys what you sell, then find and verify their work email in place. Misses are never charged, and imports are deduped before any paid step."],
          ["3", "Order the conversation", "Work the rows yourself from a clean CSV, or upgrade the best accounts to a booked discovery call or a held qualified meeting, with your own definition of qualified."],
        ]} />
      </section>

      <section className={`${WRAP} pb-20 md:pb-24`}>
        <Reveal>
          <div className="rounded-[32px] bg-white p-8 ring-1 ring-line md:p-12">
            <div className="grid gap-8 md:grid-cols-3">
              {[
                ["Long cycles need clean lists", "A services sale can take months. A table that stays deduped, verified and refreshable is worth more than a bigger list that rots in a spreadsheet."],
                ["Partners sell, juniors research", "The research hours move to the platform: counts before spend, checks in place, every row showing what it cost to fill."],
                ["Meetings are the unit", "When one client pays for a year of fees, one held meeting is the return that matters. Price it as a product, not as a hope."],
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
        eyebrow="Packages"
        title={<>Settled prices, <span className="text-ink-soft">both markets</span></>}
        sub="Lead packs in pounds and dollars, upgrades in credits. The full price list, including per-action data prices, is on the pricing page."
        cards={[
          { label: "UK leads, 25 verified", price: "£99", per: "per pack", desc: "25 named decision-makers at target accounts, each with a work email found and verified." },
          { label: "US leads, 25 verified", price: "$129", per: "per pack", desc: "The same 25-lead pack for US target accounts, priced in dollars." },
          { label: "Booked discovery call", price: "2,250", per: "credits", desc: "An invite sent and accepted, with proof. £175 in the UK, $225 in the US as a package.", featured: true },
          { label: "Held qualified meeting", price: "3,990", per: "credits", desc: "Paid in full only when the meeting happens and qualifies. £325 in the UK, $399 in the US." },
        ]}
        note="Premium-check lead packs are £149 in the UK and $189 in the US. Subscription credits pay for data actions only; upgrades run on top-up credits or packages."
      />

      <TestimonialBand items={[
        { photo: "/art/portraits/men-85.jpg", quote: "We sell into operations teams, and the list is the business. One table for every target account, the decision-maker named, and the email already checked.", name: "Jack Morrison", role: "Sales Director, Industrial Supplies" },
        { photo: "/art/portraits/men-32.jpg", quote: "The meeting products changed our maths. Instead of paying for a tool and hoping, we pay when a qualified conversation is on the calendar.", name: "Daniel Osei", role: "Head of Sales, B2B Software" },
        { photo: "/art/portraits/women-68.jpg", quote: "Our partners stopped doing list research entirely. The table arrives filled, and their time goes back to clients.", name: "Laura Bennett", role: "Founder, Construction Staffing" },
      ]} />

      <FaqSection
        title="Business services, answered"
        items={[
          ["Which companies can we target?", "Any company search the platform supports: industry, size, revenue, founded year and location, in the UK and the US. You see the match count before the table is created."],
          ["Who counts as the decision-maker?", "Whoever you filter for: operations, finance, managing directors, or the titles that buy your service. Find people by title and seniority, then verify the work email on the same row."],
          ["Can we bring our existing client list?", "Yes. Import it as a CSV and it is deduped against every new table on email, company domain and LinkedIn URL, and add current clients to an exclusion list so upgrades never approach them."],
          ["How do we start?", "Sign up free, build the account table with the 150 sign-up credits, and order a first upgrade from the rows you already trust."],
        ]}
      />
    </UseCaseShell>
  );
}
