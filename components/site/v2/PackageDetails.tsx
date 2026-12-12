"use client";
import { useEffect, useState } from "react";

/* /pricing "What you prepare and how it runs". One tab per package; the hash
   (#flex-details, #held-meeting-details, #subscription-details) opens the right tab.
   Every line comes from the BeeBlast knowledge base: Pilot package (Flex),
   Pay per held meeting and Subscription notes (Requirements, Onboarding, Ongoing,
   Cost and package). Items the knowledge base has not decided are left out. */

type Step = { icon: string; t: string; d: string };
type Pkg = {
  key: string; hash: string; tab: string; price: string; unit: string; pitch: string;
  prepare: Item[]; steps: Step[]; get: string[];
};

const ICON: Record<string, number> = {
  "icon-credits": 1600, "icon-verified-email": 1600, "icon-trust-shield": 1600, "icon-booked-meeting": 1600,
  "icon-contact": 1600, "icon-plan-growth": 1809, "icon-coin-stack": 1600,
};

type Item = { t: string; d: string };
/* Standard onboarding-brief names (as used by B2B appointment-setting agencies),
   mapped one to one from the knowledge base Requirements notes. */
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
    key: "flex", hash: "flex-details", tab: "Flex", price: "€45", unit: "per calling hour",
    pitch: "You choose the hours and bring the list.",
    prepare: kit("offer", "icp", "titles", "criteria", "list", "calendar", "company"),
    steps: [
      { icon: "icon-credits", t: "Agree your hours", d: "You choose Flex and how many calling hours you want." },
      { icon: "icon-verified-email", t: "Fill in a short form", d: "Who you want to meet and what a good meeting is." },
      { icon: "icon-trust-shield", t: "Approve before we call", d: "You approve your rules, the call content and your list." },
      { icon: "icon-booked-meeting", t: "We call and book", d: "We choose a caller, call your list and book meetings into your calendar." },
    ],
    get: ["Calls to the companies on your list", "Meetings booked into your calendar", "A check that each meeting fits your rules", "A report on the calling"],
  },
  {
    key: "held", hash: "held-meeting-details", tab: "Pay per held meeting", price: "€288", unit: "per held meeting",
    pitch: "You pay when the meeting is held.",
    prepare: kit("offer", "icp", "titles", "criteria", "calendar", "company"),
    steps: [
      { icon: "icon-verified-email", t: "Sign and fill in a short form", d: "You can start straight on this package." },
      { icon: "icon-trust-shield", t: "Approve before we call", d: "You approve your rules, the messages and the list." },
      { icon: "icon-contact", t: "We brief the callers", d: "They call under the BeeBlast name." },
      { icon: "icon-booked-meeting", t: "Meetings land in your calendar", d: "We report on every meeting." },
    ],
    get: ["The prospect joins and the meeting fits your rules", "Meetings held with companies that fit your profile"],
  },
  {
    key: "sub", hash: "subscription-details", tab: "Subscription", price: "From €699", unit: "a month",
    pitch: "A set number of calls every week.",
    prepare: kit("offer", "icp", "titles", "criteria", "list", "calendar", "company"),
    steps: [
      { icon: "icon-plan-growth", t: "Pick a plan and sign", d: "Starter, Growth, Scale or Enterprise." },
      { icon: "icon-verified-email", t: "Fill in a short form", d: "Who you want to meet and what a good meeting is." },
      { icon: "icon-trust-shield", t: "Approve before we call", d: "You approve your rules, the call content and your list." },
      { icon: "icon-booked-meeting", t: "We call every week", d: "We choose a caller, agree the calling hours for your plan and book meetings into your calendar." },
    ],
    get: ["Meetings booked into your calendar", "A check that each meeting fits your rules", "A report on the calling"],
  },
];

const TIERS = [
  ["Starter", "Up to 150", "€699"],
  ["Growth", "Up to 300", "€1,299"],
  ["Scale", "Up to 600", "€2,399"],
  ["Enterprise", "From 1,200", "Quote"],
];

function Icon({ name, size = "h-14 w-14" }: { name: string; size?: string }) {
  const w = ICON[name] || 1600;
  return (
    <span className={`flex flex-none items-center justify-center rounded-[16px] bg-[#f7f4ec] ${size}`}>
      <img src={`/art/${name}.webp`} alt="" width={w} height={w} loading="lazy" decoding="async" className="h-[78%] w-[78%] object-contain" />
    </span>
  );
}

function Checklist({ items, id }: { items: Item[]; id: string }) {
  const [done, setDone] = useState<boolean[]>(() => items.map(() => false));
  const n = done.filter(Boolean).length;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[20px] font-semibold leading-[26px] tracking-[-0.01em] text-ink">Your onboarding brief</h3>
        <span className="text-[14px] font-medium text-ink" aria-live="polite">{n} of {items.length} ready</span>
      </div>
      <p className="mt-1 text-[15px] leading-[22px] text-ink">What you hand over before we start. Tick what you already have.</p>
      <ul className="mt-4 space-y-2.5">
        {items.map((t, i) => (
          <li key={t.t}>
            <button
              type="button" aria-pressed={done[i]} id={`${id}-c${i}`}
              onClick={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))}
              className={"group flex w-full items-start gap-3 rounded-[14px] border px-4 py-3 text-left text-[15px] leading-[22px] text-ink transition-[transform,background-color,border-color,box-shadow] duration-[180ms] hover:-translate-y-[1px] hover:shadow-[0_8px_20px_-16px_rgba(0,0,0,0.4)] active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a7a44] motion-reduce:transition-none " + (done[i] ? "border-[#0a7a44]/40 bg-[#f4f8f5]" : "border-black/10 bg-white hover:border-black/20")}
            >
              <span aria-hidden="true" className={"mt-[1px] flex h-5 w-5 flex-none items-center justify-center rounded-full border-2 transition-colors duration-[180ms] " + (done[i] ? "border-[#0a7a44] bg-[#0a7a44]" : "border-black/25 bg-white group-hover:border-[#0a7a44]")}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" className={done[i] ? "opacity-100" : "opacity-0"}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </span>
              <span className="min-w-0"><b className={"ck-t block text-[15px] font-semibold leading-[22px] " + (done[i] ? "line-through decoration-black/30" : "")}>{t.t}</b><span className="block text-[14px] leading-[20px] text-ink">{t.d}</span></span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StepsVertical({ steps }: { steps: Step[] }) {
  return (
    <div>
      <h3 className="text-[20px] font-semibold leading-[26px] tracking-[-0.01em] text-ink">How it runs</h3>
      <ol className="relative mt-4 space-y-3">
        <span aria-hidden="true" className="absolute bottom-8 left-[27px] top-8 w-[2px] bg-[#e7e5e0]" />
        {steps.map((s, i) => (
          <li key={s.t} className="relative flex items-start gap-4 rounded-[16px] p-2 transition-colors duration-[180ms] hover:bg-[#faf7ee]">
            <Icon name={s.icon} />
            <span className="min-w-0 pt-1">
              <span className="block text-[13px] font-semibold uppercase tracking-[0.08em] text-[#0a7a44]">Step {i + 1}</span>
              <span className="mt-0.5 block text-[17px] font-semibold leading-[24px] text-ink">{s.t}</span>
              <span className="block text-[15px] leading-[22px] text-ink">{s.d}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function StepsRow({ steps }: { steps: Step[] }) {
  return (
    <div>
      <h3 className="text-[20px] font-semibold leading-[26px] tracking-[-0.01em] text-ink">How it runs</h3>
      <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.t} className="rounded-[18px] border border-black/10 bg-white p-5 transition-[transform,box-shadow] duration-[180ms] hover:-translate-y-[2px] hover:shadow-[0_14px_30px_-20px_rgba(0,0,0,0.4)]">
            <div className="flex items-center justify-between">
              <Icon name={s.icon} size="h-16 w-16" />
              <span className="text-[28px] font-semibold leading-none tracking-[-0.02em] text-ink">{i + 1}</span>
            </div>
            <p className="mt-4 text-[17px] font-semibold leading-[24px] text-ink">{s.t}</p>
            <p className="mt-1 text-[15px] leading-[22px] text-ink">{s.d}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function GetList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-[18px] bg-[#f7f4ec] p-5">
      <h3 className="text-[17px] font-semibold leading-[24px] text-ink">{title}</h3>
      <ul className="mt-3 space-y-2">
        {items.map((t) => (
          <li key={t} className="flex gap-2.5 text-[15px] leading-[22px] text-ink">
            <span aria-hidden="true" className="mt-[8px] h-1.5 w-1.5 flex-none rounded-full bg-[#0a7a44]" />
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Head({ p }: { p: Pkg }) {
  return (
    <div className="flex flex-col gap-4 border-b border-black/[0.08] pb-6 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="text-[24px] font-semibold leading-[30px] tracking-[-0.01em] text-ink md:text-[28px] md:leading-[34px]">{p.tab}</p>
        <p className="mt-1 text-[16px] leading-[24px] text-ink">{p.pitch}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <p className="whitespace-nowrap text-ink"><span className="text-[36px] font-semibold leading-[40px] tracking-[-0.02em]">{p.price}</span> <span className="text-[15px]">{p.unit}</span></p>
        <a href="/about#contact" className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[16px] font-semibold text-white transition-[transform,background-color] duration-[180ms] hover:-translate-y-[1px] hover:bg-black active:scale-[.98] motion-reduce:transition-none">
          Book a call <span aria-hidden="true">→</span>
        </a>
      </div>
    </div>
  );
}

export default function PackageDetails() {
  const [cur, setCur] = useState(0);
  useEffect(() => {
    const pick = () => {
      const h = window.location.hash.slice(1);
      const i = PKGS.findIndex((p) => p.hash === h);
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
      <div role="tablist" aria-label="Packages" className="mx-auto mt-8 flex w-full max-w-[640px] gap-1 rounded-full border border-black/10 bg-[#f7f4ec] p-1">
        {PKGS.map((x, i) => (
          <button
            key={x.key} role="tab" type="button" id={`tab-${x.key}`} aria-selected={cur === i} aria-controls={`panel-${x.key}`} tabIndex={cur === i ? 0 : -1}
            onClick={() => choose(i)}
            onKeyDown={(e) => { const k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (k) { e.preventDefault(); const n = (i + k + PKGS.length) % PKGS.length; choose(n); document.getElementById(`tab-${PKGS[n].key}`)?.focus(); } }}
            className={"min-h-[44px] flex-1 whitespace-nowrap rounded-full px-2 py-2 sm:px-3 text-[14px] font-semibold leading-[18px] transition-[background-color,box-shadow,transform] duration-[180ms] active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a7a44] sm:text-[16px] " + (cur === i ? "bg-white text-ink shadow-[0_2px_8px_-2px_rgba(0,0,0,0.18)]" : "text-ink hover:bg-white/60")}
          >
            <span className="sm:hidden">{x.key === "held" ? "Per meeting" : x.tab}</span><span className="hidden sm:inline">{x.tab}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${p.key}`} aria-labelledby={`tab-${p.key}`} key={p.key} className="tab-in mt-8 rounded-[28px] border border-black/10 bg-white p-5 sm:p-8 md:p-10">
        <Head p={p} />
        {p.key === "flex" && (
          <div className="mt-8 grid gap-10 md:grid-cols-2">
            <Checklist items={p.prepare} id="flex" />
            <div className="space-y-6">
              <StepsVertical steps={p.steps} />
              <GetList title="What you get" items={p.get} />
            </div>
          </div>
        )}
        {p.key === "held" && (
          <div className="mt-8 space-y-10">
            <StepsRow steps={p.steps} />
            <div className="grid gap-10 md:grid-cols-[1.2fr_1fr]">
              <Checklist items={p.prepare} id="held" />
              <div className="space-y-3">
                <h3 className="text-[20px] font-semibold leading-[26px] tracking-[-0.01em] text-ink">What you pay for</h3>
                <div className="rounded-[18px] border border-[#0a7a44]/30 bg-[#f4f8f5] p-5">
                  <p className="text-[17px] font-semibold leading-[24px] text-ink">Charged: a held meeting</p>
                  <ul className="mt-2 space-y-1.5">{p.get.map((t) => <li key={t} className="flex gap-2.5 text-[15px] leading-[22px] text-ink"><span aria-hidden="true" className="mt-[8px] h-1.5 w-1.5 flex-none rounded-full bg-[#0a7a44]" />{t}</li>)}</ul>
                </div>
                <div className="rounded-[18px] border border-black/10 bg-white p-5">
                  <p className="text-[17px] font-semibold leading-[24px] text-ink">Not charged</p>
                  <ul className="mt-2 space-y-1.5">{["A meeting that was only booked", "A prospect who does not show up", "A meeting outside your rules"].map((t) => <li key={t} className="flex gap-2.5 text-[15px] leading-[22px] text-ink"><span aria-hidden="true" className="mt-[8px] h-1.5 w-1.5 flex-none rounded-full bg-black/40" />{t}</li>)}</ul>
                </div>
              </div>
            </div>
          </div>
        )}
        {p.key === "sub" && (
          <div className="mt-8 space-y-10">
            <div>
              <h3 className="text-[20px] font-semibold leading-[26px] tracking-[-0.01em] text-ink">Pick your weekly volume</h3>
              <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {TIERS.map(([n, c, pr]) => (
                  <a key={n} href="#subscription" className="rounded-[18px] border border-black/10 bg-white p-4 transition-[transform,box-shadow,border-color] duration-[180ms] hover:-translate-y-[2px] hover:border-black/20 hover:shadow-[0_14px_30px_-20px_rgba(0,0,0,0.4)] active:scale-[.98] sm:p-5">
                    <span className="block text-[15px] font-semibold text-ink">{n}</span>
                    <span className="mt-2 block text-[26px] font-semibold leading-[30px] tracking-[-0.02em] text-ink">{pr}</span>
                    <span className="mt-1 block text-[14px] leading-[20px] text-ink">{c} calls a week</span>
                  </a>
                ))}
              </div>
            </div>
            <div className="grid gap-10 md:grid-cols-2">
              <div className="space-y-6">
                <StepsVertical steps={p.steps} />
                <GetList title="Every plan includes" items={p.get} />
              </div>
              <Checklist items={p.prepare} id="sub" />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
