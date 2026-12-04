import type { AiSection, AiSubsection, WebsiteSignals, CompanyFacts, HubSpotDraftEvidence } from "./ai-context-draft";
import type { AiTextOutcome } from "./ai-vertex";

// Knowledge Hub: the AI writes the five sections and the fields from
// everything the customer pasted (website, profile links, files, their
// own notes, company facts, HubSpot customers). Plain words only, and
// nothing that is not in the sources. When the AI is off or its answer
// can't be read, the caller keeps the rule-based draft.

export interface AiDraftResult {
  sections: Partial<Record<"Company Description" | "Ideal Customer Profile" | "Interest Signals" | "End Market", string>>;
  buyers: { title: string; targetTitles: string[]; whyTheyBuy: string[] }[];
  fields: Record<string, string | string[]>;
}

const SYSTEM = `You fill in a company's profile for a sales tool. You only use facts found in the SOURCES. Never invent customers, numbers or claims.
Write like a person talking to a busy founder: short sentences, plain everyday words. No jargon: never write ICP, persona, B2B, SaaS, leverage, solution, synergy, stakeholder, decision-maker, pain point, value proposition, best-in-class, cutting-edge, end-to-end, robust, seamless.
Answer with ONE JSON object and nothing else, in this shape:
{
 "company": "2-3 sentences: what the company does and for whom",
 "sellTo": "2-3 sentences: the kind of companies that buy, by industry, size and place",
 "buyers": [{"title": "short name for this buyer, e.g. Sales leaders", "targetTitles": ["job titles"], "whyTheyBuy": ["short reasons"]}],
 "signals": "2-4 short lines, each a sign a company is ready to buy, joined with newlines",
 "markets": "1-2 sentences: industries and countries they sell into",
 "whatYouSell": "one sentence",
 "problemSolved": "one sentence",
 "whyYou": "one sentence on what makes them different",
 "industries": ["..."], "locations": ["countries or regions"], "companySize": "e.g. 50-500 employees", "jobTitles": ["..."], "seniority": ["e.g. Director", "VP", "Head", "Owner"]
}
Use "" or [] for anything the SOURCES don't support. At most 4 buyers.`;

function clip(s: string, n: number): string {
  return s.length > n ? s.slice(0, n) : s;
}

export function buildAiDraftPrompt(src: {
  signals: WebsiteSignals;
  about: string;
  fileTexts: string[];
  company: CompanyFacts | null;
  hubspot: HubSpotDraftEvidence | null;
}): string {
  const parts: string[] = [];
  if (src.signals.reachable) {
    parts.push(`WEBSITE ${src.signals.domain}\nTitle: ${src.signals.title}\nDescription: ${src.signals.description}\nHeadings: ${src.signals.headings.join(" | ")}\nText: ${src.signals.paragraphs.join(" ")}`);
  }
  if (src.about.trim()) parts.push(`THEIR OWN WORDS\n${src.about.trim()}`);
  src.fileTexts.forEach((t, i) => parts.push(`PAGE OR FILE ${i + 1}\n${t}`));
  if (src.company) parts.push(`COMPANY FACTS\n${JSON.stringify(src.company)}`);
  if (src.hubspot && src.hubspot.contactCount > 0) {
    parts.push(`THEIR CURRENT CUSTOMERS (from their CRM)\nCompanies: ${src.hubspot.companies.slice(0, 25).map((c) => `${c.name} (${c.industry || "?"}${c.location ? `, ${c.location}` : ""})`).join("; ")}\nTitles: ${src.hubspot.titles.slice(0, 20).map((t) => t.title).join("; ")}\nIndustries: ${src.hubspot.industries.join(", ")}\nLocations: ${src.hubspot.locations.join(", ")}`);
  }
  return clip(`SOURCES\n\n${parts.join("\n\n")}`, 24_000);
}

function str(v: unknown, n = 800): string {
  return typeof v === "string" ? clip(v.trim(), n) : "";
}
function list(v: unknown, n = 12): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim().length > 0).map((x) => clip(x.trim(), 120)).slice(0, n) : [];
}

export function parseAiDraft(out: AiTextOutcome): AiDraftResult | null {
  if (out.kind !== "hit" || out.demo) return null;
  const raw = out.text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  let j: Record<string, unknown>;
  try { j = JSON.parse(raw.slice(start, end + 1)); } catch { return null; }
  const buyers = Array.isArray(j.buyers)
    ? (j.buyers as unknown[]).slice(0, 4).map((b) => {
        const o = (b ?? {}) as Record<string, unknown>;
        return { title: str(o.title, 80), targetTitles: list(o.targetTitles, 8), whyTheyBuy: list(o.whyTheyBuy, 6) };
      }).filter((b) => b.title && (b.targetTitles.length || b.whyTheyBuy.length))
    : [];
  const result: AiDraftResult = {
    sections: {
      "Company Description": str(j.company),
      "Ideal Customer Profile": str(j.sellTo),
      "Interest Signals": str(j.signals),
      "End Market": str(j.markets),
    },
    buyers,
    fields: {
      whatYouSell: str(j.whatYouSell, 300),
      problemSolved: str(j.problemSolved, 300),
      positioning: str(j.whyYou, 300),
      industries: list(j.industries),
      locations: list(j.locations),
      companySize: str(j.companySize, 60),
      jobTitles: list(j.jobTitles),
      seniorityLevels: list(j.seniority),
    },
  };
  const anything = Object.values(result.sections).some(Boolean) || buyers.length > 0;
  return anything ? result : null;
}

// Lay the AI's text over the rule-based draft: a section the AI wrote
// replaces the rule-based body; one it left empty keeps what the rules
// found.
export function applyAiDraft(drafted: AiSection[], ai: AiDraftResult, basedOn: string): AiSection[] {
  const now = new Date().toISOString();
  return drafted.map((s) => {
    if (s.title === "Buyer Personas") {
      if (!ai.buyers.length) return s;
      const subs: AiSubsection[] = ai.buyers.map((b, i) => ({
        id: `persona-${i + 1}-${b.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}`,
        title: b.title,
        body: [
          b.targetTitles.length ? `Job titles:\n${b.targetTitles.map((t) => `• ${t}`).join("\n")}` : "",
          b.whyTheyBuy.length ? `Why they buy:\n${b.whyTheyBuy.map((t) => `• ${t}`).join("\n")}` : "",
        ].filter(Boolean).join("\n\n"),
        editedBy: "ai",
        basedOn,
        updatedAt: now,
      }));
      return { ...s, body: "", subsections: subs, source: "draft", editedBy: "ai", basedOn, updatedAt: now };
    }
    const text = ai.sections[s.title as keyof AiDraftResult["sections"]];
    if (!text) return s;
    return { ...s, body: text, source: "draft", editedBy: "ai", basedOn, updatedAt: now };
  });
}

export const AI_DRAFT_SYSTEM = SYSTEM;
