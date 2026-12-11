"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

/* Hero scene composed in code (owner direction, Nov 2026): a sharp
   high-res landscape plate with Quarry's clay objects as separate
   transparent layers, each on its own slow code-driven loop — no video.
   Clay's motion is near-still (measured mean frame diff is tiny), so
   every amplitude here is a few px / ~1-2deg, phases desynced.
   hero-landscape.png stays underneath as the poster / pre-JS layer, so
   first paint is a complete, sharp scene; the plate + layers composite
   over it at the identical crop. Pointer parallax is an enhancement
   only: lerped, max 6px on the nearest layer, pointer:fine only, and
   everything is fully static under prefers-reduced-motion. */

type Layer = {
  name: string;
  src: string;
  aspect: string;
  /** Tailwind placement: base (mobile stage) + md (desktop stage). */
  place: string;
  /** Parallax depth factor: plate .33 (≈2px), mid .55, near 1 (6px). */
  depth: number;
  anim?: string;
  sizes: string;
};

const LAYERS: Layer[] = [
  {
    name: "terminal",
    src: "/art/hero-obj-terminal.webp",
    aspect: "aspect-[824/1203]",
    place: "left-[2%] bottom-[27%] w-[15%] md:left-[6%] md:bottom-[13%] md:w-[7.5%]",
    depth: 0.35,
    sizes: "(min-width: 768px) 16vw, 30vw",
  },
  {
    name: "funnel",
    src: "/art/hero-obj-funnel.webp",
    aspect: "aspect-[1465/1141]",
    place: "left-[17%] bottom-[31%] w-[40%] md:left-[14.5%] md:bottom-[15%] md:w-[21.5%]",
    depth: 0.55,
    anim: "hero-anim-funnel",
    sizes: "(min-width: 768px) 44vw, 80vw",
  },
  {
    name: "envelope",
    src: "/art/hero-obj-envelope.webp",
    aspect: "aspect-[840/1180]",
    place: "left-[63%] bottom-[29%] w-[27%] md:left-[56.5%] md:bottom-[14.5%] md:w-[15%]",
    depth: 0.55,
    anim: "hero-anim-env",
    sizes: "(min-width: 768px) 30vw, 54vw",
  },
  {
    name: "magnifier",
    src: "/art/hero-obj-magnifier.webp",
    aspect: "aspect-[818/1509]",
    place: "left-[46%] bottom-[5%] w-[18%] md:left-[46%] md:bottom-[5%] md:w-[9.5%]",
    depth: 0.85,
    anim: "hero-anim-mag",
    sizes: "(min-width: 768px) 20vw, 36vw",
  },
  {
    name: "table",
    src: "/art/hero-obj-table.webp",
    aspect: "aspect-[1547/902]",
    place: "left-[4%] bottom-[4%] w-[44%] md:left-[19%] md:bottom-[-7%] md:w-[21%]",
    depth: 1,
    sizes: "(min-width: 768px) 50vw, 88vw",
  },
  {
    name: "staircase",
    src: "/art/hero-obj-staircase.webp",
    aspect: "aspect-[1523/946]",
    place: "left-[62%] bottom-[4.5%] w-[36%] md:left-[72%] md:bottom-[5%] md:w-[19%]",
    depth: 1,
    sizes: "(min-width: 768px) 36vw, 72vw",
  },
];

const Z: Record<string, number> = {
  terminal: 2,
  funnel: 3,
  envelope: 3,
  magnifier: 4,
  table: 5,
  staircase: 5,
};

export default function HeroScene() {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let tx = 0,
      ty = 0,
      cx = 0,
      cy = 0;

    const loop = () => {
      cx += (tx - cx) * 0.055;
      cy += (ty - cy) * 0.055;
      stage.style.setProperty("--px", `${cx.toFixed(2)}px`);
      stage.style.setProperty("--py", `${cy.toFixed(2)}px`);
      if (Math.abs(tx - cx) > 0.02 || Math.abs(ty - cy) > 0.02) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
      }
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      tx = (((e.clientX - r.left) / r.width) * 2 - 1) * 6;
      ty = (((e.clientY - r.top) / r.height) * 2 - 1) * 3.5;
      kick();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      kick();
    };
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", onLeave);
    return () => {
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={stageRef}
      className="relative h-[440px] overflow-hidden [mask-image:linear-gradient(to_bottom,black_52%,transparent_98%)] [-webkit-mask-image:linear-gradient(to_bottom,black_52%,transparent_98%)] md:h-[520px]"
    >
      {/* Poster / pre-JS layer: the approved composite painting. */}
      <Image
        src="/art/hero-landscape.png"
        alt="Clay scene of green hills with an envelope, a magnifying glass and a small table"
        fill
        priority
        className="object-cover object-[50%_42%]"
        sizes="100vw"
      />
      {/* Base plate: the empty landscape, very slow drift for life. */}
      <div className="hero-layer absolute inset-0" style={{ "--d": 0.33, zIndex: 1 } as React.CSSProperties} aria-hidden="true">
        <Image
          src="/art/hero-bg.png"
          alt=""
          fill
          className="hero-plate-drift object-cover object-[50%_42%]"
          sizes="100vw"
        />
      </div>

      {LAYERS.map((l) => (
        <div
          key={l.name}
          className={`hero-layer absolute ${l.place}`}
          style={{ "--d": l.depth, zIndex: Z[l.name] } as React.CSSProperties}
          aria-hidden="true"
        >
          <div className={`relative w-full ${l.aspect} ${l.anim ?? ""}`}>
            <Image src={l.src} alt="" fill className="object-contain" sizes={l.sizes} />
            {l.name === "funnel" && (
              /* Loose tiles at the funnel's mouth: a registered copy of
                 the same raster, clipped to the spill region, bobbing
                 on its own phase inside the funnel's rock. */
              <div className="hero-anim-tiles absolute inset-0">
                <Image
                  src={l.src}
                  alt=""
                  fill
                  className="object-contain [clip-path:inset(70%_0%_0%_46%)]"
                  sizes={l.sizes}
                />
              </div>
            )}
            {l.name === "staircase" && (
              /* The flag: a registered copy of the same raster, clipped
                 to the flag, fluttering around the pole base while the
                 steps themselves stay grounded. */
              <div className="hero-anim-flag absolute inset-0">
                <Image
                  src={l.src}
                  alt=""
                  fill
                  className="object-contain [clip-path:inset(0%_5%_83%_81%)]"
                  sizes={l.sizes}
                />
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
