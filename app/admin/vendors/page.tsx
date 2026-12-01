import { ensureVendorDefaults, SUPPORTED_ACCOUNT_VENDORS } from "@/lib/vendors";
import { ensureVendorTracking, sellInfoFor, marginPct, freshnessOf, costCreditsFor, costUsdFor, TRACKED_VENDORS, CONNECTION_PROVIDER_KEY, connectionStatusFor, keyStatusFor } from "@/lib/vendor-tracking";
import { ACTIONS, CREDIT_USD, type ActionKey } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import AdminAccounts, { type AdminAccountView, type SupportedVendorView } from "@/components/app/AdminAccounts";
import VendorTracking, { type TrackedVendorView } from "@/components/app/VendorTracking";

export const dynamic = "force-dynamic";

// Two layers on one page, deliberately kept apart:
//  1) LIVE CONFIGURATION (top) — the operational VendorAccount table
//     the router actually reads at run time: one card per account with
//     its balance in native units AND BeeBlast credits, quota bar, key
//     env ref and status, plus the add-account flow.
//  2) TRACKING (below, read-only) — what every vendor sells, their
//     price per unit, terms, pipeline status, and how fresh each price
//     is. Seeded from the research files; this is the in-app mirror of
//     the Baserow research base and the data routing reads.
export default async function AdminVendorsPage() {
  await ensureVendorDefaults();
  await ensureVendorTracking();
  const [accounts, profiles, prices, connections] = await Promise.all([
    prisma.vendorAccount.findMany({ orderBy: { vendor: "asc" } }),
    prisma.vendorProfile.findMany({ orderBy: [{ kind: "asc" }, { vendor: "asc" }] }),
    prisma.vendorPrice.findMany({ orderBy: [{ vendor: "asc" }, { service: "asc" }] }),
    // Connection key status (AUD-152): "Has key" only when a Connection
    // row is actually stored for the vendor's provider key. The query
    // reads provider keys only — never a secret value.
    prisma.connection.findMany({ select: { provider: true } }),
  ]);
  const providersWithKey = new Set(connections.map((c) => c.provider));

  const now = new Date();
  const tracked: TrackedVendorView[] = profiles.map((prof) => {
    const rows = prices.filter((p) => p.vendor === prof.vendor);
    const views = rows.map((p) => {
      const sell = sellInfoFor(p.actionKey);
      const fresh = freshnessOf(p.sourceDate, now);
      // Credits view (§3c): the seed carries a source-stated USD equivalent
      // for the one non-USD price (Arbyn UK £150 → US $200); without it the
      // credits cell stays empty rather than guessing an FX rate.
      const seed = TRACKED_VENDORS.find((v) => v.vendor === prof.vendor)?.prices.find((s) => s.service === p.service);
      const costCr = costCreditsFor({ price: p.price, currency: p.currency, usdEquivalent: seed?.usdEquivalent });
      const costUsd = costUsdFor({ price: p.price, currency: p.currency, usdEquivalent: seed?.usdEquivalent });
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
        sellCredits: sell?.sellCredits ?? null,
        sellable: sell?.sellable ?? true,
        costCredits: costCr?.credits ?? null,
        costCreditsApprox: costCr?.approx ?? false,
        margin: costUsd && sell?.sellUsd ? marginPct(costUsd.usd, sell.sellUsd) : null,
        marginApprox: costUsd?.approx ?? false,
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
    // Connection status is computed here, never seeded: a stored key is
    // the only thing that makes a vendor "Connected"; email/brief ordering
    // with no API is "Manual"; everything else is "Not configured".
    const providerKey = CONNECTION_PROVIDER_KEY[prof.vendor];
    const hasKey = providerKey ? providersWithKey.has(providerKey) : false;
    return {
      vendor: prof.vendor, kind: prof.kind as "data" | "outcome", sells: prof.sells,
      markets: prof.markets, resale: prof.resale, guaranteeTerms: prof.guaranteeTerms,
      freeAllowance: prof.freeAllowance,
      pipelineStatus: prof.pipelineStatus, notes: prof.notes, links, prices: views,
      billingTrigger: prof.billingTrigger, paymentTiming: prof.paymentTiming,
      fixedFees: prof.fixedFees, minimumCommitment: prof.minimumCommitment,
      contactEmail: prof.contactEmail, intakeMethod: prof.intakeMethod,
      paymentShort: prof.paymentShort, paymentTermsSource: prof.paymentTermsSource,
      paymentTermsDateLabel: prof.paymentTermsDate ? prof.paymentTermsDate.toISOString().slice(0, 10) : null,
      connectionMethod: prof.connectionMethod, connectionAccount: prof.connectionAccount,
      connectionStatus: connectionStatusFor(prof.connectionMethod, hasKey),
      keyStatus: keyStatusFor(hasKey),
      connectionSource: prof.connectionSource,
      connectionDateLabel: prof.connectionDate ? prof.connectionDate.toISOString().slice(0, 10) : null,
      worstTier: worst as TrackedVendorView["worstTier"],
      oldestAgeDays: ages.length ? Math.max(...ages) : 0,
    };
  });

  // ---- Live configuration: ACCOUNT-level router view (router core).
  // Balances convert native → USD via the account's tracked nativeToUsd,
  // then to OUR credits at CREDIT_USD. Capacity per action = balance USD
  // ÷ the tracked per-action price. The quota bar is remaining vs the
  // last-sync baseline. Anything untracked stays null and renders as
  // "Not tracked" — never an invented number.
  const STALE_MS = 24 * 60 * 60 * 1000;
  const ACTION_SHORT: Record<string, string> = {
    find_company: "company finds",
    find_people: "people finds",
    find_email: "email finds",
    verify_email: "email verifications",
    enrich_person: "person enrichments",
    enrich_company: "company enrichments",
    find_mobile: "mobile number finds",
    cached_lookup: "cached lookups",
  };
  const unitSingular = (unit: string): string =>
    unit === "credits" ? "credit" : unit === "verifications" ? "verification" : unit.replace(/s$/, "");
  // Cheapest tracked price per action, per vendor — one computation
  // feeding both the account capacity chips and the add-account panel's
  // "what it buys" preview.
  const cheapestByVendor = new Map<string, Map<string, number>>();
  for (const p of prices) {
    if (p.price == null || !p.actionKey || !(p.actionKey in ACTIONS)) continue;
    let m = cheapestByVendor.get(p.vendor);
    if (!m) { m = new Map(); cheapestByVendor.set(p.vendor, m); }
    const prev = m.get(p.actionKey);
    if (prev == null || p.price < prev) m.set(p.actionKey, p.price);
  }
  const accountViews: AdminAccountView[] = accounts.map((a) => {
    const toOurCredits = (native: number | null): number | null =>
      native != null && a.nativeToUsd != null ? Math.round(((native * a.nativeToUsd) / CREDIT_USD) * 100) / 100 : null;
    const barPct = (remaining: number | null, baseline: number | null): number | null =>
      remaining != null && baseline != null && baseline > 0 ? Math.max(0, Math.min(100, (remaining / baseline) * 100)) : null;
    const paidUsd = a.balanceNative != null && a.nativeToUsd != null ? a.balanceNative * a.nativeToUsd : null;
    const freeUsd = a.freeBalanceNative != null && a.nativeToUsd != null ? a.freeBalanceNative * a.nativeToUsd : null;
    const cheapestByAction = cheapestByVendor.get(a.vendor) ?? new Map<string, number>();
    const capacities = [...cheapestByAction.entries()].map(([actionKey, price]) => ({
      actionKey,
      label: ACTIONS[actionKey as ActionKey].label,
      short: ACTION_SHORT[actionKey] ?? ACTIONS[actionKey as ActionKey].label,
      unlimited: price === 0,
      paid: price === 0 ? null : paidUsd != null ? Math.floor(paidUsd / price) : null,
      free: price === 0 ? null : freeUsd != null ? Math.floor(freeUsd / price) : null,
    }));
    return {
      accountKey: a.accountKey ?? a.id,
      vendor: a.vendor,
      label: a.label,
      enabled: a.enabled,
      connectionType: a.connectionType,
      apiKeyRef: a.apiKeyRef,
      sessionRef: a.sessionRef,
      sessionState: a.sessionState,
      sessionDetail: a.sessionDetail,
      sessionCheckedLabel: a.sessionCheckedAt
        ? a.sessionCheckedAt.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC"
        : null,
      status: a.status,
      statusReason: a.statusReason,
      balanceUnit: a.balanceUnit,
      unitSingular: unitSingular(a.balanceUnit || "credits"),
      balanceNative: a.balanceNative,
      freeBalanceNative: a.freeBalanceNative,
      baselineNative: a.balanceBaselineNative,
      freeBaselineNative: a.freeBaselineNative,
      paidOurCredits: toOurCredits(a.balanceNative),
      freeOurCredits: toOurCredits(a.freeBalanceNative),
      paidBaselineOurCredits: toOurCredits(a.balanceBaselineNative),
      freeBaselineOurCredits: toOurCredits(a.freeBaselineNative),
      paidBarPct: barPct(a.balanceNative, a.balanceBaselineNative),
      freeBarPct: barPct(a.freeBalanceNative, a.freeBaselineNative),
      creditsPerNative: a.nativeToUsd != null ? a.nativeToUsd / CREDIT_USD : null,
      usdPerNative: a.nativeToUsd,
      lastSyncedLabel: a.lastSyncedAt
        ? a.lastSyncedAt.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC"
        : null,
      syncSource: a.syncSource,
      stale: a.lastSyncedAt ? now.getTime() - a.lastSyncedAt.getTime() > STALE_MS : false,
      badResults: a.badResults,
      freeResetsLabel: a.freeResetsAt
        ? a.freeResetsAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
        : null,
      capacities,
    };
  });

  const supportedVendors: SupportedVendorView[] = SUPPORTED_ACCOUNT_VENDORS.map((v) => ({
    vendor: v.vendor,
    does: v.does,
    connectionType: v.connectionType,
    defaultLabel: v.defaultLabel,
    defaultKeyRef: v.defaultKeyRef,
    balanceUnit: v.balanceUnit,
    unitSingular: unitSingular(v.balanceUnit || "credits"),
    nativeToUsd: v.nativeToUsd,
    creditsPerNative: v.nativeToUsd != null ? v.nativeToUsd / CREDIT_USD : null,
    actions: [...(cheapestByVendor.get(v.vendor) ?? new Map<string, number>()).entries()]
      .filter(([, price]) => price > 0)
      .map(([actionKey, priceUsd]) => ({
        actionKey,
        short: ACTION_SHORT[actionKey] ?? ACTIONS[actionKey as ActionKey].label,
        priceUsd,
      })),
  }));
  const usedKeyRefs = accounts.map((a) => a.apiKeyRef).filter((x): x is string => !!x);

  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-tight">Vendors</h1>
      <p className="mt-1 max-w-3xl text-sm text-ink-soft">
        Accounts first: every vendor account the router can spend from, what its balance is worth in BeeBlast
        credits, and how much is left. Tracking is below — what each vendor sells, their price per unit, their
        terms and where each price came from.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Router accounts</h2>
      <p className="mt-1 text-sm text-ink-soft">Every account is a route stop with its own balance, key and status. The router drains balances as it calls; bars show what is left against the last recorded total.</p>
      <div className="mt-4">
        <AdminAccounts accounts={accountViews} supportedVendors={supportedVendors} usedKeyRefs={usedKeyRefs} />
      </div>

      <h2 className="mt-12 text-lg font-semibold">Vendor tracking</h2>
      <div className="mt-3">
        <VendorTracking vendors={tracked} />
      </div>
    </div>
  );
}
