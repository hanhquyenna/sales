"use client";
import { useId, useState } from "react";

/* Home "Three ways to pay": one open at a time, first open by default.
   Facts come from the BeeBlast knowledge base (Pilot package = Flex,
   Pay per held meeting, Subscription notes).
   Styling uses only the shared UI tokens in app/site-v2.css (bb-*, v2-btn). */

type Pkg = { name: string; pitch: string; price: string; unit: string; icon: string; iw: number; anchor: string; get: string[]; bring: string[]; best: string[] };

const PKGS: Pkg[] = [
  {
    name: "Flex", pitch: "You choose the hours.", price: "€45", unit: "per calling hour",
    icon: "icon-pack-1000", iw: 1273, anchor: "flex-details",
    get: ["Calls to the companies you want to meet", "Meetings booked into your calendar", "A check that each meeting fits your rules"],
    bring: ["Your lead list", "Who you want to meet", "Your calendar"],
    best: ["Trying calling before a monthly plan", "Choosing your own number of hours"],
  },
  {
    name: "Pay per held meeting", pitch: "No meeting, no charge.", price: "€288", unit: "per held meeting",
    icon: "icon-pack-10000", iw: 1615, anchor: "held-meeting-details",
    get: ["Meetings with companies that fit your profile", "Booked into your calendar", "You pay only when the prospect joins and the meeting fits your rules"],
    bring: ["Who you want to meet", "Your calendar", "A lead list we agree together"],
    best: ["Paying only for meetings that happen", "Starting right away"],
  },
  {
    name: "Subscription", pitch: "A set number of calls every week.", price: "From €699", unit: "a month",
    icon: "icon-plan-growth", iw: 1809, anchor: "subscription-details",
    get: ["Starter €699, Growth €1,299 or Scale €2,399 a month", "Up to 150, 300 or 600 calls a week", "Enterprise from 1,200 calls a week, priced on request"],
    bring: ["Your lead list", "Who you want to meet", "Your calendar"],
    best: ["Steady calling every week", "A fixed monthly fee"],
  },
];

const COLS: [keyof Pkg, string][] = [["get", "What you get"], ["bring", "What you bring"], ["best", "Best for"]];

export default function PayAccordion() {
  const [open, setOpen] = useState(0);
  const uid = useId();
  return (
    <div data-pay="" className="bb-card bb-clip">
      {PKGS.map((p, i) => {
        const on = open === i;
        const bid = uid + "-b" + i, pid = uid + "-p" + i;
        return (
          <div key={p.name} className="bb-acc-item">
            <h3 className="m-0">
              <button id={bid} type="button" aria-expanded={on} aria-controls={pid} onClick={() => setOpen(on ? -1 : i)} className="bb-acc-row">
                <span className="bb-icon-tile">
                  <img src={"/art/" + p.icon + ".webp"} alt="" width={p.iw} height={p.iw} loading="lazy" decoding="async" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="bb-title block">{p.name}</span>
                  <span className="bb-body mt-1 block">{p.pitch}</span>
                  <span className="mt-3 flex flex-wrap items-baseline gap-x-2 md:hidden">
                    <span className="bb-price">{p.price}</span>
                    <span className="bb-small bb-nowrap">{p.unit}</span>
                  </span>
                </span>
                <span className="hidden text-right md:block">
                  <span className="bb-price block">{p.price}</span>
                  <span className="bb-small mt-1 block">{p.unit}</span>
                </span>
                <span aria-hidden="true" className="bb-chevron" data-open={on ? "true" : "false"}>
                  <svg className="bb-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                </span>
              </button>
            </h3>
            <div id={pid} role="region" aria-labelledby={bid} className="bb-acc-panel" style={{ gridTemplateRows: on ? "1fr" : "0fr" }}>
              <div className="overflow-hidden" inert={!on ? true : undefined}>
                <div className="bb-acc-body">
                  <div className="bb-divider grid gap-8 pt-8 md:grid-cols-3">
                    {COLS.map(([k, label]) => (
                      <div key={label}>
                        <p className="bb-label">{label}</p>
                        <ul className="mt-4 space-y-3">
                          {(p[k] as string[]).map((t) => (
                            <li key={t} className="bb-body flex gap-3">
                              <span aria-hidden="true" className="bb-dot" />
                              <span>{t}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <a href={"/pricing#" + p.anchor} tabIndex={on ? 0 : -1} className="v2-btn ink mt-8">
                    See {p.name} details <span className="ar" aria-hidden="true">→</span>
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
