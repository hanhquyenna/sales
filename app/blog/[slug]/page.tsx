import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import { getPost } from "@/lib/blog";

export const dynamic = "force-dynamic";

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();
  return (
    <div className="min-h-screen bg-white">
      <Nav />
      <article className="mx-auto max-w-3xl px-4 pt-12">
        <Link href="/blog" className="text-sm font-medium text-ink-soft hover:underline">← Blog</Link>
        <h1 className="mt-3 text-4xl font-semibold leading-[1.0] tracking-tight">{post.title}</h1>
        <div className="mt-2 text-sm text-ink-soft">{`${new Date(post.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} · Quarry`}</div>
        <div className="relative mt-6 h-72 overflow-hidden rounded-[24px]">
          <Image src={post.image} alt={post.title} fill className="object-cover" sizes="(max-width: 768px) 100vw, 1472px" priority />
        </div>
        <div
          className="blog-body mt-8 space-y-4 text-[17px] leading-relaxed [&_h2]:pt-4 [&_h2]:text-2xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_ol_li]:list-decimal [&_strong]:font-bold"
          dangerouslySetInnerHTML={{ __html: post.html }}
        />
      </article>
      <div className="pt-16"><Footer /></div>
    </div>
  );
}
