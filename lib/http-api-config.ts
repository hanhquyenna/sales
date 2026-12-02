// LAND-45 (alignment item 10) — "HTTP API" column config: the pure,
// client-safe half (no node imports, so the table UI can import it),
// mirroring lib/ai-write-config.ts. One column = one endpoint setup,
// written once by the user: a method, a URL, headers (where their own
// API key lives), an optional body template, and an optional dot path
// that pulls one value out of a JSON response.
//
// Clay evidence: the external audit's enrichment-catalog walk names
// "HTTP API" among Clay's add-column types (with Use AI, Scrape
// website and Perform search (Google)); the per-type config dialog
// itself was never captured (clay2/field-map.md still lists the
// add-column flow's configs as to-capture), so this shape is OUR
// design — the standard HTTP-client fields the pattern needs — and
// the register says so. Scrape website and Web search are NOT built:
// both would run on a search/scrape provider WE pay, none is wired
// and no sell price is decided (owner decision, register AUD-366).

export type HttpApiMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface HttpApiHeader {
  name: string;
  value: string;
}

export interface HttpApiConfig {
  method: HttpApiMethod;
  url: string;
  headers: HttpApiHeader[];
  body: string;
  responsePath: string;
}

export const HTTP_API_METHODS: HttpApiMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE"];

export function defaultHttpApiConfig(): HttpApiConfig {
  return { method: "GET", url: "", headers: [], body: "", responsePath: "" };
}

const MAX_HEADERS = 10;

export function parseHttpApiConfig(raw: string | null | undefined): HttpApiConfig {
  const d = defaultHttpApiConfig();
  if (!raw) return d;
  try {
    const v = JSON.parse(raw) as Partial<HttpApiConfig>;
    return {
      method: HTTP_API_METHODS.includes(v.method as HttpApiMethod) ? (v.method as HttpApiMethod) : "GET",
      url: typeof v.url === "string" ? v.url.slice(0, 2000) : "",
      headers:
        Array.isArray(v.headers)
          ? v.headers
              .filter((h) => h && typeof h.name === "string" && typeof h.value === "string")
              .map((h) => ({ name: h.name.slice(0, 100), value: h.value.slice(0, 2000) }))
              .slice(0, MAX_HEADERS)
          : [],
      body: typeof v.body === "string" ? v.body.slice(0, 8000) : "",
      responsePath: typeof v.responsePath === "string" ? v.responsePath.slice(0, 200) : "",
    };
  } catch {
    return d;
  }
}
