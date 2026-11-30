"use client";
import Image from "next/image";
import Link from "next/link";
import { fmtUsdWhole, planMonthlyPrice, type PlanDef } from "@/lib/pricing";
import CoinsIcon from "./CoinsIcon";

/* THE subscription plan card - one component for every money surface
   (owner rule, 30 Nov 2026): the pricing page plan cards and the
   Settings > Billing plan selector render this exact card, never a
   visual copy. All data comes from lib/pricing.ts PLANS.
   The CTA is either a link (href - pricing: "/signup", Enterprise
   "/contact") or a caller-supplied action (onAction - the plan
   selector passes its select handler). `selected` / `current` are
   selector-only state markers and default off, so the pricing render
   is unchanged. `onCardClick` lets the selector keep its
   click-card-to-select behaviour. */
export interface PlanCardProps {
  plan: PlanDef;
  annual: boolean;
  onAction?: (plan: PlanDef) => void;
  href?: string;
  actionLabel?: string;
  selected?: boolean;
  current?: boolean;
  onCardClick?: (plan: PlanDef) => void;
}

export default function PlanCard({
  plan: p,
  annual,
  onAction,
  href,
  actionLabel,
  selected = false,
  current = false,
  onCardClick,
}: PlanCardProps) {
  const price = planMonthlyPrice(p, annual ? "annual" : "monthly");
  const label = actionLabel ?? p.cta;
  const ctaCls = `flex h-[44px] items-center justify-center rounded-[14px] text-[16px] font-medium transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] ${p.dark ? "bg-ink text-white hover:bg-black" : "border border-black/15 bg-white hover:bg-[#EFEEE9]"}`;
  return (
    <article
      onClick={onCardClick ? () => onCardClick(p) : undefined}
      className={`relative flex flex-col rounded-[18px] bg-[#F9F8F6] transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] ${selected ? "ring-2 ring-accent" : ""} ${onCardClick ? "cursor-pointer" : ""}`}
    >
      <div className={`relative h-[136px] shrink-0 rounded-[18px] ${p.band}`}>
        <span className={`absolute -top-4 left-4 block h-[70px] w-[70px] overflow-hidden rounded-[14px] ${p.tile} shadow-[0_10px_20px_-6px_rgba(0,0,0,0.28)]`}>
          {/* AUD-173: preload — the plan icon tile must not paint empty
              mint while the optimizer warms up (same flash as the packs). */}
          <Image src={p.icon} alt="" fill className="object-contain p-1" sizes="70px" priority />
        </span>
        {p.recommended && (
          <span className="absolute right-4 top-4 rounded-full bg-white px-3.5 py-1.5 text-[14.5px] font-medium leading-none text-black">Recommended</span>
        )}
        {current && (
          <span className={`absolute right-4 ${p.recommended ? "top-12" : "top-4"} rounded-full bg-white/90 px-3 py-1 text-[12.5px] font-semibold leading-none text-black`}>Current plan</span>
        )}
        <div className="absolute inset-x-0 bottom-0 px-4 pb-4">
          <h2 className="text-[27px] font-semibold leading-none text-white">{p.key}</h2>
          <p className="mt-2 text-[16.5px] leading-snug text-white/90">{p.blurb}</p>
        </div>
      </div>
      <div className="flex flex-1 flex-col px-4 pb-5 pt-5">
        <div className="flex items-baseline">
          {price == null ? (
            <span className="text-[52px] font-semibold leading-none tracking-[-0.02em]">Custom</span>
          ) : price === 0 ? (
            <span className="text-[52px] font-semibold leading-none tracking-[-0.02em]">Free</span>
          ) : (
            <span className="text-[52px] font-semibold leading-none tracking-[-0.02em]">
              {fmtUsdWhole(price)}
              <span className="font-normal">/mo</span>
            </span>
          )}
        </div>
        <p className="mt-2.5 text-[16.5px] text-ink-soft">{p.creditsLine}</p>
        <div className="mt-5 flex h-[42px] items-center gap-2.5 rounded-[12px] border border-black/10 bg-[#F8F7F5] px-4">
          <CoinsIcon />
          <span className="text-[18px] font-medium">{p.infoBox}</span>
        </div>
        <div className="mt-6">
          {p.plus && <p className="mb-2.5 text-[15px] italic text-ink-soft">{p.plus}</p>}
          <ul className="space-y-2">
            {p.features.map((f) => (
              <li key={f} className="flex gap-2.5 text-[15px] leading-snug">
                <span className="mt-[7px] h-[5px] w-[5px] shrink-0 rounded-full bg-ink/35" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-auto pt-7">
          {onAction ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAction(p);
              }}
              className={`${ctaCls} w-full`}
            >
              {label}
            </button>
          ) : (
            <Link href={href ?? (p.key === "Enterprise" ? "/contact" : "/signup")} className={ctaCls}>
              {label}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
