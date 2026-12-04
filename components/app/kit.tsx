"use client";
import type { ReactNode } from "react";

// Shared pieces for the Outplay-style screens (Calls, Meetings, Tasks,
// Conversations): count tiles that filter a list, one coloured label per
// item, plain tabs, and label-above-value fields. One fact per column;
// nothing joined with dots.

export type Tone = "green" | "blue" | "amber" | "red" | "grey" | "pink";

// Clay-style tags: a soft fill with dark, muted text of the same hue.
// Nothing bright; the label carries the meaning, the colour only groups.
const TONE: Record<Tone, string> = {
  green: "bg-[#eaf3ec] text-[#24543a] dark:bg-[#1c2a20] dark:text-[#b9dcc4]",
  blue: "bg-[#e9f0fa] text-[#1f3f6e] dark:bg-[#1b2433] dark:text-[#bcd0ee]",
  amber: "bg-[#fbf1df] text-[#6b4a12] dark:bg-[#2e2615] dark:text-[#ead3a4]",
  red: "bg-[#fbebe9] text-[#7a2a22] dark:bg-[#311c1a] dark:text-[#efbdb6]",
  grey: "bg-[#f0efeb] text-[#2e2d29] dark:bg-[#2a2a28] dark:text-[#e6e5e0]",
  pink: "bg-[#f1ecf8] text-[#4b3470] dark:bg-[#271f33] dark:text-[#d6c8ef]",
};

export function Pill({ tone = "grey", children, className = "" }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={`inline-flex h-6 items-center whitespace-nowrap rounded-md px-2 text-xs font-medium ${TONE[tone]} ${className}`}>{children}</span>;
}

export function CountTiles<K extends string>({ items, value, onChange }: { items: { key: K; label: string; count: number; tone?: "red" }[]; value: K; onChange: (k: K) => void }) {
  return (
    <div className="flex overflow-hidden rounded-xl border border-line dark:border-[#2c2c2a]" role="tablist">
      {items.map((it) => {
        const on = it.key === value;
        return (
          <button
            key={it.key}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(it.key)}
            className={`flex-1 border-r border-line px-4 py-3 text-left last:border-r-0 dark:border-[#2c2c2a] ${on ? "bg-[#f4f3ef] shadow-[inset_0_-2px_0_#1a1a1a] dark:bg-[#222221] dark:shadow-[inset_0_-2px_0_#fff]" : "bg-white hover:bg-[#faf9f7] dark:bg-transparent dark:hover:bg-[#1f1f1e]"}`}
          >
            <span className={`block text-xs ${on ? "font-semibold" : "font-medium"}`}>{it.label}</span>
            <span className="mt-0.5 flex items-center gap-2 text-xl font-semibold tabular-nums">
              {it.count}
              {it.tone === "red" && it.count > 0 && <Pill tone="amber">To do</Pill>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Tabs<K extends string>({ items, value, onChange }: { items: { key: K; label: string; count?: number; red?: boolean }[]; value: K; onChange: (k: K) => void }) {
  return (
    <div className="flex gap-6 border-b border-line dark:border-[#2c2c2a]" role="tablist">
      {items.map((it) => (
        <button
          key={it.key}
          type="button"
          role="tab"
          aria-selected={it.key === value}
          onClick={() => onChange(it.key)}
          className={`-mb-px inline-flex items-center gap-1.5 border-b-2 py-2 text-sm ${it.key === value ? "border-ink font-semibold dark:border-white" : "border-transparent hover:border-line"}`}
        >
          {it.label}
          {typeof it.count === "number" && (
            <span className={`inline-flex h-[18px] min-w-[18px] items-center justify-center rounded px-1 text-[11px] font-semibold ${it.red && it.count > 0 ? TONE.amber : TONE.grey}`}>{it.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-xs font-semibold">{label}</div>
      <div className="mt-0.5 text-sm">{children}</div>
    </div>
  );
}

export const btn = "inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-white px-3.5 text-sm font-medium hover:bg-cream disabled:cursor-default disabled:opacity-50 dark:border-[#3a3a38] dark:bg-[#1f1f1e] dark:hover:bg-[#262625]";
export const btnSm = "inline-flex h-7 items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-line bg-white px-2.5 text-xs font-medium hover:bg-cream disabled:opacity-50 dark:border-[#3a3a38] dark:bg-[#1f1f1e]";
export const btnGreen = "inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0f6b3a] px-4 text-sm font-semibold text-white hover:bg-[#0c5a31] disabled:cursor-default disabled:opacity-50";
export const btnGreenSm = "inline-flex h-7 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-[#0f6b3a] px-2.5 text-xs font-semibold text-white hover:bg-[#0c5a31] disabled:opacity-50";
export const th = "h-9 whitespace-nowrap bg-[#faf9f7] px-3 text-left text-xs font-semibold dark:bg-[#1b1b1a]";
export const td = "h-11 whitespace-nowrap border-t border-[#f2f1ee] px-3 text-sm dark:border-[#262625]";

export function Card({ title, children, className = "", right }: { title?: string; children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <section className={`rounded-xl border border-line bg-white p-4 dark:border-[#2c2c2a] dark:bg-[#1a1a19] ${className}`}>
      {(title || right) && (
        <div className="mb-3 flex items-center gap-2">
          {title && <h3 className="text-sm font-semibold">{title}</h3>}
          <span className="flex-1" />
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

export function fmtDuration(sec: number): string {
  if (!sec) return "";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m ? `${m} min` : `${s} sec`;
}
