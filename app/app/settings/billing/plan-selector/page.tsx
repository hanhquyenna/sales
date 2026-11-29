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

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  // Same charged-action definition as Settings > Credit usage (AUD-096):
  // only jobs that completed with a billable result count as used actions.
  const [doneJobsThisMonth, balance, profile] = await Promise.all([
    prisma.job.findMany({
      where: { workspaceId: wsId, createdAt: { gte: monthStart }, status: "done" },
      select: { payload: true },
    }),
    getBalance(wsId),
    prisma.billingProfile.findUnique({ where: { workspaceId: wsId } }),
  ]);
  const actionsUsed = doneJobsThisMonth.filter((j) => {
    try { return (JSON.parse(j.payload) as { sandbox?: boolean }).sandbox !== true; }
    catch { return true; }
  }).length;

  return (
    <PlanSelectorClient
      currentPlan={PLANS[planName] ? planName : "Free"}
      currentPeriod={period}
      actionsUsed={actionsUsed}
      creditBalance={balance}
      paymentMethodOnFile={Boolean(profile?.cardLast4)}
    />
  );
}
