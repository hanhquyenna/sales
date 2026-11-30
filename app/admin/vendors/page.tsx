import { ensureVendorDefaults } from "@/lib/vendors";
import { ensureVendorTracking, sellInfoFor, marginPct, freshnessOf } from "@/lib/vendor-tracking";
import { prisma } from "@/lib/prisma";
import AdminVendors from "@/components/app/AdminVendors";
import VendorTracking, { type TrackedVendorView } from "@/components/app/VendorTracking";

export const dynamic = "force-dynamic";

// Two layers on one page, deliberately kept apart:
//  1) TRACKING (read-only) — what every vendor sells, their price per unit,
//     terms, pipeline status, and how fresh each price is. Seeded from the
//     research files; this is the in-app mirror of the Baserow research base
//     and the data routing reads.
//  2) LIVE CONFIGURATION — the operational VendorAccount/WaterfallConfig
//     tables the supplier layer actually reads at run time (enabled flags,
//     API-key env refs, monthly balances).
export default async function AdminVendorsPage() {
  await ensureVendorDefaults();
  await ensureVendorTracking();
  const [accounts, profiles, prices] = await Promise.all([
    prisma.vendorAccount.findMany({ orderBy: { vendor: "asc" } }),
    prisma.vendorProfile.findMany({ orderBy: [{ kind: "asc" }, { vendor: "asc" }] }),
    prisma.vendorPrice.findMany({ orderBy: [{ vendor: "asc" }, { service: "asc" }] }),
  ]);

  const now = new Date();
  const tracked: TrackedVendorView[] = profiles.map((prof) => {
    const rows = prices.filter((p) => p.vendor === prof.vendor);
    const views = rows.map((p) => {
      const sell = sellInfoFor(p.actionKey);
      const fresh = freshnessOf(p.sourceDate, now);
      return {
        service: p.service,
        actionKey: p.actionKey,
        price: p.price,
        currency: p.currency,
        priceNote: p.priceNote,
        pricingModel: p.pricingModel,
        source: p.source,
        sourceDateLabel: p.sourceDate.toISOString().slice(0, 10),
        ageDays: fresh.ageDays,
        tier: fresh.tier,
        sellLabel: sell?.label ?? null,
        sellUsd: sell?.sellUsd ?? null,
        sellable: sell?.sellable ?? true,
        margin: p.price != null && p.currency === "USD" && sell?.sellUsd ? marginPct(p.price, sell.sellUsd) : null,
      };
    });
    const ages = views.map((v) => v.ageDays);
    const worst = views.some((v) => v.tier === "stale") ? "stale" : views.some((v) => v.tier === "aging") ? "aging" : "fresh";
    const links = [
      prof.websiteUrl ? { label: "Website", url: prof.websiteUrl } : null,
      prof.pricingUrl ? { label: "Pricing", url: prof.pricingUrl } : null,
      prof.docsUrl ? { label: "API / docs", url: prof.docsUrl } : null,
      prof.dashboardUrl ? { label: "Dashboard", url: prof.dashboardUrl } : null,
    ].filter((x): x is { label: string; url: string } => x != null);
    return {
      vendor: prof.vendor, kind: prof.kind as "data" | "outcome", sells: prof.sells,
      markets: prof.markets, resale: prof.resale, guaranteeTerms: prof.guaranteeTerms,
      pipelineStatus: prof.pipelineStatus, notes: prof.notes, links, prices: views,
      worstTier: worst as TrackedVendorView["worstTier"],
      oldestAgeDays: ages.length ? Math.max(...ages) : 0,
    };
  });

  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-tight">Vendors</h1>
      <p className="mt-1 max-w-3xl text-sm text-ink-soft">
        Tracking first: what each vendor sells, their price per unit, their terms and where each price came from.
        Live configuration is below — that is the part the supplier layer reads when it runs.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Vendor tracking</h2>
      <div className="mt-3">
        <VendorTracking vendors={tracked} />
      </div>

      <h2 className="mt-10 text-lg font-semibold">Live configuration — supplier layer</h2>
      <p className="mt-1 text-sm text-ink-soft">The supplier layer reads enabled flags from here — no code change needed to switch a vendor off.</p>
      <div className="mt-4">
        <AdminVendors vendors={accounts.map((v) => ({ vendor: v.vendor, label: v.label, enabled: v.enabled, apiKeyRef: v.apiKeyRef, monthlyCreditsBalance: v.monthlyCreditsBalance }))} />
      </div>
    </div>
  );
}
