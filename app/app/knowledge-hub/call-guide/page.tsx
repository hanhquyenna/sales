import CallGuideEditor from "@/components/app/callguide/CallGuideEditor";
import { getCurrentWorkspace } from "@/lib/auth";
import { getGuide } from "@/lib/call-guide";
import { getRules } from "@/lib/follow-ups";

export default async function CallGuidePage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const [guide, rules] = await Promise.all([getGuide(ctx.workspace.id), getRules(ctx.workspace.id)]);
  return <CallGuideEditor initial={guide} stages={rules.stages} userName={ctx.user.name} />;
}
