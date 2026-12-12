"use client";
import { useEffect, useRef, useState } from "react";

/* /pricing "What you prepare and how it runs". One tab per package; the hash
   (#flex-details, #held-meeting-details, #subscription-details) opens the right tab.
   Every line comes from the BeeBlast knowledge base: Pilot package (Flex),
   Pay per held meeting and Subscription notes (Requirements, Onboarding, Cost and package).
   Items the knowledge base has not decided are left out. */

type Item = { t: string; d: string };
type Step = { icon: string; t: string; d: string };
type Pkg = { key: string; hash: string; tab: string; short: string; price: string; unit: string; pitch: string; prepare: Item[]; steps: Step[]; note?: string };

/* Standard onboarding-brief names, mapped one to one from the Requirements notes. */
const KIT: Record<string, Item> = {
  offer: { t: "Product and offer overview", d: "What you sell, in a few lines." },
  icp: { t: "Ideal customer profile (ICP)", d: "The companies you want to meet: type, size and region." },
  titles: { t: "Target job titles", d: "The people we ask for at each company." },
  criteria: { t: "Qualification criteria", d: "What counts as a qualified meeting, in writing." },
  list: { t: "Lead list", d: "The companies and contacts we call. You bring it." },
  calendar: { t: "Calendar access", d: "Where we book your meetings." },
  company: { t: "Company and contact details", d: "Your company and the person we work with." },
};
const kit = (...k: string[]) => k.map((x) => KIT[x]);

const PKGS: Pkg[] = [
  {
    key: "flex", hash: "flex-details", tab: "Flex", short: "Flex", price: "€45", unit: "per calling hour",
    pitch: "You choose the hours. We call, book and check every meeting.",
    prepare: kit("offer", "icp", "titles", "criteria", "list", "calendar", "company"),
    steps: [
      { icon: "icon-credits", t: "Agree hours", d: "You choose Flex and how many calling hours you want." },
      { icon: "icon-verified-email", t: "Short form", d: "Who you want to meet and what a good meeting is." },
      { icon: "icon-trust-shield", t: "You approve", d: "You approve your rules, the call content and your list before we call." },
      { icon: "icon-booked-meeting", t: "We call", d: "We choose a caller, call your list and book meetings into your calendar." },
    ],
  },
  {
    key: "held", hash: "held-meeting-details", tab: "Pay per held meeting", short: "Per meeting", price: "€288", unit: "per held meeting",
    pitch: "You pay when the prospect joins and the meeting fits your rules.",
    prepare: kit("offer", "icp", "titles", "criteria", "calendar", "company"),
    steps: [
      { icon: "icon-verified-email", t: "Sign up", d: "Sign and fill in a short form. You can start straight on this package." },
      { icon: "icon-trust-shield", t: "You approve", d: "You approve your rules, the messages and the list before outreach starts." },
      { icon: "icon-contact", t: "We brief callers", d: "Callers work under the BeeBlast name." },
      { icon: "icon-booked-meeting", t: "Meetings land", d: "Meetings are booked into your calendar and we report." },
    ],
    note: "Not charged: a meeting that was only booked, a no-show, or one outside your rules.",
  },
  {
    key: "sub", hash: "subscription-details", tab: "Subscription", short: "Subscription", price: "From €699", unit: "a month",
    pitch: "A set number of calls every week, up to 150, 300 or 600.",
    prepare: kit("offer", "icp", "titles", "criteria", "list", "calendar", "company"),
    steps: [
      { icon: "icon-plan-growth", t: "Pick a plan", d: "Starter, Growth, Scale or Enterprise. Then sign." },
      { icon: "icon-verified-email", t: "Short form", d: "Who you want to meet and what a good meeting is." },
      { icon: "icon-trust-shield", t: "You approve", d: "You approve your rules, the call content and your list before we call." },
      { icon: "icon-booked-meeting", t: "We call weekly", d: "We choose a caller, agree the calling hours for your plan and book meetings into your calendar." },
    ],
  },
];

const ease = "duration-[180ms] ease-[cubic-bezier(.4,0,.2,1)]";

function Brief({ p, cols }: { p: Pkg; cols: string }) {
  const items = p.prepare;
  const [done, setDone] = useState<boolean[]>(() => items.map(() => false));
  const [hint, setHint] = useState(0);
  const n = done.filter(Boolean).length;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[20px] font-semibold leading-[26px] tracking-[-0.01em] text-ink">Your onboarding brief</h3>
        <span className="text-[14px] font-medium text-ink" aria-live="polite">{n} of {items.length} ready</span>
      </div>
      <ul className={"mt-3 grid gap-2 " + cols}>
        {items.map((it, i) => (
          <li key={it.t}>
            <button
              type="button" aria-pressed={done[i]}
              onClick={() => { setDone((d) => d.map((v, j) => (j === i ? !v : v))); setHint(i); }}
              onMouseEnter={() => setHint(i)} onFocus={() => setHint(i)}
              className={"flex min-h-[44px] w-full items-center gap-2 rounded-[14px] border px-2.5 py-1.5 text-left text-[14px] font-semibold leading-[18px] transition-[transform,background-color,border-color,box-shadow] motion-reduce:transition-none " + ease + " hover:-translate-y-[2px] hover:shadow-[0_2px_4px_rgba(26,26,26,.05),0_12px_28px_rgba(26,26,26,.10)] active:translate-y-0 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a7a44] " + (done[i] ? "border-ink bg-ink text-white" : "border-black/15 bg-white text-ink hover:border-black/50 hover:bg-[#f7f4ec]")}
            >
              <span aria-hidden="true" className={"flex h-[18px] w-[18px] flex-none items-center justify-center rounded-full border-2 " + (done[i] ? "border-white bg-white" : "border-black/30")}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#1a1a1a" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" className={done[i] ? "opacity-100" : "opacity-0"}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </span>
              <span className="min-w-0">{it.t}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 min-h-[40px] text-[14px] leading-[20px] text-ink" aria-live="polite"><b className="font-semibold">{items[hint].t}.</b> {items[hint].d}</p>
    </div>
  );
}

function Runs({ p, row }: { p: Pkg; row?: boolean }) {
  const [cur, setCur] = useState(0);
  const touched = useRef(false);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setLive(true), 600);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => { if (!touched.current) setCur((c) => (c + 1) % p.steps.length); }, 3600);
    return () => window.clearInterval(id);
  }, [p.steps.length]);
  const s = p.steps[cur];
  return (
    <div>
      <h3 className="text-[20px] font-semibold leading-[26px] tracking-[-0.01em] text-ink">How it runs</h3>
      <ol className={"mt-3 grid grid-cols-2 gap-2 " + (row ? "sm:grid-cols-4" : "sm:grid-cols-4")}>
        {p.steps.map((x, i) => {
          const on = cur === i;
          return (
            <li key={x.t}>
              <button
                type="button" aria-pressed={on} aria-label={`Step ${i + 1}: ${x.t}`}
                onClick={() => { touched.current = true; setCur(i); }}
                className={"relative flex min-h-[44px] w-full flex-col items-center rounded-[18px] border px-2 pb-3 pt-2 text-center transition-[transform,box-shadow,border-color,background-color] motion-reduce:transition-none " + ease + " hover:-translate-y-[2px] hover:border-black/20 hover:shadow-[0_2px_4px_rgba(26,26,26,.05),0_12px_28px_rgba(26,26,26,.10)] active:translate-y-0 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a7a44] " + (on ? "border-black/25 bg-white shadow-[0_2px_4px_rgba(26,26,26,.05),0_12px_28px_rgba(26,26,26,.10)]" : "border-black/10 bg-[#f7f4ec]")}
              >
                <span className={"absolute left-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full text-[13px] font-semibold " + (on ? "bg-ink text-white" : "bg-white text-ink")}>{i + 1}</span>
                <span className={"flex h-14 w-14 items-center justify-center sm:h-[72px] sm:w-[72px] transition-transform duration-300 motion-reduce:transition-none " + (on ? "scale-110" : "")}>
                  <span className={"block h-full w-full " + (on && live ? "cs-float [will-change:auto]" : "")}>
                    <img src={`/art/${x.icon}.webp`} alt="" width={1600} height={1600} decoding="async" className="h-full w-full object-contain" />
                  </span>
                </span>
                <span className="text-[15px] font-semibold leading-[20px] text-ink">{x.t}</span>
                <span aria-hidden="true" className={"absolute inset-x-6 bottom-0 h-[3px] rounded-full bg-[#0a7a44] transition-opacity " + ease + (on ? " opacity-100" : " opacity-0")} />
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 min-h-[40px] text-[14px] leading-[20px] text-ink" aria-live="polite"><b className="font-semibold">Step {cur + 1}.</b> {s.d}</p>
      {p.note && <p className="mt-1 text-[14px] leading-[20px] text-ink">{p.note}</p>}
    </div>
  );
}

export default function PackageDetails() {
  const [cur, setCur] = useState(0);
  useEffect(() => {
    const pick = () => {
      const i = PKGS.findIndex((p) => p.hash === window.location.hash.slice(1));
      if (i >= 0) setCur(i);
    };
    pick();
    window.addEventListener("hashchange", pick);
    return () => window.removeEventListener("hashchange", pick);
  }, []);
  const choose = (i: number) => {
    setCur(i);
    history.replaceState(null, "", "#" + PKGS[i].hash);
  };
  const p = PKGS[cur];
  return (
    <section data-pkg-details="" className="mx-auto w-full max-w-[1328px] px-4 pt-20 sm:px-6">
      {PKGS.map((x) => <span key={x.hash} id={x.hash} className="block scroll-mt-24" aria-hidden="true" />)}
      <p className="text-center text-[13px] font-semibold uppercase tracking-[0.08em] text-[#0a7a44]">Before you start</p>
      <h2 className="mt-2 text-center text-[30px] font-semibold leading-[34px] tracking-[-0.02em] text-ink md:text-[48px] md:leading-[52px]">What you prepare and how it runs</h2>
      <div role="tablist" aria-label="Packages" className="mx-auto mt-6 flex w-full max-w-[640px] gap-1 rounded-full border border-black/10 bg-[#f7f4ec] p-1 md:mt-10">
        {PKGS.map((x, i) => (
          <button
            key={x.key} role="tab" type="button" id={`tab-${x.key}`} aria-selected={cur === i} aria-controls={`panel-${x.key}`} tabIndex={cur === i ? 0 : -1}
            onClick={() => choose(i)}
            onKeyDown={(e) => { const k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (k) { e.preventDefault(); const n = (i + k + PKGS.length) % PKGS.length; choose(n); document.getElementById(`tab-${PKGS[n].key}`)?.focus(); } }}
            className={"min-h-[44px] flex-1 whitespace-nowrap rounded-full px-2 py-2 text-[14px] font-semibold leading-[18px] transition-[background-color,box-shadow,transform] active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a7a44] sm:px-3 sm:text-[16px] " + ease + " " + (cur === i ? "bg-white text-ink shadow-[0_2px_8px_-2px_rgba(0,0,0,0.18)]" : "text-ink hover:bg-white/60")}
          >
            <span className="sm:hidden">{x.short}</span><span className="hidden sm:inline">{x.tab}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${p.key}`} aria-labelledby={`tab-${p.key}`} key={p.key} className="tab-in mt-5 rounded-[28px] border border-black/10 bg-white p-4 md:mt-6 md:p-8">
        <div className="flex flex-col gap-3 border-b border-black/[0.08] pb-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <p className="text-[22px] font-semibold leading-[28px] tracking-[-0.01em] text-ink md:text-[26px] md:leading-[32px]">
              {p.tab} <span className="ml-1 whitespace-nowrap text-[22px] md:text-[26px]">{p.price}</span> <span className="whitespace-nowrap text-[15px] font-normal">{p.unit}</span>
            </p>
            <p className="mt-1 text-[15px] leading-[22px] text-ink">{p.pitch}</p>
          </div>
          <a href="/about#contact" className={"inline-flex h-11 flex-none md:h-12 items-center justify-center gap-2 rounded-full bg-ink px-6 text-[16px] font-semibold text-white transition-[transform,box-shadow] motion-reduce:transition-none " + ease + " hover:shadow-[inset_0_0_0_999px_rgba(255,255,255,.10)] active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a7a44]"}>
            Book a call <span aria-hidden="true">→</span>
          </a>
        </div>
        {p.key === "flex" && (
          <div className="mt-4 grid gap-5 md:mt-5 md:grid-cols-2 md:gap-10">
            <Brief p={p} cols="grid-cols-2" />
            <Runs p={p} />
          </div>
        )}
        {p.key === "held" && (
          <div className="mt-4 space-y-5 md:mt-5 md:space-y-6">
            <Runs p={p} row />
            <Brief p={p} cols="grid-cols-2 md:grid-cols-3" />
          </div>
        )}
        {p.key === "sub" && (
          <div className="mt-4 grid gap-5 md:mt-5 md:grid-cols-2 md:gap-10">
            <Runs p={p} />
            <Brief p={p} cols="grid-cols-2" />
          </div>
        )}
      </div>
    </section>
  );
}
