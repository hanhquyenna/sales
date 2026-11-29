"use client";
import Link from "next/link";
import { useState } from "react";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import { ACTIONS, COLUMN_ACTIONS, CREDIT_USD, SIGNUP_GRANT, UPGRADES, fmtCredits } from "@/lib/pricing";

const FAQS: Array<[string, string]> = [
  ["How do I get started?", "Start on the free workspace: it comes with 150 credits so you can run every action and see exactly what each one costs. When you need more, top up a credit pack or buy a results package - every price is on this page."],
  ["What are credits? How do they work?", "Credits are the single balance for everything on Quarry. Searches cost 0.1 credits per row returned, finding a work email costs 1, verifying one costs 0.1, filling in missing details costs 2.5–5, and upgrades (a booked discovery call, a held meeting) cost 2,250 and 3,990. 1 credit = $0.10."],
  ["Do unused credits expire?", "Top-up credits do not expire. The free sign-up grant is valid for 30 days; any unused part is then removed, and that removal is written in the same list. Every movement - credits added, top-ups, credits taken, refunds - is written in your list of credit movements, with its reason, so your balance always explains itself."],
  ["Why is there one balance instead of separate ones?", "Because the data is the cheap part and the result is the valuable part. One balance lets a table grow from 0.1-credit searches to a 3,990-credit held meeting without a second checkout."],
  ["Will I be charged when nothing is found?", "No. Like the tools this platform is modelled on, a check or a fill-in that returns no result is not charged. Repeats from a saved result are charged the lower price (0.5 credits) and tagged CACHE."],
  ["How do upgrades work?", "You select people in a table, set who counts as a good match (job titles, job level, area, people to exclude, and your calendar link) and pay in credits. A supplier then works on the order by hand. The status only changes when the supplier confirms it: received → supplier working → booked (invite sent and accepted, with proof) → held (the meeting actually happened). Booked is not held: your charge is only final at Held. If a booked meeting no-shows, you choose a free replacement booking or a full credit refund. A 7-day dispute window runs from the Held timestamp."],
  ["Can I use my own API keys?", "Supplier keys are connected per workspace as they are set up (Icypeas and MillionVerifier first). When a live key is present, runs use the real supplier API; without one, runs use sample data and are marked as sample data in the table."],
];

const PACKS: Array<[number, string]> = [
  [1000, "$100"],
  [5000, "$500"],
  [10000, "$1,000"],
];

export default function Pricing() {
  const [openFaq, setOpenFaq] = useState(0);
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      <section className="mx-auto max-w-6xl px-4 pt-14 text-center">
        <h1 className="text-5xl font-extrabold tracking-tight">Flexible pricing that fits you</h1>
        <p className="mx-auto mt-4 max-w-2xl text-ink-soft">
          One balance pays for everything - searches, email addresses, booked calls and held meetings.
          Every price on this page is a real price.
        </p>
      </section>

      {/* Plan cards */}
      <section className="mx-auto grid max-w-6xl gap-4 px-4 pt-10 md:grid-cols-3">
        <div className="overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
          <div className="bg-[#dcebf5] p-5">
            <div className="font-bold">Free</div>
            <div className="mt-1 text-3xl font-extrabold">$0</div>
            <p className="mt-1 text-sm text-ink-soft">Start building in Quarry for free. No strings attached.</p>
          </div>
          <div className="space-y-3 p-5 text-sm">
            <div>{fmtCredits(SIGNUP_GRANT)} credits on sign-up</div>
            <div>Unlimited seats and tables</div>
            <div>We check many sources for you, one by one</div>
            <div>Sample results, marked as sample data</div>
            <Link href="/signup" className="block rounded-full bg-ink py-2.5 text-center font-semibold text-white">Start free trial</Link>
          </div>
        </div>
        <div className="relative overflow-hidden rounded-[24px] bg-white ring-2 ring-accent">
          <div className="bg-[#d9efe2] p-5">
            <div className="flex items-center gap-2 font-bold">Packages <span className="pill pill-green">Pay per result</span></div>
            <div className="mt-1 text-3xl font-extrabold">From £99</div>
            <p className="mt-1 text-sm text-ink-soft">Fixed prices for finished results - a list of leads, a booked call, a held meeting.</p>
          </div>
          <div className="space-y-3 p-5 text-sm">
            <div><span className="font-semibold">Leads, 25-pack:</span> £99–£149 (UK) · $129–$189 (US)</div>
            <div><span className="font-semibold">Booked discovery call:</span> £175 (UK) · $225 (US)</div>
            <div><span className="font-semibold">Held qualified meeting:</span> £325 (UK) · $399 (US)</div>
            <div>Paid in credits from the same balance - 1 credit = $0.10</div>
            <div>A meeting charge is only final when the meeting is held</div>
            <Link href="/signup" className="block rounded-full bg-ink py-2.5 text-center font-semibold text-white">Start free trial</Link>
          </div>
        </div>
        <div className="overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
          <div className="bg-[#e9e2f2] p-5">
            <div className="font-bold">Enterprise</div>
            <div className="mt-1 text-3xl font-extrabold">Custom</div>
            <p className="mt-1 text-sm text-ink-soft">For big teams that use Quarry a lot.</p>
          </div>
          <div className="space-y-3 p-5 text-sm">
            <div>Custom actions / custom credits</div>
            <div>Set credit limits per team</div>
            <div>Choose who can see and do what</div>
            <div>Dedicated support</div>
            <Link href="/contact" className="block rounded-full bg-white py-2.5 text-center font-semibold ring-1 ring-line">Get a demo</Link>
          </div>
        </div>
      </section>

      {/* Per-action credit prices */}
      <section className="mx-auto max-w-6xl px-4 pt-14">
        <h2 className="text-2xl font-bold">Usage-based pricing</h2>
        <p className="mt-2 max-w-2xl text-sm text-ink-soft">
          Credits pay for data and results from the sources behind Quarry. No charge when a check finds nothing.
          Repeats from a saved result are cheaper and tagged CACHE.
        </p>
        <div className="mt-6 overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
                <th className="px-5 py-3">Action</th><th className="px-5 py-3">Credits</th><th className="px-5 py-3">Price</th><th className="px-5 py-3">Notes</th>
              </tr>
            </thead>
            <tbody>
              {[...COLUMN_ACTIONS, "find_company" as const, "find_people" as const].map((k) => {
                const a = ACTIONS[k];
                return (
                  <tr key={k} className="border-b border-line/60">
                    <td className="px-5 py-3 font-medium">{a.label} {!a.sellable && <span className="tag-locked ml-2">{a.lockedNote}</span>}</td>
                    <td className="px-5 py-3">{fmtCredits(a.credits)}{a.cachedCredits ? ` · cache ${a.cachedCredits}` : ""}</td>
                    <td className="px-5 py-3">${(a.credits * CREDIT_USD).toFixed(2)}</td>
                    <td className="px-5 py-3 text-ink-soft">{a.description}</td>
                  </tr>
                );
              })}
              <tr className="border-b border-line/60">
                <td className="px-5 py-3 font-medium">{UPGRADES.call.label} (upgrade)</td>
                <td className="px-5 py-3">{fmtCredits(UPGRADES.call.credits)}</td>
                <td className="px-5 py-3">$225</td>
                <td className="px-5 py-3 text-ink-soft">{UPGRADES.call.note}</td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium">{UPGRADES.meeting.label} (upgrade)</td>
                <td className="px-5 py-3">{fmtCredits(UPGRADES.meeting.credits)}</td>
                <td className="px-5 py-3">$399</td>
                <td className="px-5 py-3 text-ink-soft">{UPGRADES.meeting.note}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {PACKS.map(([credits, price]) => (
            <div key={credits} className="rounded-[24px] bg-white p-5 ring-1 ring-line">
              <div className="text-lg font-bold">{fmtCredits(credits)} credits</div>
              <div className="text-sm text-ink-soft">Top-up pack - {price} at 1 credit = $0.10 · top-up credits do not expire</div>
              <Link href="/app/usage" className="mt-3 block rounded-full bg-ink py-2 text-center text-sm font-semibold text-white">Top up in the app</Link>
            </div>
          ))}
        </div>
      </section>

      {/* Security badges row (shape from Clay's pricing page) */}
      <section className="mx-auto max-w-6xl px-4 pt-14 text-center">
        <h2 className="text-2xl font-bold">Built in a simple way you can check</h2>
        <div className="mt-5 flex flex-wrap justify-center gap-3 text-sm">
          {["A record of every credit movement", "No charge on no-result", "Sample data clearly marked", "Source keys kept secret", "Passwords hashed"].map((b) => (
            <span key={b} className="rounded-full bg-white px-4 py-2 ring-1 ring-line">{b}</span>
          ))}
        </div>
      </section>

      {/* FAQ accordion */}
      <section className="mx-auto max-w-3xl px-4 py-14">
        <h2 className="text-center text-2xl font-bold">Frequently asked questions</h2>
        <div className="mt-6 space-y-2">
          {FAQS.map(([q, a], i) => (
            <div key={q} className="rounded-3xl bg-white ring-1 ring-line">
              <button onClick={() => setOpenFaq(openFaq === i ? -1 : i)} className="flex w-full items-center justify-between px-5 py-4 text-left font-semibold">
                {q}<span>{openFaq === i ? "−" : "+"}</span>
              </button>
              {openFaq === i && <p className="px-5 pb-5 text-sm text-ink-soft">{a}</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 text-center">
        <h2 className="text-4xl font-extrabold">Turn your lead lists into meetings today</h2>
        <p className="mt-3 text-ink-soft">Start for free today. No credit card required.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/signup" className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white">Start free trial</Link>
          <Link href="/contact" className="rounded-full bg-white px-6 py-3 text-sm font-semibold ring-1 ring-line">Get a demo</Link>
        </div>
      </section>
      <Footer />
    </div>
  );
}
