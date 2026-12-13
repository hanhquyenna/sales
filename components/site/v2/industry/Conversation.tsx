"use client";
import { useEffect, useRef, useState } from "react";

/* Conversation player: a call shown as a live transcript. Lines appear one by one when the block scrolls into view,
   each preceded by a short speaking indicator. Several short conversations sit behind real tabs.
   prefers-reduced-motion: everything is shown at once. Shared tokens only (app/site-v2.css, "conversation player"). */

export type Turn = { who: "caller" | "buyer"; text: string };
export type Scenario = { id: string; tab: string; title: string; turns: Turn[]; note: string };
export type Person = { name: string; role: string; initials: string };

const secs = (t: string) => Math.max(2, Math.round(t.split(" ").length / 2.6) + 1);
const mmss = (n: number) => String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");

export default function Conversation({ head, sub, caller, buyer, scenarios, foot }: { head: string; sub: string; caller: Person; buyer: Person; scenarios: Scenario[]; foot: string }) {
  const [idx, setIdx] = useState(0);
  const sc = scenarios[idx];
  const n = sc.turns.length;
  const total = sc.turns.reduce((a, t) => a + secs(t.text), 0);
  const [armed, setArmed] = useState(false);
  const [started, setStarted] = useState(false);
  const [run, setRun] = useState(0);
  const [shown, setShown] = useState(n);
  const [typing, setTyping] = useState(false);
  const [clock, setClock] = useState(total);
  const root = useRef<HTMLDivElement>(null);
  const done = !armed || (shown >= n && !typing);
  const playing = armed && started && !done;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setArmed(true); setShown(0); setClock(0);
    const el = root.current; if (!el) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setStarted(true); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!armed || !started) return;
    let dead = false; const timers: number[] = [];
    const wait = (ms: number) => new Promise<void>((r) => { timers.push(window.setTimeout(r, ms)); });
    setShown(0); setTyping(false); setClock(0);
    (async () => {
      await wait(500);
      for (let i = 0; i < sc.turns.length; i++) {
        if (dead) return;
        setTyping(true); await wait(750); if (dead) return;
        setTyping(false); setShown(i + 1);
        await wait(Math.min(1500, 450 + sc.turns[i].text.length * 12));
      }
    })();
    return () => { dead = true; timers.forEach(clearTimeout); };
  }, [armed, started, idx, run, sc]);

  useEffect(() => {
    if (!playing) { if (armed && started && done) setClock(total); return; }
    const t = window.setInterval(() => setClock((c) => Math.min(total, c + 1)), 500);
    return () => clearInterval(t);
  }, [playing, armed, started, done, total]);

  const pick = (i: number) => { setIdx(i); setStarted(true); setShown(0); setTyping(false); setClock(0); if (!armed) setArmed(false); };
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const k = e.key; let j = -1;
    if (k === "ArrowRight" || k === "ArrowDown") j = (i + 1) % scenarios.length;
    else if (k === "ArrowLeft" || k === "ArrowUp") j = (i - 1 + scenarios.length) % scenarios.length;
    else if (k === "Home") j = 0; else if (k === "End") j = scenarios.length - 1;
    if (j < 0) return; e.preventDefault(); pick(j);
    document.getElementById("bb-cv-tab-" + scenarios[j].id)?.focus();
  };
  const speaker = typing && armed ? sc.turns[shown]?.who : undefined;
  const status = !armed ? "Call ended" : !started ? "Connecting" : playing ? "On the call" : "Call ended";

  return (
    <div className="bb-cv" ref={root}>
      <div className="bb-cv-tabs" role="tablist" aria-label="Choose a conversation" style={{ ["--n" as string]: scenarios.length }}>
        {scenarios.map((s, i) => (
          <button key={s.id} id={"bb-cv-tab-" + s.id} type="button" role="tab" aria-selected={i === idx} aria-controls="bb-cv-panel" tabIndex={i === idx ? 0 : -1} className="bb-cv-tab" onClick={() => pick(i)} onKeyDown={(e) => onKey(e, i)}>{s.tab}</button>
        ))}
      </div>
      <div className="bb-cv-grid" id="bb-cv-panel" role="tabpanel" aria-labelledby={"bb-cv-tab-" + sc.id}>
        <article className="bb-doc bb-cv-card">
          <header className="bb-cv-head">
            <div className="bb-cv-who">
              {[caller, buyer].map((p, k) => (
                <div key={p.name} className={"bb-cv-p" + (k === 1 ? " is-buyer" : "")}>
                  <span className={"bb-cv-av" + (k === 0 ? " is-caller" : "")} aria-hidden="true">{p.initials}</span>
                  <span className="bb-cv-pt"><span className="bb-strong">{p.name}</span><span className="bb-small">{p.role}</span></span>
                  <span className={"bb-wave" + (speaker === (k === 0 ? "caller" : "buyer") ? " is-on" : "")} aria-hidden="true"><i /><i /><i /><i /><i /></span>
                </div>
              ))}
            </div>
            <div className="bb-cv-bar">
              <span className="bb-small bb-cv-status"><span className={"bb-cv-dot" + (playing ? " is-live" : "")} aria-hidden="true" />{status}</span>
              <span className="bb-strong bb-cv-clock" aria-label={"Call time " + mmss(clock)}>{mmss(clock)}</span>
              <button type="button" className="v2-btn ghost bb-cv-replay" onClick={() => { setArmed(true); setStarted(true); setRun((r) => r + 1); }}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>
                Replay
              </button>
            </div>
          </header>
          <p className="bb-label bb-cv-title">{sc.title}</p>
          <div className="bb-cv-lines">
            {sc.turns.map((t, i) => {
              const st = !armed || i < shown ? "on" : i === shown && typing ? "typing" : "off";
              return (
                <div key={sc.id + i} className={"bb-cv-row is-" + t.who + " is-" + st}>
                  <span className={"bb-cv-av bb-cv-av-s" + (t.who === "caller" ? " is-caller" : "")} aria-hidden="true">{t.who === "caller" ? caller.initials : buyer.initials}</span>
                  <p className="bb-cv-bub bb-lead"><span className="bb-cv-txt">{t.text}</span><span className="bb-cv-dots" aria-hidden="true"><i /><i /><i /></span></p>
                </div>
              );
            })}
          </div>
          <p className="bb-body bb-doc-foot">{foot}</p>
        </article>
        <aside className={"bb-cv-note" + (done ? " is-on" : "")}>
          <span className="bb-label">Why it works</span>
          <span className="bb-lead">{sc.note}</span>
          <span className="bb-small">{sub}</span>
        </aside>
      </div>
      <span className="bb-cv-head-sr" hidden>{head}</span>
    </div>
  );
}
