import { getSettingsContext } from "@/lib/settings";
import AppearanceClient from "@/components/app/settings/AppearanceClient";

export const dynamic = "force-dynamic";

export default async function AppearanceSettingsPage() {
  const ctx = await getSettingsContext();
  if (!ctx) return null;
  return <AppearanceClient theme={ctx.user.theme ?? "standard"} />;
}
