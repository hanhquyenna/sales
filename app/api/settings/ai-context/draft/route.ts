import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSettingsContext } from "@/lib/settings";
import { fetchWebsiteSignals, draftSections, parseSections } from "@/lib/ai-context-draft";

// AUD-261/224 — Knowledge Hub auto-draft (Clay's flow): website in ->
// drafted sections out. POST { website, about, fileTexts } ->
// { sections, reachable, domain }. The draft is saved on the workspace
// (aiSections) so a reload lands on the filled state, and the website /
// about text are saved with it. Sections the user already edited are
// never overwritten by a re-draft.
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
    return NextResponse.json({ error: "Add a website or describe your business first." }, { status: 400 });
  }
  const signals = website ? await fetchWebsiteSignals(website) : { url: "", domain: "", reachable: false, title: "", description: "", headings: [], paragraphs: [] };
  const drafted = draftSections({ signals, about, fileTexts });
  const existing = parseSections(ctx.workspace.aiSections);
  const editedById = new Map(existing.filter((s) => s.source === "edited").map((s) => [s.id, s]));
  const custom = existing.filter((s) => s.custom);
  const sections = [...drafted.map((s) => editedById.get(s.id) ?? s), ...custom];
  const data: { aiSections?: string; aiWebsite?: string | null; aiContext?: string | null } = { aiSections: JSON.stringify(sections) };
  if (website) data.aiWebsite = website;
  if (about) data.aiContext = about;
  await prisma.workspace.update({ where: { id: ctx.workspace.id }, data });
  return NextResponse.json({ sections, reachable: signals.reachable, domain: signals.domain });
}
