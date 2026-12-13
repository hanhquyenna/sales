"use client";
import { useState } from "react";

/* One chart, one claim: what an hour of the client's own seller costs next to a BeeBlast Flex calling hour.
   Every input is editable and labelled with where its default comes from. Shared tokens only. */
export type HourInput = { key: string; label: string; unit: string; min: number; max: number; step: number; value: number; note: string; href?: string };

const eur = (n: number) => "€" + Math.round(n).toLocaleString("en-GB");

export default function HourCost({ inputs, ours, oursLabel, oursNote }: { inputs: HourInput[]; ours: number; oursLabel: string; oursNote: string }) {
  const init = Object.fromEntries(inputs.map((i) => [i.key, i.value])) as Record<string, number>;
  const [v, setV] = useState(init);
  const yearly = v.pay * 12 * (1 + v.extra / 100) + v.bonus;
  const hourly = yearly / v.hours;
  const monthHours = (v.calling * 52) / 12;
  const max = Math.max(hourly, ours) * 1.08;
  const rows = [
    { name: "An hour of your seller", val: hourly, mo: hourly * monthHours, mine: true },
    { name: oursLabel, val: ours, mo: ours * monthHours, mine: false },
  ];
  return (
    <div className="bb-card bb-hc">
      <div className="bb-hc-in bb-pad">
        <p className="bb-label">Your numbers</p>
        {inputs.map((i) => (
          <label key={i.key} className="bb-hc-row">
            <span className="bb-hc-top"><span className="bb-strong">{i.label}</span><span className="bb-strong bb-hc-val">{i.unit === "€" ? eur(v[i.key]) : v[i.key].toLocaleString("en-GB") + " " + i.unit}</span></span>
            <input type="range" min={i.min} max={i.max} step={i.step} value={v[i.key]} aria-label={i.label} onChange={(e) => setV({ ...v, [i.key]: Number(e.target.value) })} />
            <span className="bb-small">{i.href ? <a className="bb-src" href={i.href} target="_blank" rel="noopener noreferrer">{i.note} <span aria-hidden="true">↗</span></a> : i.note}</span>
          </label>
        ))}
        <button type="button" className="v2-btn ghost bb-hc-reset" onClick={() => setV(init)}>Reset to the defaults</button>
      </div>
      <div className="bb-hc-out bb-pad">
        <p className="bb-label">Cost of one hour</p>
        <div className="bb-hc-bars">
          {rows.map((r) => (
            <div key={r.name} className="bb-hc-bar">
              <span className="bb-hc-top"><span className="bb-strong">{r.name}</span><span className="bb-price">{eur(r.val)}</span></span>
              <span className="bb-hc-track"><span className={"bb-hc-fill" + (r.mine ? "" : " is-ours")} style={{ width: (r.val / max) * 100 + "%" }} /></span>
              <span className="bb-small">{eur(r.mo)} a month for {Math.round(monthHours)} hours of calling</span>
            </div>
          ))}
        </div>
        <p className="bb-lead bb-hc-say">{hourly < ours * 0.85 ? "On these numbers your seller's hour is cheaper." : hourly > ours * 1.15 ? "On these numbers your seller's hour costs more." : "On these numbers the two hours cost about the same."} So price per hour is not the reason to hand calling off. The reason is that {Math.round(monthHours)} hours a month go back to the work only your seller can do.</p>
        <p className="bb-small">{oursNote}</p>
      </div>
    </div>
  );
}
