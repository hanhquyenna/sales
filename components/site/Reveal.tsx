"use client";
import { useEffect, useRef, type ReactNode } from "react";

// Progressive-enhancement scroll reveal.
//
// History: the first version of this component gated content behind a
// scroll-reveal (opacity: 0 until an IntersectionObserver fired), which
// made nearly every public page first paint at ~5-10% opacity and fade
// in over seconds - the "ghost load". Clay has no such wash: pages paint
// fully opaque, and its DOM shows no hidden pre-reveal states at all.
//
// This version is built so that failure mode cannot recur:
// - Server HTML and no-JS renders are ALWAYS fully visible. There is no
//   CSS or inline pre-state; with `animate` off (the default) this is a
//   plain wrapper, exactly like the pass-through it replaces.
// - With `animate` on and JS available, an element that starts FULLY
//   BELOW the viewport is given a pre-entry state by JS only - after
//   first paint, while it is off-screen - then eased in once when it
//   scrolls into view (fade + 16px rise, 700ms). Elements already on
//   screen at load are never touched, so nothing visible ever flashes
//   or waits at low opacity.
// - A 4s safety fallback force-shows the element even if the observer
//   never fires, and prefers-reduced-motion disables the whole thing.
export default function Reveal({
  children,
  className = "",
  animate = false,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  animate?: boolean;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!animate) return;
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Only animate elements that start fully below the fold; anything
    // already (nearly) visible stays exactly as it painted.
    if (el.getBoundingClientRect().top < window.innerHeight * 0.95) return;

    el.style.opacity = "0";
    el.style.transform = "translateY(16px)";

    let done = false;
    const show = () => {
      if (done) return;
      done = true;
      el.style.transition = `opacity 700ms cubic-bezier(0.22, 0.9, 0.28, 1) ${delay}ms, transform 700ms cubic-bezier(0.22, 0.9, 0.28, 1) ${delay}ms`;
      el.style.opacity = "1";
      el.style.transform = "translateY(0)";
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          show();
          io.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -6% 0px" }
    );
    io.observe(el);
    const fallback = setTimeout(show, 4000);
    return () => {
      io.disconnect();
      clearTimeout(fallback);
    };
  }, [animate, delay]);

  return (
    <div ref={ref} className={className || undefined}>
      {children}
    </div>
  );
}
