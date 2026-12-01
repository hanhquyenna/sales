import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { getHubSpotConnection, listContactLists, HubSpotError } from "@/lib/hubspot";

// GET: the connected HubSpot account's contact lists, for the import
// picker. 400 when HubSpot is not connected in this workspace.
export async function GET() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const conn = await getHubSpotConnection(ctx.workspace.id);
  if (!conn) {
    return NextResponse.json({ error: "HubSpot is not connected. Add your Service Key in Settings, Connections first." }, { status: 400 });
  }
  try {
    const lists = await listContactLists(conn.secret);
    return NextResponse.json({ lists });
  } catch (e) {
    if (e instanceof HubSpotError) return NextResponse.json({ error: e.message }, { status: 502 });
    return NextResponse.json({ error: "Could not load your HubSpot lists." }, { status: 502 });
  }
}
