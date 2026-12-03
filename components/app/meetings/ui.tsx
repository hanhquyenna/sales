"use client";
import type { ReactNode, Ref, SelectHTMLAttributes } from "react";

export function Chevron({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden className={className}>
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Dot({ color, className = "" }: { color: string; className?: string }) {
  return <span aria-hidden className={`inline-block h-2 w-2 shrink-0 rounded-full ${className}`} style={{ background: color }} />;
}

/** "● Accepted" — small solid dot + dark text. */
export function StatusText({ color, label, className = "" }: { color: string; label: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${className}`}>
      <Dot color={color} />
      {label}
    </span>
  );
}

export function fmtCreditsN(n: number): string {
  return (Math.round(n * 100) / 100).toLocaleString("en-US", { maximumFractionDigits: 2 });
}

/** "◯ 3,990 credits" / "◯ Free". */
export function Credits({ credits, free = false, className = "" }: { credits?: number; free?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-ink dark:text-white ${className}`}>
      <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full border-[1.5px] border-current" />
      {free ? "Free" : `${fmtCreditsN(credits ?? 0)} credits`}
    </span>
  );
}

/** Native select with an inline SVG chevron and an optional status dot. */
export function Select({
  dot, className = "", children, ref, ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { dot?: string; children: ReactNode; ref?: Ref<HTMLSelectElement> }) {
  return (
    <div className={`relative ${className}`}>
      {dot && <Dot color={dot} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />}
      <select
        ref={ref}
        {...rest}
        className={`h-9 w-full appearance-none rounded-lg border border-line bg-white pr-8 text-sm text-ink outline-none focus:border-ink/40 disabled:opacity-60 dark:border-[#3a3a38] dark:bg-[#1f1f1e] dark:text-white ${dot ? "pl-7" : "pl-3"}`}
      >
        {children}
      </select>
      <Chevron className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink" />
    </div>
  );
}

export const inputCls =
  "h-9 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-ink/40 dark:border-[#3a3a38] dark:bg-[#1f1f1e] dark:text-white";

export function Chip({ children, onClick, disabled, title }: { children: ReactNode; onClick?: () => void; disabled?: boolean; title?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="inline-flex h-7 items-center gap-1 rounded-lg border border-line bg-white px-2.5 text-xs font-medium text-ink hover:bg-cream disabled:cursor-default disabled:opacity-50 disabled:hover:bg-white dark:border-[#3a3a38] dark:bg-[#1f1f1e] dark:text-white"
    >
      {children}
    </button>
  );
}

export const primaryBtn =
  "inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-dark disabled:cursor-default disabled:opacity-50";

// ---- dates ----
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export function whenLabel(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = Date.now();
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const day = d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  if (d.getTime() >= now - 60 * 60 * 1000) {
    const wd = d.toLocaleDateString("en-GB", { weekday: "short" });
    return `${wd} ${day} ${time}`;
  }
  if (now - d.getTime() < 7 * 86400000) return `${day} ${time}`;
  return day;
}

export { sameDay };
