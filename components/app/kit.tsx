"use client";
import type { ReactNode } from "react";

// Shared pieces for the Outplay-style screens (Calls, Meetings, Tasks,
// Conversations): count tiles that filter a list, one coloured label per
// item, plain tabs, and label-above-value fields. One fact per column;
// nothing joined with dots.

export type Tone = "green" | "blue" | "amber" | "red" | "grey" | "pink";

const TONE: Record<Tone, string> = {
  green: "bg-[#e3f4e8] text-[#0a7a44] dark:bg-[#16301f] dark:text-[#7fd3a0]",
  blue: "bg-[#e5edff] text-[#1d4ed8] dark:bg-[#18233f] dark:text-[#93b4ff]",
  amber: "bg-[#fdf1dc] text-[#8a5a00] dark:bg-[#33270f] dark:text-[#f0c36a]",
  red: "bg-[#fde2e1] text-[#b42318] dark:bg-[#3a1715] dark:text-[#f3a29b]",
  grey: "bg-[#efeee9] text-ink dark:bg-[#2c2c2a] dark:text-white",
  pink: "bg-[#fde4ee] text-[#b0175c] dark:bg-[#3a1626] dark:text-[#f59ac2]",
};

export function Pill({ tone = "grey", children, className = "" }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={`inline-flex h-[22px] items-center whitespace-nowrap rounded-md px-2 text-xs font-medium ${TONE[tone]} ${className}`}>{children}</span>;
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
            className={`flex-1 border-r border-line px-3 py-2.5 text-center last:border-r-0 dark:border-[#2c2c2a] ${on ? "bg-[#eef4ea] dark:bg-[#16301f]" : "bg-white hover:bg-cream dark:bg-transparent dark:hover:bg-[#1f1f1e]"}`}
          >
            <span className={`block text-xl font-semibold tabular-nums ${on ? "text-[#0a7a44] dark:text-[#7fd3a0]" : it.tone === "red" && it.count > 0 ? "text-[#b42318]" : ""}`}>{it.count}</span>
            <span className={`block text-xs ${on ? "font-semibold text-[#0a7a44] dark:text-[#7fd3a0]" : ""}`}>{it.label}</span>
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
            <span className={`inline-flex h-[18px] min-w-[18px] items-center justify-center rounded px-1 text-[11px] font-semibold ${it.red && it.count > 0 ? "bg-[#fde2e1] text-[#b42318]" : "bg-[#efeee9] dark:bg-[#2c2c2a]"}`}>{it.count}</span>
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
