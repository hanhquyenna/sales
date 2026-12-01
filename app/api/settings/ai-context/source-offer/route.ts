import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSettingsContext } from "@/lib/settings";
import { parseAiSources } from "@/lib/ai-context-sources";

// Dismiss or reopen the Knowledge Hub's late-source offer.
// POST { source: "hubspot" | "company", action: "dismiss" | "reopen" }
// -> { aiSources }.
//
// Dismissal is per source and sticks: the offer does not nag on every
// visit. The Sources panel in the Hub can reopen it at any time.
export async function POST(req: Request) {
  const ctx = await getSettingsContext();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const source = body.source === "company" ? "company" : body.source === "hubspot" ? "hubspot" : null;
  const action = body.action === "reopen" ? "reopen" : body.action === "dismiss" ? "dismiss" : null;
  if (!source || !action) return NextResponse.json({ error: "Unknown source or action." }, { status: 400 });

  const state = parseAiSources(ctx.workspace.aiSources);
  if (action === "dismiss") state.dismissed[source] = new Date().toISOString();
  else delete state.dismissed[source];
  await prisma.workspace.update({
    where: { id: ctx.workspace.id },
    data: { aiSources: JSON.stringify(state) },
  });
  return NextResponse.json({ aiSources: state });
}
