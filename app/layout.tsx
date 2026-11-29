import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quarry — Every source. One table.",
  description:
    "Quarry is a Clay-like leads platform: find, enrich and verify B2B contacts from many sources in one table, pay per result in credits, and upgrade rows to booked calls and held meetings.",
  icons: { icon: "/brand/quarry-mark.webp" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
