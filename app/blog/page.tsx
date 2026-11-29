import Image from "next/image";
import Link from "next/link";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import { getPosts } from "@/lib/blog";

export const dynamic = "force-dynamic";

export default async function BlogIndex() {
  const posts = await getPosts();
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      <section className="mx-auto max-w-6xl px-4 pt-14">
        <h1 className="text-center text-5xl font-extrabold tracking-tight">Blog</h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-ink-soft">Notes on data, waterfalls, credits and paying for outcomes.</p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {posts.map((p) => (
            <Link key={p.slug} href={`/blog/${p.slug}`} className="overflow-hidden rounded-[24px] bg-white ring-1 ring-line hover:ring-accent">
              <div className="relative h-44">
                <Image src={p.image} alt={p.title} fill className="object-cover" sizes="(max-width: 768px) 100vw, 33vw" />
              </div>
              <div className="p-5">
                <div className="text-xs text-ink-soft">{new Date(p.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</div>
                <div className="mt-1.5 text-lg font-bold leading-snug">{p.title}</div>
                <p className="mt-2 text-sm text-ink-soft">{p.excerpt}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <div className="pt-16"><Footer /></div>
    </div>
  );
}
