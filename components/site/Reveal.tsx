import type { ReactNode } from "react";

// Plain layout wrapper. This used to gate content behind a scroll-reveal
// (opacity: 0 until an IntersectionObserver fired), which made nearly
// every public page first paint at ~5-10% opacity and fade in over
// seconds - the "ghost load". Clay has no such wash: pages paint fully
// opaque. The component stays so call sites keep their structure, but it
// renders children directly with no visibility gating and no client JS.
export default function Reveal({ children, className = "" }: { children: ReactNode; className?: string; delay?: number }) {
  return <div className={className || undefined}>{children}</div>;
}
