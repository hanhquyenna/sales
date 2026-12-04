"use client";
import { useSyncExternalStore, type ReactNode, type Ref, type SelectHTMLAttributes } from "react";

const noopSubscribe = () => () => {};
/** False during server render and hydration, true after. Times must only be
 *  drawn on the client: the server runs in UTC, the viewer does not. */
export function useIsClient(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/** A meeting time in the viewer's own time zone (blank until hydrated). */
export function When({ iso, full = false }: { iso: string | null; full?: boolean }) {
  const client = useIsClient();
  if (!client || !iso) return null;
  if (!full) return <>{whenLabel(iso)}</>;
  const d = new Date(iso);
  return <>{Number.isNaN(d.getTime()) ? "-" : d.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</>;
}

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

// Clay-style soft tag for a status colour: pale fill, dark muted text.
const SOFT: Record<string, string> = {
  "#3f8f5f": "bg-[#eaf3ec] text-[#24543a] dark:bg-[#1c2a20] dark:text-[#b9dcc4]",
  "#c08a2e": "bg-[#fbf1df] text-[#6b4a12] dark:bg-[#2e2615] dark:text-[#ead3a4]",
  "#c0564b": "bg-[#fbebe9] text-[#7a2a22] dark:bg-[#311c1a] dark:text-[#efbdb6]",
  "#4a72b8": "bg-[#e9f0fa] text-[#1f3f6e] dark:bg-[#1b2433] dark:text-[#bcd0ee]",
};

/** A soft tag with a small dot in the status colour. */
export function StatusText({ color, label, className = "" }: { color: string; label: string; className?: string }) {
  const tone = SOFT[color.toLowerCase()] ?? "bg-[#f0efeb] text-[#2e2d29] dark:bg-[#2a2a28] dark:text-[#e6e5e0]";
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-xs font-medium ${tone} ${className}`}>
      <Dot color={color} className="h-1.5 w-1.5" />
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
