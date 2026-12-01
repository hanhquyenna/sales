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
// 'empty' (AUD-267) is a built-in section the user cleared: body "".
// It is NOT edited — the next draft fills it again from the sources.

export type AiSectionSource = "draft" | "edited" | "empty";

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

// ---- Additional draft sources (HubSpot evidence + company data) ----
//
// Two more sources can feed the same five sections, merged honestly:
// the customer's own HubSpot contacts (their real customers beat any
// guess at an ICP) and provider company data for their own domain
// (industry, size, headquarters, LinkedIn, description — facts only,
// quoted or listed, never embellished). Both are optional inputs; with
// neither present the draft is byte-identical to the website-only one.

export interface HubSpotDraftEvidence {
  contactCount: number;
  companies: { name: string; domain: string; industry: string; location?: string }[];
  titles: { title: string; count: number }[];
  industries: string[];
  locations: string[];
}

// ---- Structured ICP fields (Slice A amendment, icp-data-flow plan) ----
//
// Alongside the prose sections, the draft stores the structured ICP
// fields the folded-in sources can actually support, in
// Workspace.aiIcpFields: industries, company locations, company size
// band, job titles, seniority levels — each with the source(s) that
// populated it. A field a source does not support stays empty; no
// value is ever invented to fill one. (The website supports none of
// these reliably — its contribution stays in the prose.) Rendering
// the prose FROM these fields and editing them is AUD-265.

export interface IcpFields {
  industries: string[];
  locations: string[];
  companySize: string; // exactly as the provider reports it (count or bracket)
  jobTitles: string[];
  seniorityLevels: string[];
  fieldSources: Record<string, string[]>; // field name -> ["hubspot" | "company"]
  updatedAt: string;
}

// Deterministic seniority read of a job title — the title itself is
// the evidence; a title that matches no level contributes none.
export function seniorityOfTitle(title: string): string | null {
  const t = title.toLowerCase();
  if (/\b(chief|ceo|cfo|cto|coo|cmo|cro|owner|founder|partner|president)\b/.test(t)) return "Executive";
  if (/\b(vp|vice president)\b/.test(t)) return "VP";
  if (/\bdirector\b/.test(t)) return "Director";
  if (/\bhead of\b/.test(t)) return "Head";
  if (/\bmanager\b/.test(t)) return "Manager";
  if (/\blead\b/.test(t)) return "Lead";
  return null;
}

function dedupe(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of values) {
    const key = v.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(v.trim());
  }
  return out;
}

export function buildIcpFields(src: { hubspot?: HubSpotDraftEvidence | null; company?: CompanyFacts | null }): IcpFields {
  const hubspot = src.hubspot ?? null;
  const company = src.company ?? null;
  const fieldSources: Record<string, string[]> = {};
  const mark = (field: string, source: string, contributed: boolean) => {
    if (!contributed) return;
    fieldSources[field] = [...(fieldSources[field] ?? []), source];
  };

  const industries = dedupe([
    ...(hubspot?.industries ?? []),
    ...(company?.industry ? [company.industry] : []),
  ]);
  mark("industries", "hubspot", (hubspot?.industries.length ?? 0) > 0);
  mark("industries", "company", !!company?.industry);

  const locations = dedupe([
    ...(hubspot?.locations ?? []),
    ...(company?.headquarters ? [company.headquarters] : []),
  ]);
  mark("locations", "hubspot", (hubspot?.locations.length ?? 0) > 0);
  mark("locations", "company", !!company?.headquarters);

  const companySize = company?.size ?? "";
  mark("companySize", "company", !!companySize);

  const jobTitles = dedupe((hubspot?.titles ?? []).map((t) => t.title));
  mark("jobTitles", "hubspot", jobTitles.length > 0);

  const seniorityLevels = dedupe(
    (hubspot?.titles ?? []).map((t) => seniorityOfTitle(t.title)).filter((s): s is string => !!s),
  );
  mark("seniorityLevels", "hubspot", seniorityLevels.length > 0);

  return { industries, locations, companySize, jobTitles, seniorityLevels, fieldSources, updatedAt: new Date().toISOString() };
}

export interface CompanyFacts {
  name: string;
  domain: string;
  industry: string;
  size: string; // employee count or bracket, exactly as the provider reports it
  headquarters: string;
  linkedinUrl: string;
  description: string;
  specialties: string[];
  supplier: string;
}

export interface DraftSources {
  signals: WebsiteSignals;
  about: string;
  fileTexts: string[];
  hubspot?: HubSpotDraftEvidence | null;
  company?: CompanyFacts | null;
}

// Pull the factual fields out of a stored enrich_company row result
// ({ status, value, payload, supplier } — the SupplierResult shape the
// router saves). Provider payloads differ in field names (People Data
// Labs vs Coresignal), so the reads are defensive; a result with no
// usable fact returns null.
export function extractCompanyFacts(rowResultJson: string | null | undefined): CompanyFacts | null {
  if (!rowResultJson) return null;
  let parsed: any;
  try { parsed = JSON.parse(rowResultJson); } catch { return null; }
  if (!parsed || (parsed.status !== "done" && parsed.status !== "found")) return null;
  const p = (parsed.payload ?? {}) as Record<string, any>;
  const str = (...vals: unknown[]): string => {
    for (const v of vals) {
      if (typeof v === "string" && v.trim()) return v.trim();
      if (typeof v === "number" && Number.isFinite(v)) return String(v);
    }
    return "";
  };
  const loc = (p.location ?? {}) as Record<string, any>;
  const hqParts = [loc.locality, loc.region, loc.country].filter((v) => typeof v === "string" && v.trim());
  const facts: CompanyFacts = {
    name: str(p.name, p.company_name, p.display_name, p.company?.name),
    domain: str(p.domain, p.website).replace(/^https?:\/\//, "").replace(/\/.*$/, ""),
    industry: str(p.industry),
    size: str(p.employee_count, p.employees_count, p.employeeCount, p.size),
    headquarters: str(
      loc.name,
      hqParts.length ? hqParts.join(", ") : "",
      p.headquarters_location,
      [p.hq_city, p.hq_country].filter((v) => typeof v === "string" && v.trim()).join(", "),
      typeof p.hq === "string" ? p.hq : "",
    ),
    linkedinUrl: str(p.linkedin_url, p.linkedinUrl),
    description: truncate(str(p.summary, p.description), 500),
    specialties: (Array.isArray(p.specialties) ? p.specialties : Array.isArray(p.tags) ? p.tags : [])
      .filter((s: unknown): s is string => typeof s === "string" && s.trim().length > 0)
      .slice(0, 8),
    supplier: typeof parsed.supplier === "string" ? parsed.supplier : "",
  };
  if (!facts.name && !facts.industry && !facts.description && !facts.linkedinUrl) return null;
  return facts;
}

function companyFactsLine(facts: CompanyFacts): string {
  const parts: string[] = [];
  if (facts.industry) parts.push(`Industry: ${facts.industry}`);
  if (facts.size) parts.push(/^\d+$/.test(facts.size) ? `Company size: ${facts.size} employees` : `Company size: ${facts.size}`);
  if (facts.headquarters) parts.push(`Headquarters: ${facts.headquarters}`);
  if (facts.linkedinUrl) parts.push(`LinkedIn: ${facts.linkedinUrl}`);
  if (facts.specialties.length) parts.push(`Specialties: ${facts.specialties.join(", ")}`);
  return parts.length ? `From company data: ${parts.join(" · ")}` : "";
}

export function draftSectionBody(title: string, input: DraftSources): string {
  const { signals, about } = input;
  const hubspot = input.hubspot ?? null;
  const company = input.company ?? null;
  const name = domainName(signals.domain || "your company");
  const siteText = [signals.description, ...signals.headings, ...signals.paragraphs].filter(Boolean).join(" ");
  const fileText = (input.fileTexts || []).filter(Boolean).join("\n").slice(0, 4000);
  const aboutClean = about.trim();
  const audience = audienceSentences(`${aboutClean} ${siteText} ${fileText}`);

  switch (title) {
    case "Company Description": {
      // The site's own description first, then its opening paragraphs,
      // then the title. Never an invented description.
      let body = "";
      if (signals.description) body = truncate(signals.description, 600);
      else if (signals.paragraphs[0]) body = truncate(signals.paragraphs.join(" "), 600);
      else if (signals.title) body = `${name} — ${truncate(signals.title, 200)}`;
      if (!signals.reachable && !body) body = `We couldn't reach ${signals.url || "your website"} to read it, so this draft starts from what you told us. Add a short description of what ${name} sells and who it serves.`;
      if (!body) body = `Add a short description of what ${name} sells and who it serves.`;
      if (aboutClean && signals.reachable) body = `${body}\n\nIn your words: ${truncate(aboutClean, 400)}`;
      if (company) {
        if (company.description && !body.includes(company.description.slice(0, 40))) {
          body = `${body}\n\n${company.description}`;
        }
        const line = companyFactsLine(company);
        if (line) body = `${body}\n\n${line}`;
      }
      return body;
    }
    case "Ideal Customer Profile": {
      const parts: string[] = [];
      if (hubspot) {
        const titleList = hubspot.titles.slice(0, 4).map((t) => t.title).join(", ");
        const nameList = hubspot.companies.slice(0, 5).map((c) => c.name).filter(Boolean).join(", ");
        parts.push(
          `From your HubSpot contacts (${hubspot.contactCount} people): your current customers include ${titleList || "buyers"}${nameList ? ` at companies like ${nameList}` : ""}.`,
        );
      }
      if (aboutClean) parts.push(truncate(aboutClean, 600));
      else if (audience.length) parts.push(audience.join(" "));
      if (company && company.industry) {
        parts.push(
          `Company data describes ${company.name || name} as ${/^[aeiou]/i.test(company.industry) ? "an" : "a"} ${company.industry} company${company.size ? ` with ${company.size} employees` : ""}${company.headquarters ? `, based in ${company.headquarters}` : ""}.`,
        );
      }
      if (parts.length === 0) {
        return `We couldn't find who you sell to on your website yet — describe your ideal customer here: the kind of company, its size, and what makes it a good fit.`;
      }
      return parts.join("\n\n");
    }
    case "Buyer Personas": {
      if (hubspot && hubspot.titles.length) {
        const titleList = hubspot.titles.map((t) => (t.count > 1 ? `${t.title} (×${t.count})` : t.title)).join(", ");
        const lead = `The people who buy from you, from your HubSpot contacts: ${titleList}.`;
        return audience.length ? `${lead}\n\nThe buyers behind that profile: ${audience.join(" ")}` : lead;
      }
      return audience.length
        ? `The buyers behind that profile: ${audience.join(" ")}`
        : `Add the people who buy from you — their job titles, what they are responsible for, and why they buy.`;
    }
    case "Interest Signals": {
      const fromWords = audienceSentences(`${aboutClean} ${fileText}`);
      return fromWords.length
        ? fromWords.join(" ")
        : `Add the buying signals that tell you an account is ready — for example, new hires in the buying role, a funding round, or new job posts from the account.`;
    }
    case "End Market": {
      const parts: string[] = [];
      if (hubspot && hubspot.industries.length) {
        parts.push(`Your current customers operate in: ${hubspot.industries.join(", ")}.`);
      } else if (hubspot && hubspot.companies.length) {
        parts.push(`Your current customers include companies like ${hubspot.companies.slice(0, 5).map((c) => c.name).filter(Boolean).join(", ")}.`);
      }
      if (audience.length) parts.push(audience.join(" "));
      if (company && (company.industry || company.headquarters)) {
        const bits = [company.industry, company.headquarters].filter(Boolean).join(", ");
        parts.push(`From company data: ${company.name || name} — ${bits}.`);
      }
      if (parts.length === 0) {
        return `Describe the end market your customers serve — the industries and regions their buyers are in.`;
      }
      return parts.join("\n\n");
    }
    default:
      return "";
  }
}

export function draftSections(input: DraftSources): AiSection[] {
  const now = new Date().toISOString();
  const mk = (title: string): AiSection => ({
    id: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    title,
    body: draftSectionBody(title, input),
    source: "draft",
    updatedAt: now,
  });
  return CORE_SECTION_TITLES.map((t) => mk(t));
}

export function parseSections(raw: string | null | undefined): AiSection[] {
  try {
    const v = JSON.parse(raw || "[]");
    if (!Array.isArray(v)) return [];
    return v.filter((s) => s && typeof s.title === "string" && typeof s.body === "string")
      .map((s) => ({ id: typeof s.id === "string" ? s.id : s.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"), title: s.title, body: s.body, source: s.source === "edited" ? "edited" : s.source === "empty" ? "empty" : "draft", custom: s.custom === true, updatedAt: typeof s.updatedAt === "string" ? s.updatedAt : new Date().toISOString() }));
  } catch { return []; }
}
