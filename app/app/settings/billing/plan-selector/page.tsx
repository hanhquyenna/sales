import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { getBalance } from "@/lib/credits";
import { PLANS, type PlanKey } from "@/lib/pricing";
import PlanSelectorClient from "@/components/app/PlanSelectorClient";

export const dynamic = "force-dynamic";

// Plan selection - mirrors Clay's captured selector: current plan box,
// Monthly / Annual toggle, four plan cards, Review changes flow.
export default async function PlanSelectorPage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const wsId = ctx.workspace.id;
  const sub = ctx.workspace.subscription;
  const planName = (sub?.planName ?? "Free") as PlanKey;
  const period = sub?.billingPeriod === "annual" ? "annual" : "monthly";

  const [balance, profile] = await Promise.all([
    getBalance(wsId),
    prisma.billingProfile.findUnique({ where: { workspaceId: wsId } }),
  ]);

  return (
    <PlanSelectorClient
      currentPlan={PLANS[planName] ? planName : "Free"}
      currentPeriod={period}
      creditBalance={balance}
      paymentMethodOnFile={Boolean(profile?.cardLast4)}
    />
  );
}
