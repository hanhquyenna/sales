import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { parseSections } from "@/lib/ai-context-draft";

// GET /api/settings/ai-context — a light summary of the workspace
// Knowledge Hub for surfaces that only need to say WHICH context
// exists (AUD-271: the Write with AI column config lists the Hub
// parts it will use, in plain words). Returns section titles with a
// has-content flag and attached file names only — never bodies.
export async function GET() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const ws = ctx.workspace;
  const sections = parseSections(ws.aiSections).map((s) => ({
    title: s.title,
    hasContent: !!s.body.trim(),
  }));
  let files: Array<{ name: string; hasContent: boolean }> = [];
  try {
    const parsed = JSON.parse(ws.aiFiles || "[]") as Array<{ name?: unknown; content?: unknown }>;
    if (Array.isArray(parsed)) {
      files = parsed
        .filter((f) => f && typeof f.name === "string")
        .map((f) => ({ name: f.name as string, hasContent: typeof f.content === "string" && !!f.content.trim() }));
    }
  } catch { /* unreadable file list: report none */ }
  return NextResponse.json({ sections, files });
}
