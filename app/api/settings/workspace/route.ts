import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSettingsContext, isEmail } from "@/lib/settings";

// Settings > Workspace: name + billing email, persisted on the workspace.
export async function PATCH(req: Request) {
  const ctx = await getSettingsContext();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const data: { name?: string; billingEmail?: string | null; aiWebsite?: string | null; aiContext?: string | null; aiFiles?: string | null; aiSections?: string | null } = {};
  if (typeof body.name === "string") {
    const name = body.name.trim();
    if (!name) return NextResponse.json({ error: "Workspace name is required." }, { status: 400 });
    data.name = name;
  }
  if (typeof body.billingEmail === "string") {
    const email = body.billingEmail.trim();
    if (email && !isEmail(email)) return NextResponse.json({ error: "Billing email is not a valid email address." }, { status: 400 });
    data.billingEmail = email || null;
  }
  if (typeof body.aiWebsite === "string") data.aiWebsite = body.aiWebsite.trim() || null;
  if (typeof body.aiContext === "string") data.aiContext = body.aiContext.trim() || null;
  // AUD-208: attached context files (name/size/type) via PATCH /api/settings/workspace.
  // AUD-261: readable text files (.txt/.md/.csv) also carry their contents
  // (client-read, capped at 20 KB each) so the draft can use them; binary
  // formats (PDF/DOC/PPT) stay metadata-only — the UI says so.
  if (Array.isArray(body.aiFiles)) {
    const files = (body.aiFiles as unknown[])
      .filter((f): f is { name: string; size: number; type: string; content?: string } =>
        !!f && typeof f === "object" && typeof (f as { name?: unknown }).name === "string" &&
        typeof (f as { size?: unknown }).size === "number" && typeof (f as { type?: unknown }).type === "string")
      .slice(0, 10)
      .map((f: { name: string; size: number; type: string; content?: string }) => {
        const row: { name: string; size: number; type: string; content?: string } = { name: f.name.slice(0, 200), size: Math.min(Math.max(0, Math.floor(f.size)), 10 * 1024 * 1024), type: f.type.slice(0, 100) };
        if (typeof f.content === "string" && f.content.length > 0) row.content = f.content.slice(0, 20_000);
        return row;
      });
    data.aiFiles = files.length ? JSON.stringify(files) : null;
  }
  // AUD-261/224: the Knowledge Hub sections (drafted or edited by the user).
  if (Array.isArray(body.aiSections)) {
    const sections = (body.aiSections as unknown[])
      .filter((s): s is { id: string; title: string; body: string; source: string; custom?: boolean; updatedAt?: string } =>
        !!s && typeof s === "object" && typeof (s as { title?: unknown }).title === "string" && typeof (s as { body?: unknown }).body === "string")
      .slice(0, 8)
      .map((s) => ({ id: typeof s.id === "string" && s.id ? s.id.slice(0, 100) : s.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"), title: s.title.slice(0, 100), body: s.body.slice(0, 5000), source: s.source === "edited" ? "edited" : s.source === "empty" ? "empty" : "draft", custom: s.custom === true, updatedAt: typeof s.updatedAt === "string" ? s.updatedAt : new Date().toISOString() }));
    data.aiSections = sections.length ? JSON.stringify(sections) : null;
  }
  const ws = await prisma.workspace.update({ where: { id: ctx.workspace.id }, data });
  return NextResponse.json({ workspace: { id: ws.id, name: ws.name, billingEmail: ws.billingEmail } });
}
