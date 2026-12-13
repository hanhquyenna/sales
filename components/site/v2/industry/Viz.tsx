import type { ReactNode } from "react";

/* Data visuals for the industry pages. Shared tokens only (app/site-v2.css: bb-*, v2-*).
   Numbers use one colour. Every outside figure carries a source link to the page it was read on. */

export type Src = { label: string; href: string };

export function Source({ s }: { s: Src }) {
  return (
    <a className="bb-src" href={s.href} target="_blank" rel="noopener noreferrer">
      Source: {s.label} <span aria-hidden="true">↗</span>
    </a>
  );
}

export function StatTiles({ items }: { items: { value: string; label: string; src: Src }[] }) {
  return (
    <div className={"bb-stats bb-stats-" + items.length}>
      {items.map((it) => (
        <figure key={it.label} className="bb-card bb-stat">
          <span className="bb-stat-num">{it.value}</span>
          <figcaption className="bb-body">{it.label}</figcaption>
          <Source s={it.src} />
        </figure>
      ))}
    </div>
  );
}

export function Bars({ title, rows, unit, src, max }: { title: string; rows: { label: string; value: number; mark?: boolean }[]; unit: string; src: Src; max?: number }) {
  const top = max ?? Math.max(...rows.map((r) => r.value));
  return (
    <figure className="bb-card bb-chart">
      <figcaption className="bb-strong">{title}</figcaption>
      <ul className="bb-bars">
        {rows.map((r) => (
          <li key={r.label} className={r.mark ? "is-mark" : undefined}>
            <span className="bb-small bb-bar-label">{r.label}</span>
            <span className="bb-bar-track"><span className="bb-bar-fill" style={{ width: Math.max(2, (r.value / top) * 100) + "%" }} /></span>
            <span className="bb-strong bb-bar-val">{r.value.toLocaleString("en-GB")}{unit}</span>
          </li>
        ))}
      </ul>
      <Source s={src} />
    </figure>
  );
}

export function Ring({ value, label, src }: { value: number; label: string; src: Src }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <figure className="bb-card bb-ring">
      <svg viewBox="0 0 128 128" width="160" height="160" role="img" aria-label={value + "% " + label}>
        <circle cx="64" cy="64" r={r} fill="none" stroke="var(--bb-line)" strokeWidth="14" />
        <circle cx="64" cy="64" r={r} fill="none" stroke="var(--bb-green)" strokeWidth="14" strokeLinecap="round" strokeDasharray={(c * value) / 100 + " " + c} transform="rotate(-90 64 64)" />
        <text x="64" y="72" textAnchor="middle" className="bb-ring-num">{value}%</text>
      </svg>
      <figcaption className="bb-body">{label}</figcaption>
      <Source s={src} />
    </figure>
  );
}

export function Quote({ text, by, src }: { text: string; by: string; src: Src }) {
  return (
    <figure className="bb-quote">
      <blockquote className="bb-quote-text">“{text}”</blockquote>
      <figcaption className="bb-small"><span className="bb-strong">{by}</span> <Source s={src} /></figcaption>
    </figure>
  );
}

export function Article({ eyebrow, title, children, tint }: { eyebrow?: string; title: string; children: ReactNode; tint?: boolean }) {
  return (
    <section className={"bb-section" + (tint ? " bb-tint" : "")}>
      <div className="bb-wrap">
        {eyebrow && <p className="bb-eyebrow">{eyebrow}</p>}
        <h2 className="v2-h2 bb-art-h">{title}</h2>
        {children}
      </div>
    </section>
  );
}

export function Prose({ paras }: { paras: string[] }) {
  return <div className="bb-prose">{paras.map((p) => <p key={p} className="bb-body">{p}</p>)}</div>;
}

export function Split({ left, right, rev }: { left: ReactNode; right: ReactNode; rev?: boolean }) {
  return <div className={"bb-art-split" + (rev ? " is-rev" : "")}><div>{left}</div><div>{right}</div></div>;
}

const TOOL: Record<string, string> = {
  hubspot: "HubSpot", salesforce: "Salesforce", googlecalendar: "Google Calendar", microsoftoutlook: "Outlook", zoom: "Zoom", googlemeet: "Google Meet",
  microsoftteams: "Microsoft Teams", linkedin: "LinkedIn", slack: "Slack", gmail: "Gmail", whatsapp: "WhatsApp", sap: "SAP", microsoftexcel: "Excel",
  dynamics365: "Dynamics 365", notion: "Notion", calendly: "Calendly",
};

export function Stack({ tools, line }: { tools: { id: string; job: string }[]; line: string }) {
  return (
    <div className="bb-stack">
      <ul className="bb-stack-tools">
        {tools.map((t) => (
          <li key={t.id} className="bb-card bb-stack-tool">
            <img src={"/art/tools/" + t.id + ".svg"} alt={TOOL[t.id] + " logo"} width={28} height={28} loading="lazy" />
            <span className="bb-strong">{TOOL[t.id]}</span>
            <span className="bb-small">{t.job}</span>
          </li>
        ))}
      </ul>
      <div className="bb-card bb-stack-core">
        <img src="/brand/beeblast-mark.svg" alt="" width={48} height={48} />
        <p className="bb-strong">BeeBlast</p>
        <p className="bb-body">{line}</p>
        <div className="bb-stack-cal">
          <img src="/art/tools/googlecalendar.svg" alt="Google Calendar logo" width={24} height={24} />
          <img src="/art/tools/microsoftoutlook.svg" alt="Outlook logo" width={24} height={24} />
        </div>
      </div>
    </div>
  );
}

export function Gallery({ photos }: { photos: { id: string; alt: string; tall?: boolean }[] }) {
  return (
    <div className="bb-gallery">
      {photos.map((p) => (
        <figure key={p.id} className={"bb-photo" + (p.tall ? " is-tall" : "")}>
          {p.tall
            ? <img src={"/art/roles/" + p.id + "-p960.webp"} srcSet={"/art/roles/" + p.id + "-p480.webp 480w, /art/roles/" + p.id + "-p960.webp 960w"} sizes="(min-width: 900px) 400px, 100vw" alt={p.alt} width={960} height={1200} loading="lazy" decoding="async" />
            : <img src={"/art/roles/" + p.id + "-1200.webp"} srcSet={"/art/roles/" + p.id + "-600.webp 600w, /art/roles/" + p.id + "-1200.webp 1200w"} sizes="(min-width: 900px) 600px, 100vw" alt={p.alt} width={1200} height={800} loading="lazy" decoding="async" />}
        </figure>
      ))}
    </div>
  );
}
