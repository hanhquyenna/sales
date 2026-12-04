import { getCurrentWorkspace } from "@/lib/auth";
import RecordingSettingsClient from "@/components/app/conversations/RecordingSettingsClient";

export const dynamic = "force-dynamic";

export default async function RecordingSettingsPage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  return <RecordingSettingsClient />;
}
