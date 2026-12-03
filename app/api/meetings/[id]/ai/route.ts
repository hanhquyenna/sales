import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { buildPlatformAi } from "@/lib/ai-vertex";
import { meetingFor } from "../../shared";

// POST /api/meetings/[id]/ai { kind } — drafts text for the meeting panel.
// The draft is returned, never saved: the user edits it and it saves like
// any other field. kinds:
//   summary — Overview notes, from the notes the user already wrote
//   prep    — Prep call notes
//   talk    — talk-track questions (one per line)
//   room    — agenda + next steps for the room
const KINDS = ["summary", "prep", "talk", "room"] as const;
type Kind = (typeof KINDS)[number];

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const ai = buildPlatformAi();
  if (!ai.available()) return NextResponse.json({ error: "AI is not available" }, { status: 503 });
  const { id } = await params;
  const m = await meetingFor(id, ctx);
  if (!m) return NextResponse.json({ error: "not found" }, { status: 404 });
  const body = (await req.json().catch(() => ({}))) as { kind?: string };
  const kind = (KINDS as readonly string[]).includes(String(body.kind)) ? (body.kind as Kind) : "summary";

  const facts = [
    `Meeting: ${m.title}`,
    `Prospect: ${m.personName}${m.person.jobTitle ? `, ${m.person.jobTitle}` : ""} at ${m.companyName}`,
    m.prep.company.industry && `Industry: ${m.prep.company.industry}`,
    m.prep.company.employees && `Employees: ${m.prep.company.employees}`,
    m.prep.company.hiring && `Hiring: ${m.prep.company.hiring}`,
    `Seller company: ${ctx.workspace.name}`,
    ctx.workspace.aiContext && `About the seller: ${String(ctx.workspace.aiContext).slice(0, 3000)}`,
    m.prep.callNotes && `Call notes: ${m.prep.callNotes}`,
    m.notes && `Meeting notes: ${m.notes}`,
  ].filter(Boolean).join("\n");

  const task: Record<Kind, string> = {
    summary: "Summarise the meeting notes into a short plain-text summary (max 6 short lines). Use only the facts given.",
    prep: "Write 2-3 sentences of call prep notes for the seller: what matters to this prospect and what to find out. Use only the facts given.",
    talk: "Write 4 short discovery questions for this call, one per line, no numbering, no bullets.",
    room: "Write a short agenda (one line) and next steps (one line) for this meeting. Format exactly:\nAgenda: ...\nNext steps: ...",
  };
  if (kind === "summary" && !m.notes.trim()) {
    return NextResponse.json({ error: "Write some notes first." }, { status: 400 });
  }
  const out = await ai.generateText({
    system: "You help a B2B seller prepare and follow up meetings. Plain text only. No markdown. Never invent facts, numbers or names.",
    user: `${facts}\n\nTask: ${task[kind]}`,
    maxOutputTokens: 600,
    temperature: 0.4,
  });
  if (out.kind !== "hit") return NextResponse.json({ error: "Couldn't write this right now." }, { status: 502 });
  const text = out.text.trim();
  if (kind === "talk") {
    const lines = text.split("\n").map((l) => l.replace(/^[\s\-*•\d.)]+/, "").trim()).filter(Boolean).slice(0, 8);
    return NextResponse.json({ lines });
  }
  if (kind === "room") {
    const agenda = text.match(/agenda:\s*(.+)/i)?.[1]?.trim() ?? "";
    const nextSteps = text.match(/next steps:\s*(.+)/i)?.[1]?.trim() ?? "";
    return NextResponse.json({ agenda, nextSteps });
  }
  return NextResponse.json({ text });
}
