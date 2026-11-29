"use client";
import { useState } from "react";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";

const FAQS: Array<[string, string]> = [
  ["What are credits? How do they work?", "Credits are the single balance for everything on Quarry: searches (1 credit/row), found work emails (10), verification (1), enrichment (25–50), booked discovery calls (22,500) and held meetings (39,900). 1 credit = $0.01. Every movement is written in your credit ledger with its reason."],
  ["Will I be charged when nothing is found?", "No. A lookup or waterfall step that returns no result is not charged. Repeats served from cache cost the cached price (5 credits) and are tagged CACHE."],
  ["What is the difference between Booked and Held?", "Booked means the invite was sent and accepted — we hold booking evidence (time, attendee, meeting link). Held means the meeting time passed and attendance was confirmed. Your credit charge is only final at Held, and the 7-day dispute window runs from the Held timestamp."],
  ["What happens if a meeting no-shows?", "The order moves to a no-show state and you choose: a free replacement booking, or a full refund of the credits to your wallet. The choice is recorded on the order."],
  ["What is an acceptance definition?", "When you order a call or meeting you set the definition: target titles, seniority, company size, industry, geography, an exclusion list and your calendar link. Supplier evidence is validated against that definition and the source row — a mismatch cannot be marked booked or held."],
  ["Can the same person be sold to me twice?", "No. A contact cannot have two open orders of the same type in your workspace, and a contact already delivered to you as a held meeting cannot be sold to you as another held meeting. Contacts on your exclusion list are blocked at order creation."],
  ["Is the subscription price set?", "Not yet — it is chưa chốt (not decided), and this site will not invent one. The free demo workspace includes a 50,000-credit demo grant so you can run everything and see the per-action prices, which are final."],
  ["Where does the data come from?", "From supplier APIs bought live per lookup — Icypeas and MillionVerifier are wired first; Findymail, Prospeo and People Data Labs are in the integrations list with their honest status. Demo-mode results are simulated and always marked DEMO."],
  ["Can my AI agent use Quarry?", "Yes — every workspace has an API key and an agent prompt on the API and CLI page. Agent runs create monitored Jobs with status history, the same as in-app runs."],
];

export default function FaqPage() {
  const [open, setOpen] = useState(0);
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      <section className="mx-auto max-w-3xl px-4 pt-14">
        <h1 className="text-center text-5xl font-extrabold tracking-tight">Frequently asked questions</h1>
        <div className="mt-10 space-y-2">
          {FAQS.map(([q, a], i) => (
            <div key={q} className="rounded-3xl bg-white ring-1 ring-line">
              <button onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between px-5 py-4 text-left font-semibold">
                {q}<span>{open === i ? "−" : "+"}</span>
              </button>
              {open === i && <p className="px-5 pb-5 text-sm text-ink-soft">{a}</p>}
            </div>
          ))}
        </div>
      </section>
      <div className="pt-16"><Footer /></div>
    </div>
  );
}
