import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import { getPost, getPosts } from "@/lib/blog";

export const dynamic = "force-dynamic";

/* Article layout follows Clay's blog template (captured 30 Nov 2026,
   clay2/website/blog/reference-notes.md): one narrow centred reading
   column, category label above the title, date under the title, the
   cover at full column width, body set large with generous heading
   spacing, in-article images full width with a centred italic caption.
   No sidebar, no author card, no share rail — Clay has none. */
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
  return (
    <div className="min-h-screen bg-white">
      <Nav />
      <article className="mx-auto max-w-[768px] px-4 pt-14 sm:px-6">
        <Link href="/blog" className="text-sm font-medium text-ink-soft hover:underline">← Blog</Link>
        <div className="mt-10 text-[12px] font-semibold uppercase tracking-[0.13em] text-green">{post.category}</div>
        <h1 className="mt-3 text-[40px] font-semibold leading-[1.05] tracking-[-0.02em] md:text-[48px]">{post.title}</h1>
        <div className="mt-4 text-[15px] text-ink-soft">{`${new Date(post.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} · Quarry`}</div>
        <div className="relative mt-8 aspect-[16/9] w-full overflow-hidden rounded-[28px] bg-cream">
          {/* AUD-173: blur placeholder — the hero is priority-preloaded but
              the 446KB source still needs ~400ms in the optimizer on a cold
              cache; the inlined blur paints the image's own tones at once
              instead of a blank cream block. */}
          <Image src={post.image} alt={post.title} fill className="object-cover" sizes="(max-width: 768px) 100vw, 1536px" priority placeholder={post.blur ? "blur" : "empty"} blurDataURL={post.blur || undefined} />
        </div>
        <div
          className="blog-body mt-10 space-y-5 text-[18px] leading-[1.65] text-ink [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-2 [&_figcaption]:mt-3 [&_figcaption]:text-center [&_figcaption]:text-[14px] [&_figcaption]:italic [&_figcaption]:leading-snug [&_figcaption]:text-ink-soft [&_figure]:my-2 [&_h2]:pt-8 [&_h2]:text-[28px] [&_h2]:font-semibold [&_h2]:leading-[1.15] [&_h2]:tracking-[-0.01em] [&_h3]:pt-4 [&_h3]:text-[21px] [&_h3]:font-semibold [&_img]:w-full [&_img]:rounded-[24px] [&_li]:ml-5 [&_li]:list-disc [&_li]:mt-1.5 [&_ol_li]:list-decimal [&_strong]:font-semibold"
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
      </article>
      <div className="pt-16"><Footer /></div>
    </div>
  );
}
