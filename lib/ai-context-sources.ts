import { prisma } from "./prisma";
import { getHubSpotConnection, hubSpotContactTotal } from "./hubspot";
import { createRoutedJob } from "./router/jobs";
import { extractCompanyFacts, parseSections, type CompanyFacts } from "./ai-context-draft";

// Knowledge Hub source state (persisted on Workspace.aiSources, JSON).
//
// The Hub draft can be fed by three sources: the website, the
// customer's HubSpot, and provider company data for their own domain.
// Sources arrive at any time — a HubSpot connected AFTER the first
// draft, company data that lands after the draft's bounded wait — so
// the state tracks, per source: whether it has been folded into the
// saved sections (used), and whether the user has dismissed the offer
// to fold it in (dismissed). A dismissed source stays dismissed; the
// Sources panel in the Hub can reopen it. Nothing is ever merged
// silently: folding a late source in is always the user's choice, per
// section, and never touches a section they edited.

export interface AiSourcesState {
  used: {
    website?: string; // domain the saved sections were drafted from
    hubspot?: boolean;
    companyJobId?: string; // internal enrich job whose facts were folded in
    companyDomain?: string;
  };
  dismissed: {
    hubspot?: string; // ISO date of dismissal
    company?: string;
  };
  // Hub-first first run (hub-input Slice 2, brief §6 Q6): the
  // first-run screen shows only while neither is set. "Done enough"
  // (brief §2 H1) is: a draft has run, the user saved a website, or
  // the user pressed Skip — see isHubDoneEnough below.
  hubIntro?: {
    skippedAt?: string; // ISO date the user pressed "Skip for now"
    draftedAt?: string; // ISO date a draft last ran successfully
  };
}

export function parseAiSources(raw: string | null | undefined): AiSourcesState {
  const empty: AiSourcesState = { used: {}, dismissed: {} };
  try {
    const v = JSON.parse(raw || "{}");
    if (!v || typeof v !== "object") return empty;
    const used = (v.used ?? {}) as AiSourcesState["used"];
    const dismissed = (v.dismissed ?? {}) as AiSourcesState["dismissed"];
    const intro = (v.hubIntro ?? {}) as AiSourcesState["hubIntro"];
    return {
      used: {
        website: typeof used.website === "string" ? used.website : undefined,
        hubspot: used.hubspot === true ? true : undefined,
        companyJobId: typeof used.companyJobId === "string" ? used.companyJobId : undefined,
        companyDomain: typeof used.companyDomain === "string" ? used.companyDomain : undefined,
      },
      dismissed: {
        hubspot: typeof dismissed.hubspot === "string" ? dismissed.hubspot : undefined,
        company: typeof dismissed.company === "string" ? dismissed.company : undefined,
      },
      hubIntro: {
        skippedAt: typeof intro?.skippedAt === "string" ? intro.skippedAt : undefined,
        draftedAt: typeof intro?.draftedAt === "string" ? intro.draftedAt : undefined,
      },
    };
  } catch { return empty; }
}

// "Done enough" (brief §2 H1): the first-run Hub-first screen shows
// only while NONE of these is true — a draft has run (sections exist),
// the user saved a website, or the user pressed Skip. Booking
// completeness is a separate, stricter test that lives at booking.
export function isHubDoneEnough(
  state: AiSourcesState,
  hasSections: boolean,
  hasWebsite: boolean,
): boolean {
  return !!state.hubIntro?.skippedAt || !!state.hubIntro?.draftedAt || hasSections || hasWebsite;
}

// Record one first-run event into the aiSources blob (the only writer
// of hubIntro besides the draft route, which stamps draftedAt on a
// successful draft). A "start over" clear resets the whole blob, so a
// cleared Hub is first-run again — intended.
export async function recordHubIntro(
  workspaceId: string,
  action: "skip" | "drafted",
): Promise<AiSourcesState> {
  const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { aiSources: true } });
  const state = parseAiSources(ws?.aiSources ?? null);
  const now = new Date().toISOString();
  state.hubIntro = {
    ...state.hubIntro,
    ...(action === "skip" ? { skippedAt: now } : { draftedAt: now }),
  };
  await prisma.workspace.update({ where: { id: workspaceId }, data: { aiSources: JSON.stringify(state) } });
  return state;
}

export interface SourceStatus {
  state: AiSourcesState;
  hasSections: boolean;
  hubspotConnected: boolean;
  // A source is "available" when it holds something foldable that has
  // not been folded in yet — regardless of dismissal. The offer shows
  // when available && !dismissed; the Sources panel can reopen it.
  hubspotAvailable: boolean;
  companyAvailable: { jobId: string; domain: string } | null;
  companyPending: boolean; // an internal enrich job is still in flight
}

// The latest finished internal profile-enrich job for a workspace,
// with the facts it produced (null facts when the run found nothing).
async function latestFinishedEnrich(workspaceId: string): Promise<{ jobId: string; domain: string; facts: CompanyFacts | null } | null> {
  const jobs = await prisma.routerJob.findMany({
    where: { workspaceId, isInternal: true, actionKey: "enrich_company", status: "done" },
    orderBy: { createdAt: "desc" },
    take: 5,
  });
  for (const job of jobs) {
    const row = await prisma.routerJobRow.findFirst({ where: { jobId: job.id, rowKey: "profile" } });
    if (!row) continue;
    let domain = "";
    try { domain = String((JSON.parse(row.input) as { domain?: string }).domain ?? ""); } catch { /* input is ours; ignore */ }
    return { jobId: job.id, domain, facts: extractCompanyFacts(row.result) };
  }
  return null;
}

export async function getSourceStatus(workspaceId: string, aiSourcesRaw: string | null, aiSectionsRaw: string | null): Promise<SourceStatus> {
  const state = parseAiSources(aiSourcesRaw);
  const hasSections = parseSections(aiSectionsRaw).length > 0;
  const conn = await getHubSpotConnection(workspaceId);

  let hubspotAvailable = false;
  if (conn && hasSections && !state.used.hubspot) {
    try {
      hubspotAvailable = (await hubSpotContactTotal(conn.secret)) > 0;
    } catch { hubspotAvailable = false; }
  }

  let companyAvailable: SourceStatus["companyAvailable"] = null;
  let companyPending = false;
  if (hasSections) {
    const finished = await latestFinishedEnrich(workspaceId);
    if (finished && finished.facts && finished.jobId !== state.used.companyJobId) {
      companyAvailable = { jobId: finished.jobId, domain: finished.domain };
    }
  }
  if (hasSections) {
    const inFlight = await prisma.routerJob.findFirst({
      where: { workspaceId, isInternal: true, actionKey: "enrich_company", status: { in: ["queued", "claimed", "running"] } },
      select: { id: true },
    });
    companyPending = !!inFlight;
  }

  return {
    state,
    hasSections,
    hubspotConnected: !!conn,
    hubspotAvailable,
    companyAvailable,
    companyPending,
  };
}

// Facts of the finished enrich job the company offer points at (or of
// the job already folded in). Used by the apply-source route.
export async function companyFactsForJob(jobId: string): Promise<CompanyFacts | null> {
  const row = await prisma.routerJobRow.findFirst({ where: { jobId, rowKey: "profile" } });
  if (!row) return null;
  return extractCompanyFacts(row.result);
}

// Start (or reuse) the internal profile-enrich job for a domain. The
// job is a normal RouterJob the headless worker claims — vendor keys
// live only on the worker — flagged isInternal so the customer is
// never charged and routing is not limited to free pools. Still-queued
// internal jobs for OTHER domains are superseded (failed) so a worker
// never spends on a profile the user has already moved away from.
export async function startOrReuseProfileEnrich(workspaceId: string, domain: string): Promise<string> {
  const existing = await prisma.routerJob.findMany({
    where: { workspaceId, isInternal: true, actionKey: "enrich_company", status: { in: ["queued", "claimed", "running", "done"] } },
    orderBy: { createdAt: "desc" },
    take: 10,
  });
  for (const job of existing) {
    const row = await prisma.routerJobRow.findFirst({ where: { jobId: job.id, rowKey: "profile" }, select: { input: true } });
    let jobDomain = "";
    try { jobDomain = String((JSON.parse(row?.input ?? "{}") as { domain?: string }).domain ?? ""); } catch { /* ignore */ }
    if (jobDomain === domain) return job.id;
  }
  await prisma.routerJob.updateMany({
    where: { workspaceId, isInternal: true, actionKey: "enrich_company", status: "queued" },
    data: { status: "failed", error: "superseded_by_newer_profile_enrich" },
  });
  return createRoutedJob({
    workspaceId,
    actionKey: "enrich_company",
    isInternal: true,
    rows: [{ rowKey: "profile", input: { domain, query: domain } }],
  });
}

// Bounded wait for a profile-enrich job: poll until it finishes or the
// budget runs out. On timeout the job is LEFT in place — when it lands
// later, the Hub offers its facts instead of merging them silently.
export async function pollProfileEnrich(jobId: string, timeoutMs: number): Promise<CompanyFacts | null> {
  const deadline = Date.now() + timeoutMs;
  while (true) {
    const job = await prisma.routerJob.findUnique({ where: { id: jobId }, select: { status: true } });
    if (!job) return null;
    if (job.status === "done") return companyFactsForJob(jobId);
    if (job.status === "failed" || job.status === "waiting_external") return null;
    if (Date.now() >= deadline) return null;
    await new Promise((r) => setTimeout(r, 1500));
  }
}
