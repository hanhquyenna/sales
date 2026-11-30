"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BLOG_BLUR } from "@/lib/blog-blur";

export interface PostCard {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  image: string;
  category: string;
  blur: string;
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/* AUD-173: the first row of cards sits above the fold — its images are
   preloaded (priority) like the featured image, so the card never paints
   as a blank cream block while the optimizer warms up. Cards below the
   fold stay lazy. */
function Card({ p, priority }: { p: PostCard; priority?: boolean }) {
  return (
    <Link href={`/blog/${p.slug}`} className="group overflow-hidden rounded-[24px] bg-white ring-1 ring-line transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:ring-accent">
      <div className="relative h-44 overflow-hidden bg-cream">
        <Image src={p.image} alt={p.title} fill className="object-cover transition-transform duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] group-hover:scale-[1.04]" sizes="(max-width: 768px) 100vw, 826px" priority={priority} placeholder={p.blur ? "blur" : "empty"} blurDataURL={p.blur || undefined} />
      </div>
      <div className="p-5">
        <div className="flex items-center gap-2 text-xs text-ink-soft">
          <span className="rounded-full bg-cream px-2.5 py-0.5 font-semibold text-ink">{p.category}</span>
          <span>{fmtDate(p.date)}</span>
        </div>
        <div className="mt-2 text-lg font-bold leading-snug">{p.title}</div>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-soft">{p.excerpt}</p>
        <div className="mt-3 text-sm font-semibold text-accent">Read the article →</div>
      </div>
    </Link>
  );
}

export default function BlogIndexClient({ posts, featuredSlug, featuredImage }: { posts: PostCard[]; featuredSlug: string; featuredImage?: string }) {
  const categories = ["All", ...Array.from(new Set(posts.map((p) => p.category)))];
  const [active, setActive] = useState("All");
  const featured = posts.find((p) => p.slug === featuredSlug) ?? posts[0];
  // The featured slot can show an override image (featured.webp), whose
  // blur lives under its own path, not the featured post's image.
  const featuredBlur = BLOG_BLUR[featuredImage ?? featured.image] ?? featured.blur;
  const visible = active === "All" ? posts : posts.filter((p) => p.category === active);

  return (
    <>
      {/* Featured post */}
      {featured && (
        <section className="mx-auto w-full max-w-[1328px] px-4 sm:px-6">
          <Link href={`/blog/${featured.slug}`} className="group grid overflow-hidden rounded-[32px] bg-white ring-1 ring-line transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:ring-accent md:grid-cols-2">
            <div className="relative h-64 overflow-hidden bg-cream md:h-auto md:min-h-[340px]">
              <Image src={featuredImage ?? featured.image} alt={featured.title} fill className="object-cover transition-transform duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] group-hover:scale-[1.04]" sizes="(max-width: 768px) 100vw, 1280px" priority placeholder={featuredBlur ? "blur" : "empty"} blurDataURL={featuredBlur || undefined} />
            </div>
            <div className="flex flex-col justify-center p-8 md:p-10">
              <div className="flex items-center gap-2 text-xs text-ink-soft">
                <span className="rounded-full bg-cream px-2.5 py-0.5 font-semibold text-ink">Featured</span>
                <span className="rounded-full bg-cream px-2.5 py-0.5 font-semibold text-ink">{featured.category}</span>
                <span>{fmtDate(featured.date)}</span>
              </div>
              <div className="mt-4 text-[28px] font-bold leading-tight tracking-[-0.01em] md:text-[34px]">{featured.title}</div>
              <p className="mt-3 text-[15.5px] leading-relaxed text-ink-soft">{featured.excerpt}</p>
              <div className="mt-5 text-sm font-semibold text-accent">Read the article →</div>
            </div>
          </Link>
        </section>
      )}

      {/* Category filter + grid */}
      <section className="mx-auto w-full max-w-[1328px] px-4 pt-14 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setActive(c)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${
                active === c ? "bg-ink text-white ring-ink" : "bg-white text-ink ring-line hover:ring-accent"
              }`}
            >
              {c}
            </button>
          ))}
          <span className="ml-1 text-sm text-ink-soft">
            {`${visible.length} ${visible.length === 1 ? "article" : "articles"}`}
          </span>
        </div>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {visible.map((p, i) => (
            <Card key={p.slug} p={p} priority={i < 3} />
          ))}
        </div>
      </section>
    </>
  );
}
