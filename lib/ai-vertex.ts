// NOTE (land-20261201-b): TWO Vertex adapters exist by design.
// lib/router/ai-vertex.ts serves ai_write (prompt architecture,
// fabrication-relevant strict mode, lead-field test double); this file
// serves the Knowledge Hub (generic system/user text + PDF extraction
// via the model, SA-file token fallback). They share the ADC idea but
// differ in request shape, prompt and double — unifying them would mean
// refactoring two walked, green suites for no behaviour gain.
// AUD-277 — platform AI boundary for the Knowledge Hub (refine chat
// + PDF text extraction). The transport is lifted from AUD-271's
// Vertex adapter (lib/router/ai-vertex.ts on that branch): generation
// runs PLATFORM-SIDE on Cloud Run, authenticated as the runtime's own
// identity (Application Default Credentials) — no key file, no
// service-account JSON stored anywhere.
//
// Config is env-only:
//   VERTEX_PROJECT_ID  — required for the real leg; unset = the real
//                        leg is unavailable and callers must say so
//                        plainly (nothing faked, nothing charged).
//   VERTEX_LOCATION    — default "global" (the eu multi-region
//                        endpoint 403s on this project's free-trial
//                        billing account — see lib/vertex-endpoint.ts).
//   VERTEX_MODEL       — default "gemini-3.8-flash".
//                        (gemini-2.5-flash was retired on Vertex on
//                        20 Oct 2026 and 404s — see
//                        lib/vertex-endpoint.ts, which owns the URL
//                        construction + defaults for both adapters.)
//   ROUTER_AI_DOUBLE=1 — deterministic test double at the same
//                        boundary (verification walks only; never set
//                        in production config).

import { createSign } from "node:crypto";
import { readFile } from "node:fs/promises";
import { buildVertexUrl, fetchVertexWithBillingRetry, logVertexHttpError, resolveVertexConfig } from "./vertex-endpoint";

export interface AiTextRequest {
  system: string;
  user: string;
  maxOutputTokens?: number;
  temperature?: number;
}

export type AiTextOutcome =
  | { kind: "hit"; text: string; demo?: boolean }
  | { kind: "error"; message: string };

export interface PlatformAi {
  available(): boolean;
  generateText(req: AiTextRequest): Promise<AiTextOutcome>;
  extractPdfText(bytes: Buffer): Promise<AiTextOutcome>;
  // Conversations: audio in, JSON transcript out (see lib/conversations.ts).
  transcribeAudio(bytes: Buffer, mimeType: string, prompt: string): Promise<AiTextOutcome>;
}

// ---------------------------------------------------------------------------
// ADC access token: Cloud Run metadata server first, then a
// GOOGLE_APPLICATION_CREDENTIALS service-account file via the SA JWT
// exchange implemented directly — no new dependency.
// ---------------------------------------------------------------------------

interface CachedToken { token: string; expiresAt: number }

function base64url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

let tokenCache: CachedToken | null = null;

async function accessToken(): Promise<string> {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 30_000) return tokenCache.token;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 3000);
    const res = await fetch(
      "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token",
      { headers: { "Metadata-Flavor": "Google" }, signal: ctl.signal },
    );
    clearTimeout(t);
    if (res.ok) {
      const j = (await res.json()) as { access_token: string; expires_in: number };
      tokenCache = { token: j.access_token, expiresAt: Date.now() + (j.expires_in ?? 3600) * 1000 };
      return j.access_token;
    }
  } catch { /* not on GCP: fall through to the credentials file */ }

  const saPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (saPath) {
    const sa = JSON.parse(await readFile(saPath, "utf8")) as { client_email: string; private_key: string };
    const now = Math.floor(Date.now() / 1000);
    const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
    const claims = base64url(JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/cloud-platform",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }));
    const signer = createSign("RSA-SHA256");
    signer.update(`${header}.${claims}`);
    const signature = signer.sign(sa.private_key, "base64url");
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: `${header}.${claims}.${signature}`,
      }),
    });
    if (!res.ok) throw new Error(`adc_token_exchange_failed: ${res.status}`);
    const j = (await res.json()) as { access_token: string; expires_in: number };
    tokenCache = { token: j.access_token, expiresAt: Date.now() + (j.expires_in ?? 3600) * 1000 };
    return j.access_token;
  }
  throw new Error("adc_unavailable");
}

// ---------------------------------------------------------------------------
// Real leg: Vertex AI (Gemini).
// ---------------------------------------------------------------------------

class VertexPlatformAi implements PlatformAi {
  private vertexCfg = resolveVertexConfig();
  private project = this.vertexCfg.project;

  available(): boolean {
    return !!this.project;
  }

  // LAND-31: the abort budget is PER ATTEMPT (90s), created inside
  // the retry closure below. The previous shape created ONE
  // AbortController before the billing-retry wrapper, so the
  // wrapper's attempts (plus its 1s+3s+8s backoff) shared a single
  // 60s budget: on the live eu endpoint, where a platform generation
  // takes tens of seconds, any refused or slow early attempt left
  // the real generation no room and the whole call died as
  // vertex_timeout at ~60s (gate leg LB failing all morning 2 Dec,
  // probe POSTs landing at 60.5s). ai_write's shorter generations
  // fit inside the same flawed shape, which is why only this leg
  // failed. Attempts run sequentially, so one slot always names the
  // in-flight attempt's timer; it is cleared when that attempt is
  // superseded or when the call settles.
  private async call(parts: unknown[], system: string, maxOutputTokens: number, temperature: number): Promise<{ outcome: AiTextOutcome; finishReason?: string }> {
    if (!this.available()) return { outcome: { kind: "error", message: "ai_not_configured" } };
    let token: string;
    try {
      token = await accessToken();
    } catch {
      return { outcome: { kind: "error", message: "ai_auth_failed" } };
    }
    const url = buildVertexUrl(this.vertexCfg);
    const requestBody = JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts }],
      generationConfig: { temperature, maxOutputTokens },
    });
    let clearAttemptTimer = () => {};
    try {
      // The shared wrapper retries ONLY the intermittent billing-403
      // signature (the global endpoint refusing some requests on the
      // trial billing account — see lib/vertex-endpoint.ts). Every
      // other outcome — success, other statuses, a thrown fetch —
      // behaves exactly as the single call did before.
      const { res, errorBodyText } = await fetchVertexWithBillingRetry("platform_ai", () => {
        clearAttemptTimer();
        const ctl = new AbortController();
        const t = setTimeout(() => ctl.abort(), 90_000);
        clearAttemptTimer = () => clearTimeout(t);
        return fetch(url, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          signal: ctl.signal,
          body: requestBody,
        });
      });
      if (!res.ok) {
        clearAttemptTimer();
        // Log Google's own error text server-side before mapping to
        // the short code — the discarded body is what hid the live
        // 403's cause for three gates (see lib/vertex-endpoint.ts).
        logVertexHttpError("platform_ai", res.status, errorBodyText ?? "");
        return { outcome: { kind: "error", message: `vertex_http_${res.status}` } };
      }
      const j = (await res.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> }; finishReason?: string }> };
      clearAttemptTimer();
      const text = (j.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
      if (!text) return { outcome: { kind: "error", message: "vertex_empty_response" } };
      // The finish reason travels with the hit (STOP = complete;
      // MAX_TOKENS = cut off) so generateText can gate on it the
      // way the ai_write runner does.
      return { outcome: { kind: "hit", text }, finishReason: j.candidates?.[0]?.finishReason };
    } catch (e: any) {
      clearAttemptTimer();
      return { outcome: { kind: "error", message: e?.name === "AbortError" ? "vertex_timeout" : "vertex_request_failed" } };
    }
  }

  async generateText(req: AiTextRequest): Promise<AiTextOutcome> {
    const budget = req.maxOutputTokens ?? 1500;
    const temperature = req.temperature ?? 0.4;
    const first = await this.call([{ text: req.user }], req.system, budget, temperature);
    // LAND-31: truncation gate, mirroring ai_write's proven cure.
    // On the Gemini 3 Flash models the thinking tokens are drawn
    // from the same maxOutputTokens budget; a thinking-heavy refine
    // answer can spend the whole budget and come back cut off
    // mid-JSON (finishReason MAX_TOKENS). This adapter used to
    // return that fragment as a clean hit, so the chat route's
    // strict JSON parse failed on it twice and the user got the
    // "couldn't be shaped into edits" error (live probe, 2 Dec:
    // 502 after 93s). Regenerate ONCE with a doubled budget; if the
    // regen errors, fall back to the first hit — the parser
    // extracts the outermost JSON object, so a fragment whose JSON
    // completed before the cap still parses.
    if (first.outcome.kind === "hit" && first.finishReason === "MAX_TOKENS") {
      const boosted = Math.min(budget * 2, 8192);
      console.info(`[vertex] platform_ai truncated at ${budget} tokens (finishReason MAX_TOKENS); regenerating with ${boosted}`);
      const second = await this.call([{ text: req.user }], req.system, boosted, temperature);
      if (second.outcome.kind === "hit") return second.outcome;
      return first.outcome;
    }
    return first.outcome;
  }

  // Gemini hears audio natively: the recording goes inline (Vertex
  // takes inline data up to ~20 MB) and the model writes the
  // transcript as JSON in the shape the prompt asks for.
  async transcribeAudio(bytes: Buffer, mimeType: string, prompt: string): Promise<AiTextOutcome> {
    const { outcome } = await this.call(
      [{ inlineData: { mimeType, data: bytes.toString("base64") } }, { text: prompt }],
      "You are a careful transcriber of sales calls and meetings. You write exactly what was said, in order, and label who said it.",
      8192,
      0,
    );
    return outcome;
  }

  // Gemini reads PDFs natively: the document goes inline and the
  // model returns its text in reading order.
  async extractPdfText(bytes: Buffer): Promise<AiTextOutcome> {
    const { outcome } = await this.call(
      [
        { inlineData: { mimeType: "application/pdf", data: bytes.toString("base64") } },
        { text: "Extract ALL of the text in this PDF document, in reading order. Output only the extracted text — no commentary, no summary, no markdown." },
      ],
      "You are a precise document text extractor.",
      8192,
      0,
    );
    return outcome;
  }
}

// ---------------------------------------------------------------------------
// Test double — deterministic, env-gated. It proves the plumbing the
// same way AUD-271's did: the chat prompt's own blocks (sections,
// attachment text, latest user message) visibly drive its answer, and
// its PDF "extraction" reads real text-showing operators out of
// uncompressed PDF content streams (what a hand-built fixture PDF
// contains). Compressed production PDFs are the real model's job.
// ---------------------------------------------------------------------------

function unescapePdfString(s: string): string {
  return s
    .replace(/\\([0-7]{1,3})/g, (_, oct: string) => String.fromCharCode(parseInt(oct, 8)))
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "")
    .replace(/\\t/g, "\t")
    .replace(/\\(.)/g, "$1");
}

function naivePdfText(bytes: Buffer): string {
  const raw = bytes.toString("latin1");
  const lines: string[] = [];
  const tjRe = /\((?:\\.|[^\\()])*\)\s*Tj/g;
  let m: RegExpExecArray | null;
  while ((m = tjRe.exec(raw)) !== null) {
    const str = m[0].match(/\((?:\\.|[^\\()])*\)/)?.[0] ?? "";
    lines.push(unescapePdfString(str.slice(1, -1)));
  }
  const tjArrRe = /\[((?:\((?:\\.|[^\\()])*\)|[^\]])*)\]\s*TJ/g;
  while ((m = tjArrRe.exec(raw)) !== null) {
    const frags = [...m[1].matchAll(/\((?:\\.|[^\\()])*\)/g)].map((f) => unescapePdfString(f[0].slice(1, -1)));
    if (frags.length) lines.push(frags.join(""));
  }
  return lines.join("\n").trim();
}

const SECTION_SYNONYMS: Record<string, string> = {
  icp: "Ideal Customer Profile",
  "ideal customer": "Ideal Customer Profile",
  persona: "Buyer Personas",
  description: "Company Description",
  company: "Company Description",
  signal: "Interest Signals",
  market: "End Market",
};

class DoublePlatformAi implements PlatformAi {
  available(): boolean {
    return true;
  }

  async extractPdfText(bytes: Buffer): Promise<AiTextOutcome> {
    const text = naivePdfText(bytes);
    if (!text) return { kind: "error", message: "double_pdf_unreadable" };
    return { kind: "hit", text, demo: true };
  }

  // Deterministic stand-in transcript so the whole pipeline can be
  // walked locally without Vertex.
  async transcribeAudio(bytes: Buffer): Promise<AiTextOutcome> {
    if (!bytes.length) return { kind: "error", message: "double_audio_empty" };
    const lines = [
      { t: 2, speaker: "Speaker 1", text: "Hi Owen, it's Sam from BeeBlast. Um, you're opening the Leeds depot in Q1, right?" },
      { t: 8, speaker: "Speaker 2", text: "That's right, end of January if all goes well." },
      { t: 14, speaker: "Speaker 1", text: "How do you find subcontractors for a new site today?" },
      { t: 19, speaker: "Speaker 2", text: "We use two agencies, but they're, you know, slow to start and pricey." },
      { t: 31, speaker: "Speaker 1", text: "Who signs off a new supplier on your side?" },
      { t: 35, speaker: "Speaker 2", text: "Procurement does. I'd need them on the next call." },
      { t: 44, speaker: "Speaker 1", text: "Would Thursday at ten work with procurement?" },
      { t: 49, speaker: "Speaker 2", text: "Thursday at ten works." },
    ];
    return { kind: "hit", text: JSON.stringify({ durationSec: 55, lines }), demo: true };
  }

  async generateText(req: AiTextRequest): Promise<AiTextOutcome> {
    const prompt = req.user;
    const wantsJson = /json/i.test(req.system) || /json/i.test(prompt);
    // The latest user message sits in the CONVERSATION block.
    const convMatch = prompt.match(/CONVERSATION:\n([\s\S]*?)(?:\n\nRespond|\s*$)/);
    const conv = convMatch ? convMatch[1] : prompt;
    const userLines = conv.split("\n").filter((l) => l.startsWith("User: "));
    const latest = (userLines[userLines.length - 1] ?? "").replace(/^User: /, "").trim();

    // Fixture triggers (harness/walk-only): replay the EXACT model
    // answer seen live on rev 00017, which the old route rendered as
    // a raw JSON code block with no Apply/Discard controls. The route
    // must parse both the bare and the fenced variant into the
    // review list.
    const LIVE_REFINE_FIXTURE =
      `{"reply": "I've trimmed the company description down by one sentence.", "proposals": [{"action": "replace_section", "section": "Company Description", "body": "Add a short description of what Your Company sells and who it serves."}]}`;
    if (latest.includes("aifixrawjson")) {
      return { kind: "hit", text: LIVE_REFINE_FIXTURE, demo: true };
    }
    if (latest.includes("aifixfencedjson")) {
      return { kind: "hit", text: "```json\n" + LIVE_REFINE_FIXTURE + "\n```", demo: true };
    }

    const attachMatch = prompt.match(/ATTACHED DOCUMENT \(([^)]+)\):\n([\s\S]*?)(?:\n\nCONVERSATION:|\s*$)/);
    const attachName = attachMatch?.[1] ?? "";
    const attachText = (attachMatch?.[2] ?? "").trim();
    const attachSentence = attachText
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .find((s) => s.length >= 30) ?? "";

    const proposals: unknown[] = [];
    let reply = "Tell me what to change and I'll draft it here for your review — nothing is saved until you apply it.";

    const makeMatch = latest.match(/make the (.+?) about (.+?)\.?$/i);
    if (makeMatch) {
      const wanted = makeMatch[1].toLowerCase();
      const sectionTitle =
        Object.entries(SECTION_SYNONYMS).find(([k]) => wanted.includes(k))?.[1] ??
        (prompt.match(new RegExp(`^- (.+)$`, "m"))?.[1] ?? "Ideal Customer Profile");
      const topic = makeMatch[2].trim();
      let body = `Our ideal customers: ${topic}.`;
      if (attachSentence) body += `\n\nFrom ${attachName}: ${attachSentence}`;
      proposals.push({ action: "replace_section", section: sectionTitle, body });
      reply = `Here's a draft for ${sectionTitle} built from your instruction${attachSentence ? ` and ${attachName}` : ""}. Review it below — applying it is your call.`;
    } else if (attachSentence) {
      reply = `From ${attachName}: "${attachSentence}" — tell me which section should use this and I'll draft the change.`;
    }

    if (wantsJson) {
      return { kind: "hit", text: JSON.stringify({ reply, proposals }), demo: true };
    }
    return { kind: "hit", text: reply, demo: true };
  }
}

// Honest dead end: no double, no Vertex project configured. Callers
// check available() first and say plainly the feature isn't set up.
class UnavailablePlatformAi implements PlatformAi {
  available(): boolean {
    return false;
  }
  async generateText(): Promise<AiTextOutcome> {
    return { kind: "error", message: "ai_not_configured" };
  }
  async extractPdfText(): Promise<AiTextOutcome> {
    return { kind: "error", message: "ai_not_configured" };
  }
  async transcribeAudio(): Promise<AiTextOutcome> {
    return { kind: "error", message: "ai_not_configured" };
  }
}

export function buildPlatformAi(): PlatformAi {
  if (process.env.ROUTER_AI_DOUBLE === "1") return new DoublePlatformAi();
  if (process.env.VERTEX_PROJECT_ID) return new VertexPlatformAi();
  return new UnavailablePlatformAi();
}
