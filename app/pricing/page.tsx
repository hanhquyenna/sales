"use client";
import Link from "next/link";
import { useState } from "react";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import { ACTIONS, COLUMN_ACTIONS, UPGRADES, SUBSCRIPTION, fmtCredits } from "@/lib/pricing";

const FAQS: Array<[string, string]> = [
  ["How do I pick a plan?", "Start on the free demo workspace: it comes with 50,000 free demo credits so you can run every action and see exactly what each one costs. The paid subscription price is not set yet — it has not been decided, and this page will not invent one."],
  ["What are credits? How do they work?", "Credits are the single balance for everything on Quarry. Searches cost 1 credit per row returned, finding a work email costs 10, verifying one costs 1, filling in missing details costs 25–50, and upgrades (a booked discovery call, a held meeting) cost 22,500 and 39,900. 1 credit = $0.01."],
  ["Do unused credits roll over?", "Subscription credits roll over up to one month's worth — this activates when the subscription price is set (it is not set yet today, so no rollover is applied yet). Top-up credits do not expire in v1. Every movement — credits added, top-ups, credits taken, refunds — is written in your list of credit movements, with its reason."],
  ["Why is there one balance instead of separate ones?", "Because the data is the cheap part and the result is the valuable part. One balance lets a table grow from 1-credit searches to a 39,900-credit held meeting without a second checkout."],
  ["Will I be charged when nothing is found?", "No. Like the tools this platform is modelled on, a check or a fill-in that returns no result is not charged. Repeats from a saved result are charged the lower price (5 credits) and tagged CACHE."],
  ["How do upgrades work?", "You select people in a table, set who counts as a good match (job titles, job level, area, people to exclude, and your calendar link) and pay in credits. A supplier then works on the order by hand. The status only changes when the supplier confirms it: received → supplier working → booked (invite sent and accepted, with proof) → held (the meeting actually happened). Booked is not held: your charge is only final at Held. If a booked meeting no-shows, you choose a free replacement booking or a full credit refund. A 7-day dispute window runs from the Held timestamp."],
  ["Can I use my own API keys?", "Supplier keys are connected per workspace as they are set up (Icypeas and MillionVerifier first). When a live key is present, runs use the real supplier API; without one, runs are simulated and clearly marked as demo."],
];

const PACKS: Array<[number, string]> = [
  [10000, "$100"],
  [50000, "$500"],
  [100000, "$1,000"],
];

export default function Pricing() {
  const [annual, setAnnual] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      <section className="mx-auto max-w-6xl px-4 pt-14 text-center">
        <h1 className="text-5xl font-extrabold tracking-tight">Flexible pricing that fits you</h1>
        <p className="mx-auto mt-4 max-w-2xl text-ink-soft">
          One subscription, one balance. The subscription price is {SUBSCRIPTION.placeholder} — not set yet.
          Everything priced per action below is final and comes from the credit price book.
        </p>
        {/* Billing toggle — same shape as Clay's pricing page */}
        <div className="mt-8 inline-flex rounded-full bg-white p-1 ring-1 ring-line">
          <button onClick={() => setAnnual(false)} className={`rounded-full px-5 py-2 text-sm font-semibold ${!annual ? "bg-ink text-white" : ""}`}>
            Monthly
          </button>
          <button onClick={() => setAnnual(true)} className={`rounded-full px-5 py-2 text-sm font-semibold ${annual ? "bg-ink text-white" : ""}`}>
            Annual · Save 10%
          </button>
        </div>
      </section>

      {/* Plan cards */}
      <section className="mx-auto grid max-w-6xl gap-4 px-4 pt-10 md:grid-cols-3">
        <div className="overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
          <div className="bg-[#dcebf5] p-5">
            <div className="font-bold">Free — Demo workspace</div>
            <div className="mt-1 text-3xl font-extrabold">$0</div>
            <p className="mt-1 text-sm text-ink-soft">Start building in Quarry for free. No strings attached.</p>
          </div>
          <div className="space-y-3 p-5 text-sm">
            <div>{fmtCredits(50000)} demo credits on sign-up</div>
            <div>Unlimited seats and tables</div>
            <div>We check many sources for you, one by one</div>
            <div>Simulated supplier results, clearly marked demo</div>
            <Link href="/signup" className="block rounded-full bg-ink py-2.5 text-center font-semibold text-white">Start free trial</Link>
          </div>
        </div>
        <div className="relative overflow-hidden rounded-[24px] bg-white ring-2 ring-accent">
          <div className="bg-[#d9efe2] p-5">
            <div className="flex items-center gap-2 font-bold">Subscription <span className="pill pill-green">Main plan</span></div>
            <div className="mt-1 text-3xl font-extrabold">{SUBSCRIPTION.placeholder}</div>
            <p className="mt-1 text-sm text-ink-soft">
              Price not set yet{annual ? " (annual billing will save 10% once set)" : ""}. The plan is made of two parts, like the tools you know:
            </p>
          </div>
          <div className="space-y-3 p-5 text-sm">
            <label className="block">
              <span className="text-ink-soft">Actions tier</span>
              <select disabled className="mt-1 w-full rounded-xl border border-line bg-cream px-3 py-2 text-ink-soft">
                <option>{SUBSCRIPTION.placeholder}</option>
              </select>
            </label>
            <label className="block">
              <span className="text-ink-soft">Data credits tier</span>
              <select disabled className="mt-1 w-full rounded-xl border border-line bg-cream px-3 py-2 text-ink-soft">
                <option>{SUBSCRIPTION.placeholder}</option>
              </select>
            </label>
            <div>Monthly credits, recorded in your credit list</div>
            <div>Live checks with real sources (Icypeas · MillionVerifier)</div>
            <div>Upgrades: booked calls & held meetings in credits</div>
            <Link href="/signup" className="block rounded-full bg-ink py-2.5 text-center font-semibold text-white">Start free trial</Link>
            <div className="text-center text-xs text-ink-soft">or buy now — once pricing is set</div>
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
                    <td className="px-5 py-3">${(a.credits * 0.01).toFixed(2)}</td>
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
              <div className="text-sm text-ink-soft">Top-up pack — {price} at 1 credit = $0.01 · top-up credits do not expire in v1</div>
              <Link href="/app/usage" className="mt-3 block rounded-full bg-ink py-2 text-center text-sm font-semibold text-white">Top up in the app</Link>
              <div className="mt-2 text-center text-xs text-ink-soft">Demo top-up in v1 — no real payment until real payments are ready.</div>
            </div>
          ))}
        </div>
      </section>

      {/* Security badges row (shape from Clay's pricing page) */}
      <section className="mx-auto max-w-6xl px-4 pt-14 text-center">
        <h2 className="text-2xl font-bold">Built in a simple way you can check</h2>
        <div className="mt-5 flex flex-wrap justify-center gap-3 text-sm">
          {["A record of every credit movement", "No charge on no-result", "Demo data labelled demo", "Source keys kept secret", "Passwords hashed"].map((b) => (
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
