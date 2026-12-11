import Script from "next/script";

/* Behaviour for the appointment-setting marketing pages (ported from the
   approved 11 Dec 2026 preview): hero parallax, product tour, typewriter,
   story carousel, menus, FAQ/compare toggles (mirror.js) and reveals,
   header elevation, floating Call/WhatsApp visibility, blog filter, FAQ
   search, article TOC, local-only contact form (theme-v2.js). */
export default function SiteV2Scripts() {
  return (
    <>
      <Script src="/site-v2/mirror.js" strategy="afterInteractive" />
      <Script src="/site-v2/theme-v2.js" strategy="afterInteractive" />
    </>
  );
}
