import { promises as fs } from "fs";
import path from "path";
import { marked, type Tokens } from "marked";
import { BLOG_BLUR } from "./blog-blur";

export interface PostHeading {
  id: string;
  text: string;
}

export interface Post {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  image: string;
  category: string;
  html: string;
  // BLOG-06: the post's real H2 headings, in order, with anchor ids —
  // the article page builds its left INDEX rail from these, never from
  // invented entries. Empty for posts with no H2 sections.
  headings: PostHeading[];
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

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[*_`~]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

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
  // BLOG-06: headings from the markdown tokens (not the rendered HTML),
  // so the rail and the ids can never disagree. Posts have no code fences,
  // so the sequential <h2> replacement below lines up with this list.
  const headings: PostHeading[] = marked
    .lexer(body)
    .filter((t): t is Tokens.Heading => t.type === "heading" && (t as Tokens.Heading).depth === 2)
    .map((t) => ({ id: slugifyHeading(t.text), text: t.text }));
  const html = marked.parse(body) as string;
  let h2Index = 0;
  const htmlWithIds = html.replace(/<h2>/g, () => {
    const h = headings[h2Index++];
    return `<h2 id="${h ? h.id : `section-${h2Index}`}">`;
  });
  return {
    slug,
    title: meta.title ?? slug,
    date: meta.date ?? "",
    excerpt: meta.excerpt ?? "",
    image: meta.image ?? "",
    category: POST_CATEGORIES[slug] ?? "Notes",
    html: htmlWithIds,
    headings,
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
