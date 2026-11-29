import Link from "next/link";
import type { ReactNode } from "react";
import Nav from "../Nav";
import Footer from "../Footer";
import Reveal from "../Reveal";

/* Shared chrome for the product pages (waterfall, audiences, integrations,
   agent plugin, changelog). Mirrors Clay's product-page rhythm: centred
   hero, bespoke section visuals, FAQ, final CTA over the landscape art,
   then the floating footer card. Type scale per the Clay design map:
   weight drops as size rises (600 at 56-76px, 500 at 44px), line-height
   1.0 at display sizes, 1.1 at 44px. Finish rules (website recheck P0):
   no card shadows or coloured glows, hover is colour-only, eyebrows are
   Clay's two treatments only (soft-fill pill in heroes, plain caps in
   content) — never an outlined pill with a dot or coloured text. */

export const WRAP = "mx-auto w-full max-w-[1280px] px-4 sm:px-6";

/* Subtle topographic contour texture (Clay's sand/paper grain) as a tiled
   inline SVG. `stroke` is a URL-encoded rgba colour. */
export function contourTexture(stroke: string) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='560' height='560' viewBox='0 0 560 560'><g fill='none' stroke='${stroke}' stroke-width='1.4'><path d='M-20 90 C 120 40, 240 150, 380 100 S 560 60, 600 110'/><path d='M-20 130 C 120 80, 250 190, 390 140 S 560 105, 600 150'/><path d='M-20 330 C 100 280, 260 390, 400 330 S 560 300, 600 350'/><path d='M-20 375 C 110 325, 250 430, 395 375 S 560 345, 600 395'/><path d='M60 560 C 90 420, 200 380, 300 440 S 470 520, 520 430'/><path d='M110 580 C 140 460, 230 420, 320 475 S 480 545, 520 480'/><circle cx='470' cy='180' r='52'/><circle cx='470' cy='180' r='86'/><circle cx='470' cy='180' r='120'/></g></svg>`;
  const encoded = svg.replace(/</g, "%3C").replace(/>/g, "%3E").replace(/#/g, "%23");
  return `url("data:image/svg+xml,${encoded}")`;
}

/* Clay's two eyebrow treatments, and only these two (website recheck P0a):
   - hero (`beige`): a soft beige FILL pill (#F3F2ED family), no outline,
     no dot, ink caps text.
   - in-content (default): plain caps text, no pill at all.
   The old white pill + ring + coloured dot + coloured text variant is
   deleted — it was the site's loudest AI indicator. The `tone` prop is
   accepted for call-site compatibility and deliberately unused: section
   eyebrows are always ink; accent colour lives in fills and art, never
   in small text. */
export function Eyebrow({ children, beige = false }: { children: ReactNode; tone?: string; beige?: boolean }) {
  if (beige) {
    return (
      <span className="inline-flex items-center rounded-full bg-[#ece7da] px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-ink">
        {children}
      </span>
    );
  }
  return (
    <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">
      {children}
    </span>
  );
}

export function HeroCtas({ primary = "Start building for free", secondary = "See pricing" }: { primary?: string; secondary?: string | null }) {
  return (
    <div className="mt-8 flex flex-wrap justify-center gap-3">
      <Link href="/signup" className="rounded-full bg-ink px-6 py-3 text-[15px] font-semibold text-white transition-[background-color] duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-[#2e2c22]">
        {primary} <span aria-hidden>→</span>
      </Link>
      {secondary && (
        <Link href="/pricing" className="rounded-full bg-white px-6 py-3 text-[15px] font-semibold ring-1 ring-line transition-[background-color] duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-[#f3f2ed]">
          {secondary}
        </Link>
      )}
    </div>
  );
}

export function ProductShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      <main>{children}</main>
      <FinalCta />
      <Footer />
    </div>
  );
}

/* Final CTA over the quarry landscape art (style-test hero scene), the same
   closing block Clay puts above the footer on every page. */
export function FinalCta() {
  return (
    <section className={`${WRAP} pb-14 pt-6`}>
      <Reveal>
        <div className="relative overflow-hidden rounded-[32px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art/hero-landscape.png" alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="cta-gradient absolute inset-0" />
          <div className="relative px-6 py-16 text-center md:py-20">
            <h2 className="mx-auto max-w-2xl text-4xl font-semibold leading-[1.1] tracking-[-0.02em] text-white md:text-5xl">
              Every source.{" "}<span className="text-lime">One table.</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[17px] leading-relaxed text-white/85">
              Start with 150 free credits. Find your first companies and people, fill in the emails, and pay only for what lands.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/signup" className="rounded-full bg-lime px-6 py-3 text-[15px] font-semibold text-ink transition-[background-color] duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-[#c2d63d]">
                Start free <span aria-hidden>→</span>
              </Link>
              <Link href="/pricing" className="rounded-full bg-white px-6 py-3 text-[15px] font-semibold text-ink transition-[background-color] duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-[#f3f2ed]">
                See pricing
              </Link>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function SectionHead({ eyebrow, title, sub, tone }: {
  eyebrow: string; title: ReactNode; sub?: string; tone?: string;
}) {
  return (
    <Reveal>
      <div className="mx-auto max-w-3xl text-center">
        <Eyebrow tone={tone}>{eyebrow}</Eyebrow>
        <h2 className="mt-5 text-4xl font-semibold leading-[1.1] tracking-[-0.02em] md:text-[44px]">{title}</h2>
        {sub && <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-ink-soft">{sub}</p>}
      </div>
    </Reveal>
  );
}

export function Check({ className = "text-accent" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={`h-5 w-5 shrink-0 ${className}`} fill="none" aria-hidden>
      <circle cx="10" cy="10" r="9" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6.2 10.4l2.4 2.4 5-5.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Cross({ className = "text-ink-soft/60" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={`h-4 w-4 shrink-0 ${className}`} fill="none" aria-hidden>
      <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}
