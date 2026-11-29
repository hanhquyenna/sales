import { prisma } from "./prisma";
import { getCurrentWorkspace } from "./auth";

const MAX_AVATAR_CHARS = 1_500_000; // ~1.1 MB of base64

// Shared avatar store for Settings > Workspace and Settings > Account.
// Pictures are kept as data URLs on the row itself (no file service yet).
export async function setAvatar(target: "workspace" | "account", dataUrl: unknown): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return { ok: false, error: "unauthorized", status: 401 };
  if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) {
    return { ok: false, error: "Please choose an image file.", status: 400 };
  }
  if (dataUrl.length > MAX_AVATAR_CHARS) {
    return { ok: false, error: "That image is too large. Please choose one under 1 MB.", status: 400 };
  }
  if (target === "workspace") {
    await prisma.workspace.update({ where: { id: ctx.workspace.id }, data: { avatarData: dataUrl } });
  } else {
    await prisma.user.update({ where: { id: ctx.user.id }, data: { avatarData: dataUrl } });
  }
  return { ok: true };
}

export async function clearAvatar(target: "workspace" | "account"): Promise<boolean> {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return false;
  if (target === "workspace") {
    await prisma.workspace.update({ where: { id: ctx.workspace.id }, data: { avatarData: null } });
  } else {
    await prisma.user.update({ where: { id: ctx.user.id }, data: { avatarData: null } });
  }
  return true;
}
