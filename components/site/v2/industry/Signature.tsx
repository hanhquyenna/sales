"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/* Signature blocks: scroll-built graphics that each carry one sourced insight. Shared tokens only.
   prefers-reduced-motion: the finished graphic is shown at once. */

function useReveal<T extends HTMLElement>(threshold = 0.35): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setOn(false);
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setOn(true); io.disconnect(); } }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, on];
}

const SrcLink = ({ label, href }: { label: string; href: string }) => (
  <a className="bb-src" href={href} target="_blank" rel="noopener noreferrer">{label} <span aria-hidden="true">↗</span></a>
);

/* Line chart that draws itself. */
export function DrawLine({ title, line, unit, points, src, srcHref, note }: { title: string; line: string; unit: string; points: { label: string; value: number }[]; src: string; srcHref: string; note: string }) {
  const [ref, on] = useReveal<HTMLDivElement>();
  const vals = points.map((p) => p.value);
  const lo = Math.floor(Math.min(...vals) / 10) * 10 - 10, hi = Math.ceil(Math.max(...vals) / 10) * 10 + 10;
  const first = points[0], last = points[points.length - 1];
  const plot = (W: number, H: number, xs: number[], cls: string) => {
    const P = 16;
    const x = (i: number) => P + (i * (W - 2 * P)) / (points.length - 1);
    const y = (v: number) => P + ((hi - v) / (hi - lo)) * (H - 2 * P);
    const d = points.map((p, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(p.value).toFixed(1)).join(" ");
    const grid = [hi, (hi + lo) / 2, lo];
    return (
      <div className={"bb-draw-plot " + cls}>
        <div className="bb-draw-area">
          <svg className="bb-draw-svg" viewBox={"0 0 " + W + " " + H} aria-hidden="true">
            {grid.map((g) => <line key={g} x1={0} x2={W} y1={y(g)} y2={y(g)} className="bb-draw-grid" />)}
            <path d={d} pathLength={1} className={"bb-draw-path" + (on ? " is-on" : "")} fill="none" />
            {points.map((p, i) => <circle key={p.label} cx={x(i)} cy={y(p.value)} r={i === points.length - 1 ? 7 : 5} className={"bb-draw-dot" + (on ? " is-on" : "")} style={{ transitionDelay: (0.2 + (i / points.length) * 1.6) + "s" }} />)}
          </svg>
          {grid.map((g) => <span key={g} className="bb-small bb-draw-y" style={{ top: (y(g) / H) * 100 + "%" }}>{g}</span>)}
        </div>
        <div className="bb-draw-x">{xs.map((i) => <span key={i} className="bb-small" style={{ left: (x(i) / W) * 100 + "%" }}>{points[i].label}</span>)}</div>
      </div>
    );
  };
  return (
    <figure className="bb-card bb-draw bb-pad" ref={ref}>
      <figcaption className="bb-draw-head"><span className="bb-title">{title}</span><span className="bb-body">{line}</span></figcaption>
      <div className="bb-draw-nums">
        <span className="bb-draw-num"><span className="bb-price">{first.value}</span><span className="bb-small">{first.label}</span></span>
        <span className="bb-draw-num is-end"><span className="bb-price">{last.value}</span><span className="bb-small">{last.label}</span></span>
      </div>
      <div role="img" aria-label={title + ", " + first.label + " " + first.value + " to " + last.label + " " + last.value + " " + unit}>
        {plot(800, 300, [0, 4, 8, points.length - 1], "is-wide")}
        {plot(360, 300, [0, Math.round((points.length - 1) / 2), points.length - 1], "is-narrow")}
      </div>
      <div className="bb-draw-foot"><span className="bb-small">{note}</span><SrcLink label={src} href={srcHref} /></div>
    </figure>
  );
}

/* Bars that grow when scrolled into view. */
export function GrowBars({ title, line, rows, unit, src, srcHref, max }: { title: string; line: string; rows: { label: string; value: number; mark?: boolean }[]; unit: string; src: string; srcHref: string; max: number }) {
  const [ref, on] = useReveal<HTMLDivElement>();
  return (
    <figure className="bb-card bb-draw bb-pad" ref={ref}>
      <figcaption className="bb-draw-head"><span className="bb-title">{title}</span><span className="bb-body">{line}</span></figcaption>
      <div className="bb-grow">
        {rows.map((r, i) => (
          <div key={r.label} className="bb-grow-row">
            <span className="bb-grow-top"><span className={r.mark ? "bb-strong" : "bb-body"}>{r.label}</span><span className="bb-strong bb-grow-v">{r.value}{unit}</span></span>
            <span className="bb-hc-track"><span className={"bb-grow-fill" + (r.mark ? " is-mark" : "") + (on ? " is-on" : "")} style={{ ["--w" as string]: (r.value / max) * 100 + "%", transitionDelay: i * 0.15 + "s" }} /></span>
          </div>
        ))}
      </div>
      <div className="bb-draw-foot"><SrcLink label={src} href={srcHref} /></div>
    </figure>
  );
}

/* People who join a decision, built one by one. variant "group" = grid, "chain" = connected steps. */
export type Person = { role: string; text: string; tag?: string };
export function BuildGroup({ title, line, people, variant, src, srcHref, big }: { title: string; line: string; people: Person[]; variant: "group" | "chain"; src?: string; srcHref?: string; big?: { n: string; label: string } }) {
  const [ref, on] = useReveal<HTMLDivElement>(0.25);
  return (
    <div className={"bb-build is-" + variant + (on ? " is-on" : "")} ref={ref}>
      <div className="bb-build-head">
        {big ? <span className="bb-build-big"><span className="bb-price">{big.n}</span><span className="bb-small">{big.label}</span></span> : null}
        <span className="bb-build-ttl"><span className="bb-title">{title}</span><span className="bb-body">{line}</span>{src && srcHref ? <SrcLink label={src} href={srcHref} /> : null}</span>
      </div>
      <ol className="bb-build-list">
        {people.map((p, i) => (
          <li key={p.role} className="bb-build-node" style={{ transitionDelay: (0.15 + i * 0.35) + "s" }}>
            <span className={"bb-cv-av" + (i === 0 ? " is-caller" : "")} aria-hidden="true">{i + 1}</span>
            <span className="bb-build-txt"><span className="bb-title">{p.role}</span><span className="bb-body">{p.text}</span>{p.tag ? <span className="bb-label bb-build-tag">{p.tag}</span> : null}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* Touches that fill one by one until the first meeting. */
export function Touches({ n, title, line, end, src, srcHref }: { n: number; title: string; line: string; end: string; src: string; srcHref: string }) {
  const [ref, on] = useReveal<HTMLDivElement>(0.4);
  return (
    <figure className={"bb-card bb-touch bb-pad" + (on ? " is-on" : "")} ref={ref}>
      <figcaption className="bb-draw-head"><span className="bb-title">{title}</span><span className="bb-body">{line}</span></figcaption>
      <ol className="bb-touch-row">
        {Array.from({ length: n }, (_, i) => (
          <li key={i} className="bb-touch-dot" style={{ transitionDelay: 0.2 + i * 0.3 + "s" }}><span className="bb-strong">{i + 1}</span><span className="bb-small">touch</span></li>
        ))}
        <li className="bb-touch-end" style={{ transitionDelay: 0.2 + n * 0.3 + "s" }}><span className="bb-strong">{end}</span></li>
      </ol>
      <div className="bb-draw-foot"><SrcLink label={src} href={srcHref} /></div>
    </figure>
  );
}
export const Pull = ({ children }: { children: ReactNode }) => <div className="bb-pull">{children}</div>;

/* Dot plot: each row is a ruler with one dot that slides to its value; a dashed line marks the sector average. */
export function DotScale({ title, line, rows, avg, refLabel, max, unit, src, srcHref, gapNote }: { title: string; line: string; rows: { label: string; value: number; mark?: boolean }[]; avg: number; refLabel: string; max: number; unit: string; src: string; srcHref: string; gapNote: string }) {
  const [el, on] = useReveal<HTMLDivElement>(0.3);
  const ticks = Array.from({ length: max / 2 + 1 }, (_, i) => i * 2);
  const pct = (v: number) => (v / max) * 100 + "%";
  return (
    <figure className={"bb-card bb-draw bb-pad bb-scale" + (on ? " is-on" : "")} ref={el}>
      <figcaption className="bb-draw-head"><span className="bb-title">{title}</span><span className="bb-body">{line}</span></figcaption>
      <div className="bb-scale-body">
        <div className="bb-scale-ticks" aria-hidden="true">{ticks.map((t) => <span key={t} className="bb-small" style={{ left: pct(t) }}>{t}{unit}</span>)}</div>
        <div className="bb-scale-rows">
          <span className="bb-scale-ref" style={{ left: pct(avg) }} aria-hidden="true"><span className="bb-scale-reflabel bb-label">{refLabel}</span></span>
          {rows.map((r, i) => (
            <div key={r.label} className="bb-scale-row">
              <span className="bb-scale-top"><span className={r.mark ? "bb-strong" : "bb-body"}>{r.label}</span><span className="bb-strong bb-grow-v">{r.value}{unit}</span></span>
              <span className="bb-scale-track">
                {r.mark ? <span className="bb-scale-gap" style={{ left: pct(r.value), width: "calc(" + pct(avg) + " - " + pct(r.value) + ")" }} /> : null}
                <span className={"bb-scale-dot" + (r.mark ? " is-mark" : "")} style={{ ["--x" as string]: pct(r.value), transitionDelay: 0.2 + i * 0.25 + "s" }} />
              </span>
            </div>
          ))}
        </div>
      </div>
      <p className="bb-strong bb-scale-say">{gapNote}</p>
      <div className="bb-draw-foot"><SrcLink label={src} href={srcHref} /></div>
    </figure>
  );
}

