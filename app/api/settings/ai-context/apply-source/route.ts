import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSettingsContext } from "@/lib/settings";
import {
  fetchWebsiteSignals, draftSectionBody, draftSubsections, parseSections, buildIcpFields, subsectionPreserved,
  CORE_SECTION_TITLES, type CompanyFacts, type DraftSources,
} from "@/lib/ai-context-draft";
import { getHubSpotConnection, fetchHubSpotEvidence } from "@/lib/hubspot";
import { getSourceStatus, companyFactsForJob } from "@/lib/ai-context-sources";

// Fold a late-arriving source into the Knowledge Hub — the user's
// choice, per section. POST { source: "hubspot" | "company",
// sectionIds: string[] } -> { sections, aiSources, applied,
// skippedEdited }.
//
// Only the named sections are re-drafted, from ALL the sources the
// Hub now has (the new one plus everything already folded in).
// Sections the user edited are never replaced: they are reported
// back in skippedEdited so the UI can say exactly why they stayed.
export async function POST(req: Request) {
  const ctx = await getSettingsContext();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const source = body.source === "company" ? "company" : body.source === "hubspot" ? "hubspot" : null;
  const sectionIds = Array.isArray(body.sectionIds)
    ? (body.sectionIds as unknown[]).filter((s): s is string => typeof s === "string")
    : [];
  if (!source || sectionIds.length === 0) {
    return NextResponse.json({ error: "Pick a source and at least one section." }, { status: 400 });
  }

  const ws = ctx.workspace;
  const status = await getSourceStatus(ws.id, ws.aiSources, ws.aiSections);
  const state = status.state;

  // The new source's contribution, fetched live at accept time.
  let newHubspot: DraftSources["hubspot"] = null;
  let newCompany: CompanyFacts | null = null;
  let companyJobId: string | null = null;
  if (source === "hubspot") {
    const conn = await getHubSpotConnection(ws.id).catch(() => null);
    if (!conn) return NextResponse.json({ error: "HubSpot is not connected." }, { status: 422 });
    newHubspot = await fetchHubSpotEvidence(conn.secret).catch(() => null);
    if (!newHubspot) return NextResponse.json({ error: "HubSpot has no contacts to fold in." }, { status: 422 });
  } else {
    if (!status.companyAvailable) return NextResponse.json({ error: "Company data has not arrived yet." }, { status: 422 });
    companyJobId = status.companyAvailable.jobId;
    newCompany = await companyFactsForJob(companyJobId);
    if (!newCompany) return NextResponse.json({ error: "Company data has not arrived yet." }, { status: 422 });
  }

  // Merged context: the new source plus everything already folded in.
  const signals = ws.aiWebsite
    ? await fetchWebsiteSignals(ws.aiWebsite)
    : { url: "", domain: state.used.website ?? "", reachable: false, title: "", description: "", headings: [] as string[], paragraphs: [] as string[] };
  let fileTexts: string[] = [];
  try {
    const files = JSON.parse(ws.aiFiles || "[]") as { content?: string }[];
    if (Array.isArray(files)) fileTexts = files.map((f) => f.content).filter((c): c is string => typeof c === "string" && c.length > 0);
  } catch { /* no readable files */ }
  let hubspot = newHubspot;
  if (!hubspot && state.used.hubspot) {
    const conn = await getHubSpotConnection(ws.id).catch(() => null);
    if (conn) hubspot = await fetchHubSpotEvidence(conn.secret).catch(() => null);
    // A source already folded in must never be silently dropped: if
    // HubSpot cannot be re-read right now, fail the apply with
    // nothing changed instead of re-drafting the sections without it.
    if (!hubspot) return NextResponse.json({ error: "Couldn't reach HubSpot to re-draft with your contacts — nothing was changed. Try again." }, { status: 422 });
  }
  let company = newCompany;
  if (!company && state.used.companyJobId) {
    company = await companyFactsForJob(state.used.companyJobId).catch(() => null);
    if (!company) return NextResponse.json({ error: "Company data couldn't be re-read — nothing was changed. Try again." }, { status: 422 });
  }
  const draftCtx: DraftSources = { signals, about: ws.aiContext ?? "", fileTexts, hubspot, company };

  const existing = parseSections(ws.aiSections);
  const wanted = new Set(sectionIds);
  const applied: string[] = [];
  const skippedEdited: string[] = [];
  const now = new Date().toISOString();
  const sections = existing.map((s) => {
    if (!wanted.has(s.id) || s.custom || !(CORE_SECTION_TITLES as readonly string[]).includes(s.title)) return s;
    if (s.source === "edited") { skippedEdited.push(s.title); return s; }
    applied.push(s.title);
    // AUD-277: a re-drafted Buyer Personas also gets fresh drafted
    // subsections; subsections the user wrote or applied from chat
    // are preserved. Attribution names the source just folded in.
    const fresh = draftSubsections(s.title, draftCtx);
    let subsections = s.subsections;
    if (fresh) {
      const kept = (s.subsections ?? []).filter(subsectionPreserved);
      const keptIds = new Set(kept.map((k) => k.id));
      subsections = [...fresh.filter((d) => !keptIds.has(d.id)), ...kept].slice(0, 10);
    }
    // BF-05a: a re-draft with no evidence for this section comes back
    // empty — folding a source in must never silently erase existing
    // content, so an empty fresh body keeps the current one.
    const freshBody = draftSectionBody(s.title, draftCtx);
    return {
      ...s,
      body: freshBody || s.body,
      source: freshBody || subsections?.length ? "draft" as const : s.source,
      updatedAt: now,
      editedBy: "ai" as const,
      basedOn: source === "hubspot" ? "Based on your HubSpot customers" : "Based on company data",
      subsections,
    };
  });
  if (applied.length === 0 && skippedEdited.length === 0) {
    return NextResponse.json({ error: "None of those sections can be re-drafted." }, { status: 400 });
  }

  if (source === "hubspot") state.used.hubspot = true;
  if (source === "company" && companyJobId) {
    state.used.companyJobId = companyJobId;
    state.used.companyDomain = status.companyAvailable?.domain || state.used.companyDomain;
  }
  await prisma.workspace.update({
    where: { id: ws.id },
    data: {
      aiSections: JSON.stringify(sections),
      aiSources: JSON.stringify(state),
      aiIcpFields: JSON.stringify(buildIcpFields({ hubspot, company })),
    },
  });
  return NextResponse.json({ sections, aiSources: state, applied, skippedEdited });
}
