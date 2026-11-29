import Link from "next/link";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import Reveal from "@/components/site/Reveal";
import { FinalCta, WRAP } from "@/components/site/product/shared";

/* Changelog - Clay's chrome in Quarry's furniture: deep-green hero with an
   oversized headline, a highlighted-features card overlapping the band,
   then a dated timeline (date rail, dotted line, entry cards with caps
   eyebrows and bold-lead bullets). Entries are Quarry's real build
   history, newest first. */

function TerminalCover() {
  return (
    <div className="relative flex h-full min-h-[240px] flex-col overflow-hidden rounded-[20px] bg-[#171713] p-6">
      <div className="text-center font-mono text-[13px] tracking-wide text-white/45">AGENT PLUGIN</div>
      <div className="mt-5 font-mono text-[12.5px] leading-relaxed">
        <div><span className="text-lime">$</span> <span className="text-white">quarry tables list</span></div>
        <div className="pl-4 text-white/55">North West hiring managers · 1,284 rows</div>
        <div><span className="text-lime">$</span> <span className="text-white">quarry run find-email --stop-on-hit</span></div>
        <div className="pl-4 text-white/55">312 found · 38 from cache · 486.8 credits</div>
      </div>
      <div className="mt-auto pt-6 font-mono text-[11.5px] text-white/40">Welcome to Quarry. Use the API to build tables from any coding agent.</div>
    </div>
  );
}

function ConnectionsCover() {
  return (
    <div className="relative flex h-full min-h-[240px] flex-col overflow-hidden rounded-[20px] bg-band p-6">
      <div className="font-mono text-[13px] tracking-wide text-white/60">SETTINGS · CONNECTIONS</div>
      <div className="mt-5 space-y-2">
        {[["Icypeas", "API key"], ["HubSpot", "Service key"], ["Reoon", "API key"]].map(([n, s]) => (
          <div key={n} className="flex items-center justify-between rounded-[12px] bg-white/95 px-4 py-2.5 text-[13px]">
            <span className="font-bold">{n}</span>
            <span className="pill pill-grey">{s}</span>
          </div>
        ))}
      </div>
      <div className="mt-auto pt-5 text-[12.5px] leading-relaxed text-white/70">Your keys, your accounts. A row reads Connected only when your key is saved.</div>
    </div>
  );
}

function CreditsCover() {
  return (
    <div className="relative flex h-full min-h-[240px] flex-col overflow-hidden rounded-[20px] bg-pop-peach p-6">
      <div className="font-mono text-[13px] tracking-wide text-white/70">CREDITS, SIMPLIFIED</div>
      <div className="mt-4 text-[44px] font-extrabold leading-none tracking-tight text-white">1 credit<br />= $0.10</div>
      <div className="mt-auto pt-5 text-[13px] leading-relaxed text-white/85">$100 now gives you 1,000 credits. Same prices, numbers that read like money.</div>
    </div>
  );
}

const HIGHLIGHTS: Array<{ cover: React.ReactNode; title: string; body: string; href: string }> = [
  { cover: <TerminalCover />, title: "Agent plugin (CLI and API)", body: "Build tables, run enrichments and place orders from any coding agent, with every run tracked as a job.", href: "/agent-plugin" },
  { cover: <ConnectionsCover />, title: "Connections with your own keys", body: "Paste your own provider keys in Settings. Your accounts run inside your tables, honestly labelled.", href: "/integrations" },
  { cover: <CreditsCover />, title: "Credits, simplified", body: "The credit unit changed so balances read like money: 150 on sign-up, 1,000 in a $100 top-up.", href: "/pricing" },
];

const ENTRIES: Array<{ date: string; eyebrow: string; bullets: Array<[string, string]>; href: string }> = [
  {
    date: "Nov 29, 2026",
    eyebrow: "Product roundup · week of November 29, 2026",
    bullets: [
      ["Connections, bring your own key", "Settings now lists the providers you can connect with your own account. Paste a key, the status turns Connected, and the source becomes available inside your tables."],
      ["Team settings, complete", "Members, roles (Admin, Editor, Sales Rep), invite by email or CSV upload, and a member access panel, matching how a workspace actually shares work."],
      ["Plan selector with real prices", "Launch at $149 a month and Growth at $399 are now shown, with a monthly and annual toggle. Credits pay for data actions only, never for call or meeting upgrades."],
      ["Import dedupe, everywhere", "CSV uploads and API pulls are checked against your workspace on email, company domain and LinkedIn URL before any paid action, so you never pay twice for the same contact."],
    ],
    href: "/integrations",
  },
  {
    date: "Nov 28, 2026",
    eyebrow: "Product roundup · week of November 28, 2026",
    bullets: [
      ["A fairer start", "New workspaces begin with 150 free credits that last 30 days, and a sample table labelled SAMPLE, so the first run teaches the product without touching your wallet."],
      ["Usage that reconciles", "The Usage page reads straight from the credit ledger: every grant, run and order is one line, and the balance always matches the sidebar."],
      ["Statuses in words", "Found, Verified, Not found and CACHE are written next to every colour in the table, so anyone can read a run, not just the person who started it."],
    ],
    href: "/pricing",
  },
  {
    date: "Nov 27, 2026",
    eyebrow: "Product roundup · week of November 27, 2026",
    bullets: [
      ["Waterfall enrichment with a memory", "Columns check saved results first, then each source in order, stopping at the first hit. A result bought once is served again at half price, tagged CACHE."],
      ["Upgrade orders", "Selected rows can become a booked discovery call or a held qualified meeting. You write the acceptance definition up front, and the charge is final only after the report and a 7-day dispute window."],
      ["No charge on a miss", "From this week, a step that finds nothing costs nothing, on every action, for every workspace."],
    ],
    href: "/waterfall-enrichment",
  },
];

export default function ChangelogPage() {
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      <main>
        {/* Green hero band + highlighted features overlapping it */}
        <section className="band-gradient relative pb-40 md:pb-48">
          <div className={`${WRAP} pt-16 md:pt-20`}>
            <Reveal>
              <div className="text-[12px] font-bold uppercase tracking-[0.22em] text-white/85">Quarry changelog</div>
              <h1 className="mt-4 text-[76px] font-extrabold leading-[0.98] tracking-[-0.03em] text-white md:text-[150px]">New at Quarry</h1>
            </Reveal>
          </div>
        </section>
        <section className={`${WRAP} relative z-10 -mt-32 md:-mt-40`}>
          <Reveal>
            <div className="rounded-[32px] bg-white p-6 shadow-[0_28px_64px_rgba(4,61,36,0.22)] ring-1 ring-black/5 md:p-10">
              <h2 className="text-3xl font-extrabold tracking-[-0.02em] md:text-4xl">Highlighted features</h2>
              <div className="mt-8 grid gap-8 md:grid-cols-3">
                {HIGHLIGHTS.map((h) => (
                  <div key={h.title} className="flex flex-col">
                    <div className="flex-1">{h.cover}</div>
                    <div className="mt-5 text-[21px] font-bold tracking-tight">{h.title}</div>
                    <p className="mt-2 flex-1 text-[14.5px] leading-relaxed text-ink-soft">{h.body}</p>
                    <Link href={h.href} className="mt-4 inline-flex w-fit rounded-full bg-cream px-4 py-2 text-[13.5px] font-semibold ring-1 ring-line transition hover:-translate-y-0.5">
                      Learn more <span aria-hidden className="ml-1">→</span>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </section>

        {/* Timeline */}
        <section className={`${WRAP} py-20 md:py-24`}>
          <div className="relative mx-auto max-w-4xl">
            <div className="absolute bottom-2 left-[118px] top-2 hidden w-px bg-[repeating-linear-gradient(180deg,#c9c2ae_0_3px,transparent_3px_9px)] md:block" aria-hidden />
            <div className="space-y-14">
              {ENTRIES.map((e) => (
                <Reveal key={e.date}>
                  <div className="relative grid gap-4 md:grid-cols-[92px_26px_1fr] md:gap-0">
                    <div className="text-[12px] font-bold uppercase tracking-[0.14em] text-ink md:pt-8 md:text-right">{e.date}</div>
                    <div className="relative hidden md:block">
                      <span className="absolute left-1/2 top-8 flex h-[26px] w-[26px] -translate-x-1/2 items-center justify-center rounded-full bg-cream">
                        <span className="h-3 w-3 rounded-full bg-pop-blue ring-4 ring-pop-blue/20" />
                      </span>
                    </div>
                    <article className="rounded-[28px] bg-white p-7 ring-1 ring-black/5 md:p-9">
                      <div className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-pop-peach">{e.eyebrow}</div>
                      <div className="my-5 border-t border-dashed border-line" />
                      <ul className="space-y-3.5">
                        {e.bullets.map(([lead, rest]) => (
                          <li key={lead} className="flex gap-2.5 text-[15px] leading-relaxed">
                            <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-ink" aria-hidden />
                            <span><strong className="font-bold">{lead}</strong> <span className="text-ink-soft">- {rest}</span></span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-6 border-t border-dashed border-line pt-6">
                        <Link href={e.href} className="inline-flex rounded-full bg-ink px-5 py-2.5 text-[13.5px] font-semibold text-white transition hover:-translate-y-0.5">
                          Learn more <span aria-hidden className="ml-1">→</span>
                        </Link>
                      </div>
                    </article>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      </main>
      <FinalCta />
      <Footer />
    </div>
  );
}
