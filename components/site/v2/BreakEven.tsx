"use client";
import { useState } from "react";

const PRICE = 288;
const eur = (n: number) => "€" + Math.round(n).toLocaleString("en-GB");
const num = (s: string) => parseFloat(s.replace(/[^0-9.]/g, ""));

const field =
  "mt-2 h-[52px] w-full rounded-[12px] border border-black/30 bg-white px-4 text-[16px] text-ink outline-none transition-shadow duration-150 focus:border-[#0a7a44] focus:ring-4 focus:ring-[#0a7a44]/20";

export default function BreakEven() {
  const [worth, setWorth] = useState("");
  const [needed, setNeeded] = useState("");
  const w = num(worth);
  const n = num(needed);
  const ok = w > 0 && n > 0;
  const cost = ok ? n * PRICE : 0;
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="rounded-[24px] bg-white p-6 ring-1 ring-black/10 md:p-8">
        <label className="block text-[16px] font-semibold text-ink" htmlFor="be-worth">
          What one new client is worth to you, in euros
          <input
            id="be-worth"
            className={field}
            inputMode="numeric"
            autoComplete="off"
            value={worth}
            onChange={(e) => setWorth(e.target.value)}
          />
        </label>
        <label className="mt-5 block text-[16px] font-semibold text-ink" htmlFor="be-needed">
          Held meetings you need for one new client
          <input
            id="be-needed"
            className={field}
            inputMode="numeric"
            autoComplete="off"
            value={needed}
            onChange={(e) => setNeeded(e.target.value)}
          />
        </label>
      </div>
      <div className="flex flex-col justify-center rounded-[24px] bg-cream p-6 md:p-8" aria-live="polite">
        {ok ? (
          <>
            <p className="text-[16px] font-semibold text-ink">The meetings for one new client cost</p>
            <p className="text-[48px] font-semibold leading-[52px] tracking-[-0.02em] text-ink">{eur(cost)}</p>
            <p className="mt-4 text-[16px] font-semibold text-ink">One new client is worth</p>
            <p className="text-[48px] font-semibold leading-[52px] tracking-[-0.02em] text-ink">{eur(w)}</p>
            <p className="mt-4 text-[17px] leading-[26px] text-ink">
              {w >= cost ? "One new client covers the meetings." : "One new client does not cover the meetings yet."}
            </p>
          </>
        ) : (
          <>
            <p className="text-[48px] font-semibold leading-[52px] tracking-[-0.02em] text-ink">€288</p>
            <p className="mt-1 text-[17px] leading-[26px] text-ink">per held meeting. Fill in both fields to see your sum.</p>
          </>
        )}
      </div>
    </div>
  );
}
