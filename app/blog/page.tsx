import Image from "next/image";
import Link from "next/link";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import Reveal from "@/components/site/Reveal";
import BlogIndexClient, { type PostCard } from "./BlogIndexClient";
import { getPosts } from "@/lib/blog";

export const dynamic = "force-dynamic";

const WRAP = "mx-auto w-full max-w-[1328px] px-4 sm:px-6";

// Categories live here, with the index, so the filter chips above the grid
// always match the posts shown. Keys are post slugs.
const CATEGORIES: Record<string, string> = {
  "quarry-vs-clay": "Comparisons",
  "how-waterfall-enrichment-works": "Enrichment",
  "pay-per-result-not-per-seat": "Pricing",
};

const FEATURED_SLUG = "quarry-vs-clay";

export default async function BlogIndex() {
  const raw = await getPosts();
  const posts: PostCard[] = raw.map((p) => ({
    slug: p.slug,
    title: p.title,
    date: p.date,
    excerpt: p.excerpt,
    image: p.image,
    category: CATEGORIES[p.slug] ?? "Notes",
  }));

  return (
    <div className="min-h-screen bg-cream">
      <Nav />

      {/* Header */}
      <section className={`${WRAP} pt-16 text-center`}>
        <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Blog</div>
        <h1 className="mx-auto mt-3 max-w-3xl text-5xl font-extrabold tracking-tight md:text-6xl">Notes on data and outcomes</h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
          How source-by-source enrichment works, what a credit actually buys, and why we price results instead of
          seats. Short reads, real numbers, nothing padded.
        </p>
      </section>

      <div className="pt-12">
        <BlogIndexClient posts={posts} featuredSlug={FEATURED_SLUG} />
      </div>

      {/* Credits callout */}
      <section className={`${WRAP} pt-20`}>
        <div className="rounded-[40px] bg-band px-7 py-12 text-white md:px-12 md:py-14">
          <div className="grid items-center gap-10 md:grid-cols-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-white/70">Credits, explained</div>
              <h2 className="mt-3 text-[30px] font-semibold leading-tight tracking-[-0.02em] md:text-[36px]">
                One credit is $0.10. One balance pays for everything.
              </h2>
              <p className="mt-4 text-[15.5px] leading-relaxed text-white/85">
                There is no second currency for outcomes and no per-seat charge hiding in the bill. The same balance
                that finds an email also books the call and holds the meeting, and a lookup that returns nothing is
                never charged.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/pricing" className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-ink">See pricing</Link>
                <Link href="/faq" className="rounded-full bg-lime px-6 py-3 text-sm font-semibold text-ink">Credits FAQ</Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                ["1 credit", "Find a work email, per result"],
                ["0.1 credits", "Verify an email, per result"],
                ["2,250 credits", "A booked discovery call"],
                ["3,990 credits", "A held qualified meeting"],
              ].map(([n, l]) => (
                <div key={l} className="rounded-[24px] bg-white/10 p-5 ring-1 ring-white/20">
                  <div className="text-[22px] font-bold leading-none">{n}</div>
                  <div className="mt-2 text-[13.5px] leading-snug text-white/80">{l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className={`${WRAP} py-24`}>
        <Reveal>
          <div className="group relative overflow-hidden rounded-[40px]">
            <div className="relative h-[420px] md:h-[480px]">
              <Image src="/art/hero-cta.webp" alt="Terraced clay strata steps rising toward a warm horizon, with a small lime flag on the top terrace" fill className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" sizes="1328px" />
              <div className="cta-gradient absolute inset-0" />
              <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-white">
                <h2 className="max-w-[760px] text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] md:text-[56px]">
                  Turn your lead lists into meetings today
                </h2>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <Link href="/signup" className="cta-cream rounded-full bg-white px-6 py-3 text-[16px] font-semibold text-ink shadow-lg">
                    Start free trial →
                  </Link>
                  <Link href="/contact" className="rounded-full bg-lime px-6 py-3 text-[16px] font-semibold text-ink shadow-lg transition-[background-color] duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-[#c2d63d]">
                    Get a demo →
                  </Link>
                </div>
                <p className="mt-5 text-[14.5px] text-white/85">150 credits on sign-up. No card needed.</p>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <Footer />
    </div>
  );
}
