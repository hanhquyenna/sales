import type { ReactNode } from "react";
import HourCost, { type HourInput } from "./HourCost";

/* Editorial building blocks for industry pages: few, large blocks with real working material.
   Shared tokens only (app/site-v2.css, block "deep editorial blocks"). Reused by every industry page. */

export const Chapter = ({ n, kicker, title, lead, tint, children, id }: { n: string; kicker: string; title: string; lead?: string; tint?: boolean; children?: ReactNode; id?: string }) => (
  <section className={"bb-section bb-ch" + (tint ? " bb-tint" : "")} id={id}>
    <div className="bb-wrap">
      <header className="bb-ch-head">
        <p className="bb-eyebrow"><span className="bb-ch-n">{n}</span>{kicker}</p>
        <h2 className="v2-h2">{title}</h2>
        {lead ? <p className="bb-lead">{lead}</p> : null}
      </header>
      {children ? <div className="bb-ch-body">{children}</div> : null}
    </div>
  </section>
);

export const Essay = ({ paras, photo }: { paras: string[]; photo?: { id: string; alt: string; caption: string } }) => (
  <div className={"bb-essay" + (photo ? " has-photo" : "")}>
    <div className="bb-essay-text">{paras.map((p, i) => <p key={i} className="bb-lead">{p}</p>)}</div>
    {photo ? (
      <figure className="bb-essay-fig">
        <img className="bb-photo-img" src={"/art/roles/" + photo.id + "-1200.webp"} srcSet={"/art/roles/" + photo.id + "-600.webp 600w, /art/roles/" + photo.id + "-1200.webp 1200w"} sizes="(min-width: 1024px) 560px, 100vw" alt={photo.alt} width={1200} height={800} loading="eager" decoding="async" />
        <figcaption className="bb-small">{photo.caption}</figcaption>
      </figure>
    ) : null}
  </div>
);

export type Line = { who: "caller" | "buyer"; text: string };
export type ScriptPart = { title: string; lines: Line[]; note?: string };

export const Script = ({ head, sub, names, parts, foot }: { head: string; sub: string; names: { caller: string; buyer: string }; parts: ScriptPart[]; foot: string }) => (
  <article className="bb-doc">
    <header className="bb-doc-head"><span className="bb-title">{head}</span><span className="bb-small">{sub}</span></header>
    {parts.map((p) => (
      <div key={p.title} className="bb-scr-part">
        <p className="bb-label bb-scr-t">{p.title}</p>
        <div className="bb-scr-grid">
          <div className="bb-scr-lines">
            {p.lines.map((l, i) => (
              <p key={i} className={"bb-scr-line is-" + l.who}><span className="bb-strong bb-scr-who">{names[l.who]}</span><span className="bb-scr-say">{l.text}</span></p>
            ))}
          </div>
          {p.note ? <aside className="bb-scr-note"><span className="bb-label">Why it works</span><span className="bb-body">{p.note}</span></aside> : <span aria-hidden="true" />}
        </div>
      </div>
    ))}
    <p className="bb-body bb-doc-foot">{foot}</p>
  </article>
);

export type BriefRow = { k: string; v: string };
export const Brief = ({ title, when, people, rows, aside }: { title: string; when: string; people: string[]; rows: BriefRow[]; aside: ReactNode }) => (
  <div className="bb-brief-wrap">
    <article className="bb-doc bb-brief">
      <header className="bb-brief-head">
        <span className="bb-brief-cal" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg></span>
        <span className="bb-brief-ttl"><span className="bb-title">{title}</span><span className="bb-small">{when}</span></span>
      </header>
      <p className="bb-small bb-brief-ppl">{people.join(", ")}</p>
      <dl className="bb-brief-rows">
        {rows.map((r) => (<div key={r.k} className="bb-brief-row"><dt className="bb-label">{r.k}</dt><dd className="bb-body">{r.v}</dd></div>))}
      </dl>
    </article>
    <div className="bb-brief-aside">{aside}</div>
  </div>
);

export const Rules = ({ cols }: { cols: { title: string; items: string[]; mark: "set" | "yes" | "no" }[] }) => (
  <div className={"bb-card bb-rules bb-rules-" + cols.length}>
    {cols.map((c) => (
      <div key={c.title} className="bb-rules-col bb-pad">
        <p className="bb-title">{c.title}</p>
        <ul className="bb-rules-list">
          {c.items.map((t) => (
            <li key={t}><span className={"bb-rules-mark is-" + c.mark} aria-hidden="true">{c.mark === "no" ? <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg> : <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}</span><span className="bb-body">{t}</span></li>
          ))}
        </ul>
      </div>
    ))}
  </div>
);

export const Steps = ({ steps, photo, foot }: { steps: { title: string; text: string }[]; photo?: { id: string; alt: string }; foot: string }) => (
  <div className={"bb-steps" + (photo ? " has-photo" : "")}>
    <ol className="bb-steps-list">
      {steps.map((s, i) => (
        <li key={s.title} className="bb-steps-item"><span className="bb-steps-n" aria-hidden="true">{i + 1}</span><span className="bb-steps-txt"><span className="bb-title">{s.title}</span><span className="bb-body">{s.text}</span></span></li>
      ))}
      <li className="bb-steps-foot bb-body">{foot}</li>
    </ol>
    {photo ? <figure className="bb-steps-fig"><img className="bb-photo-img" src={"/art/roles/" + photo.id + "-1200.webp"} srcSet={"/art/roles/" + photo.id + "-600.webp 600w, /art/roles/" + photo.id + "-1200.webp 1200w"} sizes="(min-width: 1024px) 480px, 100vw" alt={photo.alt} width={1200} height={800} loading="eager" decoding="async" /></figure> : null}
  </div>
);

export { HourCost };
export type { HourInput };
