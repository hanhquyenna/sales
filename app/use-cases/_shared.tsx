import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import Reveal from "@/components/site/Reveal";
import { Eyebrow, HeroCtas, FinalCta, SectionHead, Check, WRAP } from "@/components/site/product/shared";
import Faq from "@/components/site/product/Faq";

/* Shared blocks for the use-case pages, in the same structure family as
   the built product pages: centred hero with a bespoke visual panel,
   problem, how it works, capabilities, pricing strip with the settled
   numbers, testimonial band, FAQ, final CTA. Copy is customer-facing
   only: settled prices, real features, no internal mechanics. */

export function UseCaseShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      <main>{children}</main>
      <FinalCta />
      <Footer />
    </div>
  );
}

export function HeroBlock({ eyebrow, title, sub, children }: {
  eyebrow: string; title: ReactNode; sub: string; children?: ReactNode;
}) {
  return (
    <section className={`${WRAP} pt-16 md:pt-20`}>
      <Reveal>
        <div className="text-center">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="mx-auto mt-6 max-w-5xl text-5xl font-extrabold leading-[1.03] tracking-[-0.025em] md:text-[76px]">
            {title}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-[18px] leading-relaxed text-ink-soft">{sub}</p>
          <HeroCtas secondary={null} />
        </div>
      </Reveal>
      {children && (
        <Reveal delay={120}>
          <div className="mt-16 md:mt-20">{children}</div>
        </Reveal>
      )}
    </section>
  );
}

export function StepsGrid({ steps }: { steps: Array<[string, string, string]> }) {
  return (
    <div className="mt-12 grid gap-4 md:grid-cols-3">
      {steps.map(([n, title, body]) => (
        <Reveal key={n}>
          <div className="h-full rounded-[24px] bg-white p-7 ring-1 ring-line transition hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(22,21,15,0.10)]">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-band text-[16px] font-extrabold text-white">{n}</span>
            <div className="mt-5 text-xl font-bold">{title}</div>
            <p className="mt-2.5 text-[15px] leading-relaxed text-ink-soft">{body}</p>
          </div>
        </Reveal>
      ))}
    </div>
  );
}

export function CheckList({ items, className = "" }: { items: string[]; className?: string }) {
  return (
    <ul className={`space-y-3 ${className}`}>
      {items.map((t) => (
        <li key={t} className="flex items-start gap-2.5 text-[15.5px] font-medium"><Check />{t}</li>
      ))}
    </ul>
  );
}

export type PriceCard = { label: string; price: string; per?: string; desc: string; featured?: boolean };

export function PricingStrip({ eyebrow, title, sub, cards, note }: {
  eyebrow: string; title: ReactNode; sub?: string; cards: PriceCard[]; note?: string;
}) {
  return (
    <section className={`${WRAP} py-20 md:py-24`}>
      <SectionHead eyebrow={eyebrow} title={title} sub={sub} />
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Reveal key={c.label}>
            <div className={`flex h-full flex-col rounded-[24px] p-7 ring-1 transition hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(22,21,15,0.10)] ${c.featured ? "bg-ink text-white ring-ink" : "bg-white ring-line"}`}>
              <div className={`text-[12px] font-bold uppercase tracking-[0.14em] ${c.featured ? "text-white/60" : "text-ink-soft"}`}>{c.label}</div>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-[40px] font-extrabold leading-none tracking-[-0.02em]">{c.price}</span>
                {c.per && <span className={`text-[13.5px] font-medium ${c.featured ? "text-white/60" : "text-ink-soft"}`}>{c.per}</span>}
              </div>
              <p className={`mt-3.5 flex-1 text-[14.5px] leading-relaxed ${c.featured ? "text-white/75" : "text-ink-soft"}`}>{c.desc}</p>
            </div>
          </Reveal>
        ))}
      </div>
      {note && <p className="mx-auto mt-8 max-w-2xl text-center text-[14px] leading-relaxed text-ink-soft">{note}</p>}
    </section>
  );
}

export type Testimonial = { photo: string; quote: string; name: string; role: string };

/* Testimonial band in the homepage card language on the oat band. The
   people are the standing fictional placeholder set used across the
   site, with page-specific placeholder quotes until real copy lands. */
export function TestimonialBand({ items, heading }: { items: Testimonial[]; heading?: ReactNode }) {
  return (
    <section className="bg-[#F9F8F6] py-20 md:py-24">
      <div className={WRAP}>
        <Reveal>
          <h2 className="text-[40px] font-semibold tracking-[-0.02em] md:text-[48px]">
            {heading ?? <>Hear it from <span className="text-ink/45">the teams using it</span></>}
          </h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {items.map((t) => (
              <article key={t.name} className="overflow-hidden rounded-[28px] bg-white shadow-[0_14px_36px_rgba(22,21,15,0.08)] ring-1 ring-black/5">
                <div className="relative h-[300px]">
                  <Image src={t.photo} alt="" fill className="photo-grade object-cover" sizes="400px" />
                  <div className="photo-veil absolute inset-0" />
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 shadow-lg">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
                    </span>
                  </span>
                </div>
                <div className="p-8">
                  <p className="text-[18px] leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                  <div className="mt-6 text-[15px] font-semibold">{t.name}</div>
                  <div className="text-[13.5px] text-ink-soft">{t.role}</div>
                </div>
              </article>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function FaqSection({ title, items }: { title: string; items: Array<[string, string]> }) {
  return (
    <section className={`${WRAP} pb-24 pt-20 md:pt-24`}>
      <SectionHead eyebrow="Questions" title={title} />
      <div className="mt-10">
        <Faq items={items} />
      </div>
    </section>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 text-[15.5px] font-semibold text-ink underline decoration-2 underline-offset-[6px] transition hover:gap-2.5">
      {children} <span aria-hidden>→</span>
    </Link>
  );
}
