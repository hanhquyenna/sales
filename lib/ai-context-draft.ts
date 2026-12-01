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

// AUD-277 — attribution + subsections (Clay parity). Every section
// and subsection carries who wrote it ("you" | "ai") and what it is
// based on (the full source line, e.g. "Based on your website",
// "Based on your edits", "From chat", "Based on Acme deck.pdf").
// Legacy rows predate these fields; parseSections derives them from
// `source` so old hubs render truthful attribution too.
export type AiEditor = "you" | "ai";

export interface AiSubsection {
  id: string;
  title: string;
  body: string;
  editedBy: AiEditor;
  basedOn: string;
  updatedAt: string;
  // Preserved across re-drafts even though the AI wrote it: set on
  // subsections the user applied from the refine chat (their tap is
  // the approval, like a manual edit). Plain user-created/edited
  // subsections are preserved via editedBy === "you".
  keep?: boolean;
}

export type AiSection = {
  id: string;
  title: string;
  body: string;
  source: AiSectionSource;
  custom?: boolean;
  updatedAt: string;
  editedBy?: AiEditor;
  basedOn?: string;
  subsections?: AiSubsection[];
};

export const MAX_SUBSECTIONS = 10;

export function subsectionPreserved(sub: AiSubsection): boolean {
  return sub.editedBy === "you" || sub.keep === true;
}

// The attribution a section renders with, filling legacy gaps from
// the pre-AUD-277 `source` field.
export function sectionAttribution(s: AiSection): { editedBy: AiEditor; basedOn: string } {
  if (s.editedBy && s.basedOn) return { editedBy: s.editedBy, basedOn: s.basedOn };
  if (s.source === "edited") return { editedBy: "you", basedOn: "Based on your edits" };
  return { editedBy: "ai", basedOn: "Based on your website" };
}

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
// the prose FROM these fields and editing them is AUD-265. The
// hub-input registry (lib/standard-inputs.ts) extends the shape with
// the remaining targeting fields, present-but-empty from the draft.

export interface IcpFields {
  industries: string[];
  locations: string[];
  companySize: string; // exactly as the provider reports it (count or bracket)
  jobTitles: string[];
  seniorityLevels: string[];
  // Standardized-registry extension (hub-input Slice 1): the remaining
  // targeting fields (T6–T11 in lib/standard-inputs.ts). No draft source
  // supports them today, so the draft writes them present-but-empty —
  // the registry accessor reads one shape whether or not a draft ran,
  // and a value is still never invented to fill one.
  suppression: string[];
  disqualifiers: string;
  buyingSignals: string[];
  businessModel: string;
  revenueRange: string;
  technologies: string[];
  fieldSources: Record<string, string[]>; // field name -> ["hubspot" | "company"]
  // Per-field meta (brief §3.2), merged alongside fieldSources:
  // fieldSources answers "where did the draft get this", fieldMeta
  // answers "what is the current value's source and when did a human
  // last stand behind it". Draft-written fields are never confirmed.
  fieldMeta: Record<string, { source: string; updatedAt: string; confirmedAt: string | null }>;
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

  const now = new Date().toISOString();
  const fieldMeta: IcpFields["fieldMeta"] = {};
  for (const [field, sources] of Object.entries(fieldSources)) {
    if (sources.length === 0) continue;
    fieldMeta[field] = { source: sources[0], updatedAt: now, confirmedAt: null };
  }

  return {
    industries, locations, companySize, jobTitles, seniorityLevels,
    // T6–T11: present-but-empty — no source supports them (see above).
    suppression: [], disqualifiers: "", buyingSignals: [],
    businessModel: "", revenueRange: "", technologies: [],
    fieldSources, fieldMeta, updatedAt: now,
  };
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
  // BF-05a: shared across one draftSections pass so an evidence
  // sentence is allocated to at most one section (see takeSentences).
  usedSentences?: Set<string>;
  pendingUsed?: Set<string>;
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

// BF-05a (AUD-278): one evidence sentence may appear in at most ONE
// place in a draft. draftSections threads a shared used-set through
// the builders: takes are recorded in pendingUsed (which also blocks
// later takes within the same section — subsections are drafted
// first and the prose body takes the remainder) and merged into
// usedSentences when the section completes. A thin input (a single
// description sentence) therefore fills the one section it honestly
// answers and leaves the rest EMPTY — never copy-pasted into every
// section, and never padded with guidance text dressed up as a draft.
function takeSentences(input: DraftSources, sentences: string[]): string[] {
  if (!input.usedSentences && !input.pendingUsed) return sentences;
  const blocked = new Set([...(input.usedSentences ?? []), ...(input.pendingUsed ?? [])]);
  const fresh = sentences.filter((s) => !blocked.has(s));
  if (input.pendingUsed) for (const s of fresh) input.pendingUsed.add(s);
  return fresh;
}
function markTextUsed(input: DraftSources, text: string) {
  if (!input.pendingUsed || !text) return;
  for (const s of text.split(/(?<=[.!?])\s+/)) {
    const t = s.trim();
    if (t) input.pendingUsed.add(t);
  }
}

export function draftSectionBody(title: string, input: DraftSources): string {
  const { signals, about } = input;
  const hubspot = input.hubspot ?? null;
  const company = input.company ?? null;
  const name = domainName(signals.domain || "your company");
  const siteText = [signals.description, ...signals.headings, ...signals.paragraphs].filter(Boolean).join(" ");
  const fileText = (input.fileTexts || []).filter(Boolean).join("\n").slice(0, 4000);
  const aboutClean = about.trim();
  // The shared audience pool — NOT consumed here: each case below
  // takes (and thereby marks) only the sentences it actually prints.
  const audiencePool = audienceSentences(`${aboutClean} ${siteText} ${fileText}`);

  switch (title) {
    case "Company Description": {
      // The site's own description first, then its opening paragraphs,
      // then the title. Never an invented description. With no
      // reachable site, the user's own About text IS their company
      // description — used here, once (BF-05a). With neither, the
      // section stays honestly EMPTY: no "we couldn't reach your
      // website" filler dressed up as a draft.
      let body = "";
      if (signals.description) body = truncate(signals.description, 600);
      else if (signals.paragraphs[0]) body = truncate(signals.paragraphs.join(" "), 600);
      else if (signals.title) body = `${name} — ${truncate(signals.title, 200)}`;
      if (!body && aboutClean) {
        body = truncate(aboutClean, 600);
      }
      if (aboutClean && signals.reachable && body) {
        body = `${body}\n\nIn your words: ${truncate(aboutClean, 400)}`;
      }
      if (company) {
        if (company.description && !body.includes(company.description.slice(0, 40))) {
          body = body ? `${body}\n\n${company.description}` : company.description;
        }
        const line = companyFactsLine(company);
        if (line) body = body ? `${body}\n\n${line}` : line;
      }
      // Whatever prose this section printed is spent for the rest of
      // the draft (BF-05a allocation).
      markTextUsed(input, body);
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
      // Audience sentences not already spent on an earlier section —
      // the raw About paragraph is never pasted in wholesale (BF-05a).
      // Sentences that name a buyer role are persona evidence, not
      // ICP evidence: they belong to Buyer Personas, so the ICP takes
      // only the non-role remainder.
      const audience = takeSentences(input, audiencePool.filter((s) => !new RegExp(ROLE_PATTERN, "i").test(s)));
      if (audience.length) parts.push(audience.join(" "));
      if (company && company.industry) {
        parts.push(
          `Company data describes ${company.name || name} as ${/^[aeiou]/i.test(company.industry) ? "an" : "a"} ${company.industry} company${company.size ? ` with ${company.size} employees` : ""}${company.headquarters ? `, based in ${company.headquarters}` : ""}.`,
        );
      }
      // No real evidence -> honestly empty (the UI shows the empty
      // state), never guidance text posing as a drafted ICP.
      return parts.join("\n\n");
    }
    case "Buyer Personas": {
      if (hubspot && hubspot.titles.length) {
        const titleList = hubspot.titles.map((t) => (t.count > 1 ? `${t.title} (×${t.count})` : t.title)).join(", ");
        const lead = `The people who buy from you, from your HubSpot contacts: ${titleList}.`;
        const audience = takeSentences(input, audiencePool);
        return audience.length ? `${lead}\n\nThe buyers behind that profile: ${audience.join(" ")}` : lead;
      }
      const audience = takeSentences(input, audiencePool);
      return audience.length ? `The buyers behind that profile: ${audience.join(" ")}` : "";
    }
    case "Interest Signals": {
      const fromWords = takeSentences(input, audienceSentences(`${aboutClean} ${fileText}`));
      return fromWords.length ? fromWords.join(" ") : "";
    }
    case "End Market": {
      const parts: string[] = [];
      if (hubspot && hubspot.industries.length) {
        parts.push(`Your current customers operate in: ${hubspot.industries.join(", ")}.`);
      } else if (hubspot && hubspot.companies.length) {
        parts.push(`Your current customers include companies like ${hubspot.companies.slice(0, 5).map((c) => c.name).filter(Boolean).join(", ")}.`);
      }
      const audience = takeSentences(input, audiencePool);
      if (audience.length) parts.push(audience.join(" "));
      if (company && (company.industry || company.headquarters)) {
        const bits = [company.industry, company.headquarters].filter(Boolean).join(", ");
        parts.push(`From company data: ${company.name || name} — ${bits}.`);
      }
      return parts.join("\n\n");
    }
    default:
      return "";
  }
}

// ---- Persona subsections (AUD-277) ----
//
// Clay's Buyer Personas is not one text block: it carries named
// subsections ("Sales Directors and Leaders", "Founders and Chief
// Executives"), each with a structured body — Target titles, then
// Why they buy. Ours drafts the same shape from the same evidence,
// deterministically and without inventing anything:
//  - HubSpot titles are the strongest evidence: one subsection per
//    distinct title among the customer's real buyers.
//  - Website / About / file text: sentences that name a buyer role
//    ("Built for agency owners…", "Sales directors at small agencies
//    use… because…") yield one subsection per role found.
// A subsection's "Why they buy" lines are verbatim evidence sentences
// that mention the persona AND carry a reason marker (because, who
// need, so that, …). With no reason sentence, the block is omitted —
// the shape bends before a fact is invented.

const ROLE_PATTERN =
  "(?:head of [a-z]+|chief [a-z]+ officer|vice president|owners?|founders?|directors?|managers?|consultants?|recruiters?|leaders?|partners?|executives?|vp|ceo|cfo|cto)";

function titleCasePhrase(s: string): string {
  return s
    .split(/\s+/)
    .map((w) => (/^(of|and|the)$/i.test(w) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

interface PersonaHit {
  title: string;
  roleKey: string; // normalized role word(s), for dedupe against other sources
  sentences: string[];
}

function personasFromText(text: string): PersonaHit[] {
  const hits = new Map<string, PersonaHit>();
  const roleRe = new RegExp(ROLE_PATTERN, "gi");
  for (const rawSentence of text.split(/(?<=[.!?])\s+/)) {
    const sentence = rawSentence.trim();
    if (sentence.length < 15 || sentence.length > 400) continue;
    // ONE persona per sentence: the first role the sentence names is
    // its subject; later role mentions in the same sentence are that
    // persona's context (they can serve as its Why lines), not new
    // personas — mining them produced junk subsections like
    // "Consultants" (from "their consultants waste hours…") and
    // "Chasing Hiring Managers" in the AUD-277 walk.
    roleRe.lastIndex = 0;
    let m: RegExpExecArray | null;
    let found: { role: string; index: number } | null = null;
    while ((m = roleRe.exec(sentence)) !== null) {
      // A role inside a hyphenated compound ("hiring-manager leads")
      // names a thing, not a buyer.
      if (m.index > 0 && sentence[m.index - 1] === "-") continue;
      const beforeWords = sentence.slice(0, m.index).replace(/[,;:()"]/g, " ").split(/\s+/).filter(Boolean);
      const prev = (beforeWords[beforeWords.length - 1] ?? "").toLowerCase();
      // Possessive-led mentions ("their consultants", "our managers")
      // use the role as a common noun, not a named persona.
      if (/^(their|our|your|his|her|its|my)$/.test(prev)) continue;
      found = { role: m[0].toLowerCase(), index: m.index };
      break;
    }
    if (!found) continue;
    const { role } = found;
    const before = sentence.slice(0, found.index).replace(/[,;:()"]/g, " ").split(/\s+/).filter(Boolean);
    // The persona name is the role plus up to two words directly in
    // front of it ("agency owners", "sales directors"), skipping
    // list glue ("owners, directors and senior consultants" ->
    // "senior consultants" keeps "senior"; a bare role stands alone).
    const prefixWords: string[] = [];
    for (let i = before.length - 1; i >= 0 && prefixWords.length < 2; i--) {
      const w = before[i].toLowerCase();
      if (/^(and|or|the|a|an|for|to|with|our|your|their|by|at|in|on|of)$/.test(w)) break;
      prefixWords.unshift(w);
    }
    const title = titleCasePhrase([...prefixWords, role].join(" "));
    const key = title.toLowerCase();
    const hit = hits.get(key) ?? { title, roleKey: role.replace(/s$/, ""), sentences: [] };
    if (!hit.sentences.includes(sentence)) hit.sentences.push(sentence);
    hits.set(key, hit);
    if (hits.size >= 8) break;
  }
  return [...hits.values()];
}

const REASON_MARKER = /\b(because|so that|who need|that need|needs?|wants?|looking for|struggl|pain|save time|waste time|no time|hire|grow|growth|win more|spend)/i;

function personaBody(targetLines: string[], whyLines: string[]): string {
  const parts = [`Target titles:\n${targetLines.map((t) => `• ${t}`).join("\n")}`];
  if (whyLines.length) parts.push(`Why they buy:\n${whyLines.map((t) => `• ${t}`).join("\n")}`);
  return parts.join("\n\n");
}

// The drafted subsections for a section (today only Buyer Personas
// separates cleanly; other titles return undefined and keep a single
// body — the shape is never forced).
export function draftSubsections(title: string, input: DraftSources): AiSubsection[] | undefined {
  if (title !== "Buyer Personas") return undefined;
  const now = new Date().toISOString();
  const hubspot = input.hubspot ?? null;
  const evidenceText = [
    input.about.trim(),
    ...input.signals.headings,
    ...input.signals.paragraphs,
    ...(input.fileTexts || []),
  ].filter(Boolean).join(" ");
  const audience = audienceSentences(evidenceText);
  const out: AiSubsection[] = [];
  const coveredRoles = new Set<string>();
  // Why-lines are spent per subsection (takeSentences blocks this
  // section's earlier takes too): a sentence backing one persona
  // never repeats as another persona's Why, and the section body —
  // drafted after the subsections — takes what is left.

  if (hubspot && hubspot.titles.length) {
    for (const t of hubspot.titles.slice(0, 5)) {
      const titleText = t.title.trim();
      if (!titleText) continue;
      const why = takeSentences(input, audience.filter((s) => REASON_MARKER.test(s)).slice(0, 2));
      out.push({
        id: `persona-${titleText.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        title: titleText,
        body: personaBody([t.count > 1 ? `${titleText} (×${t.count} among your customers)` : titleText], why),
        editedBy: "ai",
        basedOn: "Based on your HubSpot customers",
        updatedAt: now,
      });
      const rm = titleText.toLowerCase().match(new RegExp(ROLE_PATTERN, "i"));
      if (rm) coveredRoles.add(rm[0].toLowerCase().replace(/s$/, ""));
    }
  }

  for (const hit of personasFromText(evidenceText)) {
    if (out.length >= 5) break;
    if (coveredRoles.has(hit.roleKey)) continue;
    const why = takeSentences(input, hit.sentences.filter((s) => REASON_MARKER.test(s)).slice(0, 2));
    out.push({
      id: `persona-${hit.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      title: hit.title,
      body: personaBody([hit.title], why.length ? why : []),
      editedBy: "ai",
      basedOn: input.signals.reachable ? "Based on your website" : "Based on your description",
      updatedAt: now,
    });
    coveredRoles.add(hit.roleKey);
  }

  return out.length ? out : undefined;
}

// Which source a drafted section is attributed to: the strongest
// contributor to THAT section, not a blanket line.
function draftBasedOn(title: string, input: DraftSources): string {
  const hubspot = input.hubspot ?? null;
  const company = input.company ?? null;
  switch (title) {
    case "Ideal Customer Profile":
    case "Buyer Personas":
      if (hubspot && hubspot.contactCount > 0) return "Based on your HubSpot customers";
      return input.signals.reachable ? "Based on your website" : "Based on your description";
    case "End Market":
      if (hubspot && (hubspot.industries.length || hubspot.companies.length)) return "Based on your HubSpot customers";
      if (company && (company.industry || company.headquarters)) return "Based on company data";
      if (input.signals.reachable) return "Based on your website";
      if (input.about.trim()) return "Based on your description";
      if ((input.fileTexts || []).some((t) => t && t.trim())) return "Based on your files";
      return "Based on your website";
    case "Interest Signals":
      if ((input.fileTexts || []).some((t) => t && t.trim())) return "Based on your files";
      if (input.about.trim()) return "Based on your description";
      return "Based on your website";
    default:
      if (!input.signals.reachable && input.about.trim()) return "Based on your description";
      if (!input.signals.reachable && company) return "Based on company data";
      if (!input.signals.reachable && (input.fileTexts || []).some((t) => t && t.trim())) return "Based on your files";
      return "Based on your website";
  }
}

export function draftSections(input: DraftSources): AiSection[] {
  const now = new Date().toISOString();
  // BF-05a: sections are built in order against one shared used-set;
  // each section's takes merge into it when the section completes.
  const used = new Set<string>();
  return CORE_SECTION_TITLES.map((title) => {
    const sectionInput: DraftSources = { ...input, usedSentences: used, pendingUsed: new Set<string>() };
    // Subsections first: they are a section's structured core, so
    // their evidence is allocated before the prose body takes the
    // remainder (Buyer Personas is the case that has both).
    const subsections = draftSubsections(title, sectionInput);
    const body = draftSectionBody(title, sectionInput);
    for (const s of sectionInput.pendingUsed!) used.add(s);
    return {
      id: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title,
      body,
      // A section with no real evidence is EMPTY, not "drafted"
      // (BF-05a) — the UI renders its honest empty state.
      source: body || subsections?.length ? "draft" : "empty",
      updatedAt: now,
      editedBy: "ai",
      basedOn: draftBasedOn(title, sectionInput),
      subsections,
    } satisfies AiSection;
  });
}

function parseSubsections(raw: unknown): AiSubsection[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: AiSubsection[] = [];
  for (const sub of raw.slice(0, MAX_SUBSECTIONS)) {
    if (!sub || typeof sub !== "object") continue;
    const s = sub as Record<string, unknown>;
    if (typeof s.title !== "string" || typeof s.body !== "string") continue;
    out.push({
      id: typeof s.id === "string" && s.id ? s.id : s.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: s.title,
      body: s.body,
      editedBy: s.editedBy === "you" ? "you" : "ai",
      basedOn: typeof s.basedOn === "string" && s.basedOn ? s.basedOn : "Based on your website",
      updatedAt: typeof s.updatedAt === "string" ? s.updatedAt : new Date().toISOString(),
      keep: s.keep === true ? true : undefined,
    });
  }
  return out.length ? out : undefined;
}

export function parseSections(raw: string | null | undefined): AiSection[] {
  try {
    const v = JSON.parse(raw || "[]");
    if (!Array.isArray(v)) return [];
    return v.filter((s) => s && typeof s.title === "string" && typeof s.body === "string")
      .map((s) => {
        const source = s.source === "edited" ? "edited" : s.source === "empty" ? "empty" : "draft";
        const derived = sectionAttribution({ ...s, source } as AiSection);
        return {
          id: typeof s.id === "string" ? s.id : s.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          title: s.title,
          body: s.body,
          source: source as AiSectionSource,
          custom: s.custom === true,
          updatedAt: typeof s.updatedAt === "string" ? s.updatedAt : new Date().toISOString(),
          editedBy: derived.editedBy,
          basedOn: derived.basedOn,
          subsections: parseSubsections((s as Record<string, unknown>).subsections),
        } as AiSection;
      });
  } catch { return []; }
}
