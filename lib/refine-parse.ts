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
