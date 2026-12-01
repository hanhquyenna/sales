import { NextResponse } from "next/server";
import { getSettingsContext } from "@/lib/settings";
import { parseSections, type AiSection } from "@/lib/ai-context-draft";
import { buildPlatformAi } from "@/lib/ai-vertex";
import { answerRefineChat } from "@/lib/refine-parse";

// AUD-277 — "Refine your context" chat. POST { messages, attachment? }
// -> { configured, reply?, proposals? }.
//
// The chat runs on the platform AI (Vertex/Gemini via ADC; see
// lib/ai-vertex.ts). It PROPOSES edits — section replacements, new
// subsections, subsection replacements — and writes NOTHING itself:
// the client shows each proposal for review and only the user's tap
// applies it (the hub-enrich offer rule). Proposals are validated
// against the workspace's real sections before they are returned, so
// the model can never invent a target. The chat is free: no credits
// move for hub drafting or refinement (standing decision).
//
// When no AI is configured on the deployment, the route answers
// { configured: false } and the panel says so plainly — nothing is
// faked and nothing changes.

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

const SYSTEM = [
  "You are the refine assistant inside BeeBlast's Knowledge Hub. You help the user sharpen the business context their workspace runs on.",
  "You may propose concrete edits to the hub sections listed in the prompt: replace a section's body, add a subsection to a section, or replace a subsection's body.",
  "Ground every proposal in what the user asked for, the attached document, and the existing hub content. Never invent facts about the business (no made-up numbers, customers, claims or dates).",
  "Respond with JSON only, in exactly this shape: {\"reply\": \"<short plain-language answer>\", \"proposals\": [{\"action\": \"replace_section\" | \"add_subsection\" | \"replace_subsection\", \"section\": \"<exact section title>\", \"subsection\": \"<exact subsection title, for replace_subsection>\", \"title\": \"<new subsection title, for add_subsection>\", \"body\": \"<the full proposed text>\"}]}",
  "Use an empty proposals array when the user is only asking a question. Keep the reply short.",
  "Nothing is ever applied by you: when you propose edits, the reply must present them as drafts for the user's review — never say an edit has been made, applied or saved.",
].join("\n");

function sectionsPrompt(sections: AiSection[]): string {
  const lines: string[] = ["SECTIONS:"];
  for (const s of sections) {
    lines.push(`- ${s.title}`);
    lines.push(`  Body: ${s.body.slice(0, 1500) || "(empty)"}`);
    for (const sub of s.subsections ?? []) {
      lines.push(`  Subsection: ${sub.title}`);
      lines.push(`    Body: ${sub.body.slice(0, 800)}`);
    }
  }
  return lines.join("\n");
}

// Availability probe for the chat panel: { configured } — the panel
// shows its not-set-up state before the user types anything.
export async function GET() {
  const ctx = await getSettingsContext();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ configured: buildPlatformAi().available() });
}

export async function POST(req: Request) {
  const ctx = await getSettingsContext();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const ai = buildPlatformAi();
  if (!ai.available()) return NextResponse.json({ configured: false });

  const body = await req.json().catch(() => ({}));
  const messages: ChatMessage[] = Array.isArray(body.messages)
    ? (body.messages as unknown[])
        .filter((m): m is ChatMessage => !!m && typeof m === "object" && ((m as ChatMessage).role === "user" || (m as ChatMessage).role === "assistant") && typeof (m as ChatMessage).text === "string")
        .map((m) => ({ role: m.role, text: m.text.slice(0, 4000) }))
        .slice(-8)
    : [];
  if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
    return NextResponse.json({ error: "Send a message first." }, { status: 400 });
  }
  const attachment =
    body.attachment && typeof body.attachment === "object" && typeof body.attachment.name === "string" && typeof body.attachment.content === "string" && body.attachment.content.trim()
      ? { name: (body.attachment.name as string).slice(0, 200), content: (body.attachment.content as string).slice(0, 20_000) }
      : null;

  const sections = parseSections(ctx.workspace.aiSections);
  const user = [
    sectionsPrompt(sections),
    attachment ? `\nATTACHED DOCUMENT (${attachment.name}):\n${attachment.content}` : "",
    "\nCONVERSATION:",
    ...messages.map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.text}`),
    "\nRespond with JSON only, in the shape described in your instructions.",
  ].filter(Boolean).join("\n");

  // The guarded exchange lives in lib/refine-parse.ts
  // (answerRefineChat): the model's text becomes a chat answer only
  // through its strict parse (fences stripped, the JSON span
  // extracted, the { reply, proposals } shape validated — raw model
  // text, above all raw JSON, is NEVER the reply), proposals are
  // validated against the workspace's real sections, and the
  // false-success guard (rev 00021: a reply claiming an edit with
  // zero proposals behind it) retries once with a corrective
  // instruction before settling on an honest no-edit reply. Each
  // exchange emits one "[refine] exchange {…}" server log line
  // (counts and drop-reason codes only — no content), so a leaked
  // or dropped answer is diagnosable from the log alone. This
  // route only maps the exchange's two error stages onto the
  // existing honest copy.
  const result = await answerRefineChat({
    generate: (u, temperature) => ai.generateText({ system: SYSTEM, user: u, maxOutputTokens: 2000, temperature }),
    user,
    latestUserText: messages[messages.length - 1].text,
    sections,
  });
  if (result.kind === "error") {
    if (result.stage === "generate") {
      return NextResponse.json({ error: "The refine assistant couldn't answer just now. Try again." }, { status: 502 });
    }
    return NextResponse.json(
      { error: "The refine assistant's reply couldn't be shaped into edits this time — nothing was changed. Try again." },
      { status: 502 },
    );
  }
  return NextResponse.json({ configured: true, reply: result.reply, proposals: result.proposals });
}
