import type { ReactNode } from "react";

/* FIX WAVE F — the ONE empty-state family.
   - EmptyLine: the plain centred line used by list/table surfaces
     ("No results", "No spend yet", …) — one padding, one text style.
   - EmptyState: the rich pattern (icon slot, heading, line, optional
     CTA) used by Orders / Audiences-style surfaces. */

export function EmptyLine({ children }: { children: ReactNode }) {
  return <div className="py-16 text-center text-sm text-ink-soft dark:text-[#a3a29b]">{children}</div>;
}

export default function EmptyState({
  icon, heading, line, cta,
}: {
  icon?: ReactNode; heading: string; line?: string; cta?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      {icon}
      <div className="mt-4 font-bold">{heading}</div>
      {line && <p className="mt-1 max-w-sm text-sm text-ink-soft dark:text-[#a3a29b]">{line}</p>}
      {cta}
    </div>
  );
}

/* The ONE loading pattern: shared spinner token + line, centred. */
export function LoadingLine({ children = "Loading…" }: { children?: ReactNode }) {
  return (
    <div className="flex items-center justify-center gap-2 py-8 text-center text-sm text-ink-soft dark:text-[#a3a29b]" role="status">
      <span className="spinner" aria-hidden />
      {children}
    </div>
  );
}
