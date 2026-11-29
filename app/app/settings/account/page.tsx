import { getSettingsContext, initialsOf } from "@/lib/settings";
import AccountClient from "@/components/app/settings/AccountClient";

export const dynamic = "force-dynamic";

function fmtDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default async function AccountSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ accountTab?: string }>;
}) {
  const ctx = await getSettingsContext();
  if (!ctx) return null;
  const { accountTab } = await searchParams;
  const tab = accountTab === "security" ? "security" : accountTab === "api-key" ? "api-key" : "details";
  const user = ctx.user;
  return (
    <AccountClient
      tab={tab}
      name={user.name}
      email={user.email}
      avatarData={user.avatarData ?? null}
      initials={initialsOf(user.name || user.email)}
      createdAt={fmtDate(user.createdAt)}
      updatedAt={fmtDate(user.updatedAt)}
      apiKeyPrefix={ctx.workspace.apiKeyPrefix ?? null}
    />
  );
}
