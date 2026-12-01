// AUD-277 refine chat — parsing the model's answer.
//
// The refine model is instructed to answer with one JSON object:
// { "reply": string, "proposals": [...] }. Live on rev 00017 the
// route's single strict JSON.parse (tolerant only of a perfectly
// clean or cleanly fenced document) failed on a real answer, and the
// route then returned the RAW model text as the assistant reply —
// the user was shown a raw JSON code block and no Apply/Discard
// controls ever existed.
//
// This parser is the only way model text becomes a chat answer:
//   - markdown fences are stripped;
//   - the outermost { … } span is extracted, so prose the model wraps
//     around the JSON does not defeat the parse;
//   - the shape is validated ({ reply: string, proposals?: array }).
// Anything else returns null, and the caller retries once with a
// strict-format instruction before answering with an honest error.
// Raw model JSON is never a chat message.
//
// The false-success guard (live defect, rev 00021) also lives here:
// the model answered the instruction "Trim the company description
// down by one sentence." with {"reply": "I have removed the first
// sentence from the Company Description.", "proposals": []} — a
// first-person completion claim with NOTHING behind it. The parse
// accepted it (hole 1: the route's only retry was for unparseable
// output), and proposals that fail validation are dropped silently
// (hole 2: an unrecognised action / unmatched section leaves the
// claiming reply standing with zero proposals). The product's
// contract is that NOTHING is written without a proposal the user
// applies, so answerRefineChat below guards on the VALIDATED
// proposal count: an edit-shaped instruction — or any reply that
// claims an edit was completed — with zero valid proposals triggers
// one corrective retry, and a claim that survives it is replaced by
// a platform-written honest reply. Pure questions keep their
// reply-only answers untouched.

import type { AiSection } from "./ai-context-draft";

export interface RefineModelOutput {
  reply: string;
  proposals: unknown[];
}

export function parseRefineModelOutput(text: string): RefineModelOutput | null {
  let t = (text ?? "").trim();
  if (!t) return null;
  // Strip one surrounding markdown fence, if present.
  if (t.startsWith("```")) {
    const nl = t.indexOf("\n");
    if (nl > 0) t = t.slice(nl + 1);
    if (t.endsWith("```")) t = t.slice(0, -3);
    t = t.trim();
  }
  const first = t.indexOf("{");
  const last = t.lastIndexOf("}");
  if (first < 0 || last <= first) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(t.slice(first, last + 1));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const obj = parsed as { reply?: unknown; proposals?: unknown };
  if (typeof obj.reply !== "string") return null;
  if (obj.proposals !== undefined && !Array.isArray(obj.proposals)) return null;
  const proposals = Array.isArray(obj.proposals) ? obj.proposals : [];
  const reply = obj.reply.trim();
  // An empty reply with no proposals carries nothing for the user:
  // treat it as unparseable so the caller retries / errors honestly
  // instead of appending silence to the chat.
  if (!reply && proposals.length === 0) return null;
  return { reply, proposals };
}

// ---------------------------------------------------------------------------
// Proposal validation — a proposal only counts when it targets a
// section (or subsection) that really exists in the workspace's hub,
// with a non-empty body. Anything else is dropped. This is the count
// the false-success guard below reads: a proposal the model "made"
// that lands here as zero was never a proposal at all.
// ---------------------------------------------------------------------------

export interface RefineProposal {
  id: string;
  action: "replace_section" | "add_subsection" | "replace_subsection";
  sectionId: string;
  sectionTitle: string;
  subsectionId?: string;
  subsectionTitle?: string;
  title?: string; // for add_subsection: the new subsection's title
  body: string;
}

export function validateRefineProposals(rawProposals: unknown[], sections: AiSection[]): RefineProposal[] {
  const proposals: RefineProposal[] = [];
  for (const raw of rawProposals.slice(0, 5)) {
    if (!raw || typeof raw !== "object") continue;
    const p = raw as Record<string, unknown>;
    const action = p.action;
    const sectionTitle = typeof p.section === "string" ? p.section : "";
    const section = sections.find((s) => s.title.toLowerCase() === sectionTitle.toLowerCase());
    const propBody = typeof p.body === "string" ? p.body.trim().slice(0, 5000) : "";
    if (!section || !propBody) continue;
    if (action === "replace_section") {
      proposals.push({ id: `prop-${proposals.length}-${Date.now()}`, action, sectionId: section.id, sectionTitle: section.title, body: propBody });
    } else if (action === "add_subsection") {
      const title = typeof p.title === "string" ? p.title.trim().slice(0, 100) : "";
      if (!title) continue;
      if ((section.subsections?.length ?? 0) >= 10) continue;
      proposals.push({ id: `prop-${proposals.length}-${Date.now()}`, action, sectionId: section.id, sectionTitle: section.title, title, body: propBody });
    } else if (action === "replace_subsection") {
      const subTitle = typeof p.subsection === "string" ? p.subsection : "";
      const sub = (section.subsections ?? []).find((x) => x.title.toLowerCase() === subTitle.toLowerCase());
      if (!sub) continue;
      proposals.push({ id: `prop-${proposals.length}-${Date.now()}`, action, sectionId: section.id, sectionTitle: section.title, subsectionId: sub.id, subsectionTitle: sub.title, body: propBody });
    }
  }
  return proposals;
}

// ---------------------------------------------------------------------------
// The false-success guard (rev 00021). Two mechanical detectors:
//
// isEditInstruction — the user's message asks for a change to the
// hub (verb-led imperatives: trim, remove, rewrite, add, make …).
// Pure questions about the content ("What does my ICP say?") do not
// match, so their reply-only answers pass through untouched.
//
// claimsCompletedEdit — the assistant's reply states, in the first
// person, that an edit HAS been made ("I have removed…", "I've
// trimmed…"). With zero proposals behind it that sentence is false:
// nothing in this chat is applied without the user's tap.
// ---------------------------------------------------------------------------

const EDIT_INSTRUCTION_RE =
  /\b(trim|remove|delete|drop|shorten|lengthen|expand|rewrite|rephrase|reword|change|update|edit|replace|add|make|fix|revise|tighten|simplify|polish|merge|split|rename|include|exclude|mention)\b/i;

export function isEditInstruction(text: string): boolean {
  return EDIT_INSTRUCTION_RE.test(text ?? "");
}

const COMPLETED_EDIT_RE =
  /\bI(?:\s+have|\s*'ve|\s+just|\s+now)?\s+(removed|trimmed|updated|changed|edited|rewrote|replaced|added|shortened|lengthened|expanded|revised|rephrased|reworded|fixed|deleted|dropped|tightened|simplified)\b/i;

export function claimsCompletedEdit(reply: string): boolean {
  return COMPLETED_EDIT_RE.test(reply ?? "");
}

// The platform-written honest answer used when an edit was asked for
// but no concrete proposal could be produced: it says plainly that
// nothing was changed — the opposite of the live defect's claim.
export const REFINE_NO_EDIT_REPLY =
  "I couldn't turn that into a concrete edit this time — nothing was changed. Try rephrasing what you'd like changed, and I'll draft it here for your review.";

// ---------------------------------------------------------------------------
// The guarded exchange the chat route runs. One generate → parse →
// validate; the strict-format retry for unreadable output (the rev
// 00017 behaviour, unchanged); then the false-success guard on the
// validated proposal count, with one corrective retry that names
// the real section titles. Errors keep the route's two stages so it
// can answer with its existing copy: "generate" (the AI leg failed)
// and "unparseable" (no readable answer after the strict retry).
// ---------------------------------------------------------------------------

export type RefineGenerateOutcome = { kind: "hit"; text: string } | { kind: "error"; message: string };
export type RefineGenerate = (user: string, temperature: number) => Promise<RefineGenerateOutcome>;

export type RefineChatResult =
  | { kind: "ok"; reply: string; proposals: RefineProposal[] }
  | { kind: "error"; stage: "generate" | "unparseable" };

export async function answerRefineChat(deps: {
  generate: RefineGenerate;
  user: string;
  latestUserText: string;
  sections: AiSection[];
}): Promise<RefineChatResult> {
  const { generate, user, latestUserText, sections } = deps;

  const out = await generate(user, 0.4);
  if (out.kind !== "hit") return { kind: "error", stage: "generate" };

  let parsed = parseRefineModelOutput(out.text);
  if (!parsed) {
    const retry = await generate(
      `${user}\n\nIMPORTANT: your previous reply could not be read. Reply with ONLY the JSON object in the exact shape described — no prose before or after it, no markdown fences.`,
      0.2,
    );
    if (retry.kind === "hit") parsed = parseRefineModelOutput(retry.text);
    if (!parsed) return { kind: "error", stage: "unparseable" };
  }

  let proposals = validateRefineProposals(parsed.proposals, sections);
  let reply = parsed.reply;

  // False-success guard: the user asked for an edit, or the reply
  // claims one was made, and the validated proposal count is zero.
  // Either hole (reply-only JSON, or every proposal dropped in
  // validation) lands here — the claim must not reach the user.
  if (proposals.length === 0 && (isEditInstruction(latestUserText) || claimsCompletedEdit(reply))) {
    const sectionList = sections.map((s) => `"${s.title}"`).join(", ");
    const corrective = await generate(
      `${user}\n\nIMPORTANT: your previous answer proposed no usable edit, but the user asked for a change — and nothing in this chat is ever applied without a proposal the user reviews first. The hub sections are exactly: ${sectionList}. Answer again in the JSON shape: include at least one concrete proposal (the action, the exact section title from that list, and the full proposed body) that carries out the user's instruction. If you truly cannot make that edit, say so plainly in the reply — state that you could not make the edit and that nothing was changed — with an empty proposals array. Never claim in the reply that an edit has been made.`,
      0.2,
    );
    let settled = false;
    if (corrective.kind === "hit") {
      const reparsed = parseRefineModelOutput(corrective.text);
      if (reparsed) {
        const retryProposals = validateRefineProposals(reparsed.proposals, sections);
        if (retryProposals.length > 0) {
          proposals = retryProposals;
          reply = reparsed.reply;
          settled = true;
        } else if (!claimsCompletedEdit(reparsed.reply) && reparsed.reply.trim().endsWith("?")) {
          // A genuine clarifying question is a legitimate answer to
          // an edit instruction — it claims nothing and applies
          // nothing.
          reply = reparsed.reply;
          settled = true;
        }
      }
    }
    if (!settled) reply = REFINE_NO_EDIT_REPLY;
  }

  if (!reply) {
    reply = proposals.length > 0
      ? "Here are the edits I drafted — review them below before applying anything."
      : REFINE_NO_EDIT_REPLY;
  }
  return { kind: "ok", reply, proposals };
}
