// Transactional email (AUD-126). Provider: Resend, free tier — 100
// emails/day, 3,000/month, no credit card — chosen by Muse under the
// owner's 30 Nov 2026 approval to pick a free-tier mail provider.
// Sent via the Resend HTTP API (fetch, no SDK dependency).
//
// Env:
//   RESEND_API_KEY — free-tier key from resend.com/api-keys. Without it
//     mail is NOT configured: verification emails are not sent and the
//     onboarding verification step is skipped (never a signup blocker).
//   EMAIL_FROM — sender shown on verification mail, e.g.
//     "BeeBlast <verify@quarry.beeblast.co>" once a domain is verified in
//     Resend. Default is Resend's test sender, which only delivers to
//     the Resend account owner's own address — fine for a smoke test,
//     not for production.
//   NEXT_PUBLIC_APP_URL — public origin used in the verification link;
//     falls back to the request origin passed by the caller.

export function mailConfigured(): boolean {
  return !!process.env.RESEND_API_KEY;
}

export function emailFrom(): string {
  return process.env.EMAIL_FROM || "BeeBlast <onboarding@resend.dev>";
}

export function verificationLink(origin: string, token: string): string {
  const base = (process.env.NEXT_PUBLIC_APP_URL || origin).replace(/\/$/, "");
  return `${base}/api/auth/verify-email?token=${encodeURIComponent(token)}`;
}

export function passwordResetLink(origin: string, token: string): string {
  const base = (process.env.NEXT_PUBLIC_APP_URL || origin).replace(/\/$/, "");
  return `${base}/reset-password?token=${encodeURIComponent(token)}`;
}

export async function sendVerificationEmail(input: {
  email: string;
  name: string;
  token: string;
  origin: string;
}): Promise<{ sent: boolean; devLink?: string }> {
  const link = verificationLink(input.origin, input.token);
  if (!process.env.RESEND_API_KEY) {
    // Dev mode: no mail provider configured. Log the link so the flow
    // stays testable locally; never pretend an email was sent.
    console.log(`[email:dev] verification link for ${input.email}: ${link}`);
    return { sent: false, devLink: link };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    // Never let a slow mail provider hang the caller: 10s cap, then the
    // caller reports the failure (the signup route sends in the
    // background instead, so it never waits at all).
    signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({
      from: emailFrom(),
      to: input.email,
      subject: "Verify your email for BeeBlast",
      html: `<p>Hi ${escapeHtml(input.name)},</p><p>Confirm your email address to finish setting up your BeeBlast workspace:</p><p><a href="${escapeHtml(link)}">Verify my email</a></p><p>If the button does not work, paste this link into your browser:</p><p>${escapeHtml(link)}</p><p>This link expires in 24 hours.</p>`,
      text: `Hi ${input.name},\n\nConfirm your email address to finish setting up your BeeBlast workspace:\n${link}\n\nThis link expires in 24 hours.`,
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error(`[email] Resend send failed (${res.status}): ${detail.slice(0, 300)}`);
    return { sent: false };
  }
  return { sent: true };
}

export async function sendPasswordResetEmail(input: {
  email: string;
  name: string;
  token: string;
  origin: string;
}): Promise<{ sent: boolean; devLink?: string }> {
  const link = passwordResetLink(input.origin, input.token);
  if (!process.env.RESEND_API_KEY) {
    // Dev mode: no mail provider configured. Log the link so the flow
    // stays testable locally; never pretend an email was sent.
    console.log(`[email:dev] password reset link for ${input.email}: ${link}`);
    return { sent: false, devLink: link };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({
      from: emailFrom(),
      to: input.email,
      subject: "Reset your BeeBlast password",
      html: `<p>Hi ${escapeHtml(input.name)},</p><p>We received a request to reset your BeeBlast password:</p><p><a href="${escapeHtml(link)}">Set a new password</a></p><p>If the button does not work, paste this link into your browser:</p><p>${escapeHtml(link)}</p><p>This link expires in 1 hour. If you did not ask for a reset, you can ignore this email - your password will not change.</p>`,
      text: `Hi ${input.name},\n\nWe received a request to reset your BeeBlast password:\n${link}\n\nThis link expires in 1 hour. If you did not ask for a reset, you can ignore this email - your password will not change.`,
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error(`[email] Resend send failed (${res.status}): ${detail.slice(0, 300)}`);
    return { sent: false };
  }
  return { sent: true };
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
