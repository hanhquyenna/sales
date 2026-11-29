import Link from "next/link";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-white">
      <Nav />
      <main className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">404</div>
        <h1 className="mt-3 text-5xl font-semibold leading-[1.0] tracking-tight">This page could not be found.</h1>
        <p className="mx-auto mt-4 max-w-md text-[16px] leading-relaxed text-ink-soft">
          The page you are looking for does not exist or has moved. Head back home and start again from there.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white">Back to home</Link>
          <Link href="/pricing" className="rounded-full bg-white px-6 py-3 text-sm font-semibold ring-1 ring-line">See pricing</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
