import { getSettingsContext } from "@/lib/settings";
import { getSourceStatus } from "@/lib/ai-context-sources";
import AiContextForm from "@/components/app/settings/AiContextForm";

export const dynamic = "force-dynamic";

export default async function AiContextSettingsPage() {
  const ctx = await getSettingsContext();
  if (!ctx) return null;
  // Late-source offers (HubSpot connected after the draft, company
  // data that landed later) are detected server-side; a detection
  // failure must never break the Hub, so it degrades to "no offers".
  const status = await getSourceStatus(ctx.workspace.id, ctx.workspace.aiSources, ctx.workspace.aiSections).catch(() => null);
  return (
    <AiContextForm
      website={ctx.workspace.aiWebsite ?? ""}
      context={ctx.workspace.aiContext ?? ""}
      files={ctx.workspace.aiFiles ?? "[]"}
      sections={ctx.workspace.aiSections ?? "[]"}
      sourcesState={JSON.stringify(status?.state ?? { used: {}, dismissed: {} })}
      sourceStatus={JSON.stringify({
        hubspotConnected: status?.hubspotConnected ?? false,
        hubspotAvailable: status?.hubspotAvailable ?? false,
        companyAvailable: status?.companyAvailable ?? null,
        companyPending: status?.companyPending ?? false,
      })}
    />
  );
}
