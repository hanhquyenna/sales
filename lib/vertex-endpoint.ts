// Shared Vertex AI endpoint construction for BOTH platform AI
// adapters — lib/router/ai-vertex.ts (AUD-271, Write with AI) and
// lib/ai-vertex.ts (AUD-277, Knowledge Hub). One builder and one set
// of defaults, so the URL and the model can never drift apart again.
//
// Why these defaults (checked against Google's docs on 1 Dec 2026):
//   - The old default model, gemini-2.5-flash, was RETIRED on
//     Vertex AI / Gemini Enterprise Agent Platform on 20 Oct 2026.
//     Google's "Model versions and lifecycle" doc states that API
//     requests referencing a retired model ID typically return a
//     404 error — exactly the vertex_http_404 seen live on rev
//     beeblast-00016-sml (both AI features down, charges correctly 0).
//   - Google's named replacement for gemini-2.5-flash is
//     gemini-3.8-flash (GA 2 Sep 2026; retirement 2 Sep 2027 or
//     later, per its model page).
//   - NO current Gemini Flash model is served from the
//     europe-west4 REGIONAL endpoint: each current model's "Model
//     availability" lists the global endpoint plus the us/eu
//     multi-regions (gemini-3.5-flash adds europe-west2/west3, not
//     west4). us-central1 and europe-west4 both 404 for
//     gemini-3.8-flash (reproduction matrix, 1 Dec 2026).
//   - The eu multi-region endpoint DOES serve the model, but it
//     REFUSES this project: the same reproduction matrix (Cloud
//     Shell, owner identity, project-37833edc-bc1d-4627-a2d) got
//     HTTP 403 with Google's verbatim message "Access requires an
//     eligible paid billing account in a supported region, subject
//     to our terms and policies." — the project sits on a free-trial
//     billing account, and the eu endpoint rejects trial accounts.
//     The global endpoint answered the identical request with
//     HTTP 200. The default location is therefore "global"; the eu
//     code path stays intact for if the billing account changes.
// Hosts ("Deployments and endpoints" doc):
//   global   -> aiplatform.googleapis.com
//   us / eu  -> aiplatform.<location>.rep.googleapis.com
//   <region> -> <location>-aiplatform.googleapis.com
// Path (same doc's REST example):
//   /v1/projects/<project>/locations/<location>/publishers/google/models/<model>:generateContent
//
// Env overrides keep working: VERTEX_PROJECT_ID, VERTEX_LOCATION,
// VERTEX_MODEL. NOTE for deploys: production sets VERTEX_LOCATION
// explicitly to "global"; the code default is also "global", so an
// unset env can no longer land on the trial-blocked eu endpoint.

export const DEFAULT_VERTEX_LOCATION = "global";
export const DEFAULT_VERTEX_MODEL = "gemini-3.8-flash";

export interface VertexConfig {
  project: string;
  location: string;
  model: string;
}

export function resolveVertexConfig(env: Record<string, string | undefined> = process.env): VertexConfig {
  return {
    project: env.VERTEX_PROJECT_ID ?? "",
    location: env.VERTEX_LOCATION || DEFAULT_VERTEX_LOCATION,
    model: env.VERTEX_MODEL || DEFAULT_VERTEX_MODEL,
  };
}

export function vertexHost(location: string): string {
  if (location === "global") return "aiplatform.googleapis.com";
  if (location === "us" || location === "eu") return `aiplatform.${location}.rep.googleapis.com`;
  return `${location}-aiplatform.googleapis.com`;
}

export function buildVertexUrl(cfg: VertexConfig): string {
  return `https://${vertexHost(cfg.location)}/v1/projects/${cfg.project}/locations/${cfg.location}/publishers/google/models/${cfg.model}:generateContent`;
}

// ---------------------------------------------------------------------------
// Error observability, shared by both adapters. The user-facing error
// stays the short mapped code (vertex_http_<status>) — Google's raw
// text must never reach the client — but until 1 Dec 2026 the adapters
// DISCARDED the response body on a non-200, so the live 403's actual
// cause ("Access requires an eligible paid billing account…") was
// invisible in the server log and took three deploy gates to find.
// Every non-200 now logs the status and Google's own error.message
// (single line, truncated) via console.error BEFORE the caller maps
// it to the short code.
// ---------------------------------------------------------------------------

export function parseVertexErrorMessage(bodyText: string): string | null {
  try {
    const j = JSON.parse(bodyText) as { error?: { message?: unknown } };
    const m = j?.error?.message;
    return typeof m === "string" && m.trim() ? m.trim() : null;
  } catch {
    return null;
  }
}

export function logVertexHttpError(source: string, status: number, bodyText: string): void {
  const message = parseVertexErrorMessage(bodyText);
  const detail = (message ?? bodyText).replace(/\s+/g, " ").trim().slice(0, message ? 500 : 200);
  console.error(`[vertex] ${source} HTTP ${status}${detail ? `: ${detail}` : ""}`);
}

// ---------------------------------------------------------------------------
// Bounded retry for ONE specific live signature (rev
// beeblast-00020-7rr, VERTEX_LOCATION=global): of 3 simultaneous
// ai_write calls, 2 succeeded and 1 came back HTTP 403 with the
// eligible-billing message; a platform_ai call 11 seconds later hit
// the identical 403. The global endpoint evidently refuses SOME
// requests on the free-trial billing account (per-request
// eligibility/routing) while identical requests succeed — so for
// this exact signature (status 403 AND Google's message naming the
// eligible billing account) both adapters retry the SAME request a
// bounded number of times. Every other failure keeps the previous
// behaviour exactly: log once, map to the short code, no retry.
// ---------------------------------------------------------------------------

export const VERTEX_BILLING_403_MARKER = "eligible paid billing account";

// Backoff between attempts: 1s, 3s, 8s → 4 attempts in total.
export const VERTEX_RETRY_DELAYS_MS: readonly number[] = [1000, 3000, 8000];

export function isVertexBilling403(status: number, bodyText: string): boolean {
  if (status !== 403) return false;
  const message = parseVertexErrorMessage(bodyText);
  return !!message && message.includes(VERTEX_BILLING_403_MARKER);
}

export function logVertexHttpRetry(source: string, status: number, bodyText: string, attempt: number, maxAttempts: number): void {
  const message = parseVertexErrorMessage(bodyText);
  const detail = (message ?? bodyText).replace(/\s+/g, " ").trim().slice(0, message ? 500 : 200);
  console.error(`[vertex] ${source} HTTP ${status} (attempt ${attempt}/${maxAttempts}, retrying)${detail ? `: ${detail}` : ""}`);
}

// Test seam: the harness zeroes the backoff via env so the suite does
// not sleep ~12s per adapter run. Production never sets this.
export function vertexRetryDelaysMs(env: Record<string, string | undefined> = process.env): number[] {
  const raw = env.VERTEX_RETRY_DELAYS_MS;
  if (raw !== undefined) {
    const parts = raw.split(",").map((s) => Number(s.trim()));
    if (parts.length > 0 && parts.every((n) => Number.isFinite(n) && n >= 0)) return parts;
  }
  return [...VERTEX_RETRY_DELAYS_MS];
}

const sleepMs = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export interface VertexFetchOutcome {
  res: Response;
  // Body text of the FINAL response when it is not ok — already read
  // for the retry decision, so the caller logs from this string and
  // never re-reads the body. null when res.ok: the body is untouched
  // and the caller parses res.json() exactly as before.
  errorBodyText: string | null;
}

// Runs doFetch until a non-retryable outcome: success, any non-403
// status, a 403 with any other message, or the billing-403 attempts
// exhausted (1 + delays.length tries in total). A THROWN fetch
// (network error, abort) propagates immediately — no retry — which
// preserves the adapters' existing catch behaviour.
export async function fetchVertexWithBillingRetry(
  source: string,
  doFetch: () => Promise<Response>,
): Promise<VertexFetchOutcome> {
  const delays = vertexRetryDelaysMs();
  const maxAttempts = delays.length + 1;
  for (let attempt = 1; ; attempt++) {
    const res = await doFetch();
    if (res.ok) return { res, errorBodyText: null };
    const bodyText = await res.text().catch(() => "");
    if (attempt < maxAttempts && isVertexBilling403(res.status, bodyText)) {
      logVertexHttpRetry(source, res.status, bodyText, attempt, maxAttempts);
      await sleepMs(delays[attempt - 1]);
      continue;
    }
    return { res, errorBodyText: bodyText };
  }
}
