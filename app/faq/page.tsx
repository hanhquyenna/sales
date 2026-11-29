"use client";
import { useState } from "react";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";

const FAQS: Array<[string, string]> = [
  ["What are credits? How do they work?", "Credits are the single balance for everything on Quarry: searches (0.1 credits/row), found work emails (1), verification (0.1), filling in missing details (2.5–5), booked discovery calls (2,250) and held meetings (3,990). 1 credit = $0.10. Every movement is written in your list of credit movements, with its reason."],
  ["Will I be charged when nothing is found?", "No. A check, or one source we ask, that returns no result is not charged. Repeats from a saved result cost the lower price (0.5 credits) and are tagged CACHE."],
  ["What is the difference between Booked and Held?", "Booked means the invite was sent and accepted - we hold booking evidence (time, attendee, meeting link). Held means the meeting time passed and attendance was confirmed. Your credit charge is only final at Held, and the 7-day dispute window runs from the Held timestamp."],
  ["What happens if a meeting no-shows?", "The order is marked as a no-show and you choose: a free replacement booking, or a full refund of the credits to your balance. The choice is recorded on the order."],
  ["What does a good match mean?", "When you order a call or meeting you set the rules: the job titles you want, job level, company size, industry, area, a list of people to exclude and your calendar link. We check the booking evidence against those rules and the row itself - if it does not match, it cannot be marked booked or held."],
  ["Can the same person be sold to me twice?", "No. A contact cannot have two open orders of the same type in your workspace, and a contact already delivered to you as a held meeting cannot be sold to you as another held meeting. People on your list to exclude are blocked when you place the order."],
  ["What does Quarry cost?", "You pay per result. Searches cost 0.1 credits per row, finding a work email costs 1 credit, a booked discovery call costs 2,250 credits ($225) and a held meeting costs 3,990 credits ($399). Packages: a 25-pack of leads is £99-£149 in the UK or $129-$189 in the US, a booked call is £175 in the UK, and a held meeting is £325 in the UK. 1 credit = $0.10."],
  ["Where does the data come from?", "From public registers and data sources across the market, checked live at the moment you run a column - nothing comes from a stored list, and you are only charged for results that land in your table. Sample results are always marked as sample data."],
  ["Can my AI agent use Quarry?", "Yes - every workspace has an API key and an agent prompt on the API and CLI page. Runs by your agent create runs that we track, with a history of each status - the same as runs in the app."],
];

export default function FaqPage() {
  const [open, setOpen] = useState(0);
  return (
    <div className="min-h-screen bg-white">
      <Nav />
      <section className="mx-auto max-w-3xl px-4 pt-14">
        <div className="text-center text-[11px] font-bold uppercase tracking-wider text-ink-soft">FAQ</div>
        <h1 className="mt-2 text-center text-5xl font-semibold tracking-tight">Frequently asked questions</h1>
        <div className="mt-10 space-y-2">
          {FAQS.map(([q, a], i) => (
            <div key={q} className="rounded-3xl bg-white ring-1 ring-line">
              <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="flex w-full items-center justify-between px-5 py-4 text-left font-semibold">
                {q}<span>{open === i ? "−" : "+"}</span>
              </button>
              <div className={`grid transition-[grid-template-rows] duration-[350ms] [transition-timing-function:cubic-bezier(0.22,0.9,0.28,1)] ${open === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`} aria-hidden={open !== i}>
                <div className="min-h-0 overflow-hidden">
                  <p className="px-5 pb-5 text-sm text-ink-soft">{a}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      <div className="pt-16"><Footer /></div>
    </div>
  );
}
