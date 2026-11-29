import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import Reveal from "@/components/site/Reveal";
import { FinalCta, SectionHead, WRAP } from "@/components/site/product/shared";
import Directory from "@/components/site/product/Directory";
import Faq from "@/components/site/product/Faq";

/* Integrations - Clay's directory pattern: blueprint-grid hero, then a
   searchable directory with a filter rail. Entries are the providers a
   user can connect with their own account (connect research, CONNECT NOW
   set). No entry claims a live connection: connecting happens per user,
   in Settings > Connections, with their own key. */

const BLUEPRINT_TILES: Array<[number, number, string]> = [
  // [col, row, tint] scattered icon tiles on the blueprint grid, Clay-style
  [1, 1, "bg-tint-peach"], [5, 0, "bg-tint-blue"], [9, 1, "bg-tint-purple"],
  [12, 0, "bg-tint-lime"], [3, 2, "bg-tint-pink"], [11, 2, "bg-tint-peach"],
];

export default function IntegrationsPage() {
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      <main>
        {/* Blueprint hero */}
        <section className="relative overflow-hidden" style={{ backgroundColor: "#efe9db", backgroundImage: "linear-gradient(rgba(22,21,15,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(22,21,15,0.055) 1px, transparent 1px)", backgroundSize: "92px 92px" }}>
          <div className="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden>
            {BLUEPRINT_TILES.map(([c, r, tint], i) => (
              <span key={i} className={`absolute flex h-[92px] w-[92px] items-center justify-center ${tint}`} style={{ left: `calc(${c} * 92px + (100vw - 1280px) / 2 - 180px)`, top: r * 92 }}>
                <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-white/80 text-ink shadow-sm">
                  <svg viewBox="0 0 20 20" className="h-4.5 w-4.5" fill="none"><path d="M7 3v4M13 3v4M4 7h12v2.5A6 6 0 0 1 10 15.5 6 6 0 0 1 4 9.5V7z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
                </span>
              </span>
            ))}
          </div>
          <div className={`${WRAP} relative py-16 md:py-20`}>
            <Reveal>
              <div className="mx-auto max-w-3xl rounded-[28px] bg-white px-6 py-12 text-center shadow-[0_20px_48px_rgba(22,21,15,0.10)] md:px-12">
                <h1 className="text-4xl font-extrabold leading-[1.06] tracking-[-0.025em] md:text-[56px]">
                  Explore our growing library of integrations
                </h1>
                <p className="mx-auto mt-5 max-w-xl text-[17.5px] leading-relaxed text-ink-soft">
                  Browse the tools you can connect to Quarry with your own account, and see exactly what each connection does inside your tables.
                </p>
                <a href="#directory" className="mt-8 inline-flex rounded-full bg-ink px-6 py-3 text-[15px] font-semibold text-white transition hover:-translate-y-0.5">
                  Browse the directory <span aria-hidden className="ml-1">→</span>
                </a>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Directory */}
        <section id="directory" className={`${WRAP} scroll-mt-28 py-16 md:py-20`}>
          <Reveal>
            <Directory />
          </Reveal>
        </section>

        {/* How connecting works */}
        <section className={`${WRAP} pb-20 md:pb-24`}>
          <SectionHead
            eyebrow="Bring your own account"
            title={<>Your keys, <span className="text-ink-soft">your accounts, your bills</span></>}
            sub="Quarry never resells another provider's data as its own supply. When you connect a tool here, it is your account and your credits that run inside your tables."
          />
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              ["1 · Paste your key", "In Settings, open Connections and paste the API key or token from your own account. Keys are stored encrypted and never shown in full again."],
              ["2 · Status turns Connected", "The row flips to Connected only when a key is actually saved. Until then it honestly reads Disconnected, and nothing pretends otherwise."],
              ["3 · Use it in the table", "Connected sources appear inside your tables and waterfalls, spending your credits there. One table, one workflow, your choice of supply."],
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
          <SectionHead eyebrow="Questions" title="Integrations, answered" />
          <div className="mt-10">
            <Faq items={[
              ["Does Quarry charge extra for integrations?", "No. Connecting a tool is free. What you spend is your own plan or credits at that provider, plus Quarry credits only when a Quarry action runs."],
              ["Are these connections live for everyone?", "Each connection is yours alone: it exists when you paste your own key in Settings. This page lists what can be connected, not connections we hold on your behalf."],
              ["Why is a big provider not listed?", "Some tools only connect through an OAuth app review, or need several setup fields instead of one key. Those are deliberately second-wave, and generic webhooks cover many of them today."],
              ["Can I push results into my CRM automatically?", "Yes. Connect your CRM, then push enriched rows from any table, deduped by email before anything is written, so your CRM never fills with copies."],
            ]} />
          </div>
        </section>
      </main>
      <FinalCta />
      <Footer />
    </div>
  );
}
