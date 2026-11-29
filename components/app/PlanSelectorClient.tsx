"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PLANS, PLAN_ORDER, fmtCredits, fmtUsdWhole, planMonthlyPrice, type PlanKey } from "@/lib/pricing";
import { useToasts } from "./Toasts";

type Period = "monthly" | "annual";

const TILE_HUES: Record<PlanKey, string> = {
  Free: "#2f7df6",
  Launch: "#0a7a44",
  Growth: "#c2439e",
  Enterprise: "#7c3aed",
};

export default function PlanSelectorClient(props: {
  currentPlan: PlanKey;
  currentPeriod: Period;
  actionsUsed: number;
  creditBalance: number;
  paymentMethodOnFile: boolean;
}) {
  const router = useRouter();
  const { push } = useToasts();
  const [period, setPeriod] = useState<Period>(props.currentPeriod);
  const [selected, setSelected] = useState<PlanKey>(props.currentPlan);
  const [reviewing, setReviewing] = useState(false);
  const [saving, setSaving] = useState(false);

  const current = PLANS[props.currentPlan];
  const chosen = PLANS[selected];
  const changed = selected !== props.currentPlan || (selected !== "Enterprise" && period !== props.currentPeriod);
  const chosenPrice = planMonthlyPrice(chosen, period);
  const needsPaymentNote = selected !== "Free" && selected !== "Enterprise" && !props.paymentMethodOnFile;

  const actionsPct = current.monthlyActions > 0
    ? Math.min(100, Math.round((props.actionsUsed / current.monthlyActions) * 100))
    : 0;
  const creditsPct = current.monthlyCredits > 0
    ? Math.min(100, Math.round((props.creditBalance / current.monthlyCredits) * 100))
    : 0;

  async function confirm() {
    setSaving(true);
    const res = await fetch("/api/settings/billing/plan", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: selected, period }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (res.ok) {
      push(
        "Plan updated",
        data.paymentMethodOnFile || selected === "Free"
          ? `Your workspace is now on the ${selected} plan. No charge was made.`
          : `Your workspace is now on the ${selected} plan. No payment method is saved, so no charge was made.`,
      );
      router.push("/app/settings/billing");
      router.refresh();
    } else {
      push("Could not change plan", data.error ?? "");
    }
  }

  // Full-page takeover, like Clay's selector: a fixed overlay rendered by
  // this page itself covers the app + settings chrome while the selector
  // is open, so the page reads as its own surface with its own back link.
  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-white">
      <div className="mx-auto max-w-[1120px] px-6 pt-5">
      <div className="flex items-center gap-3">
        <Link href="/app/settings/billing" className="rounded-lg px-2 py-1 text-lg hover:bg-cream-dark" aria-label="Back">←</Link>
        <h1 className="text-lg font-semibold">Plan selection</h1>
      </div>

      <h2 className="mt-8 text-xl font-semibold">Your current plan</h2>
      <div className="mt-3 grid grid-cols-[140px_1fr_1fr] items-center gap-6 rounded-2xl border border-line bg-white px-6 py-5">
        <div>
          <div className="text-[13px] text-ink-soft">Base plan</div>
          <div className="mt-0.5 text-[15px] font-medium">{props.currentPlan}</div>
        </div>
        <div>
          <div className="text-[13px] text-ink-soft">Monthly actions</div>
          <div className="mt-0.5 flex items-center gap-3">
            <span className="text-[15px] font-medium">
              {props.actionsUsed.toLocaleString("en-US")} of {current.monthlyActions.toLocaleString("en-US")}
            </span>
            <span className="h-2 flex-1 rounded-full bg-cream-dark">
              <span className="block h-2 rounded-full bg-[#2f7df6]" style={{ width: `${actionsPct}%` }} />
            </span>
          </div>
        </div>
        <div>
          <div className="text-[13px] text-ink-soft">Monthly data credits</div>
          <div className="mt-0.5 flex items-center gap-3">
            <span className="text-[15px] font-medium">
              {fmtCredits(props.creditBalance)} of {fmtCredits(current.monthlyCredits)}
            </span>
            <span className="h-2 flex-1 rounded-full bg-cream-dark">
              <span className="block h-2 rounded-full bg-accent" style={{ width: `${creditsPct}%` }} />
            </span>
          </div>
        </div>
      </div>

      <div className="mt-10 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Customize your plan</h2>
        <div className="flex rounded-full border border-line bg-white p-1 text-sm">
          <button
            onClick={() => setPeriod("monthly")}
            className={`rounded-full px-4 py-1.5 font-medium ${period === "monthly" ? "bg-cream-dark" : "text-ink-soft"}`}
          >
            Monthly
          </button>
          <button
            onClick={() => setPeriod("annual")}
            className={`rounded-full px-4 py-1.5 font-medium ${period === "annual" ? "bg-cream-dark" : "text-ink-soft"}`}
          >
            Annual · <span className="text-accent">Save 10%</span>
          </button>
        </div>
      </div>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-soft">
        Quarry helps you orchestrate GTM data. Data credits pay for the lookups, enrichments
        and upgrades you run, and Actions measure your orchestration activity, including new
        information acquired and pushed to third party destinations.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 pb-28 md:grid-cols-2 xl:grid-cols-4">
        {PLAN_ORDER.map((key) => {
          const plan = PLANS[key];
          const price = planMonthlyPrice(plan, period);
          const isCurrent = key === props.currentPlan;
          const isSelected = key === selected;
          return (
            <button
              key={key}
              onClick={() => key !== "Enterprise" && setSelected(key)}
              className={`rounded-2xl border bg-white p-5 text-left transition ${isSelected ? "border-[#2f7df6] ring-1 ring-[#2f7df6]" : "border-line"} ${key === "Enterprise" ? "cursor-default" : "hover:border-ink-soft/50"}`}
            >
              <span
                className="flex h-11 w-11 items-center justify-center rounded-xl text-lg font-bold text-white"
                style={{ background: TILE_HUES[key] }}
                aria-hidden
              >
                {key[0]}
              </span>
              <span className="mt-4 flex items-center gap-2 text-[15px] font-semibold">
                {key}
                {isCurrent && <span className="rounded-md bg-cream-dark px-1.5 py-0.5 text-[11px] font-medium text-ink-soft">Current</span>}
              </span>
              <span className="mt-1 block text-xl font-semibold">
                {price == null ? "Custom" : price === 0 ? "Free" : `${fmtUsdWhole(price)}/mo`}
              </span>
              {period === "annual" && price != null && price > 0 && (
                <span className="block text-xs text-ink-soft">Per month, billed annually</span>
              )}
              <span className="mt-2 block min-h-12 text-[13px] leading-relaxed text-ink-soft">{plan.description}</span>
              <span className="mt-4 block border-t border-line pt-3 text-sm">
                ✦ {plan.monthlyActions > 0 ? `${plan.monthlyActions.toLocaleString("en-US")} actions/mo` : "Custom"}
              </span>
              <span className="mt-1.5 block text-sm">
                ✦ {plan.monthlyCredits > 0 ? `${fmtCredits(plan.monthlyCredits)} data credits/mo` : "Custom"}
              </span>
              {key === "Enterprise" && (
                <span className="mt-4 block text-sm font-medium text-[#0b5fff]">Contact sales</span>
              )}
            </button>
          );
        })}
      </div>

      </div>

      <div className="fixed inset-x-0 bottom-0 z-[75] border-t border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1120px] items-center justify-end gap-2 px-6 py-3.5">
          <Link href="/app/settings/billing" className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium hover:bg-cream">
            Cancel
          </Link>
          <button
            onClick={() => setReviewing(true)}
            disabled={!changed}
            className="rounded-lg bg-[#0b5fff] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            Review changes
          </button>
        </div>
      </div>

      {reviewing && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center bg-ink/40 pt-[12vh]" onClick={() => setReviewing(false)}>
          <div className="animate-pop w-[min(480px,92vw)] rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h2 className="text-lg font-semibold">Review changes</h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between"><dt className="text-ink-soft">Plan</dt><dd className="font-medium">{props.currentPlan} → {selected}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-soft">Billing period</dt><dd className="font-medium">{period === "annual" ? "Annual" : "Monthly"}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-soft">Price</dt><dd className="font-medium">{chosenPrice == null ? "Custom" : chosenPrice === 0 ? "Free" : `${fmtUsdWhole(chosenPrice)}/mo`}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-soft">Monthly credits</dt><dd className="font-medium">{fmtCredits(chosen.monthlyCredits)} credits/mo</dd></div>
              {selected !== props.currentPlan && chosen.monthlyCredits > 0 && selected !== "Free" && (
                <div className="flex justify-between"><dt className="text-ink-soft">Granted now</dt><dd className="font-medium">{fmtCredits(chosen.monthlyCredits)} credits</dd></div>
              )}
            </dl>
            {needsPaymentNote && (
              <div className="mt-4 rounded-xl bg-[#fdf6e0] px-4 py-3 text-[13px] leading-relaxed">
                No payment method is saved for this workspace, so no charge will be made.
                The plan changes now; add a payment method under Plan &amp; billing to complete billing.
              </div>
            )}
            {!needsPaymentNote && selected !== "Free" && (
              <p className="mt-4 text-[13px] text-ink-soft">
                Card payments are not processed yet, so no charge will be made for this change.
              </p>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setReviewing(false)} className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium hover:bg-cream">Back</button>
              <button onClick={confirm} disabled={saving} className="rounded-lg bg-[#0b5fff] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">
                {saving ? "Applying…" : "Confirm change"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
