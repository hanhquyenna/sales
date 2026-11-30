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

/* AUD-179: column counts for the blog grid, keyed by the visible post
   count — the grid never renders an empty cell (see BlogIndexClient). */
const GRID_COLS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
};

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/* AUD-173: the first row of cards sits above the fold — its images are
   preloaded (priority) like the featured image, so the card never paints
   as a blank cream block while the optimizer warms up. Cards below the
   fold stay lazy.
   BLOG-04: Clay's category-grid card — cover ~270×145 (1.86:1), NO
   category label, title bold ~20px up to 3 lines, date ALONE at the card
   bottom in small grey, no "Read the article" link. The card is a plain
   cell of the bordered grid (.blog-grid); the date is pushed to the
   bottom with mt-auto so dates align across the row. */
function Card({ p, priority }: { p: PostCard; priority?: boolean }) {
  return (
    <Link href={`/blog/${p.slug}`} className="group flex flex-col bg-white p-6 transition-colors duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-cream/60">
      <div className="relative aspect-[270/145] overflow-hidden rounded-[16px] bg-cream">
        <Image src={p.image} alt={p.title} fill className="object-cover transition-transform duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] group-hover:scale-[1.04]" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px" priority={priority} placeholder={p.blur ? "blur" : "empty"} blurDataURL={p.blur || undefined} />
      </div>
      <div className="mt-4 text-[20px] font-bold leading-snug line-clamp-3">{p.title}</div>
      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-soft">{p.excerpt}</p>
      <div className="mt-auto pt-5 text-[13px] text-ink-soft">{fmtDate(p.date)}</div>
    </Link>
  );
}

export default function BlogIndexClient({ posts, featuredSlug, featuredImage, initialCategory }: { posts: PostCard[]; featuredSlug: string; featuredImage?: string; initialCategory?: string }) {
  const categories = ["All", ...Array.from(new Set(posts.map((p) => p.category)))];
  // BLOG-06: article pages link here with ?category= — honour it as the
  // starting filter (unknown values fall back to All).
  const [active, setActive] = useState(initialCategory && categories.includes(initialCategory) ? initialCategory : "All");
  const [query, setQuery] = useState("");
  const featured = posts.find((p) => p.slug === featuredSlug) ?? posts[0];
  // The featured slot can show an override image (featured.webp), whose
  // blur lives under its own path, not the featured post's image.
  const featuredBlur = BLOG_BLUR[featuredImage ?? featured.image] ?? featured.blur;
  // BLOG-01: search filters by title, excerpt or category; it combines
  // with the category pills. While a search is active the featured hero
  // is hidden so a matching post is not shown twice.
  const q = query.trim().toLowerCase();
  const searched = q ? posts.filter((p) => `${p.title} ${p.excerpt} ${p.category}`.toLowerCase().includes(q)) : posts;
  const visible = active === "All" ? searched : searched.filter((p) => p.category === active);

  return (
    <>
      {/* Header — BLOG-01: left-aligned like Clay's blog index, with a
          search field under the subtitle. Copy unchanged. */}
      <section className="mx-auto w-full max-w-[1328px] px-4 pt-16 sm:px-6">
        <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Blog</div>
        <h1 className="mt-3 max-w-3xl text-5xl font-semibold tracking-tight md:text-6xl">Notes on data and outcomes</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
          How source-by-source enrichment works, what a credit actually buys, and why we price results instead of
          seats. Short reads, real numbers, nothing padded.
        </p>
        <div className="relative mt-8 w-full max-w-[640px]">
          <svg className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-soft" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search blogs"
            aria-label="Search blogs"
            autoComplete="off"
            className="w-full rounded-full border border-line bg-white py-3 pl-11 pr-10 text-[15px] text-ink placeholder:text-ink-soft focus:border-accent focus:outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full px-2 py-1 text-[15px] leading-none text-ink-soft hover:text-ink">
              ×
            </button>
          )}
        </div>
      </section>

      {/* Featured post */}
      {featured && !q && (
        <section className="mx-auto mt-12 w-full max-w-[1328px] px-4 sm:px-6">
          <Link href={`/blog/${featured.slug}`} className="group grid overflow-hidden rounded-[32px] bg-white ring-1 ring-line transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:ring-accent md:grid-cols-2">
            <div className="relative h-64 overflow-hidden bg-cream md:h-auto md:min-h-[340px]">
              <Image src={featuredImage ?? featured.image} alt={featured.title} fill className="object-cover transition-transform duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] group-hover:scale-[1.04]" sizes="(max-width: 768px) 100vw, 1280px" priority placeholder={featuredBlur ? "blur" : "empty"} blurDataURL={featuredBlur || undefined} />
            </div>
            <div className="flex flex-col justify-center p-8 md:p-10">
              {/* BLOG-03: Clay's featured cards show category + date as small
                  plain text (category left, date right) — no chip. The old
                  "Featured" + category pills are gone; the hero's size and
                  position already mark it as featured. */}
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-semibold text-ink">{featured.category}</span>
                <span className="text-ink-soft">{fmtDate(featured.date)}</span>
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
            {q
              ? `${visible.length} ${visible.length === 1 ? "article" : "articles"} matching "${query.trim()}"`
              : `${visible.length} ${visible.length === 1 ? "article" : "articles"}`}
          </span>
        </div>
        {visible.length === 0 ? (
          <div className="mt-6 rounded-[24px] bg-white p-10 text-center ring-1 ring-line">
            <p className="text-lg font-semibold">No articles match &ldquo;{query.trim()}&rdquo;</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">Try a different word, or browse all articles.</p>
            <button
              type="button"
              onClick={() => { setQuery(""); setActive("All"); }}
              className="mt-5 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-black"
            >
              Clear search
            </button>
          </div>
        ) : (
          /* AUD-179: the grid's column count follows the visible post
             count (min 1, max 4). With only 3 posts a fixed 4-col grid
             left a visibly empty bordered 4th cell; no articles are
             invented — the grid simply never renders an empty cell. A
             4th article (when published) restores 4 columns on its own. */
          <div className="mt-6 overflow-hidden rounded-[24px] ring-1 ring-line">
            <div className={`blog-grid blog-grid-${Math.min(4, visible.length)} grid ${GRID_COLS[Math.min(4, visible.length)]}`}>
              {visible.map((p, i) => (
                <Card key={p.slug} p={p} priority={i < 3} />
              ))}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
