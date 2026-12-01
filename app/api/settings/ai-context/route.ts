import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseSections } from "@/lib/ai-context-draft";
import {
  getStandardInputs,
  setStandardField,
  validateStandardFieldValue,
  STANDARD_FIELDS_BY_KEY,
} from "@/lib/standard-inputs";
import { recordHubIntro } from "@/lib/ai-context-sources";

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
  // Hub-input Slice 2: the standardized-field states, so the Hub
  // editors can refresh after a draft fills the targeting fields.
  return NextResponse.json({ sections, files, fields: getStandardInputs(ws).fields });
}

// POST /api/settings/ai-context — the standardized-field write
// (hub-input Slice 2, brief §3.3): every editor of registry fields
// saves through the one accessor, never by touching the blobs
// directly — the Hub's targeting/offer editors and the Meetings
// page's Booking setup panel both post here (Booking setup lives in
// Meetings, not the Hub — owner structure correction, 1 Dec 21:52).
// Body:
//   { fields: { <key>: <value> }, intro?: "skip" }
// A value for a list field may arrive as a comma-separated string
// (the chip editors send that shape) — it is split here. Values are
// stored with source "user", which confirms them by the act of
// supplying them (brief §3.2). Unknown keys and invalid values are
// refused with the field named in plain words; nothing is half-saved:
// the first bad field stops the write. `intro: "skip"` records the
// first-run skip (brief §2 H1) and may ride along with fields.
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const ws = ctx.workspace;

  if (body.intro === "skip") {
    await recordHubIntro(ws.id, "skip");
  }

  const fields = (body.fields ?? {}) as Record<string, unknown>;
  if (fields && typeof fields === "object") {
    for (const [key, raw] of Object.entries(fields)) {
      const def = STANDARD_FIELDS_BY_KEY[key];
      if (!def) return NextResponse.json({ error: `Unknown field: ${key}` }, { status: 400 });
      // S1 is a status the booking flow writes, never a typed field.
      if (key === "launchApproval") {
        return NextResponse.json({ error: "Launch approval is set by the booking flow, not typed here." }, { status: 400 });
      }
      let value: unknown = raw;
      if (def.type === "list" && typeof raw === "string") {
        value = raw.split(",").map((v) => v.trim()).filter(Boolean);
      }
      if (def.type === "minutes" || def.type === "number") {
        value = raw === "" || raw === null || raw === undefined ? null : Number(raw);
      }
      if (def.type === "bool") {
        value = raw === true || raw === "true";
      }
      const problem = validateStandardFieldValue(def, value);
      if (problem) return NextResponse.json({ error: problem, field: key }, { status: 400 });
      await setStandardField(ws.id, key, value, "user");
    }
  }

  const fresh = await prisma.workspace.findUnique({
    where: { id: ws.id },
    select: { aiIcpFields: true, aiBookingSetup: true, aiWebsite: true },
  });
  return NextResponse.json({ ok: true, fields: getStandardInputs(fresh ?? ws).fields });
}
