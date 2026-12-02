// LAND-45 (alignment item 10) — the "HTTP API" column runner
// (server-side half; the config types/parser live in
// lib/http-api-config.ts).
//
// For each row, the platform calls the USER's own endpoint with the
// USER's own key (carried in a header they configure) and stores the
// answer as the cell value. That is Clay's HTTP API pattern, and it
// is why the action is free (lib/pricing.ts): we supply no data and
// pay no provider.
//
// Discipline:
// - {{field}} placeholders in the URL, header values and body are
//   filled from the row's own base fields (domain, company, email…).
// - The call is server-side only, times out at 15s, and reads at
//   most ~512KB of response. A failure NEVER throws out of here: it
//   lands in the cell as a readable "failed" status (charged 0 —
//   the action is free anyway, but the status discipline is the
//   AUD-281 rule: no orphaned runs, no silent cells).
// - Sandbox runs never send the request (the platform's Sandbox
//   contract: no real calls out) — the cell gets a clearly marked
//   sample result instead.
// - SSRF floor: non-http(s) URLs are refused, and so are loopback,
//   link-local and cloud-metadata hosts — the endpoint is the user's
//   own public API, never this server's neighbourhood.

import type { SupplierResult } from "./suppliers";
import type { HttpApiConfig } from "./http-api-config";

export { parseHttpApiConfig, defaultHttpApiConfig } from "./http-api-config";
export type { HttpApiConfig, HttpApiHeader, HttpApiMethod } from "./http-api-config";

const TIMEOUT_MS = 15_000;
const MAX_RESPONSE_BYTES = 512 * 1024;
const MAX_VALUE_CHARS = 2000;

function failed(error: string, extra?: Record<string, unknown>): SupplierResult {
  return {
    status: "failed",
    value: "Request failed",
    payload: { error, ...extra },
    supplier: "HTTP API",
    demo: false,
    costUsd: 0,
  };
}

// Fill {{field}} placeholders from the row's base fields. A field
// whose value is an action result contributes its result value; a
// missing field fills as "" (the endpoint sees an empty segment,
// which its own error will explain if it matters).
export function interpolateHttpTemplate(template: string, data: Record<string, any>): string {
  return template.replace(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g, (_m, key: string) => {
    const v = data[key];
    if (v == null) return "";
    if (typeof v === "object") {
      const val = (v as { value?: unknown }).value;
      return typeof val === "string" || typeof val === "number" ? String(val) : "";
    }
    return String(v);
  });
}

function blockedHost(url: URL): string | null {
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host === "metadata.google.internal") {
    return host;
  }
  // Literal IP hosts: loopback, link-local (incl. the cloud metadata
  // address 169.254.169.254) and the unspecified address.
  if (/^127\./.test(host) || host === "::1" || host === "[::1]") return host;
  if (/^169\.254\./.test(host) || /^fe80:/i.test(host) || host === "0.0.0.0") return host;
  return null;
}

function extractPath(json: unknown, path: string): { found: boolean; value?: unknown } {
  let cur: unknown = json;
  for (const seg of path.split(".").map((s) => s.trim()).filter(Boolean)) {
    if (cur == null || typeof cur !== "object") return { found: false };
    cur = (cur as Record<string, unknown>)[seg];
    if (cur === undefined) return { found: false };
  }
  return cur === undefined ? { found: false } : { found: true, value: cur };
}

function scalarText(v: unknown): string {
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return JSON.stringify(v) ?? "";
}

export async function runHttpApiCell(
  config: HttpApiConfig,
  data: Record<string, any>,
  opts: { sandbox?: boolean } = {},
): Promise<SupplierResult> {
  const urlTemplate = config.url.trim();
  if (!urlTemplate) {
    return failed("This column has no endpoint URL yet — open the column setup and add one.");
  }
  if (opts.sandbox) {
    return {
      status: "done",
      value: "Sample response — Sandbox Mode does not send requests",
      payload: { sample: true, note: "Sandbox Mode: the request was not sent. Run the column outside Sandbox Mode to call your endpoint." },
      supplier: "HTTP API",
      demo: true,
      costUsd: 0,
      sandbox: true,
    };
  }

  const urlText = interpolateHttpTemplate(urlTemplate, data);
  let url: URL;
  try {
    url = new URL(urlText);
  } catch {
    return failed(`The endpoint URL is not a valid URL: “${urlText.slice(0, 120)}”. Check the column setup.`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return failed("The endpoint URL must start with http:// or https://.");
  }
  const blocked = blockedHost(url);
  if (blocked) {
    return failed(`Requests to “${blocked}” are not allowed — the endpoint must be a public API address.`);
  }

  const headers: Record<string, string> = {};
  for (const h of config.headers) {
    const name = h.name.trim();
    if (!name) continue;
    headers[name] = interpolateHttpTemplate(h.value, data);
  }
  const hasBody = config.method !== "GET" && config.body.trim().length > 0;
  const body = hasBody ? interpolateHttpTemplate(config.body, data) : undefined;
  if (body !== undefined && !Object.keys(headers).some((k) => k.toLowerCase() === "content-type")) {
    headers["Content-Type"] = "application/json";
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method: config.method,
      headers,
      body,
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) {
      return failed(`The request timed out after ${TIMEOUT_MS / 1000} seconds — your endpoint did not answer in time.`);
    }
    const msg = err instanceof Error ? err.message : "network error";
    return failed(`Could not reach your endpoint (${msg.slice(0, 140)}).`);
  }

  let text = "";
  try {
    const buf = await res.arrayBuffer();
    text = new TextDecoder().decode(buf.slice(0, MAX_RESPONSE_BYTES));
  } catch {
    return failed(`The endpoint answered HTTP ${res.status}, but its response could not be read.`, { httpStatus: res.status });
  }

  if (!res.ok) {
    return {
      status: "failed",
      value: `HTTP ${res.status}`,
      payload: {
        error: `Your endpoint answered HTTP ${res.status}${res.statusText ? ` ${res.statusText}` : ""}. Nothing was stored for this row.`,
        httpStatus: res.status,
      },
      supplier: "HTTP API",
      demo: false,
      costUsd: 0,
    };
  }

  if (!text.trim()) {
    return {
      status: "not_found",
      payload: { httpStatus: res.status, note: "The endpoint returned an empty response." },
      supplier: "HTTP API",
      demo: false,
      costUsd: 0,
    };
  }

  const path = config.responsePath.trim();
  if (path) {
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return failed(`The response was not JSON, so the value at “${path}” could not be read. Clear the response value path in the column setup to store the whole response.`, { httpStatus: res.status });
    }
    const hit = extractPath(json, path);
    if (!hit.found || hit.value == null || hit.value === "") {
      return {
        status: "not_found",
        payload: { httpStatus: res.status, note: `The response had no value at “${path}”.` },
        supplier: "HTTP API",
        demo: false,
        costUsd: 0,
      };
    }
    const value = scalarText(hit.value).slice(0, MAX_VALUE_CHARS);
    return {
      status: "done",
      value,
      payload: { httpStatus: res.status, value },
      supplier: "HTTP API",
      demo: false,
      costUsd: 0,
    };
  }

  // No path: store the whole response — compact JSON when it parses,
  // plain text otherwise.
  let value = text.trim();
  try {
    value = JSON.stringify(JSON.parse(text));
  } catch {
    /* plain text response — keep as-is */
  }
  value = value.slice(0, MAX_VALUE_CHARS);
  return {
    status: "done",
    value,
    payload: { httpStatus: res.status, value },
    supplier: "HTTP API",
    demo: false,
    costUsd: 0,
  };
}
