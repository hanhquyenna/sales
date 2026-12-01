import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { getAccountInfo, HubSpotError } from "@/lib/hubspot";

// POST: test a saved connection against the provider's real API.
// Today only HubSpot has a live test (GET /account-info/v3/details with
// the stored key); other providers have no test endpoint wired yet and
// answer 400 so the UI can say so honestly instead of faking a pass.
// The stored secret is used server-side only and never returned.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const row = await prisma.connection.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (row.provider !== "hubspot") {
    return NextResponse.json(
      { error: "Connection testing is not available for this provider yet." },
      { status: 400 },
    );
  }
  try {
    const info = await getAccountInfo(row.secret);
    return NextResponse.json({
      ok: true,
      provider: "hubspot",
      portalId: info.portalId,
      accountType: info.accountType ?? null,
      timeZone: info.timeZone ?? null,
      companyCurrency: info.companyCurrency ?? null,
      dataHostingLocation: info.dataHostingLocation ?? null,
    });
  } catch (e) {
    if (e instanceof HubSpotError) {
      return NextResponse.json({ ok: false, error: e.message, status: e.status }, { status: 200 });
    }
    return NextResponse.json({ ok: false, error: "Connection test failed." }, { status: 200 });
  }
}
