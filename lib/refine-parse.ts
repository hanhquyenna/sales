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
//
// Round 2 (live rev 00023): the claim wording changed, the outcome
// didn't — the model answered the same trim instruction with the
// edited text presented IN the reply as a draft ("Here is a draft
// of the Company Description trimmed by one sentence: …"), proposals
// empty, no completion-claim wording at all. The guard fired, but
// the corrective answer was the same draft with a trailing "Would
// you like me to apply it?" — and the post-retry acceptance treated
// ANY reply ending in "?" as a clarifying question, so the draft
// sailed through. The acceptance is now structural: for an
// edit-shaped instruction the only outcomes are >= 1 validated
// proposal, a PURELY interrogative reply (isClarifyingQuestion —
// every sentence a question; a draft wearing a trailing question
// mark is an answer, not a question), or the platform honest reply.
// The exchange also logs one structured line per chat (counts and
// reason codes only — never message or section content) so the
// next leak is diagnosable from the server log alone.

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

export type RefineDropReason =
  | "not_an_object"
  | "unknown_section"
  | "empty_body"
  | "unknown_action"
  | "missing_subsection_title"
  | "subsection_limit"
  | "unknown_subsection"
  | "over_limit";

// The detailed pass also reports WHY each raw proposal was dropped
// (counts by reason code — the diagnosability the exchange log
// below emits; the codes name shapes, never content). The validated
// set is identical to validateRefineProposals: same checks, same
// order, first failed check names the reason.
export function validateRefineProposalsDetailed(
  rawProposals: unknown[],
  sections: AiSection[],
): { proposals: RefineProposal[]; dropped: Partial<Record<RefineDropReason, number>> } {
  const proposals: RefineProposal[] = [];
  const dropped: Partial<Record<RefineDropReason, number>> = {};
  const drop = (reason: RefineDropReason) => {
    dropped[reason] = (dropped[reason] ?? 0) + 1;
  };
  rawProposals.forEach((raw, idx) => {
    if (idx >= 5) return drop("over_limit");
    if (!raw || typeof raw !== "object") return drop("not_an_object");
    const p = raw as Record<string, unknown>;
    const action = p.action;
    const sectionTitle = typeof p.section === "string" ? p.section : "";
    const section = sections.find((s) => s.title.toLowerCase() === sectionTitle.toLowerCase());
    if (!section) return drop("unknown_section");
    const propBody = typeof p.body === "string" ? p.body.trim().slice(0, 5000) : "";
    if (!propBody) return drop("empty_body");
    if (action === "replace_section") {
      proposals.push({ id: `prop-${proposals.length}-${Date.now()}`, action, sectionId: section.id, sectionTitle: section.title, body: propBody });
    } else if (action === "add_subsection") {
      const title = typeof p.title === "string" ? p.title.trim().slice(0, 100) : "";
      if (!title) return drop("missing_subsection_title");
      if ((section.subsections?.length ?? 0) >= 10) return drop("subsection_limit");
      proposals.push({ id: `prop-${proposals.length}-${Date.now()}`, action, sectionId: section.id, sectionTitle: section.title, title, body: propBody });
    } else if (action === "replace_subsection") {
      const subTitle = typeof p.subsection === "string" ? p.subsection : "";
      const sub = (section.subsections ?? []).find((x) => x.title.toLowerCase() === subTitle.toLowerCase());
      if (!sub) return drop("unknown_subsection");
      proposals.push({ id: `prop-${proposals.length}-${Date.now()}`, action, sectionId: section.id, sectionTitle: section.title, subsectionId: sub.id, subsectionTitle: sub.title, body: propBody });
    } else {
      return drop("unknown_action");
    }
  });
  return { proposals, dropped };
}

export function validateRefineProposals(rawProposals: unknown[], sections: AiSection[]): RefineProposal[] {
  return validateRefineProposalsDetailed(rawProposals, sections).proposals;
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

// isClarifyingQuestion — the structural shape of a reply that asks
// instead of answering: EVERY sentence in it is a question. This is
// the only reply-only shape the guard accepts for an edit-shaped
// instruction. A draft or statement followed by "shall I apply
// it?" (the rev 00023 leak) contains declarative sentences, so it
// is an answer wearing a question mark — not a clarifying question
// — and never reaches the user. The test is the reply's shape, not
// its wording: no phrase list to fall behind the model's phrasing.
// Implementation: scan the sentence terminators — a [.!?] with any
// closing quotes/brackets before the following whitespace or the
// end of the text — and require every one of them to be a "?".
// (Splitting naively on ". " misses the split when a quoted draft
// ends `…serves." Would you…`, which is exactly the leak's shape.)
export function isClarifyingQuestion(reply: string): boolean {
  const t = (reply ?? "").trim();
  if (!t || !t.endsWith("?")) return false;
  const terminators = t.match(/[.!?](?=["'”’)\]]*(?:\s|$))/g);
  return !!terminators && terminators.every((c) => c === "?");
}

// The platform-written honest answer used when an edit was asked for
// but no concrete proposal could be produced: it says plainly that
// nothing was changed — the opposite of the live defect's claim.
export const REFINE_NO_EDIT_REPLY =
  "I couldn't turn that into a concrete edit this time — nothing was changed. Try rephrasing what you'd like changed, and I'll draft it here for your review.";

// ---------------------------------------------------------------------------
// Exchange diagnosability (round 2): the rev 00021/00023 leaks could
// not be attributed because the model's raw output is never logged.
// Every exchange now emits ONE server-side line — counts and reason
// codes only: whether the instruction was edit-shaped, how many
// generate calls ran, how many proposals were received / validated /
// dropped (by RefineDropReason), the furthest guard stage reached,
// whether the honest reply was substituted, and the outcome class.
// No message text, no section titles or bodies, no user data — the
// line is safe to keep in production logs.
//   [refine] exchange {"edit":true,"calls":2,"received":1,"validated":0,"dropped":{"unknown_action":1},"stage":"guard_corrective","honest":true,"outcome":"honest_no_edit"}
// ---------------------------------------------------------------------------

export type RefineGuardStage = "initial" | "strict_retry" | "guard_corrective";
export type RefineOutcome = "proposals" | "reply" | "clarifying" | "honest_no_edit" | "error_generate" | "error_unparseable";

export interface RefineExchangeLog {
  edit: boolean;
  calls: number;
  received: number;
  validated: number;
  dropped: Partial<Record<RefineDropReason, number>>;
  stage: RefineGuardStage;
  honest: boolean;
  outcome: RefineOutcome;
}

export function logRefineExchange(log: RefineExchangeLog): void {
  console.info(`[refine] exchange ${JSON.stringify(log)}`);
}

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
  const editShaped = isEditInstruction(latestUserText);

  // Per-exchange counters for the diagnosability line (counts only).
  let calls = 0;
  let received = 0;
  let validated = 0;
  const dropped: Partial<Record<RefineDropReason, number>> = {};
  let stage: RefineGuardStage = "initial";
  const gen = async (u: string, temperature: number): Promise<RefineGenerateOutcome> => {
    calls += 1;
    return generate(u, temperature);
  };
  const validateCounted = (raw: unknown[]): RefineProposal[] => {
    received += raw.length;
    const detail = validateRefineProposalsDetailed(raw, sections);
    validated += detail.proposals.length;
    for (const [reason, n] of Object.entries(detail.dropped)) {
      const key = reason as RefineDropReason;
      dropped[key] = (dropped[key] ?? 0) + (n ?? 0);
    }
    return detail.proposals;
  };
  const finish = (result: RefineChatResult, outcome: RefineOutcome, honest: boolean): RefineChatResult => {
    logRefineExchange({ edit: editShaped, calls, received, validated, dropped, stage, honest, outcome });
    return result;
  };

  const out = await gen(user, 0.4);
  if (out.kind !== "hit") return finish({ kind: "error", stage: "generate" }, "error_generate", false);

  let parsed = parseRefineModelOutput(out.text);
  if (!parsed) {
    stage = "strict_retry";
    const retry = await gen(
      `${user}\n\nIMPORTANT: your previous reply could not be read. Reply with ONLY the JSON object in the exact shape described — no prose before or after it, no markdown fences.`,
      0.2,
    );
    if (retry.kind === "hit") parsed = parseRefineModelOutput(retry.text);
    if (!parsed) return finish({ kind: "error", stage: "unparseable" }, "error_unparseable", false);
  }

  let proposals = validateCounted(parsed.proposals);
  let reply = parsed.reply;
  let outcome: RefineOutcome = proposals.length > 0 ? "proposals" : "reply";
  let honest = false;

  // False-success guard: the user asked for an edit, or the reply
  // claims one was made, and the validated proposal count is zero.
  // Either hole (reply-only JSON, or every proposal dropped in
  // validation) lands here — the claim must not reach the user.
  if (proposals.length === 0 && (editShaped || claimsCompletedEdit(reply))) {
    stage = "guard_corrective";
    const sectionList = sections.map((s) => `"${s.title}"`).join(", ");
    const corrective = await gen(
      `${user}\n\nIMPORTANT: your previous answer proposed no usable edit, but the user asked for a change — and nothing in this chat is ever applied without a proposal the user reviews first. The hub sections are exactly: ${sectionList}. Answer again in the JSON shape: include at least one concrete proposal (the action, the exact section title from that list, and the full proposed body) that carries out the user's instruction. The edited text belongs INSIDE the proposal's "body" field for that section — never write the edited text, or a draft of it, into the "reply"; the reply is only a short note that the draft is ready for review below. If you truly cannot make that edit, say so plainly in the reply — state that you could not make the edit and that nothing was changed — with an empty proposals array. Never claim in the reply that an edit has been made.`,
      0.2,
    );
    let settled = false;
    if (corrective.kind === "hit") {
      const reparsed = parseRefineModelOutput(corrective.text);
      if (reparsed) {
        const retryProposals = validateCounted(reparsed.proposals);
        if (retryProposals.length > 0) {
          proposals = retryProposals;
          reply = reparsed.reply;
          outcome = "proposals";
          settled = true;
        } else if (!claimsCompletedEdit(reparsed.reply) && isClarifyingQuestion(reparsed.reply)) {
          // A genuine clarifying question — purely interrogative,
          // no draft or statement riding along — is a legitimate
          // answer to an edit instruction: it claims nothing,
          // presents no edit as done or drafted, and applies
          // nothing. Any other reply-only shape (a draft presented
          // in the reply, with or without a trailing question) is
          // NOT accepted for an edit-shaped instruction: it falls
          // through to the honest reply below.
          reply = reparsed.reply;
          outcome = "clarifying";
          settled = true;
        }
      }
    }
    if (!settled) {
      reply = REFINE_NO_EDIT_REPLY;
      outcome = "honest_no_edit";
      honest = true;
    }
  }

  if (!reply) {
    reply = proposals.length > 0
      ? "Here are the edits I drafted — review them below before applying anything."
      : REFINE_NO_EDIT_REPLY;
    if (proposals.length === 0) {
      outcome = "honest_no_edit";
      honest = true;
    }
  }
  return finish({ kind: "ok", reply, proposals }, outcome, honest);
}
