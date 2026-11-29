import Link from "next/link";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import Reveal from "@/components/site/Reveal";
import { Eyebrow, FinalCta, SectionHead, Check, WRAP } from "@/components/site/product/shared";
import Faq from "@/components/site/product/Faq";

/* Agent plugin - Clay's structure: eyebrow pill, two-tone headline,
   install pill, "strong foundation" 3-card row, numbered use-case rows
   with large visual panels and a terminal block, steps, FAQ, CTA. */

function InstallPill() {
  return (
    <div className="relative mx-auto mt-9 w-fit max-w-full">
      {/* soft multi-colour glow behind the pill, like Clay's */}
      <span className="absolute -inset-2.5 rounded-full bg-[linear-gradient(90deg,rgba(232,145,58,0.32),rgba(46,107,230,0.28),rgba(122,154,1,0.32))] blur-xl" aria-hidden />
      <div className="relative flex items-center gap-3 rounded-full bg-white py-2 pl-4 pr-2.5 shadow-[0_14px_34px_rgba(22,21,15,0.14)] ring-1 ring-line">
        <span className="flex -space-x-1.5" aria-hidden>
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-pop-peach text-white ring-2 ring-white">
            <svg viewBox="0 0 12 12" className="h-3.5 w-3.5" fill="currentColor"><path d="M6 1l1.2 3.2L10.5 5 7.2 6.2 6 9.5 4.8 6.2 1.5 5l3.3-.8L6 1z" transform="scale(1.09)" /></svg>
          </span>
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-pop-blue font-mono text-[9px] font-bold text-white ring-2 ring-white">&gt;_</span>
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white ring-2 ring-white">
            <svg viewBox="0 0 12 12" className="h-3.5 w-3.5" fill="none"><path d="M6 1.5l4 2.2v4.6L6 10.5l-4-2.3V3.7l4-2.2zM2 3.7l4 2.3 4-2.3M6 6v4.5" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" /></svg>
          </span>
        </span>
        <span className="text-[14.5px] font-semibold">Install the Quarry plugin to start building</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cream ring-1 ring-line" aria-hidden>
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span>
      </div>
    </div>
  );
}

function Terminal({ lines }: { lines: Array<[string, string]> }) {
  return (
    <div className="overflow-hidden rounded-[16px] bg-[#171713] shadow-[0_18px_40px_rgba(0,0,0,0.35)]">
      <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-white/20" /><span className="h-2.5 w-2.5 rounded-full bg-white/20" /><span className="h-2.5 w-2.5 rounded-full bg-white/20" />
        <span className="ml-3 font-mono text-[11px] text-white/50">quarry · terminal</span>
      </div>
      <div className="space-y-1.5 px-4 py-4 font-mono text-[12.5px] leading-relaxed">
        {lines.map(([cmd, out], i) => (
          <div key={i}>
            <div><span className="text-lime">$</span> <span className="text-white">{cmd}</span></div>
            {out && <div className="pl-4 text-white/55">{out}</div>}
          </div>
        ))}
        <div><span className="text-lime">$</span> <span className="inline-block h-4 w-2 translate-y-0.5 animate-pulse bg-white/70" /></div>
      </div>
    </div>
  );
}

function Chip({ children, strong }: { children: React.ReactNode; strong?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[13.5px] shadow-[0_8px_20px_rgba(0,0,0,0.14)] ${strong ? "bg-white font-bold" : "bg-white/85 font-medium"}`}>
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-white">
        <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" aria-hidden><path d="M2.5 6.5l2.2 2.2L9.5 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
      {children}
    </span>
  );
}

const FOUNDATION: Array<[string, string, string]> = [
  ["/art/icon-find-companies.webp", "Go 0 to 1 faster", "Rely on the same find, verify and enrich actions the app uses, instead of wiring up a dozen data vendors or triggering actions one by one."],
  ["/art/icon-credits.webp", "Usage you can audit", "Every agent run is a tracked job with a credit cost you can see in Usage. Searches count exactly like the app, never in a hidden bucket."],
  ["/art/icon-trust-shield.webp", "Build on Quarry's guardrails", "Dedupe before paid actions, no charge on a miss, and statuses in words are all built in. Your agent inherits the rules, not just the data."],
];

export default function AgentPluginPage() {
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      <main>
        {/* Hero */}
        <section className={`${WRAP} pt-16 md:pt-20`}>
          <Reveal>
            <div className="text-center">
              <Eyebrow beige>Agent plugin</Eyebrow>
              <h1 className="mx-auto mt-6 max-w-5xl text-5xl font-extrabold leading-[1.04] tracking-[-0.025em] md:text-[76px]">
                Build on Quarry with any <span className="text-ink-soft">coding agent</span>
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-[18px] leading-relaxed text-ink-soft">
                Use Quarry's API to build data, workflows and tables directly into your system. Build in Quarry via a coding agent with the CLI, or call the API from your own code.
              </p>
              <InstallPill />
            </div>
          </Reveal>
        </section>

        {/* Foundation */}
        <section className={`${WRAP} py-20 md:py-24`}>
          <Reveal>
            <div className="rounded-[32px] bg-white p-7 ring-1 ring-black/5 md:p-12">
              <h2 className="text-center text-4xl font-extrabold leading-[1.08] tracking-[-0.02em] md:text-[44px]">Build on a strong foundation</h2>
              <div className="mt-10 grid gap-4 md:grid-cols-3">
                {FOUNDATION.map(([icon, title, body]) => (
                  <div key={title} className="rounded-[24px] bg-cream p-7 ring-1 ring-line/70">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={icon} alt="" className="h-14 w-14 rounded-[16px] object-cover shadow-[0_8px_18px_rgba(22,21,15,0.12)]" />
                    <div className="mt-5 text-[22px] font-bold tracking-tight">{title}</div>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-ink-soft">{body}</p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </section>

        {/* Use case 01 - TAM sourcing with terminal */}
        <section className={`${WRAP} pb-6`}>
          <Reveal>
            <div className="grid items-center gap-10 rounded-[32px] bg-white p-7 ring-1 ring-black/5 md:grid-cols-2 md:p-12">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-ink-soft">Use case 01 · TAM sourcing</div>
                <h3 className="mt-4 text-4xl font-extrabold leading-[1.1] tracking-[-0.02em]">Instant TAM sourcing</h3>
                <p className="mt-4 text-[16.5px] leading-relaxed text-ink-soft">
                  Use the API to source and enrich accounts and contacts across every connected source in one run, with waterfall logic validating emails as it goes. Your agent describes the market; Quarry returns the table.
                </p>
                <ul className="mt-6 space-y-3">
                  {["One key per workspace, shown once, revocable any time", "Results land as a normal table you can open in the app", "Search use counted the same way you see it in the app"].map((t) => (
                    <li key={t} className="flex items-start gap-2.5 text-[15.5px] font-medium"><Check />{t}</li>
                  ))}
                </ul>
                <Link href="/signup" className="mt-8 inline-flex rounded-full bg-ink px-6 py-3 text-[15px] font-semibold text-white transition hover:-translate-y-0.5">
                  Get started <span aria-hidden className="ml-1">→</span>
                </Link>
              </div>
              <div className="relative overflow-hidden rounded-[24px] bg-pop-blue p-5 md:p-7">
                <div className="flex flex-col items-center gap-3">
                  <Chip strong>Intent signal <span className="font-medium text-ink-soft">High · hiring</span></Chip>
                  <Chip>New account list</Chip>
                  <Chip strong>Source company data <span className="font-medium text-ink-soft">every source</span></Chip>
                  <div className="flex flex-wrap justify-center gap-2">
                    <span className="rounded-full bg-white/70 px-3 py-1.5 text-[12px] font-semibold">Firmographic</span>
                    <span className="rounded-full bg-white/70 px-3 py-1.5 text-[12px] font-semibold">Technographic</span>
                    <span className="rounded-full bg-white/70 px-3 py-1.5 text-[12px] font-semibold">Funding</span>
                  </div>
                  <Chip>Work email <span className="rounded-full bg-[#d9efb9] px-2 py-0.5 text-[11px] font-bold text-accent-dark">verified</span></Chip>
                  <Chip>Employee count <span className="font-medium text-ink-soft">51-200</span></Chip>
                </div>
                <div className="mt-5">
                  <Terminal lines={[
                    ["quarry search companies --industry engineering --size 11-200 --country GB", "1,284 companies · table created"],
                    ["quarry run find-email --table t_8f2 --stop-on-hit", "running… 1 credit per found email"],
                  ]} />
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        {/* Use case 02 - enrich and verify */}
        <section className={`${WRAP} py-6`}>
          <Reveal>
            <div className="grid items-center gap-10 rounded-[32px] bg-white p-7 ring-1 ring-black/5 md:grid-cols-2 md:p-12">
              <div className="rounded-[24px] bg-tint-lime p-5 md:p-7">
                <div className="overflow-hidden rounded-[18px] bg-white shadow-[0_16px_36px_rgba(22,21,15,0.10)]">
                  <div className="border-b border-line px-5 py-3.5 text-[13px] font-bold">Enrichment run · job 412</div>
                  <ul className="divide-y divide-line/60 px-5 text-[14px]">
                    {[
                      ["Find work email", "312 found · 38 from cache", "Done"],
                      ["Verify email", "298 valid · 14 risky", "Done"],
                      ["Enrich company", "350 of 350 rows", "Done"],
                      ["Credits spent", "486.8 of 500 budget", "Done"],
                    ].map(([a, b, s]) => (
                      <li key={a} className="flex items-center gap-3 py-3.5">
                        <span className="font-semibold">{a}</span>
                        <span className="text-ink-soft">{b}</span>
                        <span className="pill pill-green ml-auto">{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-ink-soft">Use case 02 · Enrichment</div>
                <h3 className="mt-4 text-4xl font-extrabold leading-[1.1] tracking-[-0.02em]">Enrich a whole table from one prompt</h3>
                <p className="mt-4 text-[16.5px] leading-relaxed text-ink-soft">
                  Every run your agent makes creates a job with a visible history. Results are reported back and checked: work that is stuck or failed is flagged, never hidden, and you only pay for what lands.
                </p>
                <ul className="mt-6 space-y-3">
                  {["Budgets are respected: a run stops at the cap you set", "Cached results are served at the lower price automatically", "The same dedupe runs before any paid step, agent or not"].map((t) => (
                    <li key={t} className="flex items-start gap-2.5 text-[15.5px] font-medium"><Check />{t}</li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>
        </section>

        {/* Use case 03 - upgrades */}
        <section className={`${WRAP} py-6`}>
          <Reveal>
            <div className="grid items-center gap-10 rounded-[32px] bg-white p-7 ring-1 ring-black/5 md:grid-cols-2 md:p-12">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-ink-soft">Use case 03 · Upgrades</div>
                <h3 className="mt-4 text-4xl font-extrabold leading-[1.1] tracking-[-0.02em]">From rows to booked calls, by API</h3>
                <p className="mt-4 text-[16.5px] leading-relaxed text-ink-soft">
                  Select rows in a table, or send them by API, and place an upgrade order: a booked discovery call, or a held qualified meeting against the acceptance definition you wrote. The charge is final only when the result is reported and inside the dispute window.
                </p>
                <Link href="/pricing" className="mt-7 inline-flex rounded-full bg-white px-6 py-3 text-[15px] font-semibold ring-1 ring-line transition hover:-translate-y-0.5">
                  See upgrade pricing <span aria-hidden className="ml-1">→</span>
                </Link>
              </div>
              <div className="rounded-[24px] bg-tint-pink p-5 md:p-7">
                <div className="mx-auto max-w-[420px] rounded-[18px] bg-white p-6 shadow-[0_16px_36px_rgba(22,21,15,0.10)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[15px] font-bold">Book held meeting</span>
                    <span className="pill pill-yellow">In progress</span>
                  </div>
                  <div className="mt-4 space-y-2.5 text-[13.5px]">
                    {[["Person", "Amelia Hart · Northgate Engineering"], ["Counts as held when", "Decision maker attends 20+ minutes"], ["Credits", "3,990 per held meeting"], ["Dispute window", "7 days after the report"]].map(([k, v]) => (
                      <div key={k} className="flex gap-3 rounded-[12px] bg-cream px-3.5 py-2.5 ring-1 ring-line/70">
                        <span className="w-[130px] shrink-0 font-semibold text-ink-soft">{k}</span>
                        <span className="font-medium">{v}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-4 text-[12.5px] leading-relaxed text-ink-soft">Sample order. Nothing is finally charged until the meeting is reported held and the dispute window passes.</p>
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        {/* Steps */}
        <section className={`${WRAP} py-20 md:py-24`}>
          <SectionHead
            eyebrow="Getting started"
            title={<>Connected in <span className="text-ink-soft">three steps</span></>}
          />
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              ["1 · Create your key", "In the app, open API and CLI and create a key for your workspace. It is shown once; making a new one turns the old one off at once."],
              ["2 · Give your agent the prompt", "Copy the ready-made prompt into your coding agent, or point your own code at the API. The prompt carries your key and the rules of the workspace."],
              ["3 · Watch it in Usage", "Every run appears as a job with its credit cost. Pause, audit or revoke the key whenever you like."],
            ].map(([t, b]) => (
              <Reveal key={t}>
                <div className="h-full rounded-[24px] bg-white p-7 ring-1 ring-line transition hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(22,21,15,0.10)]">
                  <div className="text-lg font-bold">{t}</div>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{b}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className={`${WRAP} pb-24`}>
          <SectionHead eyebrow="Questions" title="Agent plugin and API, answered" />
          <div className="mt-10">
            <Faq items={[
              ["What can my agent actually do?", "Search companies and people, create tables, add find, verify and enrich columns, run them, read the results back, and place upgrade orders. Everything the app can do, the API can do."],
              ["How is agent use charged?", "Exactly like the app: the same per-action credit prices, charged on results only, visible line by line in Usage. There is no separate agent pricing."],
              ["Is my key safe to give to an agent?", "A key belongs to one workspace and can be revoked instantly in API and CLI. Runs are budgeted, so you can cap what an agent may spend before it starts."],
              ["Do I need the plugin, or can I call the API directly?", "Either. The plugin is the fastest route for coding agents; the REST API and CLI are there for your own systems and scripts."],
            ]} />
          </div>
        </section>
      </main>
      <FinalCta />
      <Footer />
    </div>
  );
}
