import { getCurrentWorkspace } from "@/lib/auth";
import { getRules } from "@/lib/follow-ups";
import FollowUpsEditor from "@/components/app/followups/FollowUpsEditor";

export default async function FollowUpsPage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  return <FollowUpsEditor initial={await getRules(ctx.workspace.id)} />;
}
