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

const BLUEPRINT_TILES: Array<{ side: "left" | "right"; top: number; tint: string; glyph: string }> = [
  // Saturated tiles anchored in the side gutters OUTSIDE the centred
  // search card, Clay-style: full-colour tiles carrying a bold white
  // glyph. They used to be scattered across the whole hero on a 92px
  // grid, so the opaque card cut several of them in half.
  { side: "left", top: 108, tint: "bg-pop-peach text-white", glyph: "bolt" },
  { side: "left", top: 298, tint: "bg-pop-pink text-white", glyph: "link" },
  { side: "left", top: 488, tint: "bg-pop-purple text-white", glyph: "layers" },
  { side: "right", top: 108, tint: "bg-pop-blue text-white", glyph: "plug" },
  { side: "right", top: 298, tint: "bg-accent text-white", glyph: "db" },
  { side: "right", top: 488, tint: "bg-lime text-ink", glyph: "chat" },
];

const GLYPHS: Record<string, React.ReactNode> = {
  plug: <path d="M7 3v4M13 3v4M4 7h12v2.5A6 6 0 0 1 10 15.5 6 6 0 0 1 4 9.5V7z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />,
  bolt: <path d="M11 2L4.5 11H9l-1 7 6.5-9H10l1-7z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />,
  layers: <path d="M10 3l8 4-8 4-8-4 8-4zM2.5 11.5L10 15l7.5-3.5M2.5 15L10 18.5 17.5 15" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />,
  db: <><ellipse cx="10" cy="5" rx="7" ry="2.6" stroke="currentColor" strokeWidth="1.7" /><path d="M3 5v10c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V5M3 10c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6" stroke="currentColor" strokeWidth="1.7" /></>,
  link: <path d="M9.2 10.8l1.6-1.6M6.8 8.6l2-2a3.4 3.4 0 0 1 4.8 4.8l-2 2M13.2 11.4l-2 2a3.4 3.4 0 0 1-4.8-4.8l2-2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />,
  chat: <path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h11A1.5 1.5 0 0 1 17 4.5v7a1.5 1.5 0 0 1-1.5 1.5H10l-4 3.5V13H4.5A1.5 1.5 0 0 1 3 11.5v-7z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />,
};

export default function IntegrationsPage() {
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      <main>
        {/* Blueprint hero */}
        <section className="relative overflow-hidden" style={{ backgroundColor: "#efe9db", backgroundImage: "linear-gradient(rgba(22,21,15,0.085) 1px, transparent 1px), linear-gradient(90deg, rgba(22,21,15,0.085) 1px, transparent 1px)", backgroundSize: "92px 92px" }}>
          <div className="pointer-events-none absolute inset-0 hidden xl:block" aria-hidden>
            {BLUEPRINT_TILES.map((t, i) => (
              <span
                key={i}
                className={`absolute flex h-[92px] w-[92px] items-center justify-center ${t.tint}`}
                style={t.side === "left"
                  ? { left: "calc((100vw - 1280px) / 2 + 28px)", top: t.top }
                  : { right: "calc((100vw - 1280px) / 2 + 28px)", top: t.top }}
              >
                <svg viewBox="0 0 20 20" className="h-9 w-9" fill="none" aria-hidden>{GLYPHS[t.glyph]}</svg>
              </span>
            ))}
          </div>
          <div className={`${WRAP} relative py-16 md:py-20`}>
            <Reveal>
              <div className="mx-auto max-w-[960px] rounded-[10px] bg-white px-6 py-14 text-center ring-1 ring-black/5 md:px-12">
                <h1 className="text-4xl font-semibold leading-[1.06] tracking-[-0.025em] md:text-[64px]">
                  Explore our growing library of integrations
                </h1>
                <p className="mx-auto mt-5 max-w-xl text-[17.5px] leading-relaxed text-ink-soft">
                  Browse the tools you can connect to Quarry with your own account, and see exactly what each connection does inside your tables.
                </p>
                <a href="#directory" className="mt-8 inline-flex rounded-full bg-ink px-6 py-3 text-[15px] font-semibold text-white transition">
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
            title={<>Your keys,{" "}<span className="text-ink-soft">your accounts, your bills</span></>}
            sub="When you connect a tool here, it is your account and your credits that run inside your tables. Connections are always your own keys, under your own account."
          />
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              ["1 · Paste your key", "In Settings, open Connections and paste the API key or token from your own account. Keys are stored encrypted and never shown in full again."],
              ["2 · Status turns Connected", "The row flips to Connected only when a key is actually saved. Until then it honestly reads Disconnected, and nothing pretends otherwise."],
              ["3 · Use it in the table", "Connected sources appear inside your tables and waterfalls, spending your credits there. One table, one workflow, your choice of supply."],
            ].map(([t, b]) => (
              <Reveal key={t}>
                <div className="h-full rounded-[24px] bg-white p-7 ring-1 ring-line transition">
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
