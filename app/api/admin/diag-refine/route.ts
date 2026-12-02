import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { buildPlatformAi } from "@/lib/ai-vertex";

// TEMPORARY LAND-31 DIAGNOSTIC — removed by the same train once read.
// Runs two platform-adapter generations server-side and reports the
// adapter's own outcome code + elapsed time for each, so the Refine
// failure's exact stage (timeout vs HTTP status vs empty) is visible
// without Cloud Run log access (logging.viewer is denied to the
// deployer SA). A = ai_write-shaped params (short, 512 tokens);
// B = refine-shaped params (JSON-only system, sections prompt, 2000
// tokens) using the gate's exact edit message.
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const ai = buildPlatformAi();
  const results: Record<string, unknown> = { configured: ai.available() };

  const run = async (label: string, system: string, userText: string, maxOutputTokens: number, temperature: number) => {
    const t0 = Date.now();
    try {
      const out = await ai.generateText({ system, user: userText, maxOutputTokens, temperature });
      results[label] = out.kind === "hit"
        ? { kind: "hit", ms: Date.now() - t0, textLen: out.text.length }
        : { kind: "error", ms: Date.now() - t0, message: out.message };
    } catch (e: any) {
      results[label] = { kind: "threw", ms: Date.now() - t0, message: String(e?.message ?? e).slice(0, 200) };
    }
  };

  await run(
    "A_short_512",
    "You write short professional text.",
    "Say hello in one sentence.",
    512,
    0.6,
  );

  const system = [
    "You are the refine assistant inside BeeBlast's Knowledge Hub. You help the user sharpen the business context their workspace runs on.",
    "You may propose concrete edits to the hub sections listed in the prompt: replace a section's body, add a subsection to a section, or replace a subsection's body.",
    "Ground every proposal in what the user asked for, the attached document, and the existing hub content. Never invent facts about the business (no made-up numbers, customers, claims or dates).",
    "Respond with JSON only, in exactly this shape: {\"reply\": \"<short plain-language answer>\", \"proposals\": [{\"action\": \"replace_section\" | \"add_subsection\" | \"replace_subsection\", \"section\": \"<exact section title>\", \"subsection\": \"<exact subsection title, for replace_subsection>\", \"title\": \"<new subsection title, for add_subsection>\", \"body\": \"<the full proposed text>\"}]}",
    "Use an empty proposals array when the user is only asking a question. Keep the reply short.",
    "Nothing is ever applied by you: when you propose edits, the reply must present them as drafts for the user's review — never say an edit has been made, applied or saved.",
  ].join("\n");
  const userText = [
    "SECTIONS:",
    "- Company description",
    "  Body: We couldn't reach your website to read it, so this draft starts from what you told us. Add a short description of what Your Company sells and who it serves.",
    "",
    "USER: Trim the company description down by one sentence.",
  ].join("\n");
  await run("B_refine_2000", system, userText, 2000, 0.4);

  return NextResponse.json(results);
}
