"use client";
import { useState } from "react";

/* FAQ accordion in Clay's style: white cards, hairline ring, plus/minus
   toggle, one open at a time. The answer animates open/closed with a
   ~350ms height transition (grid-rows), matching Clay's FAQ motion -
   it used to snap open instantly because the answer was conditionally
   rendered. Copy is customer-facing only. */
export default function Faq({ items, width = "max-w-3xl" }: { items: Array<[string, string]>; width?: string }) {
  const [open, setOpen] = useState(0);
  return (
    <div className={`mx-auto ${width} space-y-3`}>
      {items.map(([q, a], i) => {
        const isOpen = open === i;
        return (
          <div key={q} className="overflow-hidden rounded-[12px] bg-white ring-1 ring-line">
            <button
              type="button"
              onClick={() => setOpen(isOpen ? -1 : i)}
              className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
              aria-expanded={isOpen}
            >
              <span className="text-[16px] font-bold">{q}</span>
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-lg leading-none ring-1 ring-line transition duration-300 ${isOpen ? "rotate-45 bg-ink text-white" : "bg-cream"}`} aria-hidden>
                +
              </span>
            </button>
            <div
              className={`grid transition-[grid-template-rows] duration-[350ms] [transition-timing-function:cubic-bezier(0.22,0.9,0.28,1)] ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
              aria-hidden={!isOpen}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="px-6 pb-6 text-[15px] leading-relaxed text-ink-soft">{a}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
