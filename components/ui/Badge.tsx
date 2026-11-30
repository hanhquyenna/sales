import type { ReactNode } from "react";

/* FIX WAVE F — the ONE badge/pill family. Flat rectangles, 6px radius,
   soft-tint fills (token classes .pill-* / .tag-* / .badge-gated in
   app/globals.css). The gated chip is the spec exception made explicit:
   pale yellow #FDF3D7 with ⚡ + lock. */

export type BadgeVariant =
  | "green" | "yellow" | "red" | "grey" | "cache"
  | "gated" | "upgrade" | "beta" | "locked";

const CLS: Record<BadgeVariant, string> = {
  green: "pill pill-green",
  yellow: "pill pill-yellow",
  red: "pill pill-red",
  grey: "pill pill-grey",
  cache: "pill pill-cache",
  gated: "badge-gated",
  upgrade: "tag-upgrade",
  beta: "tag-beta",
  locked: "tag-locked",
};

export default function Badge({
  variant, children, title,
}: {
  variant: BadgeVariant; children: ReactNode; title?: string;
}) {
  return (
    <span className={CLS[variant]} title={title}>
      {variant === "gated" && <span aria-hidden>⚡</span>}
      {children}
      {variant === "gated" && (
        <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2.4} aria-hidden>
          <rect x="5" y="11" width="14" height="9" rx="1.5" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
      )}
    </span>
  );
}
