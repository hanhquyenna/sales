import type React from "react";

/* Layered clay step scenes, built the same way as the home hero: a plate, a drifting
   backdrop and cut-out clay layers that float and shift with the pointer (.hero-layer,
   driven by mirror.js on [data-scene]). All art is the existing 818 to 1600 px clay
   cut-outs, so every layer stays sharp at 3x. Motion is off under prefers-reduced-motion. */

type Layer = { src: string; w: number; h: number; left: number; bottom: number; width: number; d: number; z: number; anim?: string; extra?: "funnel" | "flag" };

const L = (src: string, w: number, h: number, left: number, bottom: number, width: number, d: number, z: number, anim?: string, extra?: "funnel" | "flag"): Layer => ({ src, w, h, left, bottom, width, d, z, anim, extra });

const SCENES: Record<string, Layer[]> = {
  list: [
    L("hero-obj-terminal", 824, 1203, 7, 12, 15, 0.35, 2),
    L("hero-obj-funnel", 1465, 1141, 22, 14, 43, 0.55, 3, "hero-anim-funnel", "funnel"),
    L("hero-obj-table", 1547, 902, 58, 2, 38, 1, 5),
  ],
  call: [
    L("hero-obj-terminal", 824, 1203, 6, 12, 13, 0.35, 2),
    L("icon-contact", 1600, 1600, 24, 6, 48, 0.6, 3, "cs-float"),
    L("hero-obj-envelope", 840, 1180, 72, 10, 20, 0.55, 3, "hero-anim-env"),
  ],
  check: [
    L("hero-obj-magnifier", 818, 1509, 12, 8, 21, 0.85, 4, "hero-anim-mag"),
    L("icon-trust-shield", 1600, 1600, 36, 10, 38, 0.6, 3, "cs-float"),
    L("band-terrace-tiles-pile", 1519, 1150, 66, 3, 30, 1, 5),
  ],
  book: [
    L("band-meeting-presenter", 938, 1547, 8, 6, 17, 0.85, 4, "cs-float"),
    L("icon-booked-meeting", 1600, 1600, 26, 6, 46, 0.6, 3, "cs-float"),
    L("hero-obj-envelope", 840, 1180, 74, 9, 19, 0.55, 3, "hero-anim-env"),
  ],
};

export type SceneName = keyof typeof SCENES;

export default function ClayScene({ name, label, className = "", pos = "50% 42%" }: { name: SceneName; label: string; className?: string; pos?: string }) {
  const fill: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: pos };
  return (
    <div className={`cs ${className}`} data-scene="1" role="img" aria-label={label}>
      <img alt="" aria-hidden="true" src="/art/hero-landscape.png" width={1920} height={1280} loading="lazy" decoding="async" style={fill} />
      <div aria-hidden="true" className="hero-layer absolute inset-0" style={{ "--d": 0.33, zIndex: 1 } as React.CSSProperties}>
        <img alt="" src="/art/hero-bg.png" width={1920} height={1280} loading="lazy" decoding="async" className="hero-plate-drift" style={fill} />
      </div>
      {SCENES[name].map((l) => (
        <div key={l.src} aria-hidden="true" className="hero-layer absolute" style={{ left: l.left + "%", bottom: l.bottom + "%", width: l.width + "%", "--d": l.d, zIndex: l.z } as React.CSSProperties}>
          <div className={`relative w-full ${l.anim || ""}`} style={{ aspectRatio: `${l.w} / ${l.h}` }}>
            <img alt="" src={`/art/${l.src}.webp`} width={l.w} height={l.h} loading="lazy" decoding="async" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" }} />
            {l.extra === "funnel" && (
              <div className="hero-anim-tiles absolute inset-0">
                <img alt="" src={`/art/${l.src}.webp`} width={l.w} height={l.h} loading="lazy" decoding="async" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", clipPath: "inset(70% 0% 0% 46%)" }} />
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
