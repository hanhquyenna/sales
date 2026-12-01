// NOTE (land-20261201-b): TWO Vertex adapters exist by design.
// lib/ai-vertex.ts serves the Knowledge Hub (generic text + PDF
// extraction); this file serves ai_write only (see the note there).
// AUD-271 — the AI writing leg, behind one adapter boundary.
//
// Amendment 2 (owner, 1 Dec 2026): generation runs PLATFORM-SIDE.
// The platform runs on Cloud Run in the owner's GCP project, so the
// real adapter authenticates as the runtime's own identity
// (Application Default Credentials / the metadata server) — there is
// NO key file, NO service-account JSON and nothing on Mac 2.
//
// Config is env-only:
//   VERTEX_PROJECT_ID  — required for the real leg; unset = the real
//                        leg is unavailable and runs honestly report
//                        that the column cannot run yet (charge 0).
//   VERTEX_LOCATION    — default "global" (the eu multi-region
//                        endpoint 403s on this project's free-trial
//                        billing account — see lib/vertex-endpoint.ts).
//   VERTEX_MODEL       — default "gemini-3.8-flash" (Flash-class).
//                        (gemini-2.5-flash was retired on Vertex on
//                        20 Oct 2026 and 404s — see
//                        lib/vertex-endpoint.ts, which owns the URL
//                        construction + defaults for both adapters.)
//
// The test double (ROUTER_AI_DOUBLE=1, never set in production config)
// sits at the same boundary so verification walks can SEE that the
// brief, the Knowledge Hub context and the row's fields really flow
// into the text: its output deterministically weaves the row's actual
// fields and a phrase from the brief. Public copy never names the
// provider; results carry supplier "AI writing".

import { createSign } from "node:crypto";
import { readFile } from "node:fs/promises";
import { buildVertexUrl, fetchVertexWithBillingRetry, logVertexHttpError, resolveVertexConfig } from "../vertex-endpoint";
import type { AdapterErrorKind } from "./types";
import type { AiWriteMode } from "../ai-write";

export interface AiWriteRequest {
  brief: string;
  mode: AiWriteMode;
  contextText: string; // assembled Knowledge Hub context (may be "")
  lead: Record<string, string>;
  // Amendment 3: website facts fetched by OUR fetcher from the row's
  // company homepage (never model-side browsing), and the user's
  // example email (structure/tone only — never its facts).
  websiteFacts?: string;
  exampleEmail?: string;
  // Amendment 3: set on the single regeneration after the mechanical
  // anti-fabrication check failed — a stricter reminder is added.
  strictMode?: boolean;
  // Truncation regen: set when the previous generation came back cut
  // off (finishReason other than STOP). The adapter answers with a
  // much larger output budget. A cut-off text is never a result.
  boostBudget?: boolean;
  // Sign-off regen: set when the previous full-email generation came
  // back complete but with no sign-off line (live rev 00021 defect).
  // A reminder is added demanding the sign-off structure; a full
  // email without one is not a finished email (runner's gate).
  signoffReminder?: boolean;
  // Amendment 3: brief-only generic version (the fallback after a
  // second fabrication-check failure): no lead data is passed at all.
  genericOnly?: boolean;
}

export type AiWriteOutcome =
  // finishReason is the model's own stop reason ("STOP" = complete).
  // Anything else (MAX_TOKENS above all) means the text is a cut-off
  // fragment: the runner must never store, cache or charge for it.
  | { kind: "hit"; text: string; demo?: boolean; finishReason?: string }
  | { kind: "error"; errorKind: AdapterErrorKind; message: string };

export interface AiWriteAdapter {
  // Display name used in the routing log and as the result supplier.
  name: string;
  available(): boolean;
  generate(req: AiWriteRequest): Promise<AiWriteOutcome>;
}

export const AI_WRITE_VENDOR = "AI writing";

// Prompt architecture (amendment 3): facts are FED, never researched
// by the model. The fact block contains only the row's own fields,
// the website facts our fetcher pulled from the company's homepage,
// the workspace Knowledge Hub context (per the column's toggles) and
// the brief. The model is instructed to use ONLY those facts; a
// mechanical platform-side check (lib/ai-write.ts) verifies the
// output afterwards. No grounding, no model-side browsing.
function buildPrompt(req: AiWriteRequest): { system: string; user: string } {
  if (req.genericOnly) {
    return {
      system: [
        "You write outreach messages for a B2B sales team.",
        "Write a GENERIC version of the message from the brief alone. Address no specific person or company, and make no specific claims — no numbers, no customer names, no results, no dates.",
        req.mode === "email"
          ? "Output one full email: a subject line, then a body of at most 120 words. End it with a sign-off line — \"Best regards,\" — with nothing after it. Plain human tone, no hype words, one clear call to action."
          : "Output 1–3 sentences only. Plain human tone, no hype words, one clear call to action.",
        "Output only the message text — no commentary, no explanations, no chain-of-thought.",
      ].join("\n"),
      user: `Brief: ${req.brief}`,
    };
  }
  const system = [
    "You write outreach messages for a B2B sales team, in the voice of the sender described in the context below.",
    req.contextText ? `\nAbout the sender (from their Knowledge Hub):\n${req.contextText}` : "",
    "\nRules — these are absolute:",
    "- Use ONLY facts present in the fact block below. Never invent numbers, customers, results, dates, funding, or claims about the prospect or their company.",
    "- If the personalisation material is thin, write a strong brief-based message WITHOUT specific claims instead of inventing them.",
    req.mode === "email"
      ? "- Output one full email with this exact structure: a subject line, a greeting, a body of at most 120 words, and a sign-off. The sign-off is the last two lines: \"Best regards,\" then the sender's company name exactly as named in the sender context above it; if the context names no sender company, the sign-off is \"Best regards,\" alone. Never sign with a person's name — no sender's name is given — and never use a bracketed placeholder. Plain human tone, no hype words, one clear call to action."
      : "- Output 1–3 sentences only — a snippet that can be dropped into an email. Plain human tone, no hype words, one clear call to action.",
    "- Output only the message text — no commentary, no explanations, no chain-of-thought, no placeholders in [brackets].",
  ].join("\n");
  const leadLines = Object.entries(req.lead)
    .filter(([, v]) => v && String(v).trim())
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
  const user = [
    `FACT BLOCK — the only facts you may use:\n${leadLines}`,
    req.websiteFacts ? `Website facts (from the company's own homepage, in its own words):\n${req.websiteFacts}` : "",
    `Brief: ${req.brief}`,
    req.exampleEmail
      ? `Example email — write like this: mirror its structure and tone, never copy its facts:\n${req.exampleEmail}`
      : "",
    req.strictMode
      ? "IMPORTANT: your previous draft contained facts that are not in the fact block. Rewrite it using ONLY the facts above — remove every number, name or claim that does not appear in the fact block or the brief."
      : "",
    req.signoffReminder
      ? "IMPORTANT: your previous draft was a full email that ended without a sign-off. End this one with the sign-off: \"Best regards,\" followed by the sender's company name from the context above, or \"Best regards,\" alone if the context names none. No person's name, no placeholder."
      : "",
  ].filter(Boolean).join("\n\n");
  return { system, user };
}

// ---------------------------------------------------------------------------
// Real leg: Vertex AI (Gemini) with Application Default Credentials.
// ---------------------------------------------------------------------------

interface CachedToken { token: string; expiresAt: number }

function base64url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

class VertexAiAdapter implements AiWriteAdapter {
  name = AI_WRITE_VENDOR;
  private vertexCfg = resolveVertexConfig();
  private project = this.vertexCfg.project;
  private tokenCache: CachedToken | null = null;

  available(): boolean {
    return !!this.project;
  }

  // ADC, in the standard order that matters here: the Cloud Run
  // metadata server first, then a GOOGLE_APPLICATION_CREDENTIALS
  // service-account file (local dev only) via the SA JWT exchange
  // implemented directly — no new dependency.
  private async accessToken(): Promise<string> {
    if (this.tokenCache && this.tokenCache.expiresAt > Date.now() + 30_000) {
      return this.tokenCache.token;
    }
    // 1) Metadata server (Cloud Run / GCE runtime identity).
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
        this.tokenCache = { token: j.access_token, expiresAt: Date.now() + (j.expires_in ?? 3600) * 1000 };
        return j.access_token;
      }
    } catch { /* not on GCP: fall through to the credentials file */ }

    // 2) Service-account JSON pointed to by GOOGLE_APPLICATION_CREDENTIALS.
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
      this.tokenCache = { token: j.access_token, expiresAt: Date.now() + (j.expires_in ?? 3600) * 1000 };
      return j.access_token;
    }
    throw new Error("adc_unavailable");
  }

  async generate(req: AiWriteRequest): Promise<AiWriteOutcome> {
    if (!this.available()) {
      return { kind: "error", errorKind: "unsupported", message: "ai_not_configured" };
    }
    let token: string;
    try {
      token = await this.accessToken();
    } catch {
      return { kind: "error", errorKind: "key_invalid", message: "ai_auth_failed" };
    }
    const { system, user } = buildPrompt(req);
    const url = buildVertexUrl(this.vertexCfg);
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 45_000);
    // Output budgets. The old snippet budget (220) was the live bug:
    // on the Gemini 3 Flash models the thinking tokens are drawn from
    // the same maxOutputTokens budget, so a 220 cap left only a few
    // words of visible text before the model stopped at MAX_TOKENS —
    // and because finishReason was never read, those fragments were
    // stored as finished writes. The budgets below leave real room
    // for a complete snippet (1–3 sentences) or email (subject +
    // ≤120 words); the boosted regen triples them.
    const maxOutputTokens = req.boostBudget
      ? req.mode === "email" ? 3072 : 1536
      : req.mode === "email" ? 1024 : 512;
    const requestBody = JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: { temperature: 0.6, maxOutputTokens },
    });
    try {
      // The shared wrapper retries ONLY the intermittent billing-403
      // signature (the global endpoint refusing some requests on the
      // trial billing account — see lib/vertex-endpoint.ts). Every
      // other outcome — success, other statuses, a thrown fetch —
      // behaves exactly as the single call did before.
      const { res, errorBodyText } = await fetchVertexWithBillingRetry("ai_write", () =>
        fetch(url, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          signal: ctl.signal,
          body: requestBody,
        }),
      );
      if (!res.ok) {
        // Log Google's own error text server-side before mapping to
        // the short code — the discarded body is what hid the live
        // 403's cause for three gates (see lib/vertex-endpoint.ts).
        logVertexHttpError("ai_write", res.status, errorBodyText ?? "");
        const errorKind: AdapterErrorKind =
          res.status === 401 || res.status === 403 ? "key_invalid"
          : res.status === 429 ? "rate_limited"
          : "error";
        return { kind: "error", errorKind, message: `vertex_http_${res.status}` };
      }
      const j = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> }; finishReason?: string }>;
      };
      const text = (j.candidates?.[0]?.content?.parts ?? [])
        .map((p) => p.text ?? "")
        .join("")
        .trim();
      if (!text) return { kind: "error", errorKind: "error", message: "vertex_empty_response" };
      // The finish reason travels with the hit: STOP is the only
      // complete ending. The runner gates storage/cache on it.
      return { kind: "hit", text, finishReason: j.candidates?.[0]?.finishReason };
    } catch (e: any) {
      return { kind: "error", errorKind: e?.name === "AbortError" ? "timeout" : "error", message: "vertex_request_failed" };
    } finally {
      clearTimeout(t);
    }
  }
}

// ---------------------------------------------------------------------------
// Test double — deterministic, env-gated, never in production config.
// Output visibly weaves the row's own fields and a phrase from the
// brief so a verification walk can prove the data really flows.
// A lead or brief containing "aifail" deterministically errors.
// ---------------------------------------------------------------------------

class DoubleAiWriteAdapter implements AiWriteAdapter {
  name = AI_WRITE_VENDOR;

  available(): boolean {
    return true;
  }

  async generate(req: AiWriteRequest): Promise<AiWriteOutcome> {
    const haystack = `${req.brief} ${JSON.stringify(req.lead)}`.toLowerCase();
    if (haystack.includes("aifail")) {
      return { kind: "error", errorKind: "error", message: "double_failure" };
    }
    // Truncation triggers (harness/walk-only): reproduce the live rev
    // 00017 defect — a MAX_TOKENS fragment ("Hi George, I'm reaching")
    // that the old code stored as a finished write. "aitrunc" cuts
    // off until the runner regens with a boosted budget;
    // "aitruncalways" never completes, so only the honest failed /
    // fallback end is reachable.
    const lead0 = req.lead;
    const fragName = lead0.firstName || lead0.fullName || "there";
    if (haystack.includes("aitruncalways") || (haystack.includes("aitrunc") && !req.boostBudget)) {
      return { kind: "hit", text: `Hi ${fragName}, I'm reaching`, demo: true, finishReason: "MAX_TOKENS" };
    }
    const briefSentence = (req.brief.split(/(?<=[.!?])\s/)[0] || req.brief).trim().slice(0, 160);
    // Sign-off triggers (harness/walk-only): reproduce the live rev
    // 00021 defect — a complete full email that simply stops after
    // the body, no sign-off line. "ainosign" drops it until the
    // runner regens with the sign-off reminder; "ainosignalways"
    // never writes one, so only the honest fallback / failed end is
    // reachable.
    const dropSignoff = req.mode === "email" && (haystack.includes("ainosignalways") || (haystack.includes("ainosign") && !req.signoffReminder));
    if (req.genericOnly) {
      const text = req.mode === "snippet"
        ? `${briefSentence} Worth a quick chat this week?`
        : [`Subject: A quick idea`, "", "Hi there,", "", briefSentence, "", "Open to a short call this week to see if it fits?", ...(dropSignoff ? [] : ["", "Best regards"])].join("\n");
      return { kind: "hit", text, demo: true, finishReason: "STOP" };
    }
    // Fabrication-check triggers (deterministic, harness-only):
    // "aibadnum" invents a number on a normal call but writes clean
    // under the strict reminder; "aialwaysbad" invents it even then,
    // so only the generic fallback can save the row.
    const inventsNumber = haystack.includes("aialwaysbad") || (haystack.includes("aibadnum") && !req.strictMode);
    const lead = req.lead;
    const firstName = lead.firstName || lead.fullName || "there";
    const company = lead.company || "your company";
    if (req.mode === "snippet") {
      const text =
        `Hi ${firstName} — ${briefSentence} ${company} caught my eye` +
        `${lead.title ? `, especially your work as ${lead.title}` : ""}. Worth a quick chat?` +
        (inventsNumber ? " We helped 47 similar companies last year." : "");
      return { kind: "hit", text, demo: true, finishReason: "STOP" };
    }
    const lines = [
      `Subject: A quick idea for ${company}`,
      "",
      `Hi ${firstName},`,
      "",
      briefSentence,
      "",
      `I was looking at ${company}${lead.domain ? ` (${lead.domain})` : ""}` +
        `${lead.industry ? ` in the ${lead.industry} space` : ""} and thought this would be relevant to you` +
        `${lead.title ? ` as ${lead.title}` : ""}.`,
      ...(req.websiteFacts ? ["", `From your website: ${req.websiteFacts.slice(0, 120)}`] : []),
      ...(inventsNumber ? ["", "We helped 47 similar companies last year."] : []),
      "",
      "Open to a short call this week to see if it fits?",
      ...(dropSignoff ? [] : ["", "Best regards"]),
    ];
    return { kind: "hit", text: lines.join("\n"), demo: true, finishReason: "STOP" };
  }
}

// Honest dead end: no double, no Vertex project configured. The
// runner checks available() before generating and reports the column
// cannot run yet; nothing is ever faked.
class UnavailableAiWriteAdapter implements AiWriteAdapter {
  name = AI_WRITE_VENDOR;
  available(): boolean {
    return false;
  }
  async generate(): Promise<AiWriteOutcome> {
    return { kind: "error", errorKind: "unsupported", message: "ai_not_configured" };
  }
}

export function buildAiWriteAdapter(): AiWriteAdapter {
  if (process.env.ROUTER_AI_DOUBLE === "1") return new DoubleAiWriteAdapter();
  if (process.env.VERTEX_PROJECT_ID) return new VertexAiAdapter();
  return new UnavailableAiWriteAdapter();
}
