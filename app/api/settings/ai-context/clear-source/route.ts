import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSettingsContext } from "@/lib/settings";
import { parseAiSources } from "@/lib/ai-context-sources";
import { parseSections, buildIcpFields } from "@/lib/ai-context-draft";

// AUD-267 — remove a Knowledge Hub source from the UI.
// POST { target: "website" | "about" | "file" | "all", fileName? }
//  -> { aiSources, sections, files }
//
//  - website: clears the saved website AND stops the sources line
//    claiming it (used.website is removed). Sections stay as drafted.
//  - about: clears the saved about text. Sections stay.
//  - file: removes one attached file from the saved list. Sections stay.
//  - all ("Start over"): clears website + about + files + ALL sections
//    + the source state (dismissals included, so offers are available
//    again) + the structured ICP fields — the Hub returns to its
//    first-time empty state and the next draft starts from a new source.
//    This is an explicit user action: it is the only way drafted
//    sections disappear without a per-section delete/clear.
//
// Sections are never touched by the per-source targets, and the
// per-section delete/clear in the form is a separate, explicit action.

export async function POST(req: Request) {
  const ctx = await getSettingsContext();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const target = body.target as string;
  if (!["website", "about", "file", "all"].includes(target)) {
    return NextResponse.json({ error: "Unknown source" }, { status: 400 });
  }
  const ws = ctx.workspace;
  const state = parseAiSources(ws.aiSources);
  let files: unknown[] = [];
  try {
    const v = JSON.parse(ws.aiFiles ?? "[]");
    if (Array.isArray(v)) files = v;
  } catch { files = []; }

  const data: { aiWebsite?: string | null; aiContext?: string | null; aiFiles?: string; aiSections?: string; aiSources?: string; aiIcpFields?: string } = {};
  if (target === "website" || target === "all") {
    data.aiWebsite = null;
    delete state.used.website;
  }
  if (target === "about" || target === "all") data.aiContext = null;
  if (target === "file") {
    const name = typeof body.fileName === "string" ? body.fileName : "";
    files = files.filter((f: any) => f?.name !== name);
    data.aiFiles = JSON.stringify(files);
  }
  if (target === "all") {
    data.aiFiles = JSON.stringify([]);
    data.aiSections = JSON.stringify([]);
    data.aiSources = JSON.stringify({ used: {}, dismissed: {} });
    data.aiIcpFields = JSON.stringify(buildIcpFields({}));
    files = [];
  } else {
    data.aiSources = JSON.stringify(state);
  }

  const updated = await prisma.workspace.update({ where: { id: ws.id }, data });
  return NextResponse.json({
    aiSources: parseAiSources(updated.aiSources),
    sections: parseSections(updated.aiSections),
    files,
  });
}
