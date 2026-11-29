import Image from "next/image";
import Link from "next/link";
import Nav from "./Nav";
import Footer from "./Footer";

export function PageShell({ eyebrow, title, intro, image, children }: {
  eyebrow: string; title: string; intro: string; image?: string; children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      <section className="mx-auto max-w-6xl px-4 pt-14">
        <div className="text-center">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">{eyebrow}</div>
          <h1 className="mx-auto mt-2 max-w-3xl text-5xl font-extrabold tracking-tight">{title}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-ink-soft">{intro}</p>
          <div className="mt-7 flex justify-center gap-3">
            <Link href="/signup" className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white">Start free trial</Link>
            <Link href="/pricing" className="rounded-full bg-white px-6 py-3 text-sm font-semibold ring-1 ring-line">See pricing</Link>
          </div>
        </div>
        {image && (
          <div className="relative mx-auto mt-12 h-72 max-w-4xl overflow-hidden rounded-[24px]">
            <Image src={image} alt={title} fill className="object-cover" sizes="(max-width: 768px) 100vw, 896px" priority />
          </div>
        )}
      </section>
      <section className="mx-auto max-w-6xl px-4 py-14">{children}</section>
      <Footer />
    </div>
  );
}

export function FeatureCards({ cards }: { cards: Array<[string, string]> }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {cards.map(([h, b]) => (
        <div key={h} className="rounded-[24px] bg-white p-6 ring-1 ring-line">
          <div className="text-lg font-bold">{h}</div>
          <p className="mt-2 text-sm text-ink-soft">{b}</p>
        </div>
      ))}
    </div>
  );
}
