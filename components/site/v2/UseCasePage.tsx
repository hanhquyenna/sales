import type { ReactNode } from "react";
import type { UseCase } from "./useCaseData";

/* Use-case page body. Uses only shared UI tokens (app/site-v2.css): bb-wrap, bb-section, bb-card, bb-pad,
   bb-title, bb-lead, bb-body, bb-small, bb-strong, bb-label, bb-eyebrow, bb-icon-tile, bb-check, bb-chevron, v2-btn.
   Section layouts differ on purpose: split with visual, list card, script card, step cards, plan card, FAQ. */

const Check = () => (
  <svg aria-hidden="true" className="bb-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);

export default function UseCasePage({ d, extra }: { d: UseCase; extra?: ReactNode }) {
  return (
    <main id="main" className="v2">
      <div className="bb-hero-media" data-hero-media="1">
        <img alt="" src={"/art/people/" + d.slug + "-960.webp"} srcSet={"/art/people/" + d.slug + "-960.webp 960w"} sizes="100vw" loading="eager" fetchPriority="high" decoding="async" width={960} height={1200} style={{ objectPosition: d.heroPos || "50% 28%" }} />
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

      {/* 1. Problem: text left, clay visual right */}
      <section className="bb-section">
        <div className="bb-wrap">
          <div className="bb-uc-split">
            <div>
              <h2 className="v2-h2">{d.problem.title}</h2>
              <p className="bb-lead bb-uc-line">{d.problem.line}</p>
              <ul className="bb-uc-list">
                {d.problem.points.map((p) => (
                  <li key={p}><Check /><span className="bb-body">{p}</span></li>
                ))}
              </ul>
            </div>
            <div className="bb-card bb-uc-visual" aria-hidden="true">
              <img src={"/art/" + d.problem.icon + ".webp"} alt="" width={1273} height={1273} loading="lazy" decoding="async" />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Who we call: one list card with labelled rows */}
      <section className="bb-section">
        <div className="bb-wrap">
          <div className="bb-uc-split bb-uc-split-rev">
                        <div>
              <h2 className="v2-h2">{d.who.title}</h2>
              <p className="bb-lead bb-uc-line">{d.who.line}</p>
              <a className="v2-btn ghost" href="/about#contact">Tell us who you want to meet <span className="ar" aria-hidden="true">→</span></a>
            </div>
            <div className="bb-card bb-uc-rows">
              {d.who.rows.map((r) => (
                <div key={r.k} className="bb-uc-row">
                  <span className="bb-label">{r.k}</span>
                  <span className="bb-strong">{r.v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. The call: heading, then a phone-style script card */}
      <section className="bb-section">
        <div className="bb-wrap">
          <div className="bb-card bb-uc-call">
            <div>
              <h2 className="v2-h2">{d.call.title}</h2>
              <p className="bb-lead bb-uc-line">{d.call.line}</p>
              <p className="bb-uc-note bb-strong"><Check /><span>{d.call.note}</span></p>
            </div>
            <div className="bb-uc-script">
              {d.call.opener.map((o, i) => (
                <div key={i} className="bb-uc-bubble">
                  <span className="bb-label">{o.from}, to {o.to}</span>
                  <p className="bb-body">{o.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Meeting: three step cards */}
      <section className="bb-section">
        <div className="bb-wrap">
          <h2 className="v2-h2">{d.meeting.title}</h2>
          <p className="bb-lead bb-uc-line">{d.meeting.line}</p>
          <ol className="bb-uc-steps">
            {d.meeting.steps.map((s, i) => (
              <li key={s.t} className="bb-card bb-uc-step">
                <span className="bb-uc-num">{i + 1}</span>
                <span className="bb-uc-stepimg" aria-hidden="true"><img src={"/art/" + s.icon + ".webp"} alt="" width={1273} height={1273} loading="lazy" decoding="async" /></span>
                <h3 className="bb-title">{s.t}</h3>
                <p className="bb-body">{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 5. Who does what */}
      <section className="bb-section">
        <div className="bb-wrap">
          <h2 className="v2-h2">Who does what</h2>
          <p className="bb-lead bb-uc-line">You keep control. We do the calling.</p>
          <div className="bb-uc-two">
            <div className="bb-card bb-pad">
              <h3 className="bb-title">You</h3>
              <ul className="bb-uc-list">
                {["Bring your lead list and who you want to meet", "Approve the rules, the call script and your list", "Hold the meetings"].map((t) => (<li key={t}><Check /><span className="bb-body">{t}</span></li>))}
              </ul>
            </div>
            <div className="bb-card bb-pad">
              <h3 className="bb-title">BeeBlast</h3>
              <ul className="bb-uc-list">
                {["Calls the companies on your list", "Books meetings into your calendar", "Checks every meeting against your rules and reports back"].map((t) => (<li key={t}><Check /><span className="bb-body">{t}</span></li>))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {extra && (
        <section className="bb-section">
          <div className="bb-wrap">{extra}</div>
        </section>
      )}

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
