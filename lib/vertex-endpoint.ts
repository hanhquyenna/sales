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
