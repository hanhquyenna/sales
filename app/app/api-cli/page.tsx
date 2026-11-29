import { getCurrentWorkspace } from "@/lib/auth";
import ApiCliClient from "@/components/app/ApiCliClient";

export const dynamic = "force-dynamic";

export default async function ApiCliPage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  return <ApiCliClient workspaceName={ctx.workspace.name} apiKeyPrefix={ctx.workspace.apiKeyPrefix} searchUsed={ctx.workspace.searchUsed} />;
}
