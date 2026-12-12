"use client";
import { useEffect, useRef, useState } from "react";

/* /pricing "What you prepare and how it works". One tab per package; the hash
   (#flex-details, #held-meeting-details, #subscription-details) opens the right tab.
   Facts come from the BeeBlast knowledge base: Pilot package (Flex), Pay per held
   meeting and Subscription notes. Undecided items are left out.
   Styling uses only the shared UI tokens in app/site-v2.css (bb-*, bbt-tab, v2-btn). */

type Item = { t: string; d: string };
type Step = { icon: string; t: string; d: string };
type Pkg = { key: string; hash: string; tab: string; short: string; price: string; unit: string; pitch: string; prepare: Item[]; steps: Step[]; note?: string };

const KIT: Record<string, Item> = {
  offer: { t: "Product and offer overview", d: "What you sell, in a few lines." },
  icp: { t: "Ideal customer profile", d: "The companies you want to meet: type, size and region." },
  titles: { t: "Target job titles", d: "Who we ask for at each company." },
  criteria: { t: "Qualification criteria", d: "What makes a meeting worth your time, in writing." },
  list: { t: "Lead list", d: "The companies and contacts we call." },
  calendar: { t: "Calendar access", d: "So we can book meetings straight into your calendar." },
  company: { t: "Company and contact details", d: "Your company details and one contact person." },
};
const kit = (...k: string[]) => k.map((x) => KIT[x]);

const APPROVE = "You approve the rules, the call script and your list before we start.";
const FORM = "A short form: who you want to meet and what a good meeting is.";

const PKGS: Pkg[] = [
  {
    key: "flex", hash: "flex-details", tab: "Flex", short: "Flex", price: "€45", unit: "per calling hour",
    pitch: "You choose the hours. We call, book and check every meeting.",
    prepare: kit("offer", "icp", "titles", "criteria", "list", "calendar", "company"),
    steps: [
      { icon: "icon-credits", t: "Choose your hours", d: "Pick Flex and the number of calling hours you want." },
      { icon: "icon-verified-email", t: "Tell us who to meet", d: FORM },
      { icon: "icon-trust-shield", t: "Approve the plan", d: APPROVE },
      { icon: "icon-booked-meeting", t: "We call and book", d: "Your caller works through your list and books meetings into your calendar." },
    ],
  },
  {
    key: "held", hash: "held-meeting-details", tab: "Pay per held meeting", short: "Per meeting", price: "€288", unit: "per held meeting",
    pitch: "You only pay when the prospect joins and the meeting fits your rules.",
    prepare: kit("offer", "icp", "titles", "criteria", "calendar", "company"),
    steps: [
      { icon: "icon-verified-email", t: "Sign up", d: "Sign and fill in a short form. You can start right away." },
      { icon: "icon-trust-shield", t: "Approve the plan", d: "You approve the rules, the messages and the list before outreach starts." },
      { icon: "icon-contact", t: "We brief your callers", d: "Callers work under the BeeBlast name." },
      { icon: "icon-booked-meeting", t: "Meetings in your calendar", d: "Meetings are booked into your calendar and we report back." },
    ],
    note: "You are not charged for a meeting that was only booked, a no-show, or one outside your rules.",
  },
  {
    key: "sub", hash: "subscription-details", tab: "Subscription", short: "Monthly", price: "From €699", unit: "a month",
    pitch: "A set number of calls every week: up to 150, 300 or 600.",
    prepare: kit("offer", "icp", "titles", "criteria", "list", "calendar", "company"),
    steps: [
      { icon: "icon-plan-growth", t: "Pick a plan", d: "Starter, Growth, Scale or Enterprise. Then sign." },
      { icon: "icon-verified-email", t: "Tell us who to meet", d: FORM },
      { icon: "icon-trust-shield", t: "Approve the plan", d: APPROVE },
      { icon: "icon-booked-meeting", t: "We call every week", d: "We agree the calling hours for your plan and book meetings into your calendar." },
    ],
  },
];

function Prepare({ p }: { p: Pkg }) {
  return (
    <div>
      <h3 className="bb-title">What we need from you</h3>
      <ul className="mt-6 grid gap-5">
        {p.prepare.map((it) => (
          <li key={it.t} className="flex gap-3">
            <svg aria-hidden="true" className="bb-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            <span className="min-w-0">
              <span className="bb-strong block">{it.t}</span>
              <span className="bb-small mt-1 block">{it.d}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Steps({ p }: { p: Pkg }) {
  const [cur, setCur] = useState(0);
  const touched = useRef(false);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setLive(true), 600);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => { if (!touched.current) setCur((c) => (c + 1) % p.steps.length); }, 4000);
    return () => window.clearInterval(id);
  }, [p.steps.length]);
  const s = p.steps[cur];
  return (
    <div>
      <h3 className="bb-title">How it works</h3>
      <ol className="mt-6 grid grid-cols-2 gap-3">
        {p.steps.map((x, i) => {
          const on = cur === i;
          return (
            <li key={x.t}>
              <button type="button" aria-pressed={on} aria-label={"Step " + (i + 1) + ": " + x.t} onClick={() => { touched.current = true; setCur(i); }} className="bb-tile">
                <span className="bb-num">{i + 1}</span>
                <span className="bb-step-icon">
                  <span className={on && live ? "bb-float" : ""}>
                    <img src={"/art/" + x.icon + ".webp"} alt="" width={1600} height={1600} decoding="async" />
                  </span>
                </span>
                <span className="bb-strong">{x.t}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="bb-body bb-reserve mt-5" aria-live="polite">{s.d}</p>
      {p.note && <p className="bb-small mt-3">{p.note}</p>}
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
    <section data-pkg-details="" className="bb-wrap bb-section">
      {PKGS.map((x) => <span key={x.hash} id={x.hash} className="bb-anchor" aria-hidden="true" />)}
      <p className="bb-eyebrow text-center">Before you start</p>
      <h2 className="mt-3 text-center">What you prepare and how it works</h2>
      <div role="tablist" aria-label="Packages" className="bb-tabs bbt-tabs">
        {PKGS.map((x, i) => (
          <button
            key={x.key} role="tab" type="button" id={"tab-" + x.key} aria-selected={cur === i} aria-controls={"panel-" + x.key} tabIndex={cur === i ? 0 : -1}
            onClick={() => choose(i)}
            onKeyDown={(e) => { const k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (k) { e.preventDefault(); const n = (i + k + PKGS.length) % PKGS.length; choose(n); document.getElementById("tab-" + PKGS[n].key)?.focus(); } }}
            className="bbt-tab"
          >
            <span className="sm:hidden">{x.short}</span><span className="hidden sm:inline">{x.tab}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" id={"panel-" + p.key} aria-labelledby={"tab-" + p.key} key={p.key} className="bb-card bb-pad tab-in mt-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <h3 className="bb-title">{p.tab}</h3>
            <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
              <span className="bb-price">{p.price}</span>
              <span className="bb-small bb-nowrap">{p.unit}</span>
            </p>
            <p className="bb-body mt-3">{p.pitch}</p>
          </div>
          <a href="/about#contact" className="v2-btn ink self-start md:self-auto">
            Book a call <span className="ar" aria-hidden="true">→</span>
          </a>
        </div>
        <div className="bb-divider mt-8 grid gap-10 pt-8 md:grid-cols-2 md:gap-16">
          <Prepare p={p} />
          <Steps p={p} />
        </div>
      </div>
    </section>
  );
}
