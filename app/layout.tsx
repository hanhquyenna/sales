import type { Metadata, Viewport } from "next";
import { Inter, Inter_Tight } from "next/font/google";
import "./globals.css";
import "./site-v2.css";

// Inter Tight: the tight neo-grotesque that matches Clay's type feel
// (marketing type system, measured from clay.com screenshots, Nov 2026).
const interTight = Inter_Tight({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["500", "600"],
  variable: "--font-inter-tight",
  display: "swap",
});

// Inter (normal cut) for all text under 24px; the tight cut is only for headings.
const inter = Inter({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://beeblast.co"),
  title: "BeeBlast | We call the companies you want to meet",
  description:
    "You choose who to meet. BeeBlast calls them and books the meetings into your calendar. Pay by calling hour from €45 per calling hour.",
  openGraph: {
    title: "BeeBlast | We call the companies you want to meet",
    siteName: "BeeBlast",
    images: [{ url: "/brand/beeblast-og.png", width: 1200, height: 630, alt: "BeeBlast" }],
  },
};

// iPhone: cover the notch area so env(safe-area-inset-*) works for the
// sticky header and the floating Call/WhatsApp buttons.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`h-full antialiased ${interTight.variable} ${inter.variable}`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
