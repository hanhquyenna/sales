// Email-verification tokens (AUD-126). One-shot, 24-hour tokens; only
// the sha256 hash is stored (lib/auth.ts hashToken), the raw token travels
// in the verification link only.
import { randomBytes } from "crypto";
import { prisma } from "./prisma";
import { hashToken } from "./auth";

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

export async function issueVerificationToken(userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  await prisma.emailVerificationToken.deleteMany({ where: { userId } });
  await prisma.emailVerificationToken.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
    },
  });
  return token;
}

export async function verifyEmailToken(raw: string): Promise<{ ok: boolean; reason?: string }> {
  const row = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: hashToken(raw) },
  });
  if (!row) return { ok: false, reason: "invalid" };
  if (row.expiresAt < new Date()) {
    await prisma.emailVerificationToken.delete({ where: { id: row.id } });
    return { ok: false, reason: "expired" };
  }
  await prisma.$transaction([
    prisma.user.update({ where: { id: row.userId }, data: { emailVerifiedAt: new Date() } }),
    prisma.emailVerificationToken.delete({ where: { id: row.id } }),
  ]);
  return { ok: true };
}
