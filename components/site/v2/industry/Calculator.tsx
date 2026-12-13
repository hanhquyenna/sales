"use client";
import { useState } from "react";

/* Cost per held meeting from the visitor's own assumptions. Prices are BeeBlast list prices.
   Defaults are starting assumptions the visitor changes; nothing here is a BeeBlast result. */

type F = { k: "cph" | "conv" | "book" | "held"; label: string; min: number; max: number; step: number; unit: string };
const FIELDS: F[] = [
  { k: "cph", label: "Calls per calling hour", min: 5, max: 40, step: 1, unit: "" },
  { k: "conv", label: "Calls that reach the right person", min: 1, max: 60, step: 1, unit: "%" },
  { k: "book", label: "Conversations that book a meeting", min: 1, max: 50, step: 1, unit: "%" },
  { k: "held", label: "Booked meetings that are held", min: 10, max: 100, step: 5, unit: "%" },
];
const eur = (n: number) => (isFinite(n) ? "€" + Math.round(n).toLocaleString("en-GB") : "n/a");

export default function Calculator({ start, focus }: { start: { cph: number; conv: number; book: number; held: number }; focus?: string }) {
  const [v, setV] = useState(start);
  const rate = (v.conv / 100) * (v.book / 100) * (v.held / 100);
  const perMonth = (w: number) => (w * 52) / 12;
  const rows = [
    { name: "Flex", note: "€45 per calling hour", cost: 45 / (v.cph * rate) },
    { name: "Pay per held meeting", note: "€288 per held meeting", cost: 288 },
    { name: "Starter", note: "€699 a month, up to 150 calls a week", cost: 699 / (perMonth(150) * rate) },
    { name: "Growth", note: "€1,299 a month, up to 300 calls a week", cost: 1299 / (perMonth(300) * rate) },
    { name: "Scale", note: "€2,399 a month, up to 600 calls a week", cost: 2399 / (perMonth(600) * rate) },
  ];
  const top = Math.max(...rows.map((r) => (isFinite(r.cost) ? r.cost : 0)), 1);
  const funnel = [100, v.conv, (v.conv * v.book) / 100, (v.conv * v.book * v.held) / 10000];
  const fl = ["Calls", "Right person", "Booked", "Held"];
  return (
    <div className="bb-card bb-calc">
      <div className="bb-calc-in">
        <p className="bb-label">Your assumptions</p>
        {FIELDS.map((f) => (
          <label key={f.k} className="bb-calc-field">
            <span className="bb-calc-row"><span className="bb-body">{f.label}</span><span className="bb-strong">{v[f.k]}{f.unit}</span></span>
            <input type="range" min={f.min} max={f.max} step={f.step} value={v[f.k]} onChange={(e) => setV({ ...v, [f.k]: Number(e.target.value) })} aria-label={f.label} />
          </label>
        ))}
        <button type="button" className="v2-btn ghost" onClick={() => setV(start)}>Reset</button>
        <div className="bb-funnel" aria-label="Out of 100 calls">
          {funnel.map((n, i) => (
            <div key={fl[i]} className="bb-funnel-row">
              <span className="bb-small">{fl[i]}</span>
              <span className="bb-bar-track"><span className="bb-bar-fill" style={{ width: Math.max(1.5, n) + "%" }} /></span>
              <span className="bb-strong">{n < 10 ? n.toFixed(1) : Math.round(n)}</span>
            </div>
          ))}
          <p className="bb-small">Out of 100 calls, with your assumptions.</p>
        </div>
      </div>
      <div className="bb-calc-out">
        <p className="bb-label">Cost per held meeting</p>
        <ul className="bb-bars">
          {rows.map((r) => (
            <li key={r.name} className={r.name === focus ? "is-mark" : undefined}>
              <span className="bb-bar-label"><span className="bb-strong">{r.name}</span><span className="bb-small bb-calc-note">{r.note}</span></span>
              <span className="bb-bar-track"><span className="bb-bar-fill" style={{ width: (isFinite(r.cost) ? Math.max(2, (r.cost / top) * 100) : 0) + "%" }} /></span>
              <span className="bb-strong bb-bar-val">{eur(r.cost)}</span>
            </li>
          ))}
        </ul>
        <p className="bb-small">Monthly plans assume every call in the plan is made. These figures come from your inputs, not from BeeBlast results.</p>
      </div>
    </div>
  );
}
