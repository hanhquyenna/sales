"use client";
import { Fragment, useMemo, useState } from "react";

// Admin vendor TRACKING view — read-only by design (owner ruling, 30 Nov
// 2026). Prices come from the research seed (lib/vendor-tracking.ts) with a
// source + date each; sell prices and margins are computed, never stored.
// The only controls here are filters — there is deliberately no edit UI.

export interface TrackedPriceView {
  service: string;
  actionKey: string;
  price: number | null;
  currency: string;
  priceNote: string;
  pricingModel: string;
  source: string;
  sourceDateLabel: string;
  ageDays: number;
  tier: "fresh" | "aging" | "stale";
  sellLabel: string | null;
  sellUsd: number | null;
  sellCredits: number | null;
  sellable: boolean;
  costCredits: number | null;
  costCreditsApprox: boolean;
  margin: number | null;
  marginApprox: boolean;
}

export interface TrackedVendorView {
  vendor: string;
  kind: "data" | "outcome";
  sells: string;
  markets: string;
  resale: string;
  guaranteeTerms: string;
  pipelineStatus: string;
  notes: string;
  links: Array<{ label: string; url: string }>;
  prices: TrackedPriceView[];
  worstTier: "fresh" | "aging" | "stale";
  oldestAgeDays: number;
}

const ACTION_LABELS: Record<string, string> = {
  find_company: "Find company",
  find_people: "Find people",
  find_email: "Find work email",
  verify_email: "Verify email",
  enrich_person: "Enrich person",
  enrich_company: "Enrich company",
  find_mobile: "Find mobile number",
  cached_lookup: "Cached lookup",
  call: "Booked discovery call",
  meeting: "Held meeting",
};

function fmtPrice(p: TrackedPriceView): string {
  if (p.price == null) return "Not tracked";
  const sym = p.currency === "GBP" ? "£" : "$";
  const num = p.price >= 1
    ? p.price.toLocaleString("en-US", { maximumFractionDigits: 2 })
    : String(Math.round(p.price * 10000) / 10000);
  return `${sym}${num}`;
}

const TIER_STYLE: Record<string, string> = {
  fresh: "text-emerald-700",
  aging: "text-amber-700",
  stale: "text-red-700",
};
const TIER_LABEL: Record<string, string> = { fresh: "Fresh", aging: "Aging", stale: "Stale" };

const STATUS_STYLE: Record<string, string> = {
  researched: "bg-cream-dark/70 text-ink",
  contacted: "bg-[#fdf3d7] text-ink",
  replied: "bg-[#e3f2e5] text-ink",
  connected: "bg-[#e3f2e5] text-ink",
};

export default function VendorTracking({ vendors }: { vendors: TrackedVendorView[] }) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"all" | "data" | "outcome">("all");
  const [status, setStatus] = useState("all");
  const [action, setAction] = useState("all");
  const [open, setOpen] = useState<string | null>(null);

  const totals = useMemo(() => {
    const prices = vendors.flatMap((v) => v.prices);
    return {
      vendors: vendors.length,
      prices: prices.length,
      unpriced: prices.filter((p) => p.price == null).length,
      stale: prices.filter((p) => p.tier === "stale").length,
    };
  }, [vendors]);

  const filtered = useMemo(() => vendors.filter((v) => {
    if (kind !== "all" && v.kind !== kind) return false;
    if (status !== "all" && v.pipelineStatus !== status) return false;
    if (action !== "all" && !v.prices.some((p) => p.actionKey === action)) return false;
    if (query && !`${v.vendor} ${v.sells}`.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  }), [vendors, kind, status, action, query]);

  const selectCls = "h-8 rounded-md border border-line bg-white px-2 text-sm outline-none focus:border-[#b9b7b0]";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
        <span className="rounded-full bg-cream px-3 py-1 ring-1 ring-line"><b className="text-ink">{totals.vendors}</b> vendors tracked</span>
        <span className="rounded-full bg-cream px-3 py-1 ring-1 ring-line"><b className="text-ink">{totals.prices}</b> prices</span>
        <span className="rounded-full bg-cream px-3 py-1 ring-1 ring-line"><b className="text-ink">{totals.unpriced}</b> not priced yet</span>
        <span className="rounded-full bg-cream px-3 py-1 ring-1 ring-line"><b className="text-ink">{totals.stale}</b> stale (&gt;90 days)</span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search vendors…"
          className="h-8 w-52 rounded-md border border-line bg-white px-2.5 text-sm outline-none focus:border-[#b9b7b0]" />
        <div className="flex overflow-hidden rounded-md border border-line">
          {(["all", "data", "outcome"] as const).map((k) => (
            <button key={k} onClick={() => setKind(k)}
              className={`px-3 py-1.5 text-sm font-medium capitalize ${kind === k ? "bg-ink text-white" : "bg-white hover:bg-cream"}`}>{k === "all" ? "All vendors" : k}</button>
          ))}
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={selectCls} aria-label="Pipeline status">
          <option value="all">Any status</option>
          <option value="researched">Researched</option>
          <option value="contacted">Contacted</option>
          <option value="replied">Replied</option>
          <option value="connected">Connected</option>
        </select>
        <select value={action} onChange={(e) => setAction(e.target.value)} className={selectCls} aria-label="Action">
          <option value="all">Any action</option>
          {Object.entries(ACTION_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl bg-white ring-1 ring-line">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-line text-left text-xs font-medium text-ink-soft">
            <th className="px-5 py-3">Vendor</th>
            <th className="px-5 py-3">What they sell</th>
            <th className="px-5 py-3">Resale / white-label</th>
            <th className="px-5 py-3">Status</th>
            <th className="px-5 py-3">Prices</th>
            <th className="px-5 py-3">Oldest source</th>
            <th className="px-5 py-3" />
          </tr></thead>
          <tbody>
            {filtered.map((v) => (
              <Fragment key={v.vendor}>
                <tr className="cursor-pointer border-b border-line/60 hover:bg-cream/60" onClick={() => setOpen(open === v.vendor ? null : v.vendor)}>
                  <td className="px-5 py-3">
                    <span className="font-semibold">{v.vendor}</span>{" "}
                    <span className={`ml-1 rounded px-1.5 py-0.5 text-[11px] font-medium ${v.kind === "data" ? "bg-cream-dark/70" : "bg-[#eef0fe]"}`}>{v.kind}</span>
                  </td>
                  <td className="max-w-[300px] px-5 py-3 text-ink-soft">{v.sells}</td>
                  <td className="max-w-[260px] px-5 py-3 text-ink-soft">{v.resale.split(" — ")[0]}</td>
                  <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${STATUS_STYLE[v.pipelineStatus] ?? "bg-cream"}`}>{v.pipelineStatus}</span></td>
                  <td className="px-5 py-3">{v.prices.length} tracked{v.prices.some((p) => p.price == null) ? ` · ${v.prices.filter((p) => p.price == null).length} unpriced` : ""}</td>
                  <td className={`px-5 py-3 font-medium ${TIER_STYLE[v.worstTier]}`}>{v.oldestAgeDays}d · {TIER_LABEL[v.worstTier]}</td>
                  <td className="px-5 py-3 text-ink-soft">{open === v.vendor ? "▾" : "▸"}</td>
                </tr>
                {open === v.vendor && (
                  <tr key={`${v.vendor}-detail`} className="border-b border-line/60 bg-cream/40">
                    <td colSpan={7} className="px-5 py-4">
                      <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
                        {v.links.map((l) => (
                          <a key={l.label} href={l.url} target="_blank" rel="noreferrer" className="font-medium text-accent-dark underline-offset-2 hover:underline">{l.label} ↗</a>
                        ))}
                      </div>
                      <div className="mt-3 grid gap-3 text-sm md:grid-cols-3">
                        <div><div className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Markets</div><div className="mt-0.5">{v.markets || "—"}</div></div>
                        <div><div className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Resale / white-label</div><div className="mt-0.5">{v.resale}</div></div>
                        <div><div className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Guarantee / window</div><div className="mt-0.5">{v.guaranteeTerms || "—"}</div></div>
                      </div>
                      {v.notes && <p className="mt-3 text-sm text-ink-soft">{v.notes}</p>}
                      <table className="mt-4 w-full overflow-hidden rounded-xl bg-white text-sm ring-1 ring-line">
                        <thead><tr className="border-b border-line text-left text-xs font-medium text-ink-soft">
                          <th className="px-4 py-2.5">Service</th>
                          <th className="px-4 py-2.5">Their price</th>
                          <th className="px-4 py-2.5">Cost (credits)</th>
                          <th className="px-4 py-2.5">Model</th>
                          <th className="px-4 py-2.5">We sell at</th>
                          <th className="px-4 py-2.5">We sell (credits)</th>
                          <th className="px-4 py-2.5">Margin</th>
                          <th className="px-4 py-2.5">Source</th>
                          <th className="px-4 py-2.5">Date</th>
                        </tr></thead>
                        <tbody>
                          {v.prices.map((p) => (
                            <tr key={p.service} className="border-b border-line/50 align-top">
                              <td className="px-4 py-2.5 font-medium">{p.service}{p.priceNote && <div className="mt-0.5 max-w-[340px] text-xs font-normal text-ink-soft">{p.priceNote}</div>}</td>
                              <td className="whitespace-nowrap px-4 py-2.5 font-semibold">{fmtPrice(p)}</td>
                              <td className="whitespace-nowrap px-4 py-2.5 font-semibold">{p.costCredits != null ? `${p.costCreditsApprox ? "≈" : ""}${p.costCredits.toLocaleString("en-US")} cr` : "—"}</td>
                              <td className="whitespace-nowrap px-4 py-2.5 text-ink-soft">{p.pricingModel}</td>
                              <td className="whitespace-nowrap px-4 py-2.5">{p.sellUsd != null ? `$${p.sellUsd.toLocaleString("en-US")}` : "—"}</td>
                              <td className="whitespace-nowrap px-4 py-2.5 font-semibold">{p.sellCredits != null ? `${p.sellCredits.toLocaleString("en-US")} cr` : "—"}</td>
                              <td className="whitespace-nowrap px-4 py-2.5">{p.margin != null ? `${p.marginApprox ? "≈" : ""}${p.margin}%` : p.sellUsd != null && !p.sellable ? "not on sale" : "—"}</td>
                              <td className="max-w-[220px] px-4 py-2.5 text-xs text-ink-soft">{p.source}</td>
                              <td className="whitespace-nowrap px-4 py-2.5"><span className="text-xs">{p.sourceDateLabel}</span> <span className={`text-xs font-medium ${TIER_STYLE[p.tier]}`}>({p.ageDays}d · {TIER_LABEL[p.tier]})</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={7} className="px-5 py-8 text-center text-ink-soft">No vendors match these filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-ink-soft">
        Read-only tracking. Prices enter from the research files (price book, supplier map, sweeps) — each row shows its source and the
        date it was captured; rows older than 90 days are flagged stale and drop out of routing until re-verified. Margins are computed
        against our decided sell prices in lib/pricing.ts and are shown for orientation only. Credits use 1 credit = $0.10; a
        non-USD cost converts only via a USD equivalent stated in a research source for the same service (marked ≈) — no FX rate is ever
        guessed. Unpriced rows stay “Not tracked” until a supplier replies.
      </p>
    </div>
  );
}
