import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import { getPost, getPosts } from "@/lib/blog";

export const dynamic = "force-dynamic";

/* Article layout follows Clay's blog template (live clay.com/blog + one
   article screenshotted 30 Nov 2026, browser task 5d42b6a7; clone-map
   "Website — Blog articles"): centred title (~56px bold) + centred grey
   subtitle + centred "Category • Date" byline, hero CONTAINED at ~1280px
   wide / ~550px tall with ~24px radius, narrow centred body (~800px,
   18px, generous leading), in-article images contained with small grey
   captions, and a LEFT rail with an INDEX (TOC built from the post's real
   H2 headings) plus category links. The earlier claim that Clay has no
   sidebar was wrong — the live screenshots show the left INDEX rail.
   Our posts carry no author field, so the byline shows category and date
   only; the subtitle reuses the post's existing excerpt. */
function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();
  // AUD-133: Clay's article template ends with a closing H2 CTA section
  // inside the same column plus a next-article link; ours ended at the
  // last paragraph. Next = the next-newest post by date.
  const posts = await getPosts();
  const idx = posts.findIndex((p) => p.slug === slug);
  const next = idx >= 0 && idx < posts.length - 1 ? posts[idx + 1] : posts[0]?.slug === slug ? null : posts[0] ?? null;
  const categories = Array.from(new Set(posts.map((p) => p.category)));
  return (
    <div className="min-h-screen bg-white">
      <Nav />
      <article className="mx-auto w-full max-w-[1328px] px-4 pt-14 sm:px-6">
        <Link href="/blog" className="text-sm font-medium text-ink-soft hover:underline">← Blog</Link>

        {/* Centred header: title, subtitle (the post's excerpt), byline. */}
        <header className="mx-auto mt-10 max-w-[800px] text-center">
          <h1 className="text-[40px] font-semibold leading-[1.05] tracking-[-0.02em] md:text-[56px]">{post.title}</h1>
          <p className="mx-auto mt-5 max-w-[720px] text-[18px] leading-relaxed text-ink-soft md:text-[20px]">{post.excerpt}</p>
          <div className="mt-5 text-[15px]">
            <Link href={`/blog?category=${encodeURIComponent(post.category)}`} className="font-semibold text-ink hover:underline">{post.category}</Link>
            <span className="mx-2 text-ink-soft">•</span>
            <span className="text-ink-soft">{fmtDate(post.date)}</span>
          </div>
        </header>

        {/* Contained hero: ~1280px wide, ~550px tall, 24px radius. */}
        <div className="relative mx-auto mt-10 aspect-[1280/550] w-full max-w-[1280px] overflow-hidden rounded-[24px] bg-cream">
          {/* AUD-173: blur placeholder — the hero is priority-preloaded but
              the 446KB source still needs ~400ms in the optimizer on a cold
              cache; the inlined blur paints the image's own tones at once
              instead of a blank cream block. */}
          <Image src={post.image} alt={post.title} fill className="object-cover" sizes="(max-width: 1280px) 100vw, 1280px" priority placeholder={post.blur ? "blur" : "empty"} blurDataURL={post.blur || undefined} />
        </div>

        {/* Body + left rail. At xl the body stays centred (~800px) and the
            rail sits in the left gutter; below xl the rail is hidden. */}
        <div className="mx-auto mt-12 max-w-[1280px] xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,800px)_minmax(0,1fr)]">
          <aside className="hidden xl:block">
            <div className="sticky top-24 ml-auto w-[220px] space-y-8 pr-2">
              {post.headings.length > 0 && (
                <nav aria-label="On this page">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Index</div>
                  <ul className="mt-3 space-y-2.5">
                    {post.headings.map((h) => (
                      <li key={h.id}>
                        <a href={`#${h.id}`} className="block text-[14px] leading-snug text-ink-soft hover:text-ink hover:underline">{h.text}</a>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Categories</div>
                <ul className="mt-3 space-y-2.5">
                  {categories.map((c) => (
                    <li key={c}>
                      <Link href={`/blog?category=${encodeURIComponent(c)}`} className="block text-[14px] leading-snug text-ink-soft hover:text-ink hover:underline">{c}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </aside>

          <div className="mx-auto w-full min-w-0 max-w-[800px]">
            <div
              className="blog-body space-y-5 text-[18px] leading-[1.65] text-ink [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-2 [&_figcaption]:mt-3 [&_figcaption]:text-center [&_figcaption]:text-[14px] [&_figcaption]:italic [&_figcaption]:leading-snug [&_figcaption]:text-ink-soft [&_figure]:my-2 [&_h2]:pt-8 [&_h2]:scroll-mt-24 [&_h2]:text-[28px] [&_h2]:font-semibold [&_h2]:leading-[1.15] [&_h2]:tracking-[-0.01em] [&_h3]:pt-4 [&_h3]:text-[21px] [&_h3]:font-semibold [&_img]:w-full [&_img]:rounded-[24px] [&_li]:ml-5 [&_li]:list-disc [&_li]:mt-1.5 [&_ol_li]:list-decimal [&_strong]:font-semibold"
              dangerouslySetInnerHTML={{ __html: post.html }}
            />
            {/* Closing CTA + next article (AUD-133, Clay's article template). */}
            <section className="mt-14 rounded-[28px] bg-[#F9F8F6] p-8 ring-1 ring-black/5">
              <h2 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.01em]">Start with 150 free credits</h2>
              <p className="mt-3 text-[17px] leading-relaxed text-ink-soft">
                Build your first table and run your first search — every action shows its price in credits before it runs.
              </p>
              <Link href="/signup" className="mt-6 inline-flex items-center rounded-full bg-ink px-6 py-3 text-[16px] font-semibold text-white transition-colors duration-150 hover:bg-black">
                Start free trial
              </Link>
            </section>
            {next && (
              <Link href={`/blog/${next.slug}`} className="mt-8 block rounded-[24px] border border-line bg-white p-6 transition-colors duration-150 hover:bg-cream">
                <span className="text-[12px] font-semibold uppercase tracking-[0.13em] text-ink-soft">Next article</span>
                <span className="mt-2 block text-[20px] font-semibold leading-snug">{next.title}</span>
                <span className="mt-1 block text-[15px] text-ink-soft">{next.excerpt}</span>
              </Link>
            )}
          </div>
        </div>
      </article>
      <div className="pt-16"><Footer /></div>
    </div>
  );
}
