import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateApiKey, getCurrentWorkspace } from "@/lib/auth";

// Regenerates the workspace API key. The raw key is returned ONCE here and
// never stored - only its hash and masked prefix are kept.
export async function POST() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const key = generateApiKey();
  await prisma.workspace.update({
    where: { id: ctx.workspace.id },
    data: { apiKeyHash: key.hash, apiKeyPrefix: key.prefix },
  });
  return NextResponse.json({ rawKey: key.raw, prefix: key.prefix });
}
