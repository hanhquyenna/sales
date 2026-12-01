// Public-origin derivation (AUD-206).
//
// On Cloud Run the Next standalone server sees its bind address, so
// req.nextUrl.origin / new URL(req.url).origin build wrong absolute URLs:
// Google received redirect_uri=https://0.0.0.0:8080/api/auth/google/callback
// and rejected the flow (Error 400: invalid_request). The public origin
// must come from the forwarded headers the proxy sets, then the Host
// header, then the request URL as a last resort.
//
// Precedence: x-forwarded-host (first value) > Host header; proto from
// x-forwarded-proto (first value), defaulting to https in production when
// no forwarded proto is present. Hosts are strictly validated (hostname
// with an optional port, nothing else) so a forged header can never smuggle
// a path, credentials or a different scheme into a redirect or a Stripe
// success/cancel URL. When no usable host exists, the caller's fallback
// (the request URL's own origin) is returned unchanged.
import type { NextRequest } from "next/server";

const HOST_RE = /^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?(:\d{1,5})?$/;

function firstValue(value: string | null): string | null {
  if (!value) return null;
  const first = value.split(",")[0].trim();
  return first || null;
}

function validHost(host: string | null): string | null {
  if (!host) return null;
  const h = host.trim().toLowerCase();
  if (!HOST_RE.test(h)) return null;
  if (h.includes("..")) return null;
  return h;
}

function validProto(proto: string | null): "http" | "https" | null {
  const p = firstValue(proto)?.toLowerCase();
  if (p === "http" || p === "https") return p;
  return null;
}

export function originFromHeaders(headers: Headers, fallback: string): string {
  const host =
    validHost(firstValue(headers.get("x-forwarded-host"))) ??
    validHost(headers.get("host"));
  if (!host) return fallback;
  const proto =
    validProto(headers.get("x-forwarded-proto")) ??
    (process.env.NODE_ENV === "production" ? "https" : "http");
  return `${proto}://${host}`;
}

export function requestOrigin(req: NextRequest): string {
  return originFromHeaders(req.headers, req.nextUrl.origin);
}
