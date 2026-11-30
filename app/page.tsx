"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Nav from "@/components/site/Nav";
import HeroScene from "@/components/site/HeroScene";
import MeetingBand from "@/components/site/MeetingBand";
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
   wordmarks sit lower, compact glyphs sit taller. Tiles hug their
   logo (w-auto, AUD-161): a fixed 196px tile left 40-80px of empty
   margin each side, so a tile crossing the band edge showed as a
   near-blank sliver long before its mark appeared. */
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

/* Clay tile chrome: flat white, hairline ring, small ↗ in the top-right
   corner, hover = colour only on Clay's 0.3s bezier. The ↗ is decorative
   (aria-hidden) — the tiles are not links, so nothing here is a dead
   control. */
const TILE_CLS =
  "relative shrink-0 rounded-[22px] bg-white ring-1 ring-black/5 transition-[background-color] duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-[#faf7ee]";

function TileArrow() {
  return (
    <svg aria-hidden width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" className="absolute right-3.5 top-3.5 text-ink/35">
      <path d="M7 17L17 7M9 7h8v8" />
    </svg>
  );
}

function LogoTile({ name }: { name: string }) {
  const logo = LOGOS[name];
  return (
    <div className={`${TILE_CLS} flex h-[104px] w-auto items-center justify-center px-6`}>
      <TileArrow />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logo.src}
        alt={name}
        draggable={false}
        style={{ height: logo.h }}
        className="w-auto max-w-[236px] object-contain"
      />
    </div>
  );
}

function StatTile({ big, label }: { big: string; label: string }) {
  return (
    <div className={`${TILE_CLS} flex h-[104px] w-auto flex-col items-start justify-center px-6`}>
      <TileArrow />
      <span className="text-[32px] font-semibold leading-none tracking-tight">{big}</span>
      <span className="mt-1.5 whitespace-nowrap text-[10px] font-semibold uppercase leading-tight tracking-[0.12em] text-ink-soft">{label}</span>
    </div>
  );
}

/* Quote tiles reuse the testimonial band's placeholder people and words
   (TESTIMONIALS, defined with that section below) — portrait, quote,
   name and role, at tile scale. */
function QuoteTile({ t, feature = false }: { t: (typeof TESTIMONIALS)[number]; feature?: boolean }) {
  return (
    <div className={`${TILE_CLS} flex h-[104px] items-center gap-4 px-6 ${feature ? "w-[600px]" : "w-[470px]"}`}>
      <TileArrow />
      <Image src={t.photo} alt="" width={88} height={88} className="photo-grade h-11 w-11 shrink-0 rounded-full object-cover" />
      <div className="min-w-0">
        <p className={`leading-snug text-ink ${feature ? "text-[16.5px]" : "text-[14.5px]"} line-clamp-2`}>&ldquo;{t.quote}&rdquo;</p>
        <p className="mt-1.5 truncate text-[12px] text-ink-soft">
          <span className="font-semibold text-ink">{t.name}</span> · {t.role}
        </p>
      </div>
    </div>
  );
}

/* ---------- Mid-page scene bands: living clay scenes composed in code
   from layered stills (a plate + transparent object layers), in the
   rhythm Clay sets with its wide mid-page band (1184x533 inside the 1280
   container). No video: motion is code — the waterfall's tile stream is
   a perfectly periodic strip sliding down its channel (it only ever
   moves downstream). Layers register on a stage that cover-scales like
   the old video did, so the composition holds at every viewport; the
   observer pauses a band's motion while it is off screen. Everything is
   server-rendered visible — reduced motion simply stops the loops.
   (This component now serves the waterfall band only; the meeting band
   below the feature grid is a real stock video — see MeetingBand.) */
function LayeredBand({ plate, alt, frameClass, stageClass, children }: { plate: string; alt: string; frameClass: string; stageClass: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        /* AUD-174: take the LAST entry, not the first. One callback can
           carry several entries, and a transient re-raster (e.g. a
           screenshot capture) queues a stale ratio-0 entry followed by
           the real ratio-1 entry in the SAME batch. Reading only
           entries[0] applied the stale "not intersecting" and paused
           the strip forever — the band sat visibly in view, centred,
           with the animation frozen, because no further intersection
           change ever fired to correct it. The last entry is the
           current state. */
        const last = entries[entries.length - 1];
        el.dataset.bandLive = last.isIntersecting ? "true" : "false";
      },
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} data-band-live="true" className={`band-root band-frame overflow-hidden ${frameClass}`}>
      <div className={`band-stage ${stageClass}`}>
        <Image src={plate} alt={alt} fill className="object-cover" sizes="2368px" />
        {children}
      </div>
    </div>
  );
}

/* One transparent object layer, positioned in stage percentages (the
   stage is the plate's own coordinate system: 1920 wide). */
function BandLayer({ src, left, top, width, ratio, className = "" }: { src: string; left: number; top: number; width: number; ratio: string; className?: string }) {
  return (
    <div aria-hidden="true" className={`absolute ${className}`} style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, aspectRatio: ratio }}>
      <Image src={src} alt="" fill className="object-contain" sizes="1024px" />
    </div>
  );
}

function WaterfallBand() {
  return (
    <section className={`${WRAP} pt-24`}>
      <Reveal>
        <div className="mx-auto max-w-[1184px]">
          <LayeredBand
            plate="/art/band-waterfall-plate.webp"
            alt="Clay tiles stream down terraced strata channels and land as rows in one big table"
            frameClass="relative aspect-[1184/533] rounded-[36px] bg-cream ring-1 ring-black/5"
            stageClass="band-stage-waterfall"
          >
            {/* Tile stream: clipped to the left channel gully and faded
                out where the channel breaks up mid-terrace. The strip is
                the tiles-b ribbon made perfectly periodic (4 repeats), so
                the -25%→0 loop is seamless and always flows downstream
                (AUD-174: the old 0→-25% loop ran the tiles UP the
                channel, away from the table). The loop traverses exactly
                the same strip positions as before, in reverse, so the
                channel stays covered at every point of the cycle. */}
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                clipPath: "polygon(19% 0%, 31.5% 0%, 41.5% 47%, 29% 47%)",
                maskImage: "linear-gradient(to bottom, black 36%, transparent 47%)",
                WebkitMaskImage: "linear-gradient(to bottom, black 36%, transparent 47%)",
              }}
            >
              <div className="absolute" style={{ left: "15.65%", top: "-6%", width: "11.9%", transform: "rotate(-33.4deg)", transformOrigin: "50% 0" }}>
                <Image src="/art/band-waterfall-flow.webp" alt="" width={1041} height={3652} className="band-flow-strip block h-auto w-full" sizes="500px" />
              </div>
            </div>
            {/* The chunky cascade chunk, near-still with the gentlest bob. */}
            <BandLayer src="/art/band-waterfall-tiles-a.webp" left={36.88} top={28.26} width={20.62} ratio="1466 / 1600" className="band-bob band-bob-cascade" />
            {/* The landed pile on the table — static. */}
            <BandLayer src="/art/band-waterfall-tiles-pile.webp" left={64.27} top={64.71} width={19.3} ratio="1519 / 1150" />
          </LayeredBand>
        </div>
      </Reveal>
    </section>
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
      <WaterfallBand />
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
      {/* Scene: composed in code — a landscape plate with the clay
          objects as separate layers on their own slow loops, in the
          position Clay puts its scene (see components/site/HeroScene).
          The band gradient is the header's own background and the scene
          is masked out over its lower stretch, so artwork and band read
          as one continuous piece — no pasted-rectangle edge at any
          viewport width. */}
      <HeroScene />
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
              BeeBlast finds the people you want to sell to, fills in their work emails, and can turn a row into a booked call or a held meeting.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/signup" className="cta-cream rounded-full bg-white px-6 py-3 text-[16px] font-semibold text-ink">
                Start free trial <span aria-hidden>→</span>
              </Link>
              <Link href="/contact" className="btn-site btn-site-lime">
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
/* Clay's trusted band: a cream panel whose mixed tiles — full-colour logos,
   stats, wide quote tiles — drift in rows at different speeds and
   directions, edges fading into the panel. Tile content is only decided
   BeeBlast material: the 12 placeholder logos, the four decided numbers
   (£99 UK 25-pack, 0.1 credits per email check, 150 signup credits,
   38 connections) and quotes reused from the testimonial band's
   TESTIMONIALS below. No invented stats, no Clay numbers. */
type MosaicTile =
  | { kind: "logo"; name: string }
  | { kind: "stat"; big: string; label: string }
  | { kind: "quote"; who: number; feature?: boolean };

const ROW_A: MosaicTile[] = [
  { kind: "logo", name: "Vanta" },
  { kind: "stat", big: "£99", label: "25 verified leads, UK pack" },
  { kind: "logo", name: "Datadog" },
  { kind: "quote", who: 4 },
  { kind: "logo", name: "Notion" },
  { kind: "logo", name: "Google" },
];
const ROW_B: MosaicTile[] = [
  { kind: "logo", name: "Cursor" },
  { kind: "quote", who: 1 },
  { kind: "logo", name: "HubSpot" },
  { kind: "stat", big: "150", label: "Free credits on sign-up" },
  { kind: "logo", name: "Intercom" },
  { kind: "quote", who: 0, feature: true },
];
const ROW_C: MosaicTile[] = [
  { kind: "logo", name: "Anthropic" },
  { kind: "stat", big: "0.1", label: "Credits per email check" },
  { kind: "quote", who: 2 },
  { kind: "logo", name: "Stripe" },
  { kind: "stat", big: "38", label: "Connections to plug in" },
  { kind: "logo", name: "Uber" },
  { kind: "logo", name: "Okta" },
];

function MosaicRow({ tiles, prefix }: { tiles: MosaicTile[]; prefix: string }) {
  return (
    <>
      {tiles.map((t, i) => {
        const key = `${prefix}-${i}`;
        if (t.kind === "logo") return <LogoTile key={key} name={t.name} />;
        if (t.kind === "stat") return <StatTile key={key} big={t.big} label={t.label} />;
        return <QuoteTile key={key} t={TESTIMONIALS[t.who]} feature={t.feature} />;
      })}
    </>
  );
}

function Mosaic() {
  return (
    <section className={`${WRAP} relative z-10 -mt-32`}>
      <Reveal>
        <div className="overflow-hidden rounded-[40px] bg-[#f3efe3] px-0 py-10 ring-1 ring-black/5">
          <p className="mx-auto max-w-[560px] px-6 text-center text-[24px] leading-snug text-ink/70 md:text-[26px]">
            Trusted by sales teams of all sizes. Inspired by our{" "}<span className="font-semibold text-ink">customers</span>. Built with love.
          </p>
          {/* Edge mask with a dead zone (AUD-161): the outer 10% of the
              band is fully transparent and opacity only ramps to full at
              16%, so a tile crossing the edge is invisible while it is a
              narrow sliver and only appears once enough of it is inside
              to show recognisable content (logo / big number / avatar).
              A plain 8% linear fade left 40-100px slivers visible as
              near-blank tiles with an orphan fragment. */}
          <div className="mosaic-rows relative mt-9 space-y-4 [mask-image:linear-gradient(90deg,transparent,transparent_10%,#000_16%,#000_84%,transparent_90%,transparent)]">
            {/* Each track holds exactly two copies of its row (unique keys
                per copy) so the translateX(-50%) loop is seamless. Rows
                drift at different speeds; the middle row runs backwards,
                like Clay's. Transform-only animation, tiles are plain
                server-rendered markup — fully visible with no JS. */}
            <div className="marquee-track flex w-max gap-4 pr-4">
              <MosaicRow tiles={ROW_A} prefix="a1" />
              <MosaicRow tiles={ROW_A} prefix="a2" />
            </div>
            <div className="marquee-track marquee-rev marquee-track-fast flex w-max gap-4 pr-4">
              <MosaicRow tiles={ROW_B} prefix="b1" />
              <MosaicRow tiles={ROW_B} prefix="b2" />
            </div>
            <div className="marquee-track marquee-track-mid flex w-max gap-4 pr-4">
              <MosaicRow tiles={ROW_C} prefix="c1" />
              <MosaicRow tiles={ROW_C} prefix="c2" />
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
      <Reveal animate>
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

/* ============================ PRODUCT TOUR ============================
   Clay's homepage "flow" section, rebuilt with our features: a chip per
   feature, and per chip a layered composition - a product table window
   with floating cards over a soft tinted backdrop. The swap follows
   Clay's measured recipe: layers stacked in one grid cell, crossfade +
   slight rise + scale settle (see .tour-layer in globals.css). All mock
   UI is inert and uses only the sample table's fictional data and the
   decided prices (0.1 credits per search row, 1 per email found, 0.1
   per verify, 2,250 per booked call, 3,990 per held meeting). */

function MiniTable({ cols, rows }: { cols: string[]; rows: ReactNode[][] }) {
  return (
    <table className="w-full text-[13.5px]">
      <thead>
        <tr className="border-b border-line text-left text-[11.5px] uppercase tracking-wide text-ink-soft">
          {cols.map((c) => (
            <th key={c} className="py-2 pr-3 font-medium last:pr-0">{c}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-b border-line/60 last:border-0">
            {r.map((c, j) => (
              <td key={j} className="py-2.5 pr-3 last:pr-0">{c}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TourWindow({ title, badge, children }: { title: string; badge: string; children: ReactNode }) {
  return (
    <div className="w-full rounded-[20px] bg-white p-5 text-left shadow-[0_10px_36px_rgba(23,22,18,0.07)] ring-1 ring-black/5 md:p-6">
      <div className="mb-2 flex items-center gap-2">
        <Image src="/brand/quarry-mark.webp" alt="" width={18} height={18} className="h-[18px] w-[18px]" />
        <span className="text-[13.5px] font-semibold text-ink">{title}</span>
        <span className="ml-auto rounded-full bg-cream-dark px-2.5 py-0.5 text-[11px] font-medium text-ink-soft">{badge}</span>
      </div>
      {children}
    </div>
  );
}

function FloatCard({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="w-full rounded-[16px] bg-white p-4 text-left shadow-[0_18px_44px_rgba(23,22,18,0.14)] ring-1 ring-black/5">
      {title ? <div className="mb-2 text-[13px] font-semibold">{title}</div> : null}
      {children}
    </div>
  );
}

/* Clay's filter-dialog card: label / operator pill / value pill rows. */
function FilterRows({ rows }: { rows: Array<[string, string, string]> }) {
  return (
    <div className="space-y-2">
      {rows.map(([label, op, val]) => (
        <div key={label} className="flex items-center gap-2 text-[13.5px]">
          <span className="w-[72px] shrink-0 text-ink-soft">{label}</span>
          <span className="rounded-md bg-cream-dark px-2 py-1 font-medium">{op}</span>
          <span className="rounded-md px-2 py-1 font-medium ring-1 ring-line">{val}</span>
        </div>
      ))}
      <div className="pt-1 text-[13.5px] font-semibold text-green">+ Add filter</div>
    </div>
  );
}

/* Window in the middle, two floating cards on desktop (Clay's
   arrangement); on smaller screens the cards sit in a plain grid
   under the window. AUD-158: the cards used to straddle the window's
   side edges and cover the mock table's values (the right-hand card
   clipped the Location column, the left-hand card covered Name/Title
   cells, on every panel). Both cards now hang from the window's
   BOTTOM edge instead — tops aligned 16px above the window's bottom,
   which is inside the window's 24px bottom padding, so no table cell
   is ever covered — and the band below gives them room (see the
   lg:pb on the tour band in Showcase). */
function Composition({ window, cards }: { window: ReactNode; cards: [ReactNode, ReactNode] }) {
  return (
    <div aria-hidden className="pointer-events-none relative mx-auto max-w-[940px]">
      {window}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:contents">
        <div className="lg:absolute lg:left-6 lg:top-[calc(100%-16px)] lg:z-10 lg:w-[292px]">{cards[0]}</div>
        <div className="lg:absolute lg:-right-10 lg:top-[calc(100%-16px)] lg:z-10 lg:w-[264px]">{cards[1]}</div>
      </div>
    </div>
  );
}

const strong = (s: string) => <span className="font-medium">{s}</span>;
const soft = (s: string) => <span className="text-ink-soft">{s}</span>;

const TOUR: Array<{ id: string; label: string; tint: string; sub: string; visual: ReactNode }> = [
  {
    id: "find-people",
    label: "Find people",
    tint: "bg-tint-blue",
    sub: "Find the people you want to sell to, filtered your way.",
    visual: (
      <Composition
        window={
          <TourWindow title="Find people" badge="Sample table">
            <MiniTable
              cols={["Name", "Title", "Company", "Location"]}
              rows={[
                [strong("Sarah Whitfield"), soft("HR Director"), soft("Northgate Engineering Ltd"), soft("Manchester, North West")],
                [strong("James O'Connell"), soft("Hiring Manager"), soft("Pennine Construction Group"), soft("Leeds, Yorkshire")],
                [strong("Priya Kaur"), soft("Head of People"), soft("Forge & Beam Structures"), soft("Sheffield, Yorkshire")],
                [strong("Tom Ellery"), soft("Operations Director"), soft("Midland Precision Works"), soft("Birmingham, West Midlands")],
              ]}
            />
          </TourWindow>
        }
        cards={[
          <FloatCard key="a" title="Add filter">
            <FilterRows rows={[["Seniority", "is any of", "Director, Head"], ["Industry", "is", "Engineering"], ["Location", "is", "North West"]]} />
          </FloatCard>,
          <FloatCard key="b">
            <div className="text-[26px] font-semibold leading-none">312</div>
            <p className="mt-1.5 text-[13px] leading-snug text-ink-soft">people match your filters</p>
            <p className="mt-2 border-t border-line/70 pt-2 text-[13.5px] text-ink-soft">Add all to a table: <span className="font-semibold text-ink">31.2 credits</span> (0.1 per row)</p>
          </FloatCard>,
        ]}
      />
    ),
  },
  {
    id: "find-companies",
    label: "Find companies",
    tint: "bg-tint-peach",
    sub: "Find every account in your market in one place.",
    visual: (
      <Composition
        window={
          <TourWindow title="Find companies" badge="Sample table">
            <MiniTable
              cols={["Company", "Industry", "Employees", "Location"]}
              rows={[
                [strong("Northgate Engineering Ltd"), soft("Engineering"), soft("11–50"), soft("Manchester, North West")],
                [strong("Pennine Construction Group"), soft("Construction"), soft("51–200"), soft("Leeds, Yorkshire")],
                [strong("Forge & Beam Structures"), soft("Construction"), soft("11–50"), soft("Sheffield, Yorkshire")],
                [strong("Atlas Civils Ltd"), soft("Construction"), soft("51–200"), soft("Liverpool, North West")],
              ]}
            />
          </TourWindow>
        }
        cards={[
          <FloatCard key="a" title="Add filter">
            <FilterRows rows={[["Industry", "is", "Construction"], ["Employees", "is", "11–200"], ["Region", "is", "North West"]]} />
          </FloatCard>,
          <FloatCard key="b">
            <div className="text-[26px] font-semibold leading-none">1,240</div>
            <p className="mt-1.5 text-[13px] leading-snug text-ink-soft">companies in your market</p>
            <p className="mt-2 border-t border-line/70 pt-2 text-[13.5px] text-ink-soft">You see the count before you spend a credit.</p>
          </FloatCard>,
        ]}
      />
    ),
  },
  {
    id: "waterfall",
    label: "Waterfall enrichment",
    tint: "bg-tint-lime",
    sub: "We check source after source until one has it.",
    visual: (
      <Composition
        window={
          <TourWindow title="Work emails" badge="Stop at the first hit">
            <MiniTable
              cols={["Name", "Work email", "Status"]}
              rows={[
                [strong("Sarah Whitfield"), soft("sarah.whitfield@northgateengineering.co.uk"), <span key="s" className="pill pill-green">Verified</span>],
                [strong("James O'Connell"), soft("james.oconnell@pennineconstruction.co.uk"), <span key="s" className="pill pill-green">Verified</span>],
                [strong("Priya Kaur"), soft("priya.kaur@forgeandbeam.co.uk"), <span key="s" className="pill pill-cache">Cached</span>],
                [strong("Tom Ellery"), soft("Checking source after source…"), <span key="s" className="pill pill-yellow">Checking</span>],
              ]}
            />
          </TourWindow>
        }
        cards={[
          <FloatCard key="a" title="One column, many sources">
            <div className="space-y-2 text-[13.5px]">
              <div className="flex items-center justify-between gap-2"><span className="text-ink-soft">Source 1</span><span className="pill pill-grey">No result</span></div>
              <div className="flex items-center justify-between gap-2"><span className="text-ink-soft">Source 2</span><span className="pill pill-grey">No result</span></div>
              <div className="flex items-center justify-between gap-2"><span className="text-ink-soft">Source 3</span><span className="pill pill-green">Found · 1 credit</span></div>
            </div>
            <p className="mt-2.5 border-t border-line/70 pt-2 text-[13.5px] leading-snug text-ink-soft">Stops at the first hit. A check that finds nothing is never charged.</p>
          </FloatCard>,
          <FloatCard key="b" title="Checked before sending">
            <p className="text-[13px] leading-snug text-ink-soft">Every address is verified before it lands in your table.</p>
            <div className="mt-2.5 flex items-center justify-between gap-2 text-[13.5px]">
              <span>Verify email — <span className="font-semibold text-ink">0.1 credits</span> each</span>
              <span className="pill pill-green">Verified</span>
            </div>
          </FloatCard>,
        ]}
      />
    ),
  },
  {
    id: "booked-calls",
    label: "Booked calls",
    tint: "bg-tint-pink",
    sub: "Turn a row into a booked discovery call.",
    visual: (
      <Composition
        window={
          <TourWindow title="Upgrade orders" badge="Tracked start to finish">
            <MiniTable
              cols={["Person", "Company", "Upgrade", "Status"]}
              rows={[
                [strong("Sarah Whitfield"), soft("Northgate Engineering Ltd"), soft("Discovery call"), <span key="s" className="pill pill-green">Booked</span>],
                [strong("James O'Connell"), soft("Pennine Construction Group"), soft("Discovery call"), <span key="s" className="pill pill-green">Booked</span>],
                [strong("Priya Kaur"), soft("Forge & Beam Structures"), soft("Discovery call"), <span key="s" className="pill pill-yellow">In progress</span>],
                [strong("Tom Ellery"), soft("Midland Precision Works"), soft("Discovery call"), <span key="s" className="pill pill-yellow">In progress</span>],
              ]}
            />
          </TourWindow>
        }
        cards={[
          <FloatCard key="a" title="Discovery call">
            <div className="text-[22px] font-semibold leading-none">2,250 <span className="text-[13px] font-medium text-ink-soft">credits</span></div>
            <p className="mt-2 text-[13px] leading-snug text-ink-soft">One order per person, placed from the row in your table.</p>
          </FloatCard>,
          <FloatCard key="b" title="Tracked like an order">
            <p className="text-[13px] leading-snug text-ink-soft">Status updates land in the order and on the person&rsquo;s row, so the list and the order never disagree.</p>
          </FloatCard>,
        ]}
      />
    ),
  },
  {
    id: "held-meetings",
    label: "Held meetings",
    tint: "bg-tint-purple",
    sub: "You pay in full only once the meeting is held.",
    visual: (
      <Composition
        window={
          <TourWindow title="Upgrade orders" badge="Charge is final only when held">
            <MiniTable
              cols={["Person", "Company", "Upgrade", "Status"]}
              rows={[
                [strong("Tom Ellery"), soft("Midland Precision Works"), soft("Held meeting"), <span key="s" className="pill pill-green">Held</span>],
                [strong("Laura Baines"), soft("Atlas Civils Ltd"), soft("Held meeting"), <span key="s" className="pill pill-green">Held</span>],
                [strong("Sarah Whitfield"), soft("Northgate Engineering Ltd"), soft("Held meeting"), <span key="s" className="pill pill-yellow">Call booked</span>],
                [strong("James O'Connell"), soft("Pennine Construction Group"), soft("Held meeting"), <span key="s" className="pill pill-yellow">In progress</span>],
              ]}
            />
          </TourWindow>
        }
        cards={[
          <FloatCard key="a" title="Meeting held">
            <div className="text-[22px] font-semibold leading-none">3,990 <span className="text-[13px] font-medium text-ink-soft">credits</span></div>
            <p className="mt-2 text-[13px] leading-snug text-ink-soft">The charge is final only once the meeting is held — not when it is booked.</p>
          </FloatCard>,
          <FloatCard key="b" title="7-day dispute window">
            <p className="text-[13px] leading-snug text-ink-soft">If the meeting was not qualified, dispute it from the order within 7 days.</p>
          </FloatCard>,
        ]}
      />
    ),
  },
  {
    id: "api-cli",
    label: "API and CLI",
    tint: "bg-tint-blue",
    sub: "Every action in the app, scripted from your terminal.",
    visual: (
      <Composition
        window={
          <TourWindow title="API and CLI" badge="Usage counted like the app">
            <div className="rounded-[12px] bg-ink p-4 font-mono text-[13.5px] leading-[1.9] text-[#e9e7de]">
              <div><span className="text-mist">$</span> beeblast find people --industry Engineering --seniority Director</div>
              <div className="text-white/55">312 people added to your table · 31.2 credits</div>
              <div><span className="text-mist">$</span> beeblast find-emails --table &quot;UK Engineering Employers&quot;</div>
              <div className="text-white/55">212 emails found · 212 credits · 0 charged on a miss</div>
            </div>
          </TourWindow>
        }
        cards={[
          <FloatCard key="a" title="Workspace key">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[13px] tracking-wider">••••••••••••••••</span>
              <span className="pill pill-green">Active</span>
            </div>
            <p className="mt-2 border-t border-line/70 pt-2 text-[13.5px] text-ink-soft">One key per workspace. Shown once, stored hashed.</p>
          </FloatCard>,
          <FloatCard key="b" title="Same balance">
            <p className="text-[13px] leading-snug text-ink-soft">API and CLI calls are counted in the same credit balance, at the same prices as the app.</p>
          </FloatCard>,
        ]}
      />
    ),
  },
];

const TOUR_AUTOPLAY_MS = 6000;

function Showcase() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const chipRefs = useRef<Array<HTMLButtonElement | null>>([]);

  /* Clay's tab component auto-rotates; ours matches, pausing on hover
     and on keyboard focus, and never under reduced motion. The timer
     restarts on every change, so a manual pick gets a full interval. */
  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setActive((a) => (a + 1) % TOUR.length), TOUR_AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [active, paused]);

  const onChipsKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (active + (e.key === "ArrowRight" ? 1 : -1) + TOUR.length) % TOUR.length;
    setActive(next);
    chipRefs.current[next]?.focus();
  };

  const current = TOUR[active];
  return (
    <section
      className={`${WRAP} pt-24`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false); }}
    >
      <Reveal animate>
        <h2 className="text-center text-[52px] font-semibold leading-[1.05] tracking-[-0.03em] md:text-[72px]">
          Sales teams
          <br />
          <span className="text-ink/45">build on BeeBlast</span>
        </h2>
        <div className="mx-auto mt-5 grid max-w-[620px] text-center">
          {TOUR.map((t, i) => (
            <p key={t.id} data-active={i === active} className="tour-layer [grid-area:1/1] text-[20px] text-ink-soft">{t.sub}</p>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-2" role="group" aria-label="Product tour" onKeyDown={onChipsKeyDown}>
          {TOUR.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => { chipRefs.current[i] = el; }}
              aria-pressed={i === active}
              onClick={() => setActive(i)}
              className={`relative overflow-hidden rounded-full px-4 py-2 text-[15px] font-medium ring-1 ring-line transition duration-200 ${i === active ? `${t.tint} font-semibold ring-transparent` : "bg-white hover:bg-cream-dark"}`}
            >
              {t.label}
              {i === active && (
                <span
                  aria-hidden
                  className="tour-progress absolute bottom-0 left-0 h-[3px] bg-ink/25"
                  style={{ animationPlayState: paused ? "paused" : "running" }}
                />
              )}
            </button>
          ))}
        </div>
        {/* AUD-158: the floating cards hang 177px below the window's bottom
            edge at most (tallest card 193px minus the 16px straddle), so the
            band needs room for them on desktop. */}
        <div className={`relative mt-6 rounded-[36px] px-4 py-8 transition-colors duration-500 sm:px-8 md:px-10 md:py-12 lg:pb-[200px] ${current.tint}`}>
          <div className="grid">
            {TOUR.map((t, i) => (
              <div key={t.id} data-active={i === active} aria-hidden={i !== active} className="tour-layer [grid-area:1/1]">
                {t.visual}
              </div>
            ))}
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
      {FEATURES.map((f, i) => (
        <Reveal key={f.eyebrow} animate delay={Math.min(i, 3) * 80}>
          <article className={`grid items-center gap-8 rounded-[36px] p-7 transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] md:grid-cols-2 md:p-12 ${f.tint}`}>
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
                  <span key={m} className="rounded-full bg-white px-3 py-1 text-[13.5px] font-semibold text-ink/55 ring-1 ring-black/5">{m}</span>
                ))}
                <span className="text-[13.5px] text-ink/60">{f.proof}</span>
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href={f.cta[1]} className="rounded-full bg-ink px-5 py-2.5 text-[15px] font-semibold text-white transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-black">
                  {f.cta[0]}
                </Link>
                <Link href={f.alt[1]} className="rounded-full bg-white px-5 py-2.5 text-[15px] font-semibold ring-1 ring-black/10 transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)]">
                  {f.alt[0]}
                </Link>
              </div>
            </div>
            <div className="group relative h-[280px] overflow-hidden rounded-[28px] bg-cream md:h-[340px]">
              <Image src={f.art} alt="" fill className="object-contain p-6 transition-transform duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] group-hover:scale-[1.04] md:p-10" sizes="(max-width: 768px) 100vw, 1120px" />
            </div>
          </article>
        </Reveal>
      ))}
    </section>
  );
}

/* =========================== INFRASTRUCTURE =========================== */
/* `fit` normalises each alpha object's visual weight inside the shared
   visual area: the matted objects occupy 0.77–0.92 of their canvas width
   and 0.89–1.00 of its height, so each is scaled toward a common width
   fraction, capped so its height never exceeds 0.97 of the canvas
   (nothing is cropped; the tallest objects scale slightly down). */
const BLOCKS: Array<{ art: string; title: string; line: string; href: string; fit: number }> = [
  { art: "/art/card-tables.webp", title: "Tables", line: "Every source lands in one shared table.", href: "/tables", fit: 1.05 },
  { art: "/art/card-find.webp", title: "Find", line: "Companies and people, filtered your way.", href: "/find-people", fit: 0.96 },
  { art: "/art/card-find-emails.webp", title: "Find emails", line: "Source after source, until one has it.", href: "/waterfall-enrichment#find-emails", fit: 0.96 },
  { art: "/art/card-check-emails.webp", title: "Check emails", line: "Checked before sending. 0.1 credits each.", href: "/waterfall-enrichment#check-emails", fit: 1 },
  { art: "/art/card-fill-details.webp", title: "Fill in details", line: "Fills in company and people details.", href: "/waterfall-enrichment#fill-in-details", fit: 1.02 },
  { art: "/art/card-credits.webp", title: "Credits", line: "One balance for data, calls and meetings.", href: "/pricing#packs", fit: 1 },
  { art: "/art/card-upgrades.webp", title: "Upgrades", line: "Rows become booked calls, held meetings.", href: "/use-cases/booked-discovery-calls", fit: 0.97 },
  { art: "/art/card-api-cli.webp", title: "API and CLI", line: "Same actions, scripted from your terminal.", href: "/agent-plugin", fit: 1.02 },
];

function Infrastructure() {
  return (
    <section className="pt-24">
      <Reveal animate>
        <div className={WRAP}>
          <h2 className="text-center text-[40px] font-semibold tracking-[-0.02em] md:text-[48px]">
            Start with what{" "}<span className="text-ink/45">you need today</span>
          </h2>
        </div>
        {/* Meeting band: a real office stock video, full-bleed like a
            second hero (owner order, 30 Nov 2026). Clay's own full-bleed
            band measures x=0 at 1440 wide (home-measure.json), so the
            video leaves the 1280 container; heading and grid keep it.
            Spacing: heading -> band stays mt-10 (40px, the page's inner
            rhythm); band -> grid is mt-24 (96px), the page's section
            rhythm (every section is pt-24) — it was mt-5 (20px), the
            page's one spacing outlier. Clay's reps band leaves 112px
            below its video, the same ~100px class. The old clay-figure
            LayeredBand scene is unreferenced; its art files stay in
            public/art. Footage source + licence: components/site/
            MeetingBand.tsx. */}
        <div className="relative mt-10 h-[320px] w-full overflow-hidden sm:h-[440px] lg:h-[560px] xl:h-[620px]">
          <MeetingBand />
        </div>
        <div className={`${WRAP} mt-24`}>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {BLOCKS.map((b) => (
            <Link key={b.title} href={b.href} className="group block cursor-pointer overflow-hidden rounded-[24px] bg-white ring-1 ring-black/5 transition-[background-color] duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-[#faf7ee] focus-visible:bg-[#faf7ee] focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-[3px] focus-visible:outline-ink">
              <div className="relative h-[110px] overflow-hidden sm:h-[210px] lg:h-[160px] xl:h-[196px]">
                <div className="absolute inset-0" style={{ transform: `scale(${b.fit})` }}>
                  <Image src={b.art} alt="" fill className="origin-bottom object-contain px-4 pb-1.5 pt-4 transition-transform duration-[400ms] [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] group-hover:-rotate-1 group-hover:-translate-y-1 group-hover:scale-[1.07] group-focus-visible:-rotate-1 group-focus-visible:-translate-y-1 group-focus-visible:scale-[1.07] motion-reduce:transition-none motion-reduce:group-hover:rotate-0 motion-reduce:group-hover:scale-100 motion-reduce:group-hover:translate-y-0 motion-reduce:group-focus-visible:rotate-0 motion-reduce:group-focus-visible:scale-100 motion-reduce:group-focus-visible:translate-y-0 sm:px-5 sm:pb-2 sm:pt-5" sizes="(max-width: 768px) 50vw, 646px" />
                </div>
              </div>
              <div className="p-5">
                <h3 className="flex items-center gap-1.5 text-[16.5px] font-semibold">
                  {b.title}
                  <span aria-hidden className="inline-block -translate-x-1 opacity-0 transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">→</span>
                </h3>
                <p className="mt-1 text-[13.5px] leading-[1.45] text-ink-soft">{b.line}</p>
              </div>
            </Link>
          ))}
          </div>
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
  /* AUD-170: freeze the auto-advance while the strip is on screen, so the
     "Read story" target never moves under the user's cursor. */
  const [inView, setInView] = useState(false);
  const [dragX, setDragX] = useState<number | null>(null);
  const [slideW, setSlideW] = useState(0);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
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
     story, and reduced motion. AUD-170: it ALSO stops while the strip is
     on screen at all — the live gate watched the counter change 6/6 → 1/6
     → 2/6 → 4/6 → 6/6 across ~1 min with no click, because the timer ran
     while the user was looking at the strip but not hovering it, and clicks
     then landed on stale references as the target slid away. While the
     strip is in view the index only moves when the user steps it (Next /
     Prev / drag / arrow keys); the timer resumes once the strip scrolls
     off screen, so returning visitors still see a fresh story. */
  useEffect(() => {
    if (paused || dragX !== null || story !== null || reduced || inView) return;
    const t = setInterval(() => step(1), 6500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, dragX, story, reduced, inView, pos]);

  /* AUD-170: track whether any meaningful part of the strip is visible.
     Threshold 0.25 — below that the card's controls are not meaningfully
     clickable anyway, so the timer may run. */
  /* AUD-174 follow-up: last entry of each batch (see MeetingBand) — a
     stale first entry could wrongly freeze the auto-advance timer. */
  useEffect(() => {
    const el = stripRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => setInView(entries[entries.length - 1].isIntersecting),
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (story === null) return;
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") setStory(null); };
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

  /* AUD-170: scroll-mt keeps every programmatic landing (anchor jump to
     #customer-stories, scrollIntoView / keyboard focus on the card or its
     "Read story" button) 84px below the viewport top — clear of the sticky
     nav pill, whose bottom edge sits at 67-68px. Without it a
     scrollIntoView(block:"start") on the button parked it at y=0-48, under
     the pill, and clicks hit the nav instead. */
  return (
    <section id="customer-stories" className="scroll-mt-[84px] pb-6 pt-28" aria-roledescription="carousel" aria-label="Customer stories">
      <Reveal>
        <div className={`${WRAP} text-center`}>
          <h2 className="text-[40px] font-semibold tracking-[-0.02em] md:text-[48px]">
            Hear it from{" "}<span className="text-ink/45">the teams using it</span>
          </h2>
        </div>

        <div
          ref={stripRef}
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
                  className="relative aspect-[3/2] w-[86vw] max-w-[1184px] shrink-0 select-none scroll-mt-[84px] overflow-hidden rounded-[24px] ring-1 ring-black/5 min-[640px]:aspect-[16/9]"
                >
                  <Image src={t.photo} alt="" fill draggable={false} className="photo-grade object-cover object-[50%_18%]" sizes="(max-width: 640px) 86vw, 2368px" />
                  <div className="photo-veil absolute inset-0" />
                  <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/45 to-transparent" />
                  {/* AUD-158: the card's own attribution sits under the dialog,
                      whose background is 97% opaque — the name/role showed
                      through as a faint ghosted duplicate. Hide it while the
                      dialog is open; the dialog itself shows name + role. */}
                  {story !== ti && (
                    <div className="absolute bottom-0 left-0 p-6 text-white sm:p-8">
                      <div className="text-[16px] font-semibold sm:text-[17px]">{t.name}</div>
                      <div className="text-[13.5px] text-white/75">{t.role}</div>
                    </div>
                  )}
                  {isActive && story !== ti && (
                    <button
                      onClick={() => setStory(ti)}
                      aria-label={`Read ${t.name}'s story`}
                      className="absolute left-1/2 top-1/2 flex h-12 scroll-mt-[84px] -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 rounded-[16px] bg-white/90 pl-4 pr-5 text-[15px] font-semibold text-ink shadow-[0_10px_36px_rgba(0,0,0,0.28)] backdrop-blur transition duration-300 [transition-timing-function:cubic-bezier(.075,.82,.165,1)] hover:bg-white"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden className="text-green">
                        <path d="M4.5 6.5h5v5.2c0 3-1.9 5.1-4.4 6l-.8-1.6c1.3-.8 2-1.7 2.1-2.9H4.5v-6.7zm10 0h5v5.2c0 3-1.9 5.1-4.4 6l-.8-1.6c1.3-.8 2-1.7 2.1-2.9h-1.9V6.5z" />
                      </svg>
                      Read story
                    </button>
                  )}
                  {isActive && story === ti && (
                    /* AUD-179: the dialog used to be a full-cover cream
                       panel, so a short quote sat in the middle of a
                       tall 16:9 card with a large empty white area under
                       it. The white panel now hugs the content — a
                       centred card over the photo — and the photo shows
                       around it. Outer layer keeps the dialog role and
                       the click area; the panel caps at the card height
                       and scrolls rather than clipping on small screens. */
                    <div role="dialog" aria-label={`${t.name}'s story`} className="absolute inset-0 flex items-center justify-center p-3 sm:p-6 lg:p-8">
                      <div className="relative max-h-full w-full max-w-[680px] overflow-y-auto rounded-[24px] bg-[#fffdf9]/[.97] p-4 shadow-[0_18px_60px_rgba(0,0,0,0.28)] sm:p-10">
                        <button
                          onClick={() => setStory(null)}
                          aria-label="Close story"
                          className="absolute right-4 top-4 flex h-10 w-10 scroll-mt-[84px] items-center justify-center rounded-full bg-white ring-1 ring-line transition duration-200 hover:bg-cream-dark"
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden><path d="M5 5l14 14M19 5L5 19" /></svg>
                        </button>
                        <p className="max-w-[620px] text-[20px] font-medium leading-snug tracking-[-0.01em] sm:text-[30px]">&ldquo;{t.quote}&rdquo;</p>
                        <div className="mt-7 text-[15.5px] font-semibold">{t.name}</div>
                        <div className="text-[14px] text-ink-soft">{t.role}</div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>

        <div className={`${WRAP} mt-8 flex items-center justify-center gap-4`}>
          <button aria-label="Previous story" onClick={() => step(-1)} className="btn-round-nav">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden><path d="M19 12H5m6-6-6 6 6 6" /></svg>
          </button>
          <span className="min-w-[52px] text-center text-[14px] font-medium tabular-nums text-ink-soft" aria-live="polite">
            {index + 1} / {count}
          </span>
          <button aria-label="Next story" onClick={() => step(1)} className="btn-round-nav">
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
    img: "/art/blog/quarry-vs-clay.webp", tag: "Compare", title: "BeeBlast vs Clay: one credit balance vs actions plus data credits", href: "/blog/quarry-vs-clay",
    excerpt: "Clay splits its bill into actions and data credits and charges per seat. BeeBlast runs everything, searches, emails, even held meetings, from a single credit balance, priced per result.",
  },
  {
    img: "/art/blog/waterfall.webp", tag: "How it works", title: "How checking source after source works", href: "/blog/how-waterfall-enrichment-works",
    excerpt: "One column, many sources in sequence, stop at the first hit. Why source-by-source checks find more emails than any single provider, and why you should only pay for the hit.",
  },
  {
    img: "/art/blog/pay-per-result.webp", tag: "Pricing", title: "Pay per result, not per seat", href: "/blog/pay-per-result-not-per-seat",
    excerpt: "Seat pricing charges you for the people on your team. Result pricing charges you for the thing you actually wanted: a verified email, a booked call, a meeting that happened.",
  },
];

function Learn() {
  const [featured, ...rest] = LEARN;
  return (
    <section className={`${WRAP} pt-24`}>
      <Reveal animate>
        <div className="flex items-end justify-between">
          <h2 className="text-[40px] font-semibold tracking-[-0.02em] md:text-[48px]">Learn</h2>
          <Link href="/blog" className="pb-1 text-[15.5px] font-semibold text-green hover:underline">View all articles</Link>
        </div>
        <Link href={featured.href} className="group mt-8 grid overflow-hidden rounded-[26px] bg-white ring-1 ring-black/5 transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] md:grid-cols-2">
          <div className="relative h-[240px] overflow-hidden bg-cream md:h-[320px]">
            <Image src={featured.img} alt="" fill className="object-cover transition-transform duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] group-hover:scale-[1.04]" sizes="(max-width: 768px) 100vw, 1280px" />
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
            <Link key={l.href} href={l.href} className="group flex flex-col overflow-hidden rounded-[26px] bg-white ring-1 ring-black/5 transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)]">
              <div className="relative h-[170px] overflow-hidden bg-cream">
                <Image src={l.img} alt="" fill className="object-cover transition-transform duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] group-hover:scale-[1.04]" sizes="840px" />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <span className="text-[11px] font-semibold uppercase tracking-[0.13em] text-green">{l.tag}</span>
                <h3 className="mt-2 text-[18px] font-semibold leading-snug">{l.title}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-ink-soft">{l.excerpt}</p>
              </div>
            </Link>
          ))}
          <Link href="/docs" className="group flex flex-col overflow-hidden rounded-[26px] bg-white ring-1 ring-black/5 transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)]">
            <div className="relative h-[170px] overflow-hidden bg-cream">
              <Image src="/art/icon-trust-shield.webp" alt="" fill className="object-contain p-5 transition-transform duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] group-hover:scale-[1.04]" sizes="840px" />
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
      <Reveal animate>
        <div className="group relative overflow-hidden rounded-[40px]">
          <div className="relative h-[420px] md:h-[480px]">
            <Image src="/art/hero-cta.webp" alt="Terraced clay strata steps rising toward a warm horizon, with a small lime flag on the top terrace" fill className="object-cover" sizes="2368px" />
            <div className="cta-gradient absolute inset-0" />
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-white">
              <h2 className="max-w-[760px] text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] md:text-[56px]">
                Turn your lead lists into meetings today
              </h2>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/signup" className="cta-cream rounded-full bg-white px-6 py-3 text-[16px] font-semibold text-ink">
                  Start free trial →
                </Link>
                <Link href="/contact" className="btn-site btn-site-lime">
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
