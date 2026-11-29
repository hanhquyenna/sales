import Reveal from "@/components/site/Reveal";
import { Eyebrow, SectionHead, WRAP, contourTexture } from "@/components/site/product/shared";
import { UseCaseShell, HeroBlock, StepsGrid, CheckList, PricingStrip, TestimonialBand, FaqSection } from "../_shared";

/* Use case: the held qualified meeting upgrade. The strictest product
   on Quarry: the buyer defines qualification before ordering, and the
   full price is paid only when the meeting is held and qualifies.
   Rules mirror the settled upgrade terms on the pricing page. */

const CRITERIA: Array<[string, string]> = [
  ["Job title", "HR Director, Head of People, or the role you name"],
  ["Seniority", "Director level and above"],
  ["Company fit", "Engineering, 51 to 200 staff, North West"],
  ["Exclusions", "No current clients, no competitors, no one already in conversation"],
];

function MeetingPanel() {
  return (
    <div
      className="relative rounded-[32px] bg-[#065231] px-5 py-10 shadow-[0_24px_60px_rgba(4,61,36,0.3)] md:px-10 lg:py-14"
      style={{ backgroundImage: `${contourTexture("rgba(255,255,255,0.09)")}, radial-gradient(ellipse 70% 55% at 50% 0%, rgba(215,233,79,0.16), transparent 65%)`, backgroundSize: "560px 560px, 100% 100%" }}
    >
      <div className="mx-auto grid max-w-4xl gap-5 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-[20px] bg-white p-6 shadow-[0_18px_40px_rgba(0,0,0,0.22)]">
          <div className="text-[12px] font-bold uppercase tracking-[0.1em] text-ink-soft">Your qualification criteria</div>
          <div className="mt-4 space-y-3">
            {CRITERIA.map(([k, v]) => (
              <div key={k} className="flex items-start gap-3 rounded-[12px] bg-cream px-4 py-3 ring-1 ring-line/70">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-white" aria-hidden>✓</span>
                <div>
                  <span className="text-[13.5px] font-bold">{k}</span>
                  <span className="block text-[12.5px] leading-snug text-ink-soft">{v}</span>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[12.5px] leading-relaxed text-ink-soft">Set once, before anything is charged. The meeting is checked against exactly these lines.</p>
        </div>
        <div className="flex flex-col gap-5">
          <div className="rounded-[20px] bg-white p-6 shadow-[0_18px_40px_rgba(0,0,0,0.22)]">
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-bold">Discovery meeting</span>
              <span className="ml-auto rounded-full bg-tint-lime px-2.5 py-1 text-[11px] font-bold text-pop-lime">Held</span>
            </div>
            <div className="mt-4 space-y-2.5 text-[13.5px]">
              <div className="flex justify-between gap-4"><span className="text-ink-soft">With</span><span className="font-semibold">Sarah Whitfield, HR Director</span></div>
              <div className="flex justify-between gap-4"><span className="text-ink-soft">Company</span><span className="font-semibold">Northgate Engineering Ltd</span></div>
              <div className="flex justify-between gap-4"><span className="text-ink-soft">Criteria check</span><span className="font-semibold text-accent">Matched on every line</span></div>
              <div className="flex justify-between gap-4"><span className="text-ink-soft">Dispute window</span><span className="font-semibold">7 days from the held time</span></div>
            </div>
          </div>
          <div className="rounded-[20px] bg-ink p-6 text-white shadow-[0_18px_40px_rgba(0,0,0,0.22)]">
            <div className="text-[14px] font-bold">Not held, not qualified, not charged</div>
            <p className="mt-2 text-[13.5px] leading-relaxed text-white/75">
              The full price settles only when the meeting has taken place and the person who attended matches the criteria you set.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HeldQualifiedMeetingsPage() {
  return (
    <UseCaseShell>
      <HeroBlock
        eyebrow="Use case · Upgrade orders"
        title={<>Held qualified meetings, <span className="text-ink-soft">or you do not pay</span></>}
        sub="The strictest way to buy a conversation: you define what qualified means before anything is charged, and the full price is paid only when the meeting actually happens and the person who attends matches your definition."
      >
        <MeetingPanel />
      </HeroBlock>

      {/* What qualified means */}
      <section className={`${WRAP} py-20 md:py-24`}>
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <div>
              <Eyebrow>What qualified means</Eyebrow>
              <h2 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-[-0.02em] md:text-[44px]">Your definition, <span className="text-ink-soft">checked line by line</span></h2>
              <p className="mt-5 text-[17px] leading-relaxed text-ink-soft">
                Qualified is not our word, it is yours. Before an order starts, you set the job titles and seniority that count, the company fit you need, and an exclusion list of people and companies never to approach. Those lines are saved on the order.
              </p>
              <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">
                When a meeting is held, the person who attended is checked against those exact lines. A meeting with the wrong person, at the wrong company, or with someone you excluded does not qualify, and does not settle the charge.
              </p>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="rounded-[24px] bg-white p-7 ring-1 ring-line md:p-8">
              <div className="text-[15px] font-bold">A held qualified meeting means</div>
              <CheckList className="mt-5" items={[
                "The meeting actually took place, at the agreed time",
                "The person who attended is the person who was booked",
                "Their title and seniority match the criteria on the order",
                "Their company matches the fit you described",
                "Nobody on your exclusion list was approached",
              ]} />
            </div>
          </Reveal>
        </div>
      </section>

      {/* How it works */}
      <section className={`${WRAP} pb-20 md:pb-24`}>
        <SectionHead
          eyebrow="How it works"
          title={<>Define it once, <span className="text-ink-soft">pay when it happens</span></>}
        />
        <StepsGrid steps={[
          ["1", "Set the criteria", "From any table, select rows and define who counts: job titles, seniority, area, company fit, your typical deal value, proof points, calendar link, and an exclusion list. One form, filled in once."],
          ["2", "The order is worked by hand", "Status only changes on confirmation: received, in progress, booked when an invite is accepted with proof. You can follow every order from the same workspace."],
          ["3", "Held, checked, then charged", "When the meeting happens and the attendee matches your criteria, the charge settles at 3,990 credits. A 7-day dispute window runs from the held time if anything looks wrong."],
        ]} />
      </section>

      {/* The guarantee */}
      <section className={`${WRAP} pb-20 md:pb-24`}>
        <div className="rounded-[32px] bg-ink p-8 text-white md:p-12">
          <div className="grid gap-10 lg:grid-cols-2">
            <Reveal>
              <div>
                <h2 className="text-4xl font-extrabold leading-[1.08] tracking-[-0.02em] md:text-[44px]">The guarantee is <span className="text-lime">the product</span></h2>
                <p className="mt-5 text-[17px] leading-relaxed text-white/75">
                  Most outreach is paid for whether it works or not: seats, sends, attempts. A held qualified meeting is paid for at the one moment it has demonstrably worked, when the right person sat in the meeting you asked for.
                </p>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <ul className="space-y-4">
                {[
                  ["No meeting, no charge", "If the meeting never takes place, the charge never settles."],
                  ["Wrong person, no charge", "An attendee outside your criteria does not qualify, however good the conversation was."],
                  ["7 days to dispute", "The dispute window runs from the held time, with the criteria and the attendance on the same record."],
                ].map(([t, d]) => (
                  <li key={t} className="rounded-[16px] bg-white/5 px-5 py-4 ring-1 ring-white/10">
                    <span className="text-[15.5px] font-bold">{t}</span>
                    <span className="mt-1 block text-[14px] leading-relaxed text-white/70">{d}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      <PricingStrip
        eyebrow="Pricing"
        title={<>One price, <span className="text-ink-soft">settled at held</span></>}
        sub="The same product in credits or as a fixed-price package in both markets. Upgrades are paid from top-up credits or packages, never from subscription credits."
        cards={[
          { label: "In credits", price: "3,990", per: "credits per meeting", desc: "Settles only when the meeting is held and the attendee matches your criteria.", featured: true },
          { label: "US package", price: "$399", per: "per meeting", desc: "The fixed-price package for US campaigns, no subscription needed." },
          { label: "UK package", price: "£325", per: "per meeting", desc: "The fixed-price package for UK campaigns, priced in pounds." },
          { label: "Dispute window", price: "7 days", per: "from held", desc: "If the attendee did not match your criteria, dispute it inside the window with everything on one record." },
        ]}
        note="A booked discovery call (2,250 credits) is the lighter upgrade: an invite sent and accepted, with proof. Choose held meetings when the conversation itself is what you want to pay for."
      />

      <TestimonialBand items={[
        { photo: "/art/portraits/women-68.jpg", quote: "We wrote down exactly who counts as qualified before the first order. Two meetings in, one attendee was too junior, and it simply did not settle. No argument, no invoice chase.", name: "Laura Bennett", role: "Founder, Construction Staffing" },
        { photo: "/art/portraits/women-44.jpg", quote: "It is the first outreach spend I can defend line by line. Every settled charge has a meeting, a person, and my own criteria attached to it.", name: "Emma Clarke", role: "Director, Engineering Recruitment" },
        { photo: "/art/portraits/men-32.jpg", quote: "We use booked calls for volume and held meetings for the accounts that matter. Same table, same balance, two very different promises.", name: "Daniel Osei", role: "Head of Sales, B2B Software" },
      ]} />

      <FaqSection
        title="Held meetings, answered"
        items={[
          ["Who decides what counts as qualified?", "You do, before the order starts: job titles, seniority, area, company fit and an exclusion list. The criteria are saved on the order and the attendee is checked against exactly those lines."],
          ["When am I actually charged?", "The full price, 3,990 credits (or $399 in the US, £325 in the UK as a package), settles only when the meeting has been held and the attendee matches your criteria. If the meeting never happens, the charge never settles."],
          ["How does the dispute window work?", "A 7-day dispute window runs from the time the meeting is held. If the person who attended was not the person booked, or falls outside your criteria, raise it inside the window; the criteria and the attendance are on the same record."],
          ["What is the difference from a booked discovery call?", "A booked call pays for an invite sent and accepted, with proof, at 2,250 credits. A held qualified meeting pays for the meeting itself, with the right person in it, at 3,990. Booked is not held: booked calls carry no-show cover with a free rebooking or a full refund."],
          ["Can I order meetings for a whole table?", "Yes. Select the rows, set the criteria once, and every order follows the same definition. Each meeting settles on its own record, so a table of orders never blurs into one vague charge."],
        ]}
      />
    </UseCaseShell>
  );
}
