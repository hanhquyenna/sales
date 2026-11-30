import type { Metadata } from "next";
import { Inter_Tight } from "next/font/google";
import "./globals.css";

// Inter Tight: the tight neo-grotesque that matches Clay's type feel
// (marketing type system, measured from clay.com screenshots, Nov 2026).
const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter-tight",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BeeBlast - Every source. One table.",
  description:
    "BeeBlast is a Clay-like leads platform: find, enrich and verify B2B contacts from many sources in one table, pay per result in credits, and upgrade rows to booked calls and held meetings.",
  icons: { icon: "/brand/quarry-mark.webp" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`h-full antialiased ${interTight.variable}`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
