"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PLANS, PLAN_ORDER, fmtCredits, fmtUsdWhole, planMonthlyPrice, type PlanKey } from "@/lib/pricing";
import PlanCard from "@/components/billing/PlanCard";
import { useToasts } from "./Toasts";

type Period = "monthly" | "annual";

export default function PlanSelectorClient(props: {
  currentPlan: PlanKey;
  currentPeriod: Period;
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

  // AUD-177: the balance is ONE balance (grants, top-ups and rollover all
  // land in it), so "X of Y" is only truthful while the balance sits
  // inside the plan's monthly allowance. A Demo-grant balance (e.g.
  // 5,000 on the Free plan's 150) would otherwise read "4,998.8 of
  // 150" with a full bar. Above the allowance — or on a plan with no
  // fixed allowance (Enterprise) — show the balance on its own and say
  // how much of it sits above the plan's monthly credits.
  const hasAllowance = current.monthlyCredits > 0;
  const overAllowance = hasAllowance && props.creditBalance > current.monthlyCredits;
  const creditsPct = hasAllowance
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
    if (res.ok && data.url) {
      // Paid plan change: finish at secure checkout. The plan and its
      // credits start when the payment goes through, not before.
      window.location.href = data.url;
      return;
    }
    if (res.ok) {
      push(
        "Plan updated",
        selected === "Free"
          ? "Your workspace is now on the Free plan."
          : "Your billing period has been updated.",
      );
      router.push("/app/settings/billing");
      router.refresh();
    } else {
      push("Could not change plan", data.message ?? data.error ?? "");
    }
  }

  // Full-page takeover, like Clay's selector: a fixed overlay rendered by
  // this page itself covers the app + settings chrome while the selector
  // is open, so the page reads as its own surface with its own back link.
  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-white">
      {/* Container matches the pricing page's 1328px wrap (AUD-164/RA-04):
          at the old 1120px the shared PlanCards rendered ~255px wide, so
          blurbs wrapped to two lines (pushing the plan name up into the
          overhanging icon tile) and the 18px info-box text wrapped to
          two lines. At 1328px the cards are ~305px, exactly like
          /pricing: names sit clear of the tile, info boxes one line. */}
      <div className="mx-auto max-w-[1328px] px-6 pt-5">
      <div className="flex items-center gap-3">
        <Link href="/app/settings/billing" className="rounded-lg px-2 py-1 text-lg hover:bg-cream-dark" aria-label="Back">←</Link>
        <h1 className="text-lg font-semibold">Plan selection</h1>
      </div>

      <h2 className="mt-8 text-xl font-semibold">Your current plan</h2>
      <div className="mt-3 grid grid-cols-1 items-center gap-6 rounded-[24px] bg-white px-6 py-5 ring-1 ring-line sm:grid-cols-[140px_1fr]">
        <div>
          <div className="text-[13px] text-ink-soft">Base plan</div>
          <div className="mt-0.5 flex items-center gap-2 text-[15px] font-medium">
            <span className="h-3 w-3 rounded-full" style={{ background: current.bandHex }} aria-hidden />
            {props.currentPlan}
          </div>
        </div>
        <div>
          <div className="text-[13px] text-ink-soft">Monthly credits</div>
          {overAllowance ? (
            <>
              <div className="mt-0.5 flex items-center gap-3">
                <span className="text-[15px] font-medium">
                  {fmtCredits(props.creditBalance)} credits
                </span>
                <span className="h-2 flex-1 rounded-full bg-cream-dark">
                  <span className="block h-2 rounded-full bg-accent" style={{ width: "100%" }} />
                </span>
              </div>
              <div className="mt-1 text-[13px] text-ink-soft">
                Includes {fmtCredits(props.creditBalance - current.monthlyCredits)} above your plan&apos;s {fmtCredits(current.monthlyCredits)} monthly credits.
              </div>
            </>
          ) : !hasAllowance ? (
            <>
              <div className="mt-0.5 text-[15px] font-medium">
                {fmtCredits(props.creditBalance)} credits
              </div>
              <div className="mt-1 text-[13px] text-ink-soft">
                Your plan has no fixed monthly credit allowance.
              </div>
            </>
          ) : (
            <div className="mt-0.5 flex items-center gap-3">
              <span className="text-[15px] font-medium">
                {fmtCredits(props.creditBalance)} of {fmtCredits(current.monthlyCredits)}
              </span>
              <span className="h-2 flex-1 rounded-full bg-cream-dark">
                <span className="block h-2 rounded-full bg-accent" style={{ width: `${creditsPct}%` }} />
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="mt-10 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Customize your plan</h2>
        <div className="flex rounded-md border border-line bg-white p-1 text-sm" role="radiogroup" aria-label="Billing period">
          <button
            onClick={() => setPeriod("monthly")}
            role="radio"
            aria-checked={period === "monthly"}
            className={`rounded px-3.5 py-1 font-medium ${period === "monthly" ? "bg-cream-dark" : "text-ink-soft"}`}
          >
            Monthly
          </button>
          <button
            onClick={() => setPeriod("annual")}
            role="radio"
            aria-checked={period === "annual"}
            className={`rounded px-3.5 py-1 font-medium ${period === "annual" ? "bg-cream-dark" : "text-ink-soft"}`}
          >
            Annual · <span className="text-accent">Save 10%</span>
          </button>
        </div>
      </div>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-soft">
        BeeBlast runs everything from one credit balance. Credits pay for the lookups, enrichments
        and upgrades you run — one credit equals $0.10 — so there is a single balance to watch,
        not a separate allowance to reconcile.
      </p>

      {/* Plan cards: the SAME shared PlanCard component as the pricing
          page (owner rule, 30 Nov 2026), fed by the same lib/pricing.ts
          PLANS source. Clicking a card (or its CTA) selects it; the
          Review changes bar below stays the confirm step. Enterprise
          keeps its Talk to us link instead of a select action. Extra
          top padding clears the cards' overlapping icon tiles. */}
      <div className="mt-6 grid grid-cols-1 gap-5 pb-28 pt-4 md:grid-cols-2 xl:grid-cols-4">
        {PLAN_ORDER.map((key) => {
          const plan = PLANS[key];
          const isCurrent = key === props.currentPlan;
          const isSelected = key === selected;
          if (key === "Enterprise") {
            return (
              <PlanCard
                key={key}
                plan={plan}
                annual={period === "annual"}
                current={isCurrent}
                href="/contact"
              />
            );
          }
          return (
            <PlanCard
              key={key}
              plan={plan}
              annual={period === "annual"}
              current={isCurrent}
              selected={isSelected}
              onCardClick={() => setSelected(key)}
              onAction={() => setSelected(key)}
              actionLabel={isCurrent ? "Current plan" : `Select ${key}`}
            />
          );
        })}
      </div>

      </div>

      <div className="fixed inset-x-0 bottom-0 z-[75] border-t border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1328px] items-center justify-end gap-2 px-6 py-3.5">
          <Link href="/app/settings/billing" className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium hover:bg-cream">
            Cancel
          </Link>
          <button
            onClick={() => setReviewing(true)}
            disabled={!changed}
            className="btn-app btn-app-primary"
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
            </dl>
            {selected !== props.currentPlan && selected !== "Free" && (
              <p className="mt-4 text-[13px] leading-relaxed text-ink-soft">
                You&apos;ll continue to secure checkout to pay for the {selected} plan.
                Your plan and its monthly credits start as soon as the payment goes through.
              </p>
            )}
            {selected === "Free" && selected !== props.currentPlan && (
              <p className="mt-4 text-[13px] leading-relaxed text-ink-soft">
                No charge — your workspace moves to the Free plan right away.
              </p>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setReviewing(false)} className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium hover:bg-cream">Back</button>
              <button onClick={confirm} disabled={saving} className="btn-app btn-app-primary">
                {saving ? "Applying…" : "Confirm change"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
