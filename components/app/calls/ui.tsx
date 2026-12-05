"use client";
import type { ReactNode, SelectHTMLAttributes } from "react";
import { fieldCls } from "@/components/ui/fields";

export function Chevron({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={`h-3.5 w-3.5 shrink-0 ${className}`} aria-hidden="true">
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Native select with the app field spec and a centred SVG chevron. */
export function Select({ className = "", children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }) {
  return (
    <div className={`relative ${className}`}>
      <select {...props} className={`${fieldCls} w-full cursor-pointer appearance-none pr-8 hover:border-[#a4a19a] disabled:cursor-default dark:hover:border-[#787771]`}>
        {children}
      </select>
      <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-ink dark:text-[#f2f1ec]">
        <Chevron />
      </span>
    </div>
  );
}

/** Compact action button. */
export function Chip({ children, className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#d9d9d6] bg-white px-2.5 text-xs font-medium text-ink hover:bg-[#f4f4f2] disabled:opacity-50 dark:border-[#3a3a38] dark:bg-[#1a1a19] dark:text-[#f2f1ec] dark:hover:bg-[#222221] ${className}`}
    >
      {children}
    </button>
  );
}

export function Dot({ color, className = "" }: { color: string; className?: string }) {
  return <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${className}`} style={{ background: color }} aria-hidden="true" />;
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 rounded-full transition-colors ${checked ? "bg-accent" : "bg-[#d9d9d6] dark:bg-[#3a3a38]"}`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? "left-[18px]" : "left-0.5"}`} />
      </button>
      <span>{label}</span>
    </label>
  );
}
