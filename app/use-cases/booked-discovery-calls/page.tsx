import Reveal from "@/components/site/Reveal";
import { Eyebrow, SectionHead, WRAP, contourTexture } from "@/components/site/product/shared";
import { UseCaseShell, HeroBlock, StepsGrid, CheckList, PricingStrip, TestimonialBand, FaqSection } from "../_shared";

/* Use case: the booked discovery call upgrade. One fixed price for an
   invite sent and accepted, with proof. Flow, statuses and the no-show
   cover are the settled upgrade rules from the pricing page. */

const FORM_FIELDS: Array<[string, string]> = [
  ["Who should we book?", "The rows you select, plus the job titles and seniority that count as the right person."],
  ["What is a deal worth?", "Your typical deal value, so effort goes where the return is."],
  ["Why should they take the call?", "Your proof points: the results and facts the invitation can honestly use."],
  ["Your calendar link", "Accepted invites land on your calendar, at times you have opened."],
  ["Who is excluded?", "An exclusion list: current clients, competitors, anyone already in conversation."],
];

const STATUSES: Array<[string, string, boolean]> = [
  ["Received", "Your order and criteria are in.", true],
  ["In progress", "Invitations are being worked on.", true],
  ["Booked", "Invite sent and accepted, with proof.", true],
  ["Held", "The call actually happened. Your charge is final now.", false],
];

function OrderPanel() {
  return (
    <div
      className="relative rounded-[32px] bg-[#065231] px-5 py-10 shadow-[0_24px_60px_rgba(4,61,36,0.3)] md:px-10 lg:py-14"
      style={{ backgroundImage: `${contourTexture("rgba(255,255,255,0.09)")}, radial-gradient(ellipse 70% 55% at 50% 0%, rgba(215,233,79,0.16), transparent 65%)`, backgroundSize: "560px 560px, 100% 100%" }}
    >
      <div className="mx-auto grid max-w-4xl gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-[20px] bg-white p-6 shadow-[0_18px_40px_rgba(0,0,0,0.22)]">
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-bold">Book discovery calls</span>
            <span className="ml-auto rounded-full bg-tint-lime px-2.5 py-1 text-[11px] font-bold text-pop-lime">2,250 credits each</span>
          </div>
          <div className="mt-5 space-y-3.5">
            {FORM_FIELDS.slice(0, 4).map(([k, v]) => (
              <div key={k}>
                <div className="text-[12px] font-bold uppercase tracking-[0.1em] text-ink-soft">{k}</div>
                <div className="mt-1 rounded-[10px] bg-cream px-3.5 py-2.5 text-[13.5px] font-medium ring-1 ring-line/70">{v}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-5">
          <div className="rounded-[20px] bg-white p-6 shadow-[0_18px_40px_rgba(0,0,0,0.22)]">
            <div className="text-[12px] font-bold uppercase tracking-[0.1em] text-ink-soft">Order status</div>
            <div className="mt-4 space-y-3">
              {STATUSES.map(([s, d, done]) => (
                <div key={s} className="flex items-start gap-3">
                  <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${done ? "bg-accent text-white" : "bg-cream text-ink-soft ring-1 ring-line"}`} aria-hidden>{done ? "✓" : "·"}</span>
                  <div>
                    <span className="text-[13.5px] font-bold">{s}</span>
                    <span className="block text-[12.5px] leading-snug text-ink-soft">{d}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-[20px] bg-ink p-6 text-white shadow-[0_18px_40px_rgba(0,0,0,0.22)]">
            <div className="text-[14px] font-bold">Booked is not held</div>
            <p className="mt-2 text-[13.5px] leading-relaxed text-white/75">
              If a booked call does not happen, you choose a free replacement booking or a full credit refund. The charge is only final when the call is held.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BookedDiscoveryCallsPage() {
  return (
    <UseCaseShell>
      <HeroBlock
        eyebrow="Use case · Upgrade orders"
        title={<>Booked discovery calls, <span className="text-ink-soft">paid per result</span></>}
        sub="Select the rows you want to talk to, fill in one short form, and order. You get a discovery call that has been invited and accepted, with proof, for one fixed price in credits. No seats, no retainers, no per-email charges."
      >
        <OrderPanel />
      </HeroBlock>

      {/* What booked means */}
      <section className={`${WRAP} py-20 md:py-24`}>
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <div>
              <Eyebrow>What booked means</Eyebrow>
              <h2 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-[-0.02em] md:text-[44px]">An accepted invite, <span className="text-ink-soft">with proof</span></h2>
              <p className="mt-5 text-[17px] leading-relaxed text-ink-soft">
                Booked has a precise meaning on Quarry: an invitation was sent to the person you selected, and that person accepted it. The acceptance is recorded on the order, so you can see exactly what you paid for, and the call sits on your calendar at a time you opened.
              </p>
              <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">
                It is also honest about its limit. Booked is not held. People cancel, calendars move, and when a booked call does not happen, the cover below applies automatically.
              </p>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="rounded-[24px] bg-white p-7 ring-1 ring-line md:p-8">
              <div className="text-[15px] font-bold">Every booked call includes</div>
              <CheckList className="mt-5" items={[
                "The named person you selected, in the role you specified",
                "An invite sent and accepted, with the acceptance on record",
                "The call placed through your own calendar link",
                "Status you can follow: received, in progress, booked, held",
                "No-show cover: a free replacement booking or a full credit refund",
              ]} />
            </div>
          </Reveal>
        </div>
      </section>

      {/* How ordering works */}
      <section className={`${WRAP} pb-20 md:pb-24`}>
        <SectionHead
          eyebrow="How ordering works"
          title={<>One form, filled in <span className="text-ink-soft">once</span></>}
          sub="The form is the whole briefing. It is asked once per order and reused for every call in it, so the tenth call is ordered exactly like the first."
        />
        <StepsGrid steps={[
          ["1", "Select rows and fill the form", "Pick people in any table, then say who counts as the right person, what a deal is worth, which proof points the invitation can use, your calendar link, and who is excluded."],
          ["2", "Pay in credits and follow along", "A booked call is 2,250 credits. The order is worked on by hand, and its status only changes on confirmation: received, in progress, then booked with proof."],
          ["3", "Take the call", "The accepted call is on your calendar. If it does not happen, choose a free replacement booking or a full credit refund. The charge is only final when the call is held."],
        ]} />
        <div className="mt-6 grid gap-4 md:grid-cols-5">
          {FORM_FIELDS.map(([k, v]) => (
            <Reveal key={k}>
              <div className="h-full rounded-[20px] bg-white p-5 ring-1 ring-line">
                <div className="text-[13.5px] font-bold leading-snug">{k}</div>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">{v}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <PricingStrip
        eyebrow="Pricing"
        title={<>One fixed price <span className="text-ink-soft">per booked call</span></>}
        sub="The same product in credits or as a fixed-price package, in both markets. Subscription credits never pay for upgrades; calls are paid from top-up credits or packages."
        cards={[
          { label: "In credits", price: "2,250", per: "credits per call", desc: "Order from any table. The charge is only final when the call is held.", featured: true },
          { label: "US package", price: "$225", per: "per call", desc: "The fixed-price package for US campaigns, no subscription needed." },
          { label: "UK package", price: "£175", per: "per call", desc: "The fixed-price package for UK campaigns, priced in pounds." },
          { label: "No-show cover", price: "£0", per: "included", desc: "A booked call that does not happen is rebooked free, or refunded in full. Your choice." },
        ]}
        note="A 7-day dispute window runs from the time a call is held. If the person who showed up was not the person booked, raise it inside the window."
      />

      <TestimonialBand items={[
        { photo: "/art/portraits/men-32.jpg", quote: "I selected forty rows, filled in one form, and the accepted calls started landing on my calendar. The proof is on the order, so my manager stopped asking how I knew.", name: "Daniel Osei", role: "Head of Sales, B2B Software" },
        { photo: "/art/portraits/women-44.jpg", quote: "One of our booked calls no-showed. The replacement was booked without a single email from me, and the charge only settled when the call actually happened.", name: "Emma Clarke", role: "Director, Engineering Recruitment" },
        { photo: "/art/portraits/women-68.jpg", quote: "The exclusion list is the detail that sold me. Our current clients are never approached, because I named them once and the form remembers.", name: "Laura Bennett", role: "Founder, Construction Staffing" },
      ]} />

      <FaqSection
        title="Booked calls, answered"
        items={[
          ["What exactly am I paying for?", "An invitation sent to a person you selected and accepted by that person, with the acceptance recorded as proof. The price is 2,250 credits, or $225 in the US and £175 in the UK as a fixed-price package."],
          ["What happens if the person does not show up?", "You choose: a free replacement booking or a full credit refund. Booked is not held, and your charge is only final when the call actually takes place."],
          ["What do I have to provide?", "One form per order: the rows you selected, the titles and seniority that count as the right person, your typical deal value, the proof points an invitation can honestly use, your calendar link, and an exclusion list of people or companies never to approach."],
          ["Can I dispute a call?", "Yes. A 7-day dispute window runs from the time the call is held. If the person who attended was not the person booked, raise it inside the window."],
          ["Do subscription credits cover calls?", "No. Subscription credits pay for data actions: searches, emails, checks and enrichment. Upgrade orders are paid from top-up credits or fixed-price packages, so a monthly plan can never be drained by one call."],
        ]}
      />
    </UseCaseShell>
  );
}
