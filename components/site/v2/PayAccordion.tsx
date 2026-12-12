"use client";
import { useId, useState } from "react";

/* Home "Three ways to pay": one open at a time, first open by default.
   Every fact comes from the BeeBlast knowledge base (Pilot package = Flex,
   Pay per held meeting, Subscription notes). */

type Pkg = { name: string; pitch: string; price: string; unit: string; icon: string; iw: number; anchor: string; get: string[]; bring: string[]; best: string[] };

const PKGS: Pkg[] = [
  {
    name: "Flex", pitch: "You choose the hours.", price: "€45", unit: "per calling hour",
    icon: "icon-pack-1000", iw: 1273, anchor: "flex-details",
    get: ["Calls to the companies you want to meet", "Meetings booked into your calendar", "A check that each meeting fits your rules"],
    bring: ["Your lead list", "Who to meet and what a good meeting is", "Your calendar"],
    best: ["Trying outbound calling before a monthly plan", "Setting your own number of hours"],
  },
  {
    name: "Pay per held meeting", pitch: "Not held, not charged.", price: "€288", unit: "per held meeting",
    icon: "icon-pack-10000", iw: 1615, anchor: "held-meeting-details",
    get: ["Meetings held with companies that fit your profile", "Booked into your calendar", "Held means the prospect joins and the meeting fits your rules"],
    bring: ["Who to meet and what a good meeting is", "Your calendar", "The lead list: we agree it with you"],
    best: ["Paying only for meetings that take place", "Starting straight away as a new customer"],
  },
  {
    name: "Subscription", pitch: "A set number of calls every week.", price: "From €699", unit: "a month",
    icon: "icon-plan-growth", iw: 1809, anchor: "subscription-details",
    get: ["Starter €699, Growth €1,299, Scale €2,399 a month", "Up to 150, 300 or 600 calls a week", "Enterprise from 1,200 calls a week, quote on request"],
    bring: ["Your lead list", "Who to meet and what a good meeting is", "Your calendar"],
    best: ["Steady calling every week", "A fixed monthly fee"],
  },
];

const COLS: [keyof Pkg, string][] = [["get", "What you get"], ["bring", "What you bring"], ["best", "Best for"]];

export default function PayAccordion() {
  const [open, setOpen] = useState(0);
  const uid = useId();
  return (
    <div data-pay="" className="overflow-hidden rounded-[24px] border border-black/10 bg-white">
      {PKGS.map((p, i) => {
        const on = open === i;
        const bid = `${uid}-b${i}`, pid = `${uid}-p${i}`;
        return (
          <div key={p.name} className={(i ? "border-t border-black/[0.08] " : "") + "transition-colors duration-[180ms] " + (on ? "bg-[#F4F8F5]" : "bg-white")}>
            <h3 className="m-0">
              <button
                id={bid} type="button" aria-expanded={on} aria-controls={pid}
                onClick={() => setOpen(on ? -1 : i)}
                className="group relative flex w-full items-center gap-4 px-5 py-5 text-left transition-[transform,box-shadow,background-color] duration-[180ms] ease-out hover:-translate-y-[2px] hover:bg-black/[0.015] hover:shadow-[0_10px_24px_-18px_rgba(0,0,0,0.35)] active:translate-y-0 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#0a7a44] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:gap-5 md:px-8 md:py-6"
              >
                <span className="flex h-14 w-14 flex-none items-center justify-center rounded-[16px] bg-[#F3F0E8] md:h-16 md:w-16">
                  <img src={`/art/${p.icon}.webp`} alt="" width={p.iw} height={p.iw} loading="lazy" decoding="async" className="h-11 w-11 object-contain md:h-12 md:w-12" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[20px] font-semibold leading-[26px] tracking-[-0.01em] text-ink md:text-[22px] md:leading-[28px]">{p.name}</span>
                  <span className="mt-0.5 block text-[15px] leading-[22px] text-ink md:text-[16px] md:leading-[24px]">{p.pitch}</span>
                  <span className="mt-2 flex flex-wrap items-baseline gap-x-1.5 md:hidden">
                    <span className="whitespace-nowrap text-[24px] font-semibold leading-[28px] tracking-[-0.02em] text-ink">{p.price}</span>
                    <span className="whitespace-nowrap text-[14px] leading-[20px] text-ink">{p.unit}</span>
                  </span>
                </span>
                <span className="hidden text-right md:block">
                  <span className="block whitespace-nowrap text-[36px] font-semibold leading-[40px] tracking-[-0.02em] text-ink">{p.price}</span>
                  <span className="block text-[15px] leading-[22px] text-ink">{p.unit}</span>
                </span>
                <span aria-hidden="true" className={"ml-1 flex h-9 w-9 flex-none items-center justify-center rounded-full border border-black/10 bg-white transition-transform duration-300 ease-out motion-reduce:transition-none " + (on ? "rotate-180" : "")}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#171717" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                </span>
              </button>
            </h3>
            <div id={pid} role="region" aria-labelledby={bid} className="grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none" style={{ gridTemplateRows: on ? "1fr" : "0fr" }}>
              <div className="overflow-hidden" inert={!on ? true : undefined}>
                <div className="px-5 pb-6 pt-1 md:pb-8 md:pl-[116px] md:pr-8">
                  <div className="grid gap-6 border-t border-black/[0.08] pt-6 md:grid-cols-3 md:gap-8">
                    {COLS.map(([k, label]) => (
                      <div key={label}>
                        <p className="text-[13px] font-semibold uppercase leading-[18px] tracking-[0.06em] text-ink">{label}</p>
                        <ul className="mt-3 space-y-2">
                          {(p[k] as string[]).map((t) => (
                            <li key={t} className="flex gap-2.5 text-[15px] leading-[22px] text-ink">
                              <span aria-hidden="true" className="mt-[8px] h-1.5 w-1.5 flex-none rounded-full bg-[#0a7a44]" />
                              <span>{t}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <a href={`/pricing#${p.anchor}`} tabIndex={on ? 0 : -1} className="mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[16px] font-semibold text-white transition-[transform,background-color] duration-[180ms] hover:-translate-y-[1px] hover:bg-black active:scale-[.98] motion-reduce:transition-none">
                    See {p.name} details <span aria-hidden="true">→</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
