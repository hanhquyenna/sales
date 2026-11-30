"use client";
import Image from "next/image";
import Link from "next/link";
import {
  PACK_BAND,
  PACK_TILE,
  TOPUP_PACK_FEATURES,
  fmtCredits,
  fmtUsdWhole,
  type TopupPack,
} from "@/lib/pricing";
import CoinsIcon from "./CoinsIcon";

/* THE top-up pack card - one component for every money surface (owner
   rule, 30 Nov 2026): the pricing page packs and the Usage "Top up
   credits" row render this exact card, never a visual copy. All data
   comes from lib/pricing.ts TOPUP_PACKS. The CTA is either a link
   (href, pricing default "/signup") or a caller-supplied action
   (onAction - the Usage page passes its existing Stripe checkout
   handler through unchanged). */
export interface PackCardProps {
  pack: TopupPack;
  onAction?: (credits: number) => void;
  href?: string;
  actionLabel?: string;
  disabled?: boolean;
}

export default function PackCard({ pack, onAction, href, actionLabel, disabled }: PackCardProps) {
  const label = actionLabel ?? "Add credits";
  const ctaCls =
    "flex h-[44px] items-center justify-center rounded-[14px] border border-black/15 bg-white text-[16px] font-medium transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-[#EFEEE9] disabled:opacity-50";
  return (
    <article className="relative flex flex-col rounded-[18px] bg-[#F9F8F6] transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)]">
      <div className={`relative h-[136px] shrink-0 rounded-[24px] ${PACK_BAND}`}>
        <span className={`absolute -top-4 left-4 block h-14 w-14 overflow-hidden rounded-[14px] ${PACK_TILE} shadow-[0_10px_20px_-6px_rgba(0,0,0,0.28)]`}>
          {/* AUD-173: the pack icon is the card's visual anchor and sits
              above the fold on /app/usage — preload it so the mint tile
              never paints empty while the optimizer warms up. */}
          <Image src={pack.icon} alt="" fill className="object-contain p-1" sizes="56px" priority />
        </span>
        <div className="absolute inset-x-0 bottom-0 px-4 pb-4">
          <h3 className="text-[27px] font-semibold leading-none text-white">{fmtCredits(pack.credits)} credits</h3>
        </div>
      </div>
      <div className="flex flex-1 flex-col px-4 pb-5 pt-5">
        <span className="text-[52px] font-semibold leading-none tracking-[-0.02em]">{fmtUsdWhole(pack.usd)}</span>
        <p className="mt-2.5 min-h-[43px] text-[16.5px] leading-snug text-ink-soft">{pack.benefitLine}</p>
        <div className="mt-5 flex h-[42px] items-center gap-2.5 rounded-[12px] border border-black/10 bg-[#F8F7F5] px-4">
          <CoinsIcon />
          <span className="text-[18px] font-medium">1 credit = $0.10</span>
        </div>
        <ul className="mt-6 space-y-2">
          {TOPUP_PACK_FEATURES.map((f) => (
            <li key={f} className="flex gap-2.5 text-[15px] leading-snug">
              <span className="mt-[7px] h-[5px] w-[5px] shrink-0 rounded-full bg-ink/35" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
        <div className="mt-auto pt-7">
          {onAction ? (
            <button type="button" onClick={() => onAction(pack.credits)} disabled={disabled} className={`${ctaCls} w-full`}>
              {label}
            </button>
          ) : (
            <Link href={href ?? "/signup"} className={ctaCls}>
              {label}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

/* Row wrapper for the pack cards. `contained` narrows the row to the
   pricing page's packs measure; app surfaces use the fluid default and
   may let the cards stack via their own grid classes. */
export function PackCards({
  packs,
  className = "",
  ...cardProps
}: { packs: TopupPack[]; className?: string } & Omit<PackCardProps, "pack">) {
  return (
    <div className={className}>
      {packs.map((pack) => (
        <PackCard key={pack.credits} pack={pack} {...cardProps} />
      ))}
    </div>
  );
}

/* Compact pack chip for narrow surfaces (the AppShell top-up modal,
   max-w-sm): the full PackCard cannot fit three-across at that width,
   so the modal renders this chip instead — SAME pack data
   (lib/pricing.ts TOPUP_PACKS), SAME card-family tokens (PACK_TILE
   icon tile, 14px radius = the card CTA radius, hairline ring, the
   card CTA hover #EFEEE9). Named exception: FIX WAVE F, family 3 —
   token-matched compact variant, not the full card. The chip shows
   the decided price under the credit amount (AUD-137): the pack
   price is part of the purchase decision, so a chip without it
   hides what the buyer pays. */
export function PackChip({ pack, onAction }: { pack: TopupPack; onAction: (credits: number) => void }) {
  return (
    <button
      type="button"
      onClick={() => onAction(pack.credits)}
      className="flex flex-col items-center gap-1 rounded-[14px] bg-white px-3 py-3 text-sm font-semibold ring-1 ring-black/10 transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-[#EFEEE9] dark:bg-[#2c2c2b] dark:ring-[#3a3a38] dark:hover:bg-[#3a3a38]"
    >
      <span className={`relative block h-9 w-9 overflow-hidden rounded-[10px] ${PACK_TILE}`}>
        {/* AUD-173: same preload as the full card — the chip's icon tile
            must not flash empty mint when the top-up modal opens. */}
        <Image src={pack.icon} alt="" fill className="object-contain p-0.5" sizes="36px" priority />
      </span>
      <span>+{fmtCredits(pack.credits)}</span>
      <span className="text-xs font-medium text-ink-soft dark:text-[#a3a29b]">{fmtUsdWhole(pack.usd)}</span>
    </button>
  );
}
