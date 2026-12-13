import type { ReactNode } from "react";
import type { UseCase } from "./useCaseData";
import { ROLE_DATA } from "./roleData";
import IndustryBody from "./industry/IndustryBody";
import type { Photo } from "./roleData";

/* Use-case page body. Uses only shared UI tokens (app/site-v2.css): bb-wrap, bb-section, bb-card, bb-pad,
   bb-title, bb-lead, bb-body, bb-small, bb-strong, bb-label, bb-eyebrow, bb-icon-tile, bb-check, bb-chevron, v2-btn.
   Section layouts differ on purpose: split with visual, list card, script card, step cards, plan card, FAQ. */

const Pic = ({ p, eager }: { p: Photo; eager?: boolean }) => (
  <figure className="bb-photo">
    <img src={"/art/roles/" + p.id + "-1200.webp"} srcSet={"/art/roles/" + p.id + "-600.webp 600w, /art/roles/" + p.id + "-1200.webp 1200w"} sizes="(min-width: 900px) 520px, 100vw" alt={p.alt} width={1200} height={800} loading={eager ? "eager" : "lazy"} decoding="async" />
  </figure>
);

const Check = () => (
  <svg aria-hidden="true" className="bb-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);

export default function UseCasePage({ d, extra }: { d: UseCase; extra?: ReactNode }) {
  const R = ROLE_DATA[d.slug];
  return (
    <main id="main" className="v2">
      <div className="bb-hero-media" data-hero-media="1">
        <img alt={R.hero.alt} src={"/art/roles/" + R.hero.id + "-1920.webp"} srcSet={"/art/roles/" + R.hero.id + "-1200.webp 1200w, /art/roles/" + R.hero.id + "-1920.webp 1920w"} sizes="100vw" loading="eager" fetchPriority="high" decoding="async" width={1920} height={1280} style={{ objectPosition: R.heroPos || "50% 40%" }} />
      </div>
      <section className="v2-sec uc-hero bb-after-media">
        <div className="v2-wrap uc-hero-g bb-hero-solo">
          <div>
            <p className="v2-eyebrow">{d.eyebrow}</p>
            <h1 className="v2-h1">{d.h1}</h1>
            <p className="v2-lead">{d.lead}</p>
            <div className="v2-btns">
              <a className="v2-btn ink" href="/about#contact">Book a call <span className="ar" aria-hidden="true">→</span></a>
              <a className="v2-btn ghost" href="/how-it-works#steps">How it works</a>
            </div>
          </div>
        </div>
      </section>

      <IndustryBody slug={d.slug} extra={extra} />

      {/* 6. Plan */}
      <section className="bb-section">
        <div className="bb-wrap">
          <div className="bb-card bb-uc-plan">
            <span className="bb-uc-planimg" aria-hidden="true"><img src={"/art/" + d.plan.icon + ".webp"} alt="" width={1273} height={1273} loading="lazy" decoding="async" /></span>
            <div className="bb-uc-planbody">
              <p className="bb-label">The plan that fits</p>
              <h2 className="v2-h2">{d.plan.name}</h2>
              <p className="bb-lead">{d.plan.why}</p>
              <ul className="bb-uc-list">
                {d.plan.points.map((t) => (<li key={t}><Check /><span className="bb-body">{t}</span></li>))}
              </ul>
            </div>
            <div className="bb-uc-planprice">
              <span className="bb-price">{d.plan.price}</span>
              <span className="bb-small">{d.plan.unit}</span>
              <a className="v2-btn ink w-full" href={d.plan.href}>{d.plan.cta} <span className="ar" aria-hidden="true">→</span></a>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQ */}
      <section className="bb-section">
        <div className="bb-wrap">
          <h2 className="v2-h2">Questions</h2>
          <div className="bb-card bb-uc-faq">
            {d.faqs.map((f) => (
              <details key={f.q} className="bb-uc-q">
                <summary className="bb-acc-row">
                  <span className="bb-strong min-w-0 flex-1">{f.q}</span>
                  <span className="bb-chevron" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg></span>
                </summary>
                <p className="bb-body bb-uc-a">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 8. CTA */}
      <section className="bb-section" style={{ paddingBottom: 64 }}>
        <div className="bb-wrap">
          <div className="band-gradient rounded-[36px] px-6 py-14 text-center text-white md:py-16">
            <h2 className="mx-auto max-w-[640px] text-[30px] font-semibold leading-[34px] tracking-[-0.02em] md:text-[48px] md:leading-[52px]">{d.ctaTitle}</h2>
            <p className="mx-auto mt-4 max-w-[520px] text-[18px] text-white/90">{d.ctaLine}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3"><a className="v2-btn white" href="/about#contact">Book a call <span className="ar" aria-hidden="true">→</span></a></div>
          </div>
        </div>
      </section>
    </main>
  );
}
