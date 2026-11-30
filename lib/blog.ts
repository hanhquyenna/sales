import { promises as fs } from "fs";
import path from "path";
import { marked } from "marked";
import { BLOG_BLUR } from "./blog-blur";

export interface Post {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  image: string;
  category: string;
  html: string;
  // AUD-173: inlined 12px blur placeholder for the post image ("" when
  // no placeholder was generated for it) — paints the image's own tones
  // on the first paint instead of a blank cream block.
  blur: string;
}

/* One category per post, defined here with the data so the index cards
   and the article header can never disagree. Keys are post slugs. */
export const POST_CATEGORIES: Record<string, string> = {
  "quarry-vs-clay": "Comparisons",
  "how-waterfall-enrichment-works": "Enrichment",
  "pay-per-result-not-per-seat": "Pricing",
};

const DIR = path.join(process.cwd(), "content", "blog");

function parse(raw: string, slug: string): Post {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const meta: Record<string, string> = {};
  if (m) {
    for (const line of m[1].split("\n")) {
      const i = line.indexOf(":");
      if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
  }
  const body = m ? m[2] : raw;
  return {
    slug,
    title: meta.title ?? slug,
    date: meta.date ?? "",
    excerpt: meta.excerpt ?? "",
    image: meta.image ?? "",
    category: POST_CATEGORIES[slug] ?? "Notes",
    html: marked.parse(body) as string,
    blur: BLOG_BLUR[meta.image ?? ""] ?? "",
  };
}

export async function getPosts(): Promise<Post[]> {
  const files = await fs.readdir(DIR);
  const posts = await Promise.all(
    files.filter((f) => f.endsWith(".md")).map(async (f) => parse(await fs.readFile(path.join(DIR, f), "utf8"), f.replace(/\.md$/, ""))),
  );
  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

export async function getPost(slug: string): Promise<Post | null> {
  try {
    return parse(await fs.readFile(path.join(DIR, `${slug}.md`), "utf8"), slug);
  } catch {
    return null;
  }
}
