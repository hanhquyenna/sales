import { getSettingsContext } from "@/lib/settings";
import AiContextForm from "@/components/app/settings/AiContextForm";

export const dynamic = "force-dynamic";

export default async function AiContextSettingsPage() {
  const ctx = await getSettingsContext();
  if (!ctx) return null;
  return <AiContextForm website={ctx.workspace.aiWebsite ?? ""} context={ctx.workspace.aiContext ?? ""} files={ctx.workspace.aiFiles ?? "[]"} sections={ctx.workspace.aiSections ?? "[]"} />;
}
