import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSettingsContext } from "@/lib/settings";
import { fetchWebsiteSignals, draftSections, parseSections, buildIcpFields, subsectionPreserved, type CompanyFacts } from "@/lib/ai-context-draft";
import { getHubSpotConnection, fetchHubSpotEvidence, type HubSpotEvidence } from "@/lib/hubspot";
import { parseAiSources, startOrReuseProfileEnrich, pollProfileEnrich } from "@/lib/ai-context-sources";
import { getStandardInputs, setStandardField } from "@/lib/standard-inputs";
import { buildPlatformAi } from "@/lib/ai-vertex";
import { AI_DRAFT_SYSTEM, buildAiDraftPrompt, parseAiDraft, applyAiDraft, type AiDraftResult } from "@/lib/ai-context-ai-draft";
import { STANDARD_FIELDS_BY_KEY, isStandardFieldEmpty } from "@/lib/standard-input-defs";

// AUD-261/224 — Knowledge Hub auto-draft (Clay's flow): website in ->
// drafted sections out. POST { website, about, fileTexts } ->
// { sections, reachable, domain, aiSources, companyPending }.
//
// The draft merges every source the workspace has, honestly:
//  - the website's own public text (always),
//  - the customer's HubSpot contacts, when a connection exists
//    (their real customers beat guesses — distilled to companies,
//    titles and industries, never raw contact data),
//  - provider company data for the workspace's own domain, via an
//    internal enrich_company RouterJob the headless worker claims
//    (vendor keys live only on the worker). The wait is bounded
//    (~45s); if the job has not landed, the draft proceeds without it
//    and the Hub offers the facts when they arrive — nothing merges
//    silently later, and the profile enrich never charges the
//    customer (isInternal job: the vendor cost is ours).
// The response and the saved aiSources state name only the sources
// that actually contributed. Sections the user already edited are
// never overwritten by a re-draft.

const ENRICH_WAIT_MS = 45_000;

function firstSentences(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const parts = clean.match(/[^.!?]+[.!?]+/g) ?? [clean];
  let out = "";
  for (const p of parts) {
    if ((out + p).length > max) break;
    out += p;
  }
  return (out || clean.slice(0, max)).trim();
}

// "Acme - Every source. One table." -> "Every source. One table."
function taglineOf(title: string, domain: string): string {
  const brand = domain.split(".")[0]?.toLowerCase() ?? "";
  const parts = title.split(/\s+[|\-–—:]\s+/).map((p) => p.trim()).filter((p) => p && p.toLowerCase() !== brand && !p.toLowerCase().startsWith(`${brand} `) || p.split(" ").length > 3);
  const best = parts.sort((a, b) => b.length - a.length)[0] ?? "";
  return best.length > 8 && best.toLowerCase() !== brand ? best.slice(0, 200) : "";
}

// Best guesses for the offer fields, from text the customer gave us.
// Never invented: each one is a sentence lifted from a source.
function offerGuesses(src: {
  signals: { title: string; domain: string; description: string; headings: string[]; paragraphs: string[] };
  about: string;
  fileTexts: string[];
  company: CompanyFacts | null;
  sections: { title: string; body: string }[];
}): Record<string, string> {
  const companyBody = src.sections.find((s) => s.title === "Company Description")?.body ?? "";
  const pool = [src.signals.description, ...src.signals.paragraphs, src.about, ...src.fileTexts, src.company?.description ?? ""]
    .join(" ")
    .replace(/\s+/g, " ");
  const sentences = pool.match(/[^.!?]+[.!?]+/g) ?? [];
  const problem = sentences.find((s) => /\b(without|instead of|so you|so that|no more|stop|save|tired of|hard to|struggl|problem|pain)\b/i.test(s));
  return {
    whatYouSell: firstSentences(src.signals.description || companyBody.split("\n\n")[0] || src.about, 300),
    problemSolved: problem ? problem.trim().slice(0, 300) : "",
    positioning: taglineOf(src.signals.title, src.signals.domain),
  };
}

export async function POST(req: Request) {
  const ctx = await getSettingsContext();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const website = typeof body.website === "string" ? body.website.trim() : "";
  const about = typeof body.about === "string" ? body.about.trim() : "";
  const fileTexts = Array.isArray(body.fileTexts)
    ? (body.fileTexts as unknown[]).filter((t): t is string => typeof t === "string").map((t) => t.slice(0, 4000)).slice(0, 10)
    : [];
  if (!website && !about && fileTexts.length === 0) {
    return NextResponse.json({ error: "Paste a link or write a few lines first." }, { status: 400 });
  }

  const workspaceId = ctx.workspace.id;
  const conn = await getHubSpotConnection(workspaceId).catch(() => null);

  // The three sources gather concurrently: the website fetch, the
  // HubSpot evidence pull, and the profile-enrich job + bounded wait.
  const signalsPromise = website
    ? fetchWebsiteSignals(website)
    : Promise.resolve({ url: "", domain: "", reachable: false, title: "", description: "", headings: [] as string[], paragraphs: [] as string[] });
  const hubspotPromise: Promise<HubSpotEvidence | null> = conn
    ? fetchHubSpotEvidence(conn.secret).catch(() => null)
    : Promise.resolve(null);
  const signals = await signalsPromise;
  const domain = signals.domain;
  const enrichPromise: Promise<{ jobId: string; facts: CompanyFacts | null } | null> = domain
    ? (async () => {
        try {
          const jobId = await startOrReuseProfileEnrich(workspaceId, domain);
          const facts = await pollProfileEnrich(jobId, ENRICH_WAIT_MS);
          return { jobId, facts };
        } catch { return null; }
      })()
    : Promise.resolve(null);
  const [hubspot, enrich] = await Promise.all([hubspotPromise, enrichPromise]);

  // A source already folded in must never be silently dropped by a
  // re-draft: if HubSpot was folded in before but cannot be re-read
  // right now, fail with nothing changed instead of re-drafting the
  // sections without your contacts. (A first draft with HubSpot
  // unreachable is fine — nothing was folded yet, and the Hub offers
  // it again when it can be read.)
  const priorState = parseAiSources(ctx.workspace.aiSources);
  if (conn && !hubspot && priorState.used.hubspot) {
    return NextResponse.json({ error: "Couldn't reach HubSpot. Nothing changed. Try again." }, { status: 422 });
  }

  const ruleDraft = draftSections({ signals, about, fileTexts, hubspot, company: enrich?.facts ?? null });
  // The AI writes the sections and fields from every source when it is
  // set up; the rule-based draft is the fallback and fills any gap.
  let aiDraft: AiDraftResult | null = null;
  const ai = buildPlatformAi();
  if (ai.available()) {
    const out = await ai.generateText({
      system: AI_DRAFT_SYSTEM,
      user: buildAiDraftPrompt({ signals, about, fileTexts, company: enrich?.facts ?? null, hubspot }),
      maxOutputTokens: 2500,
      temperature: 0.2,
    }).catch(() => null);
    aiDraft = out ? parseAiDraft(out) : null;
  }
  const basedOn = signals.reachable ? `Based on ${domain}` : "Based on what you gave us";
  const drafted = aiDraft ? applyAiDraft(ruleDraft, aiDraft, basedOn) : ruleDraft;
  const existing = parseSections(ctx.workspace.aiSections);
  const editedById = new Map(existing.filter((s) => s.source === "edited").map((s) => [s.id, s]));
  const existingById = new Map(existing.map((s) => [s.id, s]));
  const custom = existing.filter((s) => s.custom);
  const sections = [...drafted.map((s) => {
    const edited = editedById.get(s.id);
    if (edited) return edited;
    // AUD-277: subsections the user wrote or applied from the refine
    // chat survive a re-draft (appended after the fresh drafted ones);
    // purely drafted subsections are regenerated with the section.
    const kept = (existingById.get(s.id)?.subsections ?? []).filter(subsectionPreserved);
    if (!kept.length) return s;
    const draftedSubs = s.subsections ?? [];
    const keptIds = new Set(kept.map((k) => k.id));
    return { ...s, subsections: [...draftedSubs.filter((d) => !keptIds.has(d.id)), ...kept].slice(0, 10) };
  }), ...custom];

  // Record only the sources that actually contributed to this draft.
  const state = priorState;
  if (signals.reachable && domain) state.used.website = domain;
  if (hubspot && hubspot.contactCount > 0) state.used.hubspot = true;
  let companyPending = false;
  if (enrich?.facts) {
    state.used.companyJobId = enrich.jobId;
    state.used.companyDomain = domain;
  } else if (enrich) {
    // No facts this time: either the job is still in flight (it will
    // be offered when it lands — never merged silently) or it finished
    // empty. Only the in-flight case is reported as pending.
    const job = await prisma.routerJob.findUnique({ where: { id: enrich.jobId }, select: { status: true } }).catch(() => null);
    companyPending = !!job && (job.status === "queued" || job.status === "claimed" || job.status === "running");
  }

  // A successful draft counts toward "done enough" (brief §2 H1):
  // the first-run screen never re-imposes itself after a draft ran.
  state.hubIntro = { ...state.hubIntro, draftedAt: new Date().toISOString() };

  const data: { aiSections?: string; aiWebsite?: string | null; aiContext?: string | null; aiSources?: string; aiIcpFields?: string } = {
    aiSections: JSON.stringify(sections),
    aiSources: JSON.stringify(state),
    // Structured ICP fields from the sources this draft folded in
    // (Slice A amendment) — mirrors the sections' source set.
    aiIcpFields: JSON.stringify(buildIcpFields({ hubspot, company: enrich?.facts ?? null })),
  };
  if (website) data.aiWebsite = website;
  if (about) data.aiContext = about;
  await prisma.workspace.update({ where: { id: ctx.workspace.id }, data });

  // Fill the offer fields that are still empty from the same sources,
  // so nobody re-types what their website already says. A value the
  // customer typed is never replaced.
  try {
    const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { aiIcpFields: true, aiBookingSetup: true, aiWebsite: true } });
    const current = ws ? getStandardInputs(ws).fields : {};
    const ruleGuesses = offerGuesses({ signals, about, fileTexts, company: enrich?.facts ?? null, sections });
    const guesses: Record<string, string | string[]> = { ...ruleGuesses };
    for (const [k, v] of Object.entries(aiDraft?.fields ?? {})) {
      if (Array.isArray(v) ? v.length : v) guesses[k] = v;
    }
    const source = signals.reachable ? "website" : "user";
    for (const [key, value] of Object.entries(guesses)) {
      const def = STANDARD_FIELDS_BY_KEY[key];
      if (!def || (Array.isArray(value) ? !value.length : !value)) continue;
      if (!isStandardFieldEmpty(def, current[key]?.value)) continue;
      await setStandardField(workspaceId, key, value, source);
    }
  } catch { /* the sections are saved; the fields stay editable by hand */ }

  return NextResponse.json({ sections, reachable: signals.reachable, domain: signals.domain, aiSources: state, companyPending });
}
