import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { buildPlatformAi } from "@/lib/ai-vertex";
import { parseIcpConfig } from "@/lib/icp";
import { companyNameOf, draftScript, jobTitleOf, scriptFromAiText } from "@/lib/calls";

export const dynamic = "force-dynamic";

const SYSTEM = [
  "You write short cold-call scripts for a B2B sales rep.",
  "Reply with a JSON array only: [{\"question\": string, \"answers\": string[]}].",
  "4 or 5 questions. The first is the opener and must start with \"Hi {first}, it's {me} from {us}.\" and have no answers.",
  "Each later question has 2 to 4 short answer buttons (1 to 3 words). The last question proposes two meeting times.",
  "Plain words, no jargon, no made-up facts about the person.",
].join("\n");

// "✦ Write with AI": drafts script questions from the person's title,
// company and the ICP rules. The user edits the result; nothing is saved
// until the client saves the script. Falls back to a fixed draft when the
// AI is not configured or its reply is unusable.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { workspace } = ctx;
  const body = (await req.json().catch(() => ({}))) as { tableId?: string; rowId?: string };

  let title = "";
  let company = "";
  if (body.tableId && body.rowId) {
    const row = await prisma.tableRow.findFirst({
      where: { id: String(body.rowId), tableId: String(body.tableId), table: { workspaceId: workspace.id } },
      select: { data: true },
    });
    if (row) {
      const data = JSON.parse(row.data || "{}") as Record<string, unknown>;
      title = jobTitleOf(data);
      company = companyNameOf(data);
    }
  }
  let targeting: Record<string, unknown> | null = null;
  try { targeting = JSON.parse(workspace.aiIcpFields || "null"); } catch { targeting = null; }
  const icp = parseIcpConfig(workspace.icpConfig, targeting as never);
  const topics = icp.rules
    .filter((r) => r.action === "add" && (r.field === "industry" || r.field === "job_title"))
    .flatMap((r) => r.values);

  const ai = buildPlatformAi();
  if (ai.available()) {
    const user = [
      `Person's job title: ${title || "unknown"}`,
      `Person's company: ${company || "unknown"}`,
      `Our company: ${workspace.name}`,
      workspace.aiContext ? `About us: ${workspace.aiContext.slice(0, 1500)}` : "",
      icp.describe ? `Ideal customer: ${icp.describe}` : "",
      topics.length ? `Ideal customer traits: ${topics.slice(0, 12).join(", ")}` : "",
    ].filter(Boolean).join("\n");
    const out = await ai.generateText({ system: SYSTEM, user, maxOutputTokens: 800, temperature: 0.4 }).catch(() => null);
    if (out && out.kind === "hit") {
      const script = scriptFromAiText(out.text);
      if (script.length >= 2) return NextResponse.json({ script });
    }
  }
  return NextResponse.json({ script: draftScript({ title, company, topics }) });
}
