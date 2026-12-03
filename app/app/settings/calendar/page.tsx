import { getCurrentWorkspace } from "@/lib/auth";
import { calendarConfigured } from "@/lib/calendar";
import { connectionView } from "@/lib/calendar/http";
import { prisma } from "@/lib/prisma";
import CalendarSettings from "@/components/app/settings/CalendarSettings";

export const dynamic = "force-dynamic";

export default async function CalendarSettingsPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const [connections, { error }] = await Promise.all([
    prisma.calendarConnection.findMany({ where: { workspaceId: ctx.workspace.id }, orderBy: { createdAt: "desc" } }),
    searchParams,
  ]);
  return (
    <CalendarSettings
      initial={connections.map(connectionView)}
      configured={{ google: calendarConfigured("google"), microsoft: calendarConfigured("microsoft") }}
      connectFailed={error === "connect"}
    />
  );
}
