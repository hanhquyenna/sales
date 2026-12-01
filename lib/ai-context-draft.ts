// AUD-261/224 — Knowledge Hub auto-draft (Clay's flow, honest version).
//
// Clay: website in -> ~90s of research -> five drafted sections
// (Company Description, Ideal Customer Profile, Buyer Personas,
// Interest Signals, End Market) -> the user reviews and edits the draft.
//
// Ours has no AI research API, so the draft is composed RULE-BASED from
// the website's own public text (title, meta description, headings,
// first paragraphs), the user's own "About your business" text, and the
// readable text of attached files. Nothing is invented: a section the
// sources say nothing about gets a short starter line that names what is
// missing, so the review step stays load-bearing (Clay's trace proves a
// draft can inherit the website's positioning, not the real business).
// Every section is marked source 'draft' until the user edits it, when
// it flips to 'edited' and the attribution flips with it.

export type AiSectionSource = "draft" | "edited";

export type AiSection = {
  id: string;
  title: string;
  body: string;
  source: AiSectionSource;
  custom?: boolean;
  updatedAt: string;
};

export const CORE_SECTION_TITLES = [
  "Company Description",
  "Ideal Customer Profile",
  "Buyer Personas",
  "Interest Signals",
  "End Market",
] as const;

export const MAX_CUSTOM_SECTIONS = 3;

export type WebsiteSignals = {
  url: string;
  domain: string;
  reachable: boolean;
  title: string;
  description: string;
  headings: string[];
  paragraphs: string[];
};

function cleanText(s: string): string {
  return s.replace(/\s+/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
}

function stripTags(html: string): string {
  return cleanText(html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " "));
}

function pickMeta(html: string, name: string): string {
  const m = html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*content=["']([^"']*)["']`, "i"))
    || html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*?(?:name|property)=["']${name}["']`, "i"));
  return m ? cleanText(m[1]) : "";
}

// Fetch the public website and pull the signals a draft can be built
// from. Never throws: an unreachable site still yields a (thin) signals
// object with reachable=false so the draft can fall back to the user's
// own words instead of failing the whole flow.
export async function fetchWebsiteSignals(rawUrl: string): Promise<WebsiteSignals> {
  let url = rawUrl.trim();
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  let domain = "";
  try { domain = new URL(url).hostname.replace(/^www\./, ""); } catch { domain = url; }
  const base: WebsiteSignals = { url, domain, reachable: false, title: "", description: "", headings: [], paragraphs: [] };
  let res: Response;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    res = await fetch(url, { signal: ctrl.signal, headers: { "user-agent": "BeeBlastBot/1.0 (knowledge-hub draft)" }, redirect: "follow" });
    clearTimeout(t);
  } catch { return base; }
  if (!res.ok) return base;
  let html = "";
  try { html = await res.text(); } catch { return base; }
  if (html.length > 500_000) html = html.slice(0, 500_000);
  const title = cleanText((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").replace(/<[^>]+>/g, ""));
  const description = pickMeta(html, "description") || pickMeta(html, "og:description");
  const headings = Array.from(html.matchAll(/<h[12][^>]*>([\s\S]*?)<\/h[12]>/gi))
    .map((m) => stripTags(m[1])).filter((h) => h.length > 2 && h.length < 160).slice(0, 12);
  const paragraphs = Array.from(html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi))
    .map((m) => stripTags(m[1])).filter((p) => p.length > 40 && p.length < 1200).slice(0, 12);
  return { ...base, reachable: true, title, description, headings, paragraphs };
}

function truncate(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n).trimEnd()}…` : s;
}

function domainName(domain: string): string {
  return domain.split(".")[0].replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

// Sentences from the sources that mention customers / buyers / markets.
// Kept verbatim (the site's own words) so the draft never invents a claim.
// Price sentences ($/€/£, per-month) are skipped — a price is not an
// audience or a buying signal, and it reads oddly drafted into one.
function audienceSentences(text: string): string[] {
  const hits: string[] = [];
  for (const s of text.split(/(?<=[.!?])\s+/)) {
    const t = s.trim();
    if (t.length < 20 || t.length > 400) continue;
    if (/[$€£]|per month|\/month/i.test(t)) continue;
    if (/\b(customers?|clients?|business(?:es)?|teams?|compan(?:y|ies)|agenc(?:y|ies)|buyers?|users?|audience|serv(?:e|es|ing)|help(?:s|ing)?|for)\b/i.test(t)) hits.push(t);
    if (hits.length >= 3) break;
  }
  return hits;
}

export function draftSections(input: {
  signals: WebsiteSignals;
  about: string;
  fileTexts: string[];
}): AiSection[] {
  const { signals, about } = input;
  const name = domainName(signals.domain || "your company");
  const siteText = [signals.description, ...signals.headings, ...signals.paragraphs].filter(Boolean).join(" ");
  const fileText = (input.fileTexts || []).filter(Boolean).join("\n").slice(0, 4000);
  const aboutClean = about.trim();
  const now = new Date().toISOString();
  const mk = (title: string, body: string): AiSection => ({ id: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"), title, body, source: "draft", updatedAt: now });

  // Company Description — the site's own description first, then its
  // opening paragraphs, then the title. Never an invented description.
  let company = "";
  if (signals.description) company = truncate(signals.description, 600);
  else if (signals.paragraphs[0]) company = truncate(signals.paragraphs.join(" "), 600);
  else if (signals.title) company = `${name} — ${truncate(signals.title, 200)}`;
  if (!signals.reachable && !company) company = `We couldn't reach ${signals.url || "your website"} to read it, so this draft starts from what you told us. Add a short description of what ${name} sells and who it serves.`;
  if (!company) company = `Add a short description of what ${name} sells and who it serves.`;
  if (aboutClean && signals.reachable) company = `${company}\n\nIn your words: ${truncate(aboutClean, 400)}`;

  // The other four sections lean on the user's own words first (the
  // about text and file text are the only sources that know the real
  // ICP); the site text is quoted where it names an audience.
  const audience = audienceSentences(`${aboutClean} ${siteText} ${fileText}`);
  const icp = aboutClean
    ? truncate(aboutClean, 600)
    : audience.length
      ? audience.join(" ")
      : `We couldn't find who you sell to on your website yet — describe your ideal customer here: the kind of company, its size, and what makes it a good fit.`;
  const personas = audience.length
    ? `The buyers behind that profile: ${audience.join(" ")}`
    : `Add the people who buy from you — their job titles, what they are responsible for, and why they buy.`;
  const signalsBody = audienceSentences(`${aboutClean} ${fileText}`).length
    ? audienceSentences(`${aboutClean} ${fileText}`).join(" ")
    : `Add the buying signals that tell you an account is ready — for example, new hires in the buying role, a funding round, or new job posts from the account.`;
  const endMarket = audience.length
    ? audience.join(" ")
    : `Describe the end market your customers serve — the industries and regions their buyers are in.`;

  return [
    mk("Company Description", company),
    mk("Ideal Customer Profile", icp),
    mk("Buyer Personas", personas),
    mk("Interest Signals", signalsBody),
    mk("End Market", endMarket),
  ];
}

export function parseSections(raw: string | null | undefined): AiSection[] {
  try {
    const v = JSON.parse(raw || "[]");
    if (!Array.isArray(v)) return [];
    return v.filter((s) => s && typeof s.title === "string" && typeof s.body === "string")
      .map((s) => ({ id: typeof s.id === "string" ? s.id : s.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"), title: s.title, body: s.body, source: s.source === "edited" ? "edited" as const : "draft" as const, custom: s.custom === true, updatedAt: typeof s.updatedAt === "string" ? s.updatedAt : new Date().toISOString() }));
  } catch { return []; }
}
