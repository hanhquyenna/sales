// Password-reset tokens. One-shot, 1-hour tokens; only the sha256 hash
// is stored (lib/auth.ts hashToken), the raw token travels in the
// emailed reset link only. Mirrors lib/verification.ts (AUD-126).
import { randomBytes } from "crypto";
import { prisma } from "./prisma";
import { hashToken } from "./auth";

const TOKEN_TTL_MS = 60 * 60 * 1000;

export async function issuePasswordResetToken(userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  await prisma.passwordResetToken.deleteMany({ where: { userId } });
  await prisma.passwordResetToken.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
    },
  });
  return token;
}

// Validate a token WITHOUT consuming it — the /reset-password page peeks
// before rendering the set-a-new-password form (a bare GET, e.g. from a
// mail scanner, must never burn the token).
export async function peekPasswordResetToken(raw: string): Promise<{ ok: boolean; reason?: string }> {
  if (!raw) return { ok: false, reason: "invalid" };
  const row = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(raw) },
  });
  if (!row) return { ok: false, reason: "invalid" };
  if (row.expiresAt < new Date()) return { ok: false, reason: "expired" };
  return { ok: true };
}

// Consume a token: set the new password, burn the token, and sign the
// user out everywhere (a reset is also the recovery path for a
// compromised account, so existing sessions must not survive it).
export async function consumePasswordResetToken(
  raw: string,
  passwordHash: string,
): Promise<{ ok: boolean; reason?: string }> {
  if (!raw) return { ok: false, reason: "invalid" };
  const row = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(raw) },
  });
  if (!row) return { ok: false, reason: "invalid" };
  if (row.expiresAt < new Date()) {
    await prisma.passwordResetToken.delete({ where: { id: row.id } });
    return { ok: false, reason: "expired" };
  }
  await prisma.$transaction([
    prisma.user.update({ where: { id: row.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.delete({ where: { id: row.id } }),
    prisma.session.deleteMany({ where: { userId: row.userId } }),
  ]);
  return { ok: true };
}
