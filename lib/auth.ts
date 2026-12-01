import { cookies } from "next/headers";
import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

export const SESSION_COOKIE = "quarry_session";

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(pw: string): Promise<string> {
  return bcrypt.hash(pw, 10);
}

export async function verifyPassword(pw: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pw, hash);
}

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await prisma.session.create({ data: { token: hashToken(token), userId, expiresAt } });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
  return token;
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { token: hashToken(token) } });
  }
  store.delete(SESSION_COOKIE);
}

// ADMIN_EMAIL may hold ONE address or a comma-separated list. An address
// on the list is an admin: at account creation (lib/accounts.ts stores the
// role) and at request time here, so an account created before its address
// was listed is promoted without a database edit (owner request 1 Dec 2026:
// admin@quarry-test.dev + the owner's own Google address).
export function isAdminEmail(email: string): boolean {
  const list = (process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

export async function getCurrentUser() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { token: hashToken(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt < new Date()) return null;
  const user = session.user;
  if (user.role !== "admin" && isAdminEmail(user.email)) {
    return { ...user, role: "admin" };
  }
  return user;
}

export async function getCurrentWorkspace() {
  const user = await getCurrentUser();
  if (!user) return null;
  const workspace = await prisma.workspace.findFirst({
    where: { ownerId: user.id },
    include: { subscription: true },
    orderBy: { createdAt: "asc" },
  });
  return workspace ? { user, workspace } : null;
}

export function generateApiKey(): { raw: string; hash: string; prefix: string } {
  const raw = "qk_live_" + randomBytes(24).toString("hex");
  return { raw, hash: hashToken(raw), prefix: raw.slice(0, 12) + "…" + raw.slice(-4) };
}
