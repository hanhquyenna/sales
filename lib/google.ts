// Google sign-in (OAuth 2.0), hand-rolled to match the existing session
// auth — no auth framework. Configured entirely by env: when
// GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are unset, the feature is off
// (the start route 404s and the auth pages render no Google button).
export const GOOGLE_STATE_COOKIE = "quarry_google_state";
export const GOOGLE_REF_COOKIE = "quarry_google_ref";

export function googleClientId(): string | null {
  return process.env.GOOGLE_CLIENT_ID || null;
}

export function googleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function googleRedirectUri(origin: string): string {
  return `${origin}/api/auth/google/callback`;
}

export function googleAuthUrl(origin: string, state: string): string {
  const params = new URLSearchParams({
    client_id: googleClientId() ?? "",
    redirect_uri: googleRedirectUri(origin),
    response_type: "code",
    scope: "openid email profile",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeGoogleCode(origin: string, code: string): Promise<string | null> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: googleClientId() ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      code,
      grant_type: "authorization_code",
      redirect_uri: googleRedirectUri(origin),
    }),
  }).catch(() => null);
  if (!res || !res.ok) return null;
  const json = (await res.json().catch(() => null)) as { id_token?: string } | null;
  return json?.id_token ?? null;
}

export type GoogleIdentity = { email: string; name: string };

// Verifies the id_token with Google's tokeninfo endpoint (which checks the
// signature and expiry), then enforces the claims we rely on: our client id
// as audience and a Google issuer. Returns "unverified" when the token is
// genuine but Google has not verified the email address, null when the
// token itself does not check out.
export async function verifyGoogleIdToken(
  idToken: string,
): Promise<GoogleIdentity | "unverified" | null> {
  const res = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
  ).catch(() => null);
  if (!res || !res.ok) return null;
  const claims = (await res.json().catch(() => null)) as Record<string, string> | null;
  if (!claims) return null;
  if (claims.aud !== googleClientId()) return null;
  if (claims.iss !== "accounts.google.com" && claims.iss !== "https://accounts.google.com") return null;
  if (!claims.email) return null;
  if (claims.email_verified !== "true") return "unverified";
  const name = claims.name?.trim() || claims.email.split("@")[0];
  return { email: claims.email.toLowerCase(), name };
}
