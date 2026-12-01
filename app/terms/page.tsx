import Link from "next/link";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";

const SECTIONS: Array<{ h: string; body: React.ReactNode }> = [
  {
    h: "The service",
    body: (
      <>
        <p>
          BeeBlast is a self-serve platform for building tables of people and companies, finding and verifying contact
          details, enriching records, and ordering booked discovery calls and held qualified meetings. These terms
          govern your use of BeeBlast. By creating an account you agree to them. Prices mentioned here are the prices
          published on the <Link href="/pricing" className="font-semibold text-accent underline">pricing page</Link>,
          which is part of these terms.
        </p>
      </>
    ),
  },
  {
    h: "Accounts and workspaces",
    body: (
      <>
        <p>
          You are responsible for your account, for keeping your password to yourself, and for what happens in your
          workspace, including the actions of team members you invite. Tell us through the Contact page if you think
          your account has been used by someone else. One person or company may hold the account; the workspace
          owner controls billing and membership.
        </p>
      </>
    ),
  },
  {
    h: "Credits",
    body: (
      <>
        <p>
          Everything in BeeBlast is paid from one credit balance. One credit equals $0.10. Data actions are charged
          per result at the price listed on the pricing page: for example, searching for companies or people and
          saving the results to a table is free, finding a work email costs 1 credit per result, verifying an email
          costs 0.1 credits per result, and enriching a person or a company costs 5 or 2.5 credits per result. A
          lookup or enrichment that
          returns no result is not charged. A repeat lookup served from cache is charged at the lower cached price
          and marked as cached. Every grant, charge and refund on your balance is recorded, and you can
          read it line by line in Settings, under Usage.
        </p>
      </>
    ),
  },
  {
    h: "Subscriptions",
    body: (
      <>
        <p>
          Paid plans are billed monthly, or annually at a 10% saving. Launch costs $149 per month and includes
          2,000 credits per month. Growth costs $399 per month and includes 5,500 credits per month. The Free plan
          includes a one-time sign-up grant of 150 credits.
        </p>
        <p>
          Subscription credits pay for data actions only: searches, finds, verifications and enrichments. They never
          pay for call or meeting upgrade orders. Unused subscription credits roll over, up to one month of your
          plan allowance. You can change or cancel your plan in Settings, under Plan and billing; a cancellation
          takes effect at the end of the current billing period.
        </p>
      </>
    ),
  },
  {
    h: "Top-ups and the sign-up grant",
    body: (
      <>
        <p>
          You can top up your balance at any time. Top-up packs are 1,000 credits for $100, 5,000 credits for $500
          and 10,000 credits for $1,000. Top-up credits do not expire and can pay for anything in BeeBlast, including
          upgrade orders. The sign-up grant of 150 credits is valid for 30 days from sign-up; any unused part is
          then removed by an entry in your credit movements that says so. Credits are a balance for use inside BeeBlast only. They have
          no cash value, cannot be transferred between accounts, and are not refundable for cash, except where an
          order is refunded under the upgrade guarantee below or the law requires a refund.
        </p>
      </>
    ),
  },
  {
    h: "Upgrade orders: booked calls and held meetings",
    body: (
      <>
        <p>
          An upgrade order turns selected rows of a table into a result, against the rules you set before you pay:
          the job titles, seniority and area that count as a match, anyone to exclude, your proof
          points and your calendar link. Two upgrade products exist.
        </p>
        <p>
          A <b>booked discovery call</b> costs 2,250 credits ($225). Booked means the invitation was sent and
          accepted, and booking evidence, the time, the attendee and the meeting link, is recorded on the order.
          Your charge is final when the call is booked.
        </p>
        <p>
          A <b>held qualified meeting</b> costs 3,990 credits ($399). Held means the meeting time passed, attendance
          was confirmed, and the meeting matches the rules you set. Booked is not held: your charge becomes
          final only at Held.
        </p>
        <p>
          Order statuses change only on confirmation, never automatically. You can cancel an order
          within 20 minutes of placing it - after that the booking team has started work and the
          order locks. If a booked meeting does not happen, you choose between a replacement booking
          at no extra charge and a full refund of the order in credits. An order that fails is refunded
          automatically. A dispute window of 7 days runs from the moment a meeting is marked Held; during
          that window you can dispute the delivery from the order page, and after it closes the charge
          is final. Enterprise plans may agree custom dispute windows.
        </p>
      </>
    ),
  },
  {
    h: "Your data and acceptable use",
    body: (
      <>
        <p>
          Data you import into BeeBlast stays yours. You are responsible for having a lawful basis to hold and use the
          contact data you import and obtain through BeeBlast, and for complying with the outreach, marketing and
          privacy laws that apply to you and to the people you contact. Do not use BeeBlast to break the law, to send
          unlawful bulk communications, to harass anyone, or to resell raw data dumps in breach of the terms under
          which the data was supplied. We may suspend an account that does any of these things.
        </p>
      </>
    ),
  },
  {
    h: "Sample data",
    body: (
      <>
        <p>
          Tables marked as sample data contain fictional records created for evaluation, and results marked as
          simulated are simulated. Sample data is free to explore, carries no guarantee of accuracy, and must not be
          used for real outreach.
        </p>
      </>
    ),
  },
  {
    h: "Availability and changes",
    body: (
      <>
        <p>
          We work to keep BeeBlast available and its results accurate, but data about people and companies changes
          constantly and no source is complete. BeeBlast is provided as is, without a promise that every lookup will
          find a result or that the service will never be interrupted. We may change features and prices; price
          changes are published on the pricing page before they apply to new runs and new orders.
        </p>
      </>
    ),
  },
  {
    h: "Liability",
    body: (
      <>
        <p>
          If something goes wrong, the upgrade guarantee and the refund rules above are the remedy for orders, and
          mischarged credits are corrected in your credit movements. To the extent the law allows, our total liability for any
          claim connected to BeeBlast is limited to the amount you paid BeeBlast in the three months before the claim.
          Nothing in these terms limits liability that cannot be limited by law.
        </p>
      </>
    ),
  },
  {
    h: "Ending your account",
    body: (
      <>
        <p>
          You can stop using BeeBlast and cancel your plan at any time in Settings. If you ask us to delete your
          account through the Contact page, your workspace data is deleted as described in the{" "}
          <Link href="/privacy" className="font-semibold text-accent underline">privacy policy</Link>. Unused
          top-up credits are not refunded on closure, except where the law requires it.
        </p>
      </>
    ),
  },
  {
    h: "Changes to these terms and contact",
    body: (
      <>
        <p>
          When these terms change, the new version is published on this page with a new date at the top, and
          material changes are announced on this page before they take effect for existing customers. Questions
          about these terms go through the{" "}
          <Link href="/contact" className="font-semibold text-accent underline">Contact page</Link>.
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white">
      <Nav />
      <section className="mx-auto max-w-3xl px-4 pt-14">
        <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Legal</div>
        <h1 className="mt-2 text-4xl font-semibold leading-[1.0] tracking-tight">Terms of service</h1>
        <p className="mt-3 text-[15px] text-ink-soft">Last updated: 29 November 2026</p>
        <div className="mt-6 rounded-[24px] bg-white px-7 py-2 ring-1 ring-line">
          {SECTIONS.map((s) => (
            <div key={s.h} className="border-b border-line py-6 last:border-b-0">
              <h2 className="text-lg font-bold">{s.h}</h2>
              <div className="mt-2 space-y-3 text-[15px] leading-relaxed text-ink-soft">{s.body}</div>
            </div>
          ))}
        </div>
      </section>
      <div className="pt-16"><Footer /></div>
    </div>
  );
}
