// AUD-271 — "Write with AI" column: config, Knowledge Hub context
// assembly, lead-field extraction and the cache digest.
//
// One column = one writing setup, written once by the user: a brief,
// an output mode, an optional fallback text, the fields a row must
// have before we write for it, and which parts of the workspace
// Knowledge Hub the writing may use. The Hub is read as-is and never
// modified by this feature.
//
// AUD-253 discipline: a job carries only what the writing needs — the
// lead's personalisation fields and a snapshot of the assembled
// context — never the whole row or the whole Hub record.

import { createHash } from "node:crypto";
import { fetchWebsiteSignals, parseSections } from "./ai-context-draft";
import { splitPersonName } from "./names";
import type { AiWriteConfig } from "./ai-write-config";

// The config types/parser/labels live in lib/ai-write-config.ts (pure,
// client-safe) and are re-exported here for server-side callers.
export {
  parseAiWriteConfig,
  defaultAiWriteConfig,
  aiWriteFieldLabel,
  AI_WRITE_FIELD_LABELS,
  STANDARD_LEAD_FIELDS,
  DEFAULT_REQUIRED_FIELDS,
} from "./ai-write-config";
export type { AiWriteConfig, AiWriteMode } from "./ai-write-config";

// ---------------------------------------------------------------------------
// Knowledge Hub context assembly
// ---------------------------------------------------------------------------

export const HUB_SECTION_COMPANY = "Company Description";
export const HUB_SECTION_ICP = "Ideal Customer Profile";
export const HUB_SECTION_PERSONAS = "Buyer Personas";

const CONTEXT_TOTAL_CAP = 24_000;
const CONTEXT_SECTION_CAP = 8_000;
const CONTEXT_FILE_CAP = 6_000;

export interface AiContextAssembly {
  text: string; // the context handed to the model ("" when nothing is on)
  hash: string; // sha256 of text — part of the cache digest inputs
  usedParts: string[]; // plain-word part names that contributed text
  emptyParts: string[]; // toggled-on parts that have no content yet
}

interface HubSource {
  aiSections?: string | null;
  aiFiles?: string | null;
}

export function assembleAiContext(workspace: HubSource, config: AiWriteConfig): AiContextAssembly {
  const sections = parseSections(workspace.aiSections);
  const byTitle = new Map(sections.map((s) => [s.title, s.body.trim()]));
  const parts: Array<{ name: string; body: string }> = [];
  const usedParts: string[] = [];
  const emptyParts: string[] = [];

  const sectionToggles: Array<{ name: string; title: string; on: boolean }> = [
    { name: "Company Description", title: HUB_SECTION_COMPANY, on: config.useCompanyDescription },
    { name: "Ideal Customer Profile", title: HUB_SECTION_ICP, on: config.useIcp },
    { name: "Buyer Personas", title: HUB_SECTION_PERSONAS, on: config.usePersonas },
  ];
  for (const t of sectionToggles) {
    if (!t.on) continue;
    const body = byTitle.get(t.title) ?? "";
    if (body) {
      parts.push({ name: t.name, body: body.slice(0, CONTEXT_SECTION_CAP) });
      usedParts.push(t.name);
    } else {
      emptyParts.push(t.name);
    }
  }

  if (config.useFiles) {
    const fileTexts: string[] = [];
    try {
      const files = JSON.parse(workspace.aiFiles || "[]") as Array<{ name?: unknown; content?: unknown }>;
      if (Array.isArray(files)) {
        for (const f of files) {
          if (typeof f?.content === "string" && f.content.trim()) {
            const name = typeof f.name === "string" && f.name ? f.name : "Attached file";
            fileTexts.push(`--- ${name} ---\n${f.content.trim().slice(0, CONTEXT_FILE_CAP)}`);
          }
        }
      }
    } catch { /* unreadable file list: no file context */ }
    if (fileTexts.length) {
      parts.push({ name: "Attached files", body: fileTexts.join("\n\n") });
      usedParts.push("Attached files");
    } else {
      emptyParts.push("Attached files");
    }
  }

  let text = parts.map((p) => `## ${p.name}\n${p.body}`).join("\n\n");
  if (text.length > CONTEXT_TOTAL_CAP) text = text.slice(0, CONTEXT_TOTAL_CAP);
  return { text, hash: createHash("sha256").update(text).digest("hex"), usedParts, emptyParts };
}

// ---------------------------------------------------------------------------
// Lead fields (AUD-253: only what the writing needs)
// ---------------------------------------------------------------------------

// Scalar keys worth pulling out of other columns' enrichment payloads.
const ENRICHMENT_KEYS = [
  "title", "jobTitle", "industry", "location", "seniority",
  "companySize", "employeeCount", "employees", "description",
  "website", "founded", "revenue",
] as const;

const FIELD_VALUE_CAP = 300;

function asField(v: unknown): string | undefined {
  if (typeof v === "string" && v.trim()) return v.trim().slice(0, FIELD_VALUE_CAP);
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return undefined;
}

function findFirstEmail(data: Record<string, any>): string | undefined {
  for (const v of Object.values(data)) {
    if (typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return v;
    if (v && typeof v === "object" && typeof (v as any).value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((v as any).value)) return (v as any).value;
  }
  return undefined;
}

// Build the lead record for one table row: identity fields, the row's
// own scalar fields, and whitelisted scalars from other columns'
// enrichment results. `ownColumnId` is the writing column itself —
// its previous output is never fed back in.
export function extractLeadFields(data: Record<string, any>, ownColumnId?: string | null): Record<string, string> {
  const lead: Record<string, string> = {};

  // 1) The row's own scalar fields (base columns).
  for (const [k, v] of Object.entries(data)) {
    if (k.startsWith("col_") || k.startsWith("_")) continue;
    const s = asField(v);
    if (s) lead[k] = s;
  }

  // 2) Whitelisted scalars from other columns' enrichment payloads.
  for (const [k, v] of Object.entries(data)) {
    if (!k.startsWith("col_")) continue;
    if (ownColumnId && k === `col_${ownColumnId}`) continue;
    const payload = (v as any)?.payload;
    if (!payload || typeof payload !== "object") continue;
    for (const key of ENRICHMENT_KEYS) {
      if (lead[key]) continue;
      const s = asField((payload as Record<string, unknown>)[key]);
      if (s) lead[key] = key === "jobTitle" ? lead.title ?? s : s;
      if (key === "jobTitle" && s && !lead.title) lead.title = s;
    }
  }

  // 3) Identity — canonical keys win over raw base keys.
  const split = splitPersonName(data.person || data.name || lead.fullName || "");
  if (split.fullName) lead.fullName = split.fullName;
  if (split.firstName) lead.firstName = split.firstName;
  if (split.lastName) lead.lastName = split.lastName;
  const company = asField(data.company);
  if (company) lead.company = company;
  const domain = asField(data.domain);
  if (domain) lead.domain = domain;
  const email = asField(data.email) ?? findFirstEmail(data);
  if (email) lead.email = email;
  const linkedin = asField(data.linkedin);
  if (linkedin) lead.linkedinUrl = linkedin;
  const title = asField(data.title);
  if (title) lead.title = title;

  return lead;
}

// The lead as the runner sees it: identity fields on the RowInput win
// over the fields bag (job creation derives both from the same lead).
export function leadFromInput(input: {
  firstName?: string; lastName?: string; fullName?: string; email?: string;
  domain?: string; company?: string; linkedinUrl?: string; title?: string;
  fields?: Record<string, string>;
}): Record<string, string> {
  const lead: Record<string, string> = { ...(input.fields ?? {}) };
  const identity: Record<string, string | undefined> = {
    firstName: input.firstName, lastName: input.lastName, fullName: input.fullName,
    email: input.email, domain: input.domain, company: input.company,
    linkedinUrl: input.linkedinUrl, title: input.title,
  };
  for (const [k, v] of Object.entries(identity)) if (v) lead[k] = v;
  return lead;
}

export function missingRequiredFields(lead: Record<string, string>, config: AiWriteConfig): string[] {
  return config.requiredFields.filter((k) => !lead[k] || !String(lead[k]).trim());
}

// ---------------------------------------------------------------------------
// Cache digest: brief + mode + context + lead. A re-run with the same
// brief, the same Hub context and the same row data serves the saved
// text at the cached price; changing any of the three writes fresh.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Website facts (amendment 3): facts come from OUR fetcher, never from
// the model. The row's company homepage is fetched server-side with
// the Knowledge Hub's own website fetcher, and a short snippet in the
// company's own words (title + description + first heading/paragraph)
// joins the fact block, labelled as website facts. Any failure
// degrades silently to no website facts — it never blocks a run.
// ---------------------------------------------------------------------------

const WEBSITE_SNIPPET_CAP = 500;

export async function fetchWebsiteFactSnippet(domain: string): Promise<string | null> {
  const d = (domain || "").trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
  if (!d || !d.includes(".")) return null;
  try {
    const s = await fetchWebsiteSignals(d);
    if (!s.reachable) return null;
    const bits = [s.title, s.description, s.headings[0] ?? "", s.paragraphs[0] ?? ""]
      .map((b) => b.trim())
      .filter(Boolean);
    const snippet = [...new Set(bits)].join(" — ").slice(0, WEBSITE_SNIPPET_CAP);
    return snippet || null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Mechanical anti-fabrication check (amendment 3) — code, not prompt
// trust. After generation:
//   * every NUMBER in the output must appear in the fact sources (the
//     lead fields, the website facts, the Knowledge Hub context or
//     the brief — never the example email, whose facts must not be
//     copied);
//   * a company name carrying a legal suffix (Ltd, Inc, B.V., …) that
//     is not the row's own company fails the check.
// A failure regenerates once with a stricter reminder; a second
// failure falls back to a brief-only generic version (runner's job).
// ---------------------------------------------------------------------------

function extractNumbers(text: string): Array<{ raw: string; value: number }> {
  const out: Array<{ raw: string; value: number }> = [];
  for (const m of text.matchAll(/\d[\d,]*\.?\d*/g)) {
    const raw = m[0];
    const value = Number(raw.replace(/,/g, ""));
    if (Number.isFinite(value)) out.push({ raw, value });
  }
  return out;
}

const COMPANY_SUFFIXES = [
  "ltd", "limited", "inc", "llc", "llp", "plc", "bv", "b.v.", "gmbh",
  "group", "holdings", "co", "corp", "company",
];

function normaliseName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
}

// Variants of the row's company the output is allowed to use: the
// full name, the name minus its legal suffix, and that minus a
// trailing "group/holdings"-style word.
export function companyNameVariants(company: string): string[] {
  const full = normaliseName(company);
  if (!full) return [];
  const words = full.split(" ");
  const variants = new Set<string>([full]);
  let w = [...words];
  while (w.length > 1 && COMPANY_SUFFIXES.includes(w[w.length - 1])) {
    w = w.slice(0, -1);
    variants.add(w.join(" "));
  }
  return [...variants];
}

function suffixedCompanyNames(text: string): string[] {
  const suffixAlt = COMPANY_SUFFIXES.map((s) => s.replace(/\./g, "\\.")).join("|");
  const re = new RegExp(`\\b([A-Z][A-Za-z0-9&'’.-]*(?:\\s+[A-Z][A-Za-z0-9&'’.-]*|\\s+(?:of|the|and|&)\\s+[A-Z][A-Za-z0-9&'’.-]*)*\\s+(?:${suffixAlt}))\\b`, "g");
  const out: string[] = [];
  for (const m of text.matchAll(re)) out.push(m[1]);
  return out;
}

export interface FabricationCheck {
  ok: boolean;
  badNumbers: string[];
  badCompanies: string[];
}

export function checkFabrication(
  text: string,
  sources: { lead: Record<string, string>; contextText: string; brief: string; websiteFacts?: string },
): FabricationCheck {
  const sourceText = [
    ...Object.values(sources.lead),
    sources.contextText,
    sources.brief,
    sources.websiteFacts ?? "",
  ].join("\n");
  const allowedNumbers = new Set(extractNumbers(sourceText).map((n) => n.value));
  const badNumbers = [...new Set(
    extractNumbers(text)
      .filter((n) => !allowedNumbers.has(n.value))
      .map((n) => n.raw),
  )];

  const variants = new Set(companyNameVariants(sources.lead.company ?? ""));
  const badCompanies = [...new Set(
    suffixedCompanyNames(text).filter((name) => !variants.has(normaliseName(name))),
  )];

  return { ok: badNumbers.length === 0 && badCompanies.length === 0, badNumbers, badCompanies };
}

export function aiWriteDigest(config: AiWriteConfig, contextText: string, lead: Record<string, string>): string {
  const sortedLead: Record<string, string> = {};
  for (const k of Object.keys(lead).sort()) sortedLead[k] = lead[k];
  return createHash("sha256")
    .update(JSON.stringify({ brief: config.brief, mode: config.mode, example: config.exampleEmail, context: contextText, lead: sortedLead }))
    .digest("hex");
}
