"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";

/* The homepage meeting band: a real office stock video, full-bleed like
   Clay's mid-page video bands (owner order, 30 Nov 2026 — the clay-figure
   LayeredBand scene it replaces is unreferenced, its files stay in
   public/art). Behaviour mirrors Clay's measured video handling
   (home-measure.json): below-fold loops start paused with preload="none",
   play while visible, pause off screen. The poster still (a graded frame
   from the same clip) is the loading state, the reduced-motion state and
   the failure state — if the video cannot load, the band still reads as a
   full-bleed office photograph and nothing on the page breaks.
   AUD-127 (30 Nov 2026): the poster <Image> lazy-loaded, so first paint
   was flat bg-cream #f7f4ec with the poster still arriving ~1.5s after
   networkidle0. The poster is now eager (priority) and the loading
   background is the poster's own average tone #8a8c7e — a neutral
   grey-green, never cream — so first paint already shows the still.

   Footage: "A male worker conducts a meeting by showing statistics",
   Coverr (coverr.co) — real shoot, free under the Coverr licence
   (coverr.co/license: free for commercial use, no attribution required).
   Source file 1920x1080; graded warm/bright toward the site palette and
   loop-seamed with a 1.2s crossfade into its own opening frames. */
export default function MeetingBand() {
  const ref = useRef<HTMLVideoElement>(null);
  const [reduced, setReduced] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setReduced(true);
      return;
    }
    // AUD-311 (2 Dec 2026): a pause() interrupting a still-pending play()
    // rejects with AbortError — that is the scroll-past-before-load case,
    // not a load failure. It must NOT set the failure state: the video
    // stays mounted and the observer plays it again when the band comes
    // back into view. Only genuine failures (unsupported source, media
    // error) fall back to the poster.
    const playVideo = () => {
      video.play().catch((e: unknown) => {
        if ((e as DOMException)?.name !== "AbortError") setFailed(true);
      });
    };
    if (typeof IntersectionObserver === "undefined") {
      playVideo();
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        // AUD-174 follow-up: take the LAST entry of each batch — a clipped
        // screenshot delivers a stale {isIntersecting:false} followed by the
        // real true in one batch, and the first entry would freeze the video
        // paused forever while in view.
        const entry = entries[entries.length - 1];
        if (entry.isIntersecting) {
          playVideo();
        } else {
          video.pause();
        }
      },
      { threshold: 0.05 }
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);

  return (
    <div className="absolute inset-0 bg-[#8a8c7e]">
      <Image
        src="/art/band-meeting-poster.webp"
        alt="A team meeting in a bright modern office: one colleague presents charts on a wall screen while another takes notes"
        fill
        className="object-cover"
        sizes="100vw"
        priority
        fetchPriority="high"
      />
      {!reduced && !failed && (
        <video
          ref={ref}
          className="absolute inset-0 h-full w-full object-cover"
          muted
          loop
          playsInline
          preload="none"
          poster="/art/band-meeting-poster.webp"
          aria-label="A team meeting in a bright modern office: one colleague presents charts on a wall screen while another takes notes"
          onError={() => setFailed(true)}
        >
          <source src="/video/meeting-band.webm" type="video/webm" />
          <source src="/video/meeting-band.mp4" type="video/mp4" />
        </video>
      )}
    </div>
  );
}
