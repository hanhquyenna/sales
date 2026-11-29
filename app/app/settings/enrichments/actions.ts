"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";

// Settings > Enrichments "Clear saved data": deletes every saved lookup
// result (LookupCache row) belonging to the signed-in workspace. Returns
// how many rows were removed so the UI can report the real number.
export async function clearSavedData(): Promise<{ deleted: number }> {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return { deleted: 0 };
  const res = await prisma.lookupCache.deleteMany({ where: { workspaceId: ctx.workspace.id } });
  revalidatePath("/app/settings/enrichments");
  return { deleted: res.count };
}
