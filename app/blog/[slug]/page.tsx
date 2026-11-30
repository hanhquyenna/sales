import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import { getPost } from "@/lib/blog";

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
  return (
    <div className="min-h-screen bg-white">
      <Nav />
      <article className="mx-auto max-w-[768px] px-4 pt-14 sm:px-6">
        <Link href="/blog" className="text-sm font-medium text-ink-soft hover:underline">← Blog</Link>
        <div className="mt-10 text-[12px] font-semibold uppercase tracking-[0.13em] text-green">{post.category}</div>
        <h1 className="mt-3 text-[40px] font-semibold leading-[1.05] tracking-[-0.02em] md:text-[48px]">{post.title}</h1>
        <div className="mt-4 text-[15px] text-ink-soft">{`${new Date(post.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} · Quarry`}</div>
        <div className="relative mt-8 aspect-[16/9] w-full overflow-hidden rounded-[28px]">
          <Image src={post.image} alt={post.title} fill className="object-cover" sizes="(max-width: 768px) 100vw, 1536px" priority />
        </div>
        <div
          className="blog-body mt-10 space-y-5 text-[18px] leading-[1.65] text-ink [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-2 [&_figcaption]:mt-3 [&_figcaption]:text-center [&_figcaption]:text-[14px] [&_figcaption]:italic [&_figcaption]:leading-snug [&_figcaption]:text-ink-soft [&_figure]:my-2 [&_h2]:pt-8 [&_h2]:text-[28px] [&_h2]:font-semibold [&_h2]:leading-[1.15] [&_h2]:tracking-[-0.01em] [&_h3]:pt-4 [&_h3]:text-[21px] [&_h3]:font-semibold [&_img]:w-full [&_img]:rounded-[24px] [&_li]:ml-5 [&_li]:list-disc [&_li]:mt-1.5 [&_ol_li]:list-decimal [&_strong]:font-semibold"
          dangerouslySetInnerHTML={{ __html: post.html }}
        />
      </article>
      <div className="pt-16"><Footer /></div>
    </div>
  );
}
