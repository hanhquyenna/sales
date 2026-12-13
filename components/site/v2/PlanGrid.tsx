import type { ReactNode } from "react";

/* Plan cards for /pricing. Same card, same rows, same button in every card, so
   rows line up and heights match. Styling uses only the shared UI tokens in
   app/site-v2.css (bb-plan, bb-icon-tile, bb-title, bb-price, bb-small, bb-strong, v2-btn). */

export type Plan = { id?: string; name: string; line: string; icon: string; price: string; unit?: string; fact: string; cta: string; href: string; primary?: boolean; arrow?: boolean };

export default function PlanGrid({ plans, narrow }: { plans: Plan[]; narrow?: boolean }) {
  return (
    <div className={"bb-plans" + (narrow ? " bb-plans-narrow" : "")}>
      {plans.map((p) => (
        <article key={p.name} id={p.id} className="bb-card bb-plan">
          <div className="bb-plan-head">
            <span className="bb-icon-tile">
              <img src={"/art/" + p.icon + ".webp"} alt="" width={1600} height={1600} loading="lazy" decoding="async" />
            </span>
            <div className="min-w-0">
              <h3 className="bb-title">{p.name}</h3>
              <p className="bb-small">{p.line}</p>
            </div>
          </div>
          <div className="bb-plan-price">
            <span className="bb-price">{p.price}</span>
            {p.unit && <span className="bb-small">{p.unit}</span>}
          </div>
          <p className="bb-plan-fact bb-strong">
            <svg aria-hidden="true" className="bb-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            <span>{p.fact}</span>
          </p>
          <a href={p.href} className={"v2-btn w-full " + (p.primary ? "ink" : "ghost")}>
            {p.cta}{p.arrow !== false && <> <span className="ar" aria-hidden="true">→</span></>}
          </a>
        </article>
      ))}
    </div>
  );
}
