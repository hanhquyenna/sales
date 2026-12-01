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
  freeAllowance: string;
  pipelineStatus: string;
  notes: string;
  links: Array<{ label: string; url: string }>;
  prices: TrackedPriceView[];
  billingTrigger: string;
  paymentTiming: string;
  fixedFees: string;
  minimumCommitment: string;
  contactEmail: string;
  intakeMethod: string;
  paymentShort: string;
  paymentTermsSource: string;
  paymentTermsDateLabel: string | null;
  // Connection (AUD-152): method + account/email are seeded from the
  // research files; status + key status are computed at render time.
  connectionMethod: string;
  connectionAccount: string;
  connectionStatus: "Connected" | "Manual" | "Not configured";
  keyStatus: "Has key" | "Not configured";
  connectionSource: string;
  connectionDateLabel: string | null;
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
  // AUD-215: EUR (14 rows) and SAR (1 row) used to render with a "$" prefix.
  const sym = ({ USD: "$", GBP: "£", EUR: "€", SAR: "SAR " } as Record<string, string>)[p.currency] ?? `${p.currency} `;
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

// Status pills: saturated tint + dark text + a dot, so the pipeline state
// reads at a glance instead of washing into the row.
const STATUS_STYLE: Record<string, string> = {
  researched: "bg-[#e8e6e1] text-[#44403c]",
  contacted: "bg-[#fcefc7] text-[#7a5a00]",
  replied: "bg-[#d9ebd9] text-[#1e5b24]",
  connected: "bg-[#cde7d2] text-[#14532d]",
};
const STATUS_DOT: Record<string, string> = {
  researched: "bg-[#78716c]",
  contacted: "bg-[#d97706]",
  replied: "bg-[#2f9e44]",
  connected: "bg-[#15803d]",
};

// Connection status: the same dot + text treatment as the pipeline
// pills, in the same neutral palette — green only for a stored key.
const CONNECTION_DOT: Record<string, string> = {
  Connected: "bg-[#15803d]",
  Manual: "bg-[#d97706]",
  "Not configured": "bg-[#a8a29e]",
};
const CONNECTION_TEXT: Record<string, string> = {
  Connected: "text-[#14532d]",
  Manual: "text-[#7a5a00]",
  "Not configured": "text-[#78716c]",
};

function Chevron({ openState }: { openState: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden
      className={`shrink-0 text-ink-soft transition-transform duration-200 ${openState ? "rotate-90" : ""}`}>
      <path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// One labelled fact in the expanded detail. An empty value renders as
// "Not tracked" — the research files have nothing for it, and the
// tracking layer never invents terms.
function Term({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{label}</div>
      <div className="mt-0.5">{value || <span className="text-[#a8a49c]">Not tracked</span>}</div>
    </div>
  );
}

// A labelled link in the expanded detail; a missing link is "Not tracked".
function LinkTerm({ label, link }: { label: string; link?: { label: string; url: string } }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{label}</div>
      <div className="mt-0.5">
        {link ? <a href={link.url} target="_blank" rel="noreferrer" className="font-medium text-accent-dark underline-offset-2 hover:underline">{link.url.replace(/^https?:\/\//, "").replace(/\/$/, "")} ↗</a> : <span className="text-[#a8a49c]">Not tracked</span>}
      </div>
    </div>
  );
}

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
        <div className="max-h-[72vh] overflow-y-auto">
        <table className="w-full table-fixed text-sm">
          <colgroup>
            <col className="w-[165px]" /><col className="w-[185px]" /><col className="w-[105px]" />
            <col className="w-[125px]" /><col className="w-[155px]" /><col className="w-[140px]" />
            <col className="w-[105px]" /><col className="w-[120px]" /><col /><col className="w-[40px]" />
          </colgroup>
          <thead><tr className="border-b border-line text-left text-xs font-medium text-ink-soft">
            <th className="sticky top-0 z-10 bg-white px-5 py-3">Vendor</th>
            <th className="sticky top-0 z-10 bg-white px-5 py-3">What they sell</th>
            <th className="sticky top-0 z-10 bg-white px-5 py-3">Markets</th>
            <th className="sticky top-0 z-10 bg-white px-5 py-3">Resale / white-label</th>
            <th className="sticky top-0 z-10 bg-white px-5 py-3">Payment terms</th>
            <th className="sticky top-0 z-10 bg-white px-5 py-3">Connection</th>
            <th className="sticky top-0 z-10 bg-white px-5 py-3">Status</th>
            <th className="sticky top-0 z-10 bg-white px-5 py-3">Prices</th>
            <th className="sticky top-0 z-10 whitespace-nowrap bg-white px-5 py-3">Oldest source</th>
            <th className="sticky top-0 z-10 bg-white px-5 py-3" />
          </tr></thead>
          <tbody>
            {filtered.map((v, i) => (
              <Fragment key={v.vendor}>
                <tr className={`cursor-pointer border-b border-line ${i % 2 ? "bg-[#f7f7f7]" : "bg-white"} hover:bg-[#ececea]`}
                  onClick={() => setOpen(open === v.vendor ? null : v.vendor)}>
                  <td className="whitespace-nowrap px-5 py-4">
                    <span className="font-semibold">{v.vendor}</span>{" "}
                    <span className={`ml-1 rounded px-1.5 py-0.5 text-[11px] font-medium ${v.kind === "data" ? "bg-cream-dark/70" : "bg-[#eef0fe]"}`}>{v.kind}</span>
                  </td>
                  <td className="max-w-[240px] truncate px-5 py-4 text-ink-soft" title={v.sells}>{v.sells}</td>
                  <td className="max-w-[150px] truncate px-5 py-4" title={v.markets || undefined}>
                    {v.markets || <span className="text-[#a8a49c]">Not tracked</span>}
                  </td>
                  <td className="max-w-[170px] truncate px-5 py-4 text-ink-soft" title={v.resale.split(" — ")[0]}>{v.resale.split(" — ")[0]}</td>
                  <td className="max-w-[180px] truncate px-5 py-4" title={v.paymentShort || undefined}>
                    {v.paymentShort || <span className="text-[#a8a49c]">Not tracked</span>}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <div className="font-medium">{v.connectionMethod || <span className="font-normal text-[#a8a49c]">Not tracked</span>}</div>
                    <div className={`mt-0.5 flex items-center gap-1.5 text-xs font-medium ${CONNECTION_TEXT[v.connectionStatus]}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${CONNECTION_DOT[v.connectionStatus]}`} />
                      {v.connectionStatus}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${STATUS_STYLE[v.pipelineStatus] ?? "bg-cream"}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[v.pipelineStatus] ?? "bg-ink-soft"}`} />
                      {v.pipelineStatus}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">{v.prices.length} tracked{v.prices.some((p) => p.price == null) ? ` · ${v.prices.filter((p) => p.price == null).length} unpriced` : ""}</td>
                  <td className={`whitespace-nowrap px-5 py-4 font-medium ${TIER_STYLE[v.worstTier]}`}>{v.oldestAgeDays}d · {TIER_LABEL[v.worstTier]}</td>
                  <td className="px-5 py-4"><Chevron openState={open === v.vendor} /></td>
                </tr>
                {open === v.vendor && (
                  <tr key={`${v.vendor}-detail`} className="border-b border-line bg-[#fafafa]">
                    <td colSpan={10} className="px-5 py-5">
                      <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
                        {v.links.map((l) => (
                          <a key={l.label} href={l.url} target="_blank" rel="noreferrer" className="font-medium text-accent-dark underline-offset-2 hover:underline">{l.label} ↗</a>
                        ))}
                      </div>
                      <p className="mt-3 text-sm"><span className="font-semibold">What they sell:</span> {v.sells}</p>
                      <div className="mt-3 grid gap-3 text-sm md:grid-cols-3">
                        <Term label="Markets" value={v.markets} />
                        <Term label="Resale / white-label" value={v.resale} />
                        <Term label="Guarantee / window" value={v.guaranteeTerms} />
                        <Term label="Free / trial capacity" value={v.freeAllowance} />
                      </div>
                      <div className="mt-4 border-t border-line pt-4">
                        <div className="text-xs font-semibold uppercase tracking-wide text-ink">Payment terms</div>
                        <div className="mt-2 grid gap-3 text-sm md:grid-cols-3">
                          <Term label="Billing trigger" value={v.billingTrigger} />
                          <Term label="Payment timing" value={v.paymentTiming} />
                          <Term label="Fixed / setup fees" value={v.fixedFees} />
                          <Term label="Minimum commitment" value={v.minimumCommitment} />
                          <Term label="Contact for orders" value={v.contactEmail} />
                          <Term label="Intake method" value={v.intakeMethod} />
                        </div>
                        {v.paymentTermsSource && (
                          <p className="mt-2 text-xs text-ink-soft">Terms source: {v.paymentTermsSource}{v.paymentTermsDateLabel ? ` · ${v.paymentTermsDateLabel}` : ""}</p>
                        )}
                      </div>
                      <div className="mt-4 border-t border-line pt-4">
                        <div className="text-xs font-semibold uppercase tracking-wide text-ink">Connection</div>
                        <div className="mt-2 grid gap-3 text-sm md:grid-cols-3">
                          <Term label="Method" value={v.connectionMethod} />
                          <Term label="Account / email" value={v.connectionAccount} />
                          <Term label="Key status" value={v.keyStatus} />
                          <Term label="Status" value={v.connectionStatus} />
                          <LinkTerm label="Dashboard" link={v.links.find((l) => l.label === "Dashboard")} />
                          <LinkTerm label="API docs" link={v.links.find((l) => l.label === "API / docs")} />
                          <LinkTerm label="Pricing" link={v.links.find((l) => l.label === "Pricing")} />
                        </div>
                        {v.connectionSource && (
                          <p className="mt-2 text-xs text-ink-soft">Connection source: {v.connectionSource}{v.connectionDateLabel ? ` · ${v.connectionDateLabel}` : ""} · Key status reads “Has key” only when a key is actually stored under Settings → Connections; no key value is ever shown here.</p>
                        )}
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
              <tr><td colSpan={10} className="px-5 py-8 text-center text-ink-soft">No vendors match these filters.</td></tr>
            )}
          </tbody>
        </table>
        </div>
      </div>
      <p className="mt-3 text-xs text-ink-soft">
        Read-only tracking. Prices enter from the research files (price book, supplier map, sweeps) — each row shows its source and the
        date it was captured; rows older than 90 days are flagged stale and drop out of routing until re-verified. Payment terms, markets,
        order contacts and intake methods are tracked the same way, per vendor, and stay “Not tracked” where the research files have
        nothing. Connection shows how an order reaches each vendor and whether a key is stored for it: “Has key” appears only when a key
        is actually saved under Settings → Connections, and the account, method and links come from the research files — “Not tracked”
        where nothing is on disk. Margins are computed
        against our decided sell prices in lib/pricing.ts and are shown for orientation only. Credits use 1 credit = $0.10; a
        non-USD cost converts only via a USD equivalent stated in a research source for the same service (marked ≈) — no FX rate is ever
        guessed. Unpriced rows stay “Not tracked” until a supplier replies.
      </p>
    </div>
  );
}
