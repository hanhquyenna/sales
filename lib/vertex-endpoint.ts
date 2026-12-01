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
//     west4). The eu multi-region endpoint serves gemini-3.8-flash
//     under Standard PayGo and keeps ML processing inside the EU,
//     which preserves the data-residency intent of the old
//     europe-west4 default.
// Hosts ("Deployments and endpoints" doc):
//   global   -> aiplatform.googleapis.com
//   us / eu  -> aiplatform.<location>.rep.googleapis.com
//   <region> -> <location>-aiplatform.googleapis.com
// Path (same doc's REST example):
//   /v1/projects/<project>/locations/<location>/publishers/google/models/<model>:generateContent
//
// Env overrides keep working: VERTEX_PROJECT_ID, VERTEX_LOCATION,
// VERTEX_MODEL. NOTE for deploys: Cloud Run currently sets
// VERTEX_LOCATION=europe-west4 explicitly — that env value must be
// changed to "eu" (or removed) for the new default to take effect.

export const DEFAULT_VERTEX_LOCATION = "eu";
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
