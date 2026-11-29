"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import Reveal from "@/components/site/Reveal";

/* Homepage rebuilt to Clay's measured layout (Nov 2026 screenshot loop):
   hero scene + deep-green band, trusted mosaic card, prompt block, tabbed
   showcase, tinted feature mega-cards, infrastructure + building blocks,
   testimonial carousel, Learn grid, final CTA over landscape art.
   Type: Inter Tight, hero 84px, section heads 48-72px, body 17px. */

const WRAP = "mx-auto w-full max-w-[1328px] px-4 sm:px-6";

/* ---------- Trusted mosaic tiles (customer logos are placeholders by
   Ivy's decision — the REAL brand logos, self-hosted under
   public/logos/marquee/, in one consistent treatment: white tile, 22px
   radius, same hover behaviour everywhere. Each logo's display
   height is tuned so every mark carries the same optical weight: wide
   wordmarks sit lower, compact glyphs sit taller. */
const LOGOS: Record<string, { src: string; h: number }> = {
  Vanta: { src: "/logos/marquee/vanta.svg", h: 44 },
  Datadog: { src: "/logos/marquee/datadog.svg", h: 58 },
  Notion: { src: "/logos/marquee/notion.svg", h: 38 },
  Google: { src: "/logos/marquee/google.svg", h: 28 },
  Uber: { src: "/logos/marquee/uber.svg", h: 29 },
  Stripe: { src: "/logos/marquee/stripe.svg", h: 26 },
  Cursor: { src: "/logos/marquee/cursor.svg", h: 25 },
  HubSpot: { src: "/logos/marquee/hubspot.svg", h: 26 },
  Intercom: { src: "/logos/marquee/intercom.svg", h: 36 },
  Canva: { src: "/logos/marquee/canva.svg", h: 31 },
  Anthropic: { src: "/logos/marquee/anthropic.svg", h: 23 },
  Okta: { src: "/logos/marquee/okta.svg", h: 27 },
};

function LogoTile({ name, wide = false }: { name: string; wide?: boolean }) {
  const logo = LOGOS[name];
  return (
    <div
      className={`flex h-[104px] shrink-0 items-center justify-center rounded-[22px] bg-white px-6 transition duration-300 ${wide ? "w-[300px]" : "w-[196px]"}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logo.src}
        alt={name}
        draggable={false}
        style={{ height: logo.h }}
        className={`w-auto object-contain ${wide ? "max-w-[236px]" : "max-w-[148px]"}`}
      />
    </div>
  );
}

function StatTile({ big, label, wide = false }: { big: string; label: string; wide?: boolean }) {
  return (
    <div
      className={`flex h-[104px] shrink-0 flex-col items-start justify-center rounded-[22px] bg-white px-6 transition duration-300 ${wide ? "w-[300px]" : "w-[196px]"}`}
    >
      <span className="text-[32px] font-semibold leading-none tracking-tight">{big}</span>
      <span className="mt-1.5 text-[10px] font-semibold uppercase leading-tight tracking-[0.12em] text-ink-soft">{label}</span>
    </div>
  );
}

/* ---------- Small product-table mock used inside the showcase ---------- */
function TableMock({ title, badge, rows }: { title: string; badge: string; rows: Array<[string, string, string]> }) {
  return (
    <div aria-hidden className="w-full rounded-[22px] bg-white p-5 text-left md:p-6 pointer-events-none">
      <div className="mb-3 flex items-center gap-2 text-xs text-ink-soft">
        <Image src="/brand/quarry-mark.webp" alt="" width={18} height={18} className="h-[18px] w-[18px]" />
        <span className="text-[13px] font-semibold text-ink">{title}</span>
        <span className="ml-auto rounded-full bg-cream-dark px-2.5 py-0.5 text-[11px] font-medium">{badge}</span>
      </div>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {["All rows", "Verified only", "Saved results", "+ Add column"].map((chip) => (
          <span key={chip} className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium ${chip.startsWith("+") ? "border border-dashed border-line text-green" : "bg-cream text-ink-soft ring-1 ring-line"}`}>{chip}</span>
        ))}
      </div>
      <table className="w-full text-[13.5px]">
        <thead>
          <tr className="border-b border-line text-left text-[11.5px] uppercase tracking-wide text-ink-soft">
            <th className="py-2 pr-3 font-medium">Name</th>
            <th className="py-2 pr-3 font-medium">Work email</th>
            <th className="py-2 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-b border-line/60 last:border-0">
              <td className="py-2.5 pr-3 font-medium">{r[0]}</td>
              <td className="py-2.5 pr-3 text-ink-soft">{r[1]}</td>
              <td className="py-2.5">
                <span className={`pill ${r[2] === "Verified" ? "pill-green" : r[2] === "Cached" ? "pill-cache" : "pill-yellow"}`}>{r[2]}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex items-center gap-2 border-t border-line/70 pt-3 text-[12px] text-ink-soft">
        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
        Every row shows where its data came from, and what it cost.
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="site-page min-h-screen bg-white">
      <Nav />
      <Hero />
      <Mosaic />
      <Showcase />
      <PromptBlock />
      <FeatureCards />
      <Infrastructure />
      <Testimonials />
      <Learn />
      <FinalCta />
    </div>
  );
}

/* ================================ HERO ================================ */
function Hero() {
  return (
    <header className="band-gradient relative">
      {/* Scene: our strata landscape as a living loop, in the position Clay
          puts its scene. The band gradient is the header's own background
          and the scene is masked out over its lower stretch, so artwork and
          band read as one continuous piece — no pasted-rectangle edge at
          any viewport width. The still sits underneath as the poster /
          fallback (and is what reduced-motion visitors get). */}
      <div className="relative h-[440px] overflow-hidden [mask-image:linear-gradient(to_bottom,black_52%,transparent_98%)] [-webkit-mask-image:linear-gradient(to_bottom,black_52%,transparent_98%)] md:h-[520px]">
        <Image src="/art/hero-landscape.png" alt="A clay quarry of layered strata with a clay grid table at its heart" fill priority className="object-cover object-[50%_42%]" sizes="100vw" />
        <video className="hero-video absolute inset-0 h-full w-full object-cover object-[50%_42%]" autoPlay muted loop playsInline poster="/art/hero-landscape.png" preload="auto" aria-hidden="true">
          <source src="/art/hero-loop.webm" type="video/webm" />
          <source src="/art/hero-loop.mp4" type="video/mp4" />
        </video>
      </div>
      {/* Deep-green band: headline left, paragraph + CTAs right (Clay's split). */}
      <div className="relative">
        <div className={`${WRAP} grid gap-10 pb-44 pt-14 md:pt-16 lg:grid-cols-[1.2fr_1fr] lg:gap-16`}>
          <h1 className="text-[56px] font-semibold leading-[1.02] tracking-[-0.03em] text-[#fefdfb] md:text-[84px]">
            Every source.
            <br />
            One table.
          </h1>
          <div className="max-w-[440px] lg:justify-self-end">
            <p className="text-[20px] leading-snug text-white/95 md:text-[22px]">
              Quarry finds the people you want to sell to, fills in their work emails, and can turn a row into a booked call or a held meeting.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/signup" className="cta-cream rounded-full bg-white px-6 py-3 text-[16px] font-semibold text-ink">
                Start free trial <span aria-hidden>→</span>
              </Link>
              <Link href="/contact" className="rounded-full bg-lime px-6 py-3 text-[16px] font-semibold text-ink transition-[background-color] duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-[#c2d63d]">
                Get a demo <span aria-hidden>→</span>
              </Link>
            </div>
            <div className="mt-6 flex items-center gap-2.5 text-[13.5px] text-white/80">
              <span>or start from a sample table</span>
              {["/art/icon-find-people.webp", "/art/icon-find-companies.webp", "/art/icon-verified-email.webp"].map((s) => (
                <span key={s} className="block h-7 w-7 overflow-hidden rounded-full ring-2 ring-white/40">
                  <Image src={s} alt="" width={56} height={56} className="h-full w-full object-cover" />
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

/* =============================== MOSAIC =============================== */
type MosaicTile =
  | { kind: "logo"; name: string; wide?: boolean }
  | { kind: "stat"; big: string; label: string; wide?: boolean };

const ROW_A: MosaicTile[] = [
  { kind: "logo", name: "Vanta" },
  { kind: "stat", big: "0.1", label: "Credits per search row" },
  { kind: "logo", name: "Datadog", wide: true },
  { kind: "logo", name: "Notion" },
  { kind: "logo", name: "Google" },
  { kind: "stat", big: "£99", label: "25 verified leads, UK pack", wide: true },
  { kind: "logo", name: "Uber" },
  { kind: "logo", name: "Stripe" },
];
const ROW_B: MosaicTile[] = [
  { kind: "logo", name: "Cursor" },
  { kind: "logo", name: "HubSpot" },
  { kind: "stat", big: "0", label: "Charged when nothing is found", wide: true },
  { kind: "logo", name: "Intercom", wide: true },
  { kind: "logo", name: "Canva" },
  { kind: "logo", name: "Anthropic", wide: true },
  { kind: "stat", big: "1", label: "Balance for everything" },
  { kind: "logo", name: "Okta" },
];

function MosaicRow({ tiles, prefix }: { tiles: MosaicTile[]; prefix: string }) {
  return (
    <>
      {tiles.map((t, i) =>
        t.kind === "logo"
          ? <LogoTile key={`${prefix}-${i}`} name={t.name} wide={t.wide} />
          : <StatTile key={`${prefix}-${i}`} big={t.big} label={t.label} wide={t.wide} />
      )}
    </>
  );
}

function Mosaic() {
  return (
    <section className={`${WRAP} relative z-10 -mt-32`}>
      <Reveal>
        <div className="marquee-paused overflow-hidden rounded-[40px] bg-[#f3efe3] px-0 py-10 ring-1 ring-black/5">
          <p className="mx-auto max-w-[560px] px-6 text-center text-[24px] leading-snug text-ink/70 md:text-[26px]">
            Trusted by sales teams of all sizes. Inspired by our{" "}<span className="font-semibold text-ink">customers</span>. Built with love.
          </p>
          <div className="relative mt-9 space-y-4 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
            {/* Each track holds exactly two copies of its row (unique keys
                per copy) so the translateX(-50%) loop is seamless. */}
            <div className="marquee-track flex w-max gap-4 pr-4">
              <MosaicRow tiles={ROW_A} prefix="a1" />
              <MosaicRow tiles={ROW_A} prefix="a2" />
            </div>
            <div className="marquee-track marquee-rev marquee-track-fast flex w-max gap-4 pr-4">
              <MosaicRow tiles={ROW_B} prefix="b1" />
              <MosaicRow tiles={ROW_B} prefix="b2" />
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/* ============================ PROMPT BLOCK ============================ */
const PROMPT_IDEAS = [
  "Find every engineering firm in the North West…",
  "Fill in work emails for this list of people…",
  "Book discovery calls with HR directors…",
  "Build a table of every roofing company in Leeds…",
  "Check these 200 email addresses for me…",
];
const PROMPT_CHIPS = ["Find people data", "Find company data", "Fill in missing details", "Book meetings"];

function PromptBlock() {
  const [text, setText] = useState("");
  const [phrase, setPhrase] = useState("");
  useEffect(() => {
    let idea = 0, char = 0, deleting = false, timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const full = PROMPT_IDEAS[idea];
      if (!deleting) {
        char++;
        setPhrase(full.slice(0, char));
        if (char === full.length) { deleting = true; timer = setTimeout(tick, 2100); return; }
        timer = setTimeout(tick, 46);
      } else {
        char--;
        setPhrase(full.slice(0, char));
        if (char === 0) { deleting = false; idea = (idea + 1) % PROMPT_IDEAS.length; timer = setTimeout(tick, 350); return; }
        timer = setTimeout(tick, 22);
      }
    };
    timer = setTimeout(tick, 400);
    return () => clearTimeout(timer);
  }, []);
  return (
    <section className={`${WRAP} pt-24`}>
      <Reveal>
        <h2 className="text-center text-[40px] font-semibold tracking-[-0.02em] md:text-[48px]">What do you want to build?</h2>
        <div className="mx-auto mt-8 max-w-[820px] rounded-[28px] bg-white p-5 ring-1 ring-black/5">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            placeholder={phrase}
            className="w-full resize-none bg-transparent text-[19px] leading-relaxed outline-none placeholder:text-ink/35"
          />
          <div className="mt-2 flex items-end justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {PROMPT_CHIPS.map((c) => (
                <button key={c} onClick={() => setText(c)} className="rounded-full bg-cream px-3.5 py-1.5 text-[13.5px] font-medium ring-1 ring-line transition duration-150 hover:bg-cream-dark">
                  {c}
                </button>
              ))}
            </div>
            <Link href="/signup" aria-label="Build it" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-white transition duration-200 hover:bg-black">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden><path d="M12 19V5m-6 6 6-6 6 6" /></svg>
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/* ============================== SHOWCASE ============================== */
const TABS = ["Tables", "Find", "Find emails", "Credits", "Upgrades", "API", "Security"] as const;
type Tab = (typeof TABS)[number];
const TAB_TINT: Record<Tab, string> = {
  Tables: "bg-tint-blue", Find: "bg-tint-peach", "Find emails": "bg-tint-lime", Credits: "bg-tint-pink",
  Upgrades: "bg-tint-purple", API: "bg-tint-blue", Security: "bg-tint-peach",
};
const TAB_SUB: Record<Tab, string> = {
  Tables: "Every list you build lives in one place.",
  Find: "Find every account in your market in one place.",
  "Find emails": "We check source after source until one has it.",
  Credits: "One balance pays for data, calls and meetings.",
  Upgrades: "Turn rows into booked calls and held meetings.",
  API: "Build on Quarry with your own tools and agents.",
  Security: "Your data stays yours, and sample data is labelled.",
};
const TAB_MOCK: Record<Tab, { title: string; badge: string; rows: Array<[string, string, string]>; a: [string, string]; b: string; stats: Array<[string, string]> }> = {
  Tables: { title: "UK Engineering Employers - NW", badge: "Filling in details… 98%", rows: [["Sarah Whitfield", "sarah.whitfield@…", "Verified"], ["James O'Connell", "james.oconnell@…", "Cached"], ["Priya Kaur", "priya.kaur@…", "Checking"], ["Tom Ellery", "tom.ellery@…", "Verified"], ["Amelia Hart", "amelia.hart@…", "Verified"]], a: ["One table", "Same columns for every source"], b: "Statuses pair colour with words", stats: [["Rows in table", "248"], ["Columns filled", "96%"], ["Credits used", "31.5"]] },
  Find: { title: "Find companies - Engineering, NW", badge: "1,240 companies match", rows: [["Northgate Engineering", "Manchester", "Verified"], ["Pennine Construction", "Leeds", "Verified"], ["Forge & Beam", "Sheffield", "Cached"], ["Atlas Fabrications", "Bolton", "Verified"], ["Ribble Structures", "Preston", "Checking"]], a: ["See the count first", "Matches shown before you spend"], b: "Filter by industry, size and area", stats: [["Companies matched", "1,240"], ["After your filters", "312"], ["Cost to add all", "31.2 credits"]] },
  "Find emails": { title: "Work emails - checked everywhere", badge: "Stop at the first hit", rows: [["Sarah Whitfield", "sarah.whitfield@…", "Verified"], ["James O'Connell", "james.oconnell@…", "Verified"], ["Priya Kaur", "priya.kaur@…", "Cached"], ["Tom Ellery", "tom.ellery@…", "Checking"], ["Amelia Hart", "amelia.hart@…", "Verified"]], a: ["1 credit per email", "No charge when nobody has it"], b: "Saved results cost 0.5 credits", stats: [["People checked", "248"], ["Emails found", "212"], ["Charged on a miss", "0"]] },
  Credits: { title: "Credit movements", badge: "Every movement written down", rows: [["Find work email", "-1 credit", "Verified"], ["Verify email", "-0.1 credits", "Verified"], ["Saved result", "-0.5 credits", "Cached"], ["Find companies", "-0.1 credits", "Verified"], ["Top-up pack", "+1,000 credits", "Verified"]], a: ["One balance", "Searches, emails, calls, meetings"], b: "Your balance always explains itself", stats: [["Balance", "2,150"], ["Spent this week", "184.6"], ["Refunds recorded", "2"]] },
  Upgrades: { title: "Upgrade orders", badge: "Charge is final only when held", rows: [["Discovery call", "2,250 credits", "Checking"], ["Held meeting", "3,990 credits", "Verified"], ["Discovery call", "2,250 credits", "Cached"], ["Held meeting", "3,990 credits", "Verified"], ["Discovery call", "2,250 credits", "Checking"]], a: ["Booked is not held", "You pay the full price at Held"], b: "7-day dispute window on meetings", stats: [["Orders open", "3"], ["Calls booked", "12"], ["Meetings held", "9"]] },
  API: { title: "API and CLI", badge: "Usage counted like the app", rows: [["Workspace key", "Shown once, stored hashed", "Verified"], ["CLI", "Same actions as the app", "Verified"], ["Webhooks", "Order updates as they happen", "Checking"], ["Rate limits", "Shown in the response", "Verified"], ["Usage", "Counted in the same balance", "Verified"]], a: ["One key per workspace", "Agents can build tables too"], b: "Docs cover every action", stats: [["Calls this week", "1,842"], ["Keys active", "1"], ["Errors", "0"]] },
  Security: { title: "Security basics", badge: "Sample data is labelled", rows: [["Passwords", "Hashed, never stored plain", "Verified"], ["Sessions", "httpOnly cookies", "Verified"], ["Sample results", "Marked as sample data", "Verified"], ["Provider keys", "Shown only as a mask", "Verified"], ["Card numbers", "Never stored", "Verified"]], a: ["Keys stay secret", "Provider keys never in the repo"], b: "Every credit movement recorded", stats: [["Keys stored", "Masked"], ["Passwords", "Hashed"], ["Sample rows", "Labelled"]] },
};

function Showcase() {
  const [tab, setTab] = useState<Tab>("Tables");
  const [paused, setPaused] = useState(false);
  const idx = useRef(0);
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      idx.current = (idx.current + 1) % TABS.length;
      setTab(TABS[idx.current]);
    }, 6000);
    return () => clearInterval(t);
  }, [paused]);
  const mock = TAB_MOCK[tab];
  return (
    <section className={`${WRAP} pt-24`} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <Reveal>
        <h2 className="text-center text-[52px] font-semibold leading-[1.05] tracking-[-0.03em] md:text-[72px]">
          Sales teams
          <br />
          <span className="text-ink/45">build on Quarry</span>
        </h2>
        <p className="mx-auto mt-5 min-h-[30px] max-w-[560px] text-center text-[20px] text-ink-soft">{TAB_SUB[tab]}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => { idx.current = TABS.indexOf(t); setTab(t); }}
              className={`rounded-full px-4 py-2 text-[15px] font-medium ring-1 ring-line transition duration-200 ${tab === t ? `${TAB_TINT[t]} font-semibold ring-transparent` : "bg-white hover:bg-cream-dark"}`}
            >
              {t}
            </button>
          ))}
        </div>
        <div key={tab} className={`tab-in relative mt-6 overflow-hidden rounded-[32px] p-5 transition-colors duration-500 md:p-10 ${TAB_TINT[tab]}`}>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_272px]">
            <TableMock title={mock.title} badge={mock.badge} rows={mock.rows} />
            <div className="flex flex-col gap-5">
              <div className="rounded-[12px] bg-white p-5">
                <div className="text-[15px] font-semibold">{mock.a[0]}</div>
                <p className="mt-1 text-[13px] leading-snug text-ink-soft">{mock.a[1]}</p>
              </div>
              <div className="rounded-[12px] bg-white p-5">
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">This run</div>
                <dl className="mt-3 space-y-2.5">
                  {mock.stats.map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-between gap-3 text-[14px]">
                      <dt className="text-ink-soft">{k}</dt>
                      <dd className="font-semibold">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-ink px-4 py-2 text-[13px] font-medium text-white">{mock.b}</span>
            <div className="flex min-w-[240px] flex-1 items-center gap-3 rounded-full bg-white/70 py-2 pl-4 pr-3 ring-1 ring-black/5">
              <span className="whitespace-nowrap text-[12.5px] font-medium text-ink-soft">Results write straight back into the table</span>
              <span className="h-1.5 min-w-[60px] flex-1 overflow-hidden rounded-full bg-ink/10">
                <span className="block h-full w-[86%] rounded-full bg-accent" />
              </span>
              <span className="text-[12.5px] font-semibold">86%</span>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/* ============================ FEATURE CARDS =========================== */
const FEATURES: Array<{
  eyebrow: string; tint: string; accent: string; dot: string; h1: string; h2: string; body: string;
  proof: string; marks: string[]; art: string; cta: [string, string]; alt: [string, string];
}> = [
  {
    eyebrow: "Data", tint: "bg-tint-blue", accent: "text-pop-blue", dot: "bg-pop-blue",
    h1: "The fastest way", h2: "to fill a table",
    body: "Find companies and people, then fill in work emails, check them, and add any missing details. You see the price in credits before you run anything.",
    proof: "Recruitment agencies build a client list in one sitting.", marks: ["Uber", "Stripe", "Vanta"],
    art: "/art/icon-find-companies.webp", cta: ["Find companies", "/find-companies"], alt: ["See how it works", "/waterfall-enrichment"],
  },
  {
    eyebrow: "Find emails", tint: "bg-tint-lime", accent: "text-pop-lime", dot: "bg-pop-lime",
    h1: "We keep checking", h2: "until one source has it",
    body: "One column, and we check many sources one by one. We stop at the first result, and a check that finds nothing is never charged.",
    proof: "Saved results are cheaper the second time, at 0.5 credits.", marks: ["Figma", "Cursor", "Notion"],
    art: "/art/feature-email-scene.webp", cta: ["Find emails", "/waterfall-enrichment"], alt: ["See pricing", "/pricing"],
  },
  {
    eyebrow: "Credits", tint: "bg-tint-peach", accent: "text-pop-peach", dot: "bg-pop-peach",
    h1: "One balance,", h2: "one bill",
    body: "Monthly credits plus top-ups in a single balance. A search costs 0.1 credits a row, a checked email 0.1, a held meeting 3,990. You always know the price first.",
    proof: "Every movement is written down, with its reason.", marks: ["HubSpot", "Intercom", "Canva"],
    art: "/art/icon-credits.webp", cta: ["See pricing", "/pricing"], alt: ["Read the FAQ", "/faq"],
  },
  {
    eyebrow: "Upgrades", tint: "bg-tint-pink", accent: "text-pop-pink", dot: "bg-pop-pink",
    h1: "From rows", h2: "to meetings",
    body: "When a list is not enough, turn selected people into a booked discovery call or a held meeting, tracked like an order from start to finish.",
    proof: "The charge is only final when the meeting is held.", marks: ["Okta", "Ramp", "Google"],
    art: "/art/icon-booked-meeting.webp", cta: ["See upgrade pricing", "/pricing"], alt: ["Talk to us", "/contact"],
  },
  {
    eyebrow: "Audiences", tint: "bg-tint-purple", accent: "text-pop-purple", dot: "bg-pop-purple",
    h1: "Save the lists", h2: "that work",
    body: "Keep the people and companies you have already found as a saved audience, then reuse them in any table. Nothing you already paid to find is ever charged for twice.",
    proof: "A saved audience costs nothing to keep.", marks: ["Notion", "Canva", "Ramp"],
    art: "/art/icon-find-people.webp", cta: ["See audiences", "/audiences"], alt: ["Find people", "/find-people"],
  },
  {
    eyebrow: "API and CLI", tint: "bg-tint-blue", accent: "text-pop-blue", dot: "bg-pop-blue",
    h1: "Your agents", h2: "can dig too",
    body: "Every action in the app is available through the API and the CLI, with one key per workspace. Usage is counted exactly like the app, in the same credit balance.",
    proof: "Docs cover every action, end to end.", marks: ["Stripe", "Vanta", "Okta"],
    art: "/art/icon-trust-shield.webp", cta: ["See the agent plugin", "/agent-plugin"], alt: ["Read the docs", "/docs"],
  },
];

function FeatureCards() {
  return (
    <section className={`${WRAP} space-y-5 pt-24`}>
      {FEATURES.map((f) => (
        <Reveal key={f.eyebrow}>
          <article className={`grid items-center gap-8 rounded-[36px] p-7 transition duration-300 md:grid-cols-2 md:p-12 ${f.tint}`}>
            <div>
              <span className="inline-flex items-center rounded-full bg-white px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-ink">
                {f.eyebrow}
              </span>
              <h3 className="mt-5 text-[36px] font-semibold leading-[1.06] tracking-[-0.025em] md:text-[48px]">
                {f.h1}{" "}<span className="text-ink/45">{f.h2}</span>
              </h3>
              <p className="mt-4 max-w-[480px] text-[17px] leading-relaxed text-ink/75">{f.body}</p>
              <div className="mt-6 flex flex-wrap items-center gap-2">
                {f.marks.map((m) => (
                  <span key={m} className="rounded-full bg-white px-3 py-1 text-[12.5px] font-semibold text-ink/55 ring-1 ring-black/5">{m}</span>
                ))}
                <span className="text-[13.5px] text-ink/60">{f.proof}</span>
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href={f.cta[1]} className="rounded-full bg-ink px-5 py-2.5 text-[15px] font-semibold text-white transition duration-200 hover:bg-black">
                  {f.cta[0]}
                </Link>
                <Link href={f.alt[1]} className="rounded-full bg-white px-5 py-2.5 text-[15px] font-semibold ring-1 ring-black/10 transition duration-200">
                  {f.alt[0]}
                </Link>
              </div>
            </div>
            <div className="group relative h-[280px] overflow-hidden rounded-[28px] bg-cream md:h-[340px]">
              <Image src={f.art} alt="" fill className="object-cover" sizes="(max-width: 768px) 100vw, 560px" />
            </div>
          </article>
        </Reveal>
      ))}
    </section>
  );
}

/* =========================== INFRASTRUCTURE =========================== */
const BLOCKS: Array<{ art: string; title: string; line: string; href: string }> = [
  { art: "/art/card-tables.webp", title: "Tables", line: "Every source lands in one shared table.", href: "/tables" },
  { art: "/art/card-find.webp", title: "Find", line: "Companies and people, filtered your way.", href: "/find-people" },
  { art: "/art/card-find-emails.webp", title: "Find emails", line: "Checked source after source until one has it.", href: "/waterfall-enrichment#find-emails" },
  { art: "/art/card-check-emails.webp", title: "Check emails", line: "Every address checked before you send. 0.1 credits each.", href: "/waterfall-enrichment#check-emails" },
  { art: "/art/card-fill-details.webp", title: "Fill in details", line: "Enrichment for companies and people, per row.", href: "/waterfall-enrichment#fill-in-details" },
  { art: "/art/card-credits.webp", title: "Credits", line: "One balance for data, calls and meetings.", href: "/pricing#packs" },
  { art: "/art/card-upgrades.webp", title: "Upgrades", line: "Rows become booked calls and held meetings.", href: "/use-cases/booked-discovery-calls" },
  { art: "/art/card-api-cli.webp", title: "API and CLI", line: "Same actions, scripted from your terminal.", href: "/agent-plugin" },
];

function Infrastructure() {
  return (
    <section className={`${WRAP} pt-24`}>
      <Reveal>
        <h2 className="text-center text-[40px] font-semibold tracking-[-0.02em] md:text-[48px]">
          Start with what{" "}<span className="text-ink/45">you need today</span>
        </h2>
        <div className="group relative mt-10 h-[280px] overflow-hidden rounded-[36px] md:h-[380px]">
          <Image src="/art/hero-grid.webp" alt="A clay quarry of layered strata terraces arranged like the rows of a table, seen from above" fill className="object-cover" sizes="1280px" />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {BLOCKS.map((b) => (
            <Link key={b.title} href={b.href} className="group block cursor-pointer overflow-hidden rounded-[24px] bg-white ring-1 ring-black/5 transition-[background-color] duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-[#faf7ee] focus-visible:bg-[#faf7ee] focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-[3px] focus-visible:outline-ink">
              <div className="relative aspect-[16/10] overflow-hidden">
                <Image src={b.art} alt="" fill className="object-cover transition-transform duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] group-hover:scale-[1.04] group-focus-visible:scale-[1.04]" sizes="(max-width: 768px) 50vw, 300px" />
              </div>
              <div className="p-5">
                <h3 className="flex items-center gap-1.5 text-[16.5px] font-semibold">
                  {b.title}
                  <span aria-hidden className="inline-block -translate-x-1 opacity-0 transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">→</span>
                </h3>
                <p className="mt-1 text-[14px] leading-snug text-ink-soft">{b.line}</p>
              </div>
            </Link>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

/* ============================ TESTIMONIALS ============================ */
/* PLACEHOLDER PEOPLE - Ivy's instruction (29 Nov 2026): stock photos, placeholder
   names and quotes fill the carousel until Ivy writes the real copy. Portraits are
   graded toward the site palette with .photo-grade and .photo-veil (see globals.css).
   Layout cloned from Clay's "Hear from the teams" film strip (measured from the
   29 Nov captures): centred 48px heading, one large 16:9 story card centred in a
   full-bleed strip, neighbours peeking in from both screen edges, ~500ms slide.
   HONESTY: there are no customer films, so there is no play button and nothing
   pretends to be a video - the centre card's "Read story" control is real: it
   opens that person's full quote in an overlay on the card. */
const TESTIMONIALS = [
  { photo: "/art/portraits/women-44.jpg", quote: "We built our client list for the whole North West in one afternoon. The price was on screen before we ran anything.", name: "Emma Clarke", role: "Director, Engineering Recruitment" },
  { photo: "/art/portraits/men-32.jpg", quote: "One balance for data and meetings is the part I keep coming back to. No second bill, no second tool.", name: "Daniel Osei", role: "Head of Sales, B2B Software" },
  { photo: "/art/portraits/women-68.jpg", quote: "The checks that find nothing cost nothing. That one rule changed how much we trust the numbers.", name: "Laura Bennett", role: "Founder, Construction Staffing" },
  { photo: "/art/portraits/men-75.jpg", quote: "We went from a spreadsheet of names to a held meeting in the same table. The order status told us where everything stood.", name: "Tomas Rivera", role: "Growth Lead, Tech Services" },
  { photo: "/art/portraits/women-12.jpg", quote: "Every credit movement has a reason written next to it. My finance team stopped asking questions.", name: "Priya Nair", role: "Operations Manager, Agency Group" },
  { photo: "/art/portraits/men-85.jpg", quote: "Saved results cost half. Our second pass over any list is almost free, and the table just fills in.", name: "Jack Morrison", role: "Sales Director, Industrial Supplies" },
];

const FILM_GAP = 20;

function Testimonials() {
  const count = TESTIMONIALS.length;
  /* Track positions include one clone at each end ([last, ...all, first]) so a
     neighbour peeks in from BOTH edges at every stop, like Clay's strip. `pos`
     is the track position (1..count are the real slides); `index` is the real
     testimonial the counter and captions talk about. */
  const [pos, setPos] = useState(1);
  const [snap, setSnap] = useState(false);
  const [story, setStory] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [dragX, setDragX] = useState<number | null>(null);
  const [slideW, setSlideW] = useState(0);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ x: number; moved: boolean } | null>(null);
  const snapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const index = (((pos - 1) % count) + count) % count;
  const slides = [TESTIMONIALS[count - 1], ...TESTIMONIALS, TESTIMONIALS[0]];
  const realIndex = (p: number) => (((p - 1) % count) + count) % count;

  const scheduleSnap = (clonePos: number) => {
    snapTimer.current = setTimeout(() => {
      setSnap(true);
      setPos(clonePos === 0 ? count : 1);
      requestAnimationFrame(() => requestAnimationFrame(() => setSnap(false)));
    }, 560);
  };
  const step = (dir: 1 | -1) => {
    setStory(null);
    if (snapTimer.current) clearTimeout(snapTimer.current);
    /* If a previous step is still sitting on a clone waiting to snap,
       normalise first so rapid clicks can never run off the track. */
    const from = pos === 0 ? count : pos === count + 1 ? 1 : pos;
    if (from !== pos) {
      setSnap(true);
      setPos(from);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        setSnap(false);
        const next = from + dir;
        setPos(next);
        if (next === 0 || next === count + 1) scheduleSnap(next);
      }));
      return;
    }
    const next = from + dir;
    setPos(next);
    if (next === 0 || next === count + 1) scheduleSnap(next);
  };
  const goTo = (i: number) => { setStory(null); setSnap(false); setPos(i + 1); };

  /* Measure the slide so the active card sits exactly in the middle of the
     viewport-wide strip, neighbours peeking at both edges. */
  useEffect(() => {
    const measure = () => {
      const el = trackRef.current?.children[0] as HTMLElement | undefined;
      if (el) setSlideW(el.offsetWidth);
    };
    measure();
    const raf = requestAnimationFrame(() => setReady(true));
    window.addEventListener("resize", measure);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", measure); };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  /* Gentle auto-advance, Clay-calm: stops for hover, focus, drag, an open
     story, and reduced motion. */
  useEffect(() => {
    if (paused || dragX !== null || story !== null || reduced) return;
    const t = setInterval(() => step(1), 6500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, dragX, story, reduced, pos]);

  useEffect(() => {
    if (story === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setStory(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [story]);

  const baseX = slideW ? (typeof window !== "undefined" ? window.innerWidth : 0) / 2 - slideW / 2 - pos * (slideW + FILM_GAP) : 0;
  const x = baseX + (dragX ?? 0);
  const animate = ready && !snap && dragX === null && !reduced;

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    dragStart.current = { x: e.clientX, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragStart.current) return;
    const dx = e.clientX - dragStart.current.x;
    if (Math.abs(dx) > 4) dragStart.current.moved = true;
    setDragX(dx);
  };
  const onPointerUp = () => {
    if (!dragStart.current) return;
    const dx = dragX ?? 0;
    dragStart.current = null;
    setDragX(null);
    if (dx <= -60) step(1);
    else if (dx >= 60) step(-1);
  };

  const active = TESTIMONIALS[index];

  return (
    <section className="pb-6 pt-28" aria-roledescription="carousel" aria-label="Customer stories">
      <Reveal>
        <div className={`${WRAP} text-center`}>
          <h2 className="text-[40px] font-semibold tracking-[-0.02em] md:text-[48px]">
            Hear it from{" "}<span className="text-ink/45">the teams using it</span>
          </h2>
        </div>

        <div
          className="relative mt-12 cursor-grab overflow-hidden active:cursor-grabbing"
          tabIndex={0}
          role="group"
          aria-label="Story strip. Use the left and right arrow keys to move between stories."
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
            if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
          }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div
            ref={trackRef}
            className="flex"
            style={{
              gap: FILM_GAP,
              transform: `translateX(${x}px)`,
              transition: animate ? "transform .5s cubic-bezier(.075,.82,.165,1)" : "none",
            }}
          >
            {slides.map((t, p) => {
              const ti = realIndex(p);
              const isActive = p === pos;
              return (
                <article
                  key={`${t.name}-${p}`}
                  aria-hidden={!isActive}
                  className="relative aspect-[3/2] w-[86vw] max-w-[1184px] shrink-0 select-none overflow-hidden rounded-[24px] ring-1 ring-black/5 min-[640px]:aspect-[16/9]"
                >
                  <Image src={t.photo} alt="" fill draggable={false} className="photo-grade object-cover object-[50%_18%]" sizes="(max-width: 640px) 86vw, 1184px" />
                  <div className="photo-veil absolute inset-0" />
                  <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/45 to-transparent" />
                  <div className="absolute bottom-0 left-0 p-6 text-white sm:p-8">
                    <div className="text-[16px] font-semibold sm:text-[17px]">{t.name}</div>
                    <div className="text-[13.5px] text-white/75">{t.role}</div>
                  </div>
                  {isActive && story !== ti && (
                    <button
                      onClick={() => setStory(ti)}
                      aria-label={`Read ${t.name}'s story`}
                      className="absolute left-1/2 top-1/2 flex h-12 -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 rounded-[16px] bg-white/90 pl-4 pr-5 text-[15px] font-semibold text-ink shadow-[0_10px_36px_rgba(0,0,0,0.28)] backdrop-blur transition duration-300 [transition-timing-function:cubic-bezier(.075,.82,.165,1)] hover:bg-white"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden className="text-green">
                        <path d="M4.5 6.5h5v5.2c0 3-1.9 5.1-4.4 6l-.8-1.6c1.3-.8 2-1.7 2.1-2.9H4.5v-6.7zm10 0h5v5.2c0 3-1.9 5.1-4.4 6l-.8-1.6c1.3-.8 2-1.7 2.1-2.9h-1.9V6.5z" />
                      </svg>
                      Read story
                    </button>
                  )}
                  {isActive && story === ti && (
                    <div role="dialog" aria-label={`${t.name}'s story`} className="absolute inset-0 flex flex-col justify-center bg-[#fffdf9]/[.97] p-7 sm:p-12">
                      <button
                        onClick={() => setStory(null)}
                        aria-label="Close story"
                        className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-line transition duration-200 hover:bg-cream-dark"
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden><path d="M5 5l14 14M19 5L5 19" /></svg>
                      </button>
                      <p className="max-w-[620px] text-[22px] font-medium leading-snug tracking-[-0.01em] sm:text-[30px]">&ldquo;{t.quote}&rdquo;</p>
                      <div className="mt-7 text-[15.5px] font-semibold">{t.name}</div>
                      <div className="text-[14px] text-ink-soft">{t.role}</div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>

        <div className={`${WRAP} mt-8 flex items-center justify-center gap-4`}>
          <button aria-label="Previous story" onClick={() => step(-1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-white ring-1 ring-line transition duration-200 hover:bg-cream-dark">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden><path d="M19 12H5m6-6-6 6 6 6" /></svg>
          </button>
          <span className="min-w-[52px] text-center text-[14px] font-medium tabular-nums text-ink-soft" aria-live="polite">
            {index + 1} / {count}
          </span>
          <button aria-label="Next story" onClick={() => step(1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-white ring-1 ring-line transition duration-200 hover:bg-cream-dark">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
          </button>
          <span className="sr-only">{active.name}, {active.role}</span>
        </div>
      </Reveal>
    </section>
  );
}

/* ================================ LEARN =============================== */
const LEARN = [
  {
    img: "/art/spot.png", tag: "Compare", title: "Quarry vs Clay: one credit balance vs actions plus data credits", href: "/blog/quarry-vs-clay",
    excerpt: "Clay splits its bill into actions and data credits and charges per seat. Quarry runs everything, searches, emails, even held meetings, from a single credit balance, priced per result.",
  },
  {
    img: "/art/icon-find-people.webp", tag: "How it works", title: "How checking source after source works", href: "/blog/how-waterfall-enrichment-works",
    excerpt: "One column, many sources in sequence, stop at the first hit. Why source-by-source checks find more emails than any single provider, and why you should only pay for the hit.",
  },
  {
    img: "/art/icon-credits.webp", tag: "Pricing", title: "Pay per result, not per seat", href: "/blog/pay-per-result-not-per-seat",
    excerpt: "Seat pricing charges you for the people on your team. Result pricing charges you for the thing you actually wanted: a verified email, a booked call, a meeting that happened.",
  },
];

function Learn() {
  const [featured, ...rest] = LEARN;
  return (
    <section className={`${WRAP} pt-24`}>
      <Reveal>
        <div className="flex items-end justify-between">
          <h2 className="text-[40px] font-semibold tracking-[-0.02em] md:text-[48px]">Learn</h2>
          <Link href="/blog" className="pb-1 text-[15.5px] font-semibold text-green hover:underline">View all articles</Link>
        </div>
        <Link href={featured.href} className="group mt-8 grid overflow-hidden rounded-[26px] bg-white ring-1 ring-black/5 transition duration-300 md:grid-cols-2">
          <div className="relative h-[240px] overflow-hidden bg-cream md:h-[320px]">
            <Image src={featured.img} alt="" fill className="object-cover" sizes="(max-width: 768px) 100vw, 640px" />
          </div>
          <div className="flex flex-col justify-center p-7 md:p-10">
            <span className="text-[11px] font-semibold uppercase tracking-[0.13em] text-green">{featured.tag}</span>
            <h3 className="mt-3 text-[26px] font-semibold leading-snug tracking-[-0.01em] md:text-[30px]">{featured.title}</h3>
            <p className="mt-3 text-[16px] leading-relaxed text-ink-soft">{featured.excerpt}</p>
            <span className="mt-5 text-[15px] font-semibold text-green">Read the article →</span>
          </div>
        </Link>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {rest.map((l) => (
            <Link key={l.href} href={l.href} className="group flex flex-col overflow-hidden rounded-[26px] bg-white ring-1 ring-black/5 transition duration-300">
              <div className="relative h-[170px] overflow-hidden bg-cream">
                <Image src={l.img} alt="" fill className="object-cover" sizes="420px" />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <span className="text-[11px] font-semibold uppercase tracking-[0.13em] text-green">{l.tag}</span>
                <h3 className="mt-2 text-[18px] font-semibold leading-snug">{l.title}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-ink-soft">{l.excerpt}</p>
              </div>
            </Link>
          ))}
          <Link href="/docs" className="group flex flex-col overflow-hidden rounded-[26px] bg-white ring-1 ring-black/5 transition duration-300">
            <div className="relative h-[170px] overflow-hidden bg-cream">
              <Image src="/art/icon-trust-shield.webp" alt="" fill className="object-cover" sizes="420px" />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <span className="text-[11px] font-semibold uppercase tracking-[0.13em] text-green">Docs</span>
              <h3 className="mt-2 text-[18px] font-semibold leading-snug">Guides for every action, the API and the CLI</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink-soft">Step-by-step guides for every action in the app, plus the full API and CLI reference, all in one place.</p>
            </div>
          </Link>
        </div>
      </Reveal>
    </section>
  );
}

/* ============================== FINAL CTA ============================= */
function FinalCta() {
  return (
    <section className={`${WRAP} pt-24`}>
      <Reveal>
        <div className="group relative overflow-hidden rounded-[40px]">
          <div className="relative h-[420px] md:h-[480px]">
            <Image src="/art/hero-cta.webp" alt="Terraced clay strata steps rising toward a warm horizon, with a small lime flag on the top terrace" fill className="object-cover" sizes="1280px" />
            <div className="cta-gradient absolute inset-0" />
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-white">
              <h2 className="max-w-[760px] text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] md:text-[56px]">
                Turn your lead lists into meetings today
              </h2>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/signup" className="cta-cream rounded-full bg-white px-6 py-3 text-[16px] font-semibold text-ink">
                  Start free trial →
                </Link>
                <Link href="/contact" className="rounded-full bg-lime px-6 py-3 text-[16px] font-semibold text-ink transition-[background-color] duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-[#c2d63d]">
                  Get a demo →
                </Link>
              </div>
              <p className="mt-5 text-[14.5px] text-white/85">150 credits on sign-up. No card needed.</p>
            </div>
          </div>
        </div>
      </Reveal>
      <div className="relative z-10 -mt-16 px-2 md:px-6">
        <Footer />
      </div>
    </section>
  );
}
