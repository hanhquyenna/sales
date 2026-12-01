import { ensureVendorDefaults, SUPPORTED_ACCOUNT_VENDORS, CLAY_VENDOR } from "@/lib/vendors";
import { ensureVendorTracking, sellInfoFor, marginPct, freshnessOf, costCreditsFor, costUsdFor, TRACKED_VENDORS, CONNECTION_PROVIDER_KEY, connectionStatusFor, keyStatusFor } from "@/lib/vendor-tracking";
import { ACTIONS, UPGRADES, CREDIT_USD, type ActionKey } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { getAllChainSteps } from "@/lib/router/chain-store";
import { KEYLESS_VENDOR, type ChainStep } from "@/lib/router/chains";
import { parseActionHealth } from "@/lib/router/types";
import AdminVendors, {
  type ActionSectionView,
  type AdminAccountView,
  type OutcomeSectionView,
  type ServicePriceView,
  type SupportedVendorView,
  type VendorBlockView,
} from "@/components/app/AdminVendors";
import VendorTracking, { type TrackedVendorView } from "@/components/app/VendorTracking";

export const dynamic = "force-dynamic";

// ONE page for vendors + routing (AUD-249 + the 1 Dec 12:43 merge
// amendment; the old /admin/waterfalls page is gone and AUD-251 is
// closed by construction):
//  1) PER-ACTION SECTIONS (top) — for each action, the vendor chain
//     in the engine's real order, read from the ActionChain table the
//     engine itself reads. Two layers per section: ROUTING (order
//     between vendors, editable here) and FALLBACK (order between
//     accounts inside one vendor — the account stack). Outcome
//     actions (booked call / held meeting) list their suppliers from
//     the tracked registry — they have no router chain.
//  2) NOT ROUTED — accounts whose vendor sits in no chain.
//  3) TRACKING (bottom, read-only) — the price book: what every
//     vendor sells, price per unit, terms, source + freshness.

const VENDOR_LOGOS: Record<string, string> = {
  Icypeas: "/logos/icypeas.png",
  LeadMagic: "/logos/leadmagic.svg",
  MillionVerifier: "/logos/millionverifier.png",
  Reoon: "/logos/reoon.png",
  "People Data Labs": "/logos/people-data-labs.png",
  Coresignal: "/logos/coresignal.png",
  Findymail: "/logos/findymail.png",
};

const ACTION_ORDER: ActionKey[] = [
  "find_email",
  "verify_email",
  "find_company",
  "find_people",
  "enrich_person",
  "enrich_company",
  "find_mobile",
];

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

const fmtDate = (d: Date | null): string | null =>
  d ? d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC" : null;

export default async function AdminVendorsPage() {
  await ensureVendorDefaults();
  await ensureVendorTracking();
  const [accounts, profiles, prices, connections, chains, activity] = await Promise.all([
    prisma.vendorAccount.findMany({ orderBy: [{ priority: "asc" }, { createdAt: "asc" }] }),
    prisma.vendorProfile.findMany({ orderBy: [{ kind: "asc" }, { vendor: "asc" }] }),
    prisma.vendorPrice.findMany({ orderBy: [{ vendor: "asc" }, { service: "asc" }] }),
    // Connection key status (AUD-152): provider keys only, never values.
    prisma.connection.findMany({ select: { provider: true } }),
    getAllChainSteps(),
    prisma.routerJob.groupBy({
      by: ["actionKey", "status"],
      where: { status: { in: ["queued", "claimed", "running"] } },
      _count: { _all: true },
    }),
  ]);
  const providersWithKey = new Set(connections.map((c) => c.provider));

  const now = new Date();

  // ---- tracked view (bottom section, unchanged data) ----------------
  const tracked: TrackedVendorView[] = profiles.map((prof) => {
    const rows = prices.filter((p) => p.vendor === prof.vendor);
    const views = rows.map((p) => {
      const sell = sellInfoFor(p.actionKey);
      const fresh = freshnessOf(p.sourceDate, now);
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

  // ---- per-vendor, per-action price facts ---------------------------
  // Cheapest tracked price row per (vendor, action): what routing
  // actually pays, with its source date — the same numbers the
  // tracking section shows, joined to the account stacks.
  interface PriceFact {
    price: number;
    currency: string;
    sourceDateLabel: string;
    service: string;
    costCredits: number | null;
    costCreditsApprox: boolean;
    margin: number | null;
  }
  const priceFact = new Map<string, Map<string, PriceFact>>();
  for (const p of prices) {
    if (p.price == null || !p.actionKey) continue;
    let m = priceFact.get(p.vendor);
    if (!m) { m = new Map(); priceFact.set(p.vendor, m); }
    const prev = m.get(p.actionKey);
    if (prev && prev.price <= p.price) continue;
    const seed = TRACKED_VENDORS.find((v) => v.vendor === p.vendor)?.prices.find((s) => s.service === p.service);
    const costCr = costCreditsFor({ price: p.price, currency: p.currency, usdEquivalent: seed?.usdEquivalent });
    const costUsd = costUsdFor({ price: p.price, currency: p.currency, usdEquivalent: seed?.usdEquivalent });
    const sell = sellInfoFor(p.actionKey);
    m.set(p.actionKey, {
      price: p.price,
      currency: p.currency,
      sourceDateLabel: p.sourceDate.toISOString().slice(0, 10),
      service: p.service,
      costCredits: costCr?.credits ?? null,
      costCreditsApprox: costCr?.approx ?? false,
      margin: costUsd && sell?.sellUsd ? marginPct(costUsd.usd, sell.sellUsd) : null,
    });
  }
  const servicePriceFor = (vendor: string, actionKey: string): ServicePriceView | null => {
    const f = priceFact.get(vendor)?.get(actionKey);
    const def = ACTIONS[actionKey as ActionKey];
    if (!f || !def) return null;
    return {
      actionKey,
      label: def.label,
      costNativeLabel: `${f.currency === "USD" ? "$" : ""}${f.price}${f.currency !== "USD" ? ` ${f.currency}` : ""}`,
      costCredits: f.costCredits,
      costCreditsApprox: f.costCreditsApprox,
      sellCredits: def.sellable ? def.credits : null,
      margin: f.margin,
      sourceDateLabel: f.sourceDateLabel,
    };
  };
  const otherActionsFor = (vendor: string, except: string): string[] => {
    const labels: string[] = [];
    for (const k of priceFact.get(vendor)?.keys() ?? []) {
      if (k === except) continue;
      const def = ACTIONS[k as ActionKey];
      if (def) labels.push(def.label);
    }
    return labels;
  };

  // ---- account views --------------------------------------------------
  const STALE_MS = 24 * 60 * 60 * 1000;
  const cheapestByVendor = new Map<string, Map<string, number>>();
  for (const p of prices) {
    if (p.price == null || !p.actionKey || !(p.actionKey in ACTIONS)) continue;
    let m = cheapestByVendor.get(p.vendor);
    if (!m) { m = new Map(); cheapestByVendor.set(p.vendor, m); }
    const prev = m.get(p.actionKey);
    if (prev == null || p.price < prev) m.set(p.actionKey, p.price);
  }
  const toAccountView = (a: (typeof accounts)[number], stackIndex: number): AdminAccountView => {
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
    const actionHealth = Object.entries(parseActionHealth(a.actionHealth)).map(([action, h]) => ({
      action,
      label: ACTIONS[action as ActionKey]?.label ?? action,
      detail: h.detail,
    }));
    return {
      accountKey: a.accountKey ?? a.id,
      vendor: a.vendor,
      label: a.label,
      enabled: a.enabled,
      stackIndex,
      connectionType: a.connectionType,
      apiKeyRef: a.apiKeyRef,
      sessionRef: a.sessionRef,
      sessionState: a.sessionState,
      sessionDetail: a.sessionDetail,
      sessionCheckedLabel: fmtDate(a.sessionCheckedAt),
      status: a.status,
      statusReason: a.statusReason,
      healthState: a.healthState,
      healthDetail: a.healthDetail,
      healthCheckedLabel: fmtDate(a.healthCheckedAt),
      actionHealth,
      balanceUnit: a.balanceUnit,
      unitSingular: unitSingular(a.balanceUnit || "credits"),
      balanceNative: a.balanceNative,
      freeBalanceNative: a.freeBalanceNative,
      baselineNative: a.balanceBaselineNative,
      freeBaselineNative: a.freeBaselineNative,
      freeUsedNative: a.freeBalanceNative != null && a.freeBaselineNative != null ? Math.max(0, a.freeBaselineNative - a.freeBalanceNative) : null,
      paidOurCredits: toOurCredits(a.balanceNative),
      freeOurCredits: toOurCredits(a.freeBalanceNative),
      paidBaselineOurCredits: toOurCredits(a.balanceBaselineNative),
      freeBaselineOurCredits: toOurCredits(a.freeBaselineNative),
      paidBarPct: barPct(a.balanceNative, a.balanceBaselineNative),
      freeBarPct: barPct(a.freeBalanceNative, a.freeBaselineNative),
      creditsPerNative: a.nativeToUsd != null ? a.nativeToUsd / CREDIT_USD : null,
      usdPerNative: a.nativeToUsd,
      lastSyncedLabel: fmtDate(a.lastSyncedAt),
      syncSource: a.syncSource,
      stale: a.lastSyncedAt ? now.getTime() - a.lastSyncedAt.getTime() > STALE_MS : false,
      badResults: a.badResults,
      freeResetsAtISO: a.freeResetsAt ? a.freeResetsAt.toISOString() : null,
      freeResetsLabel: a.freeResetsAt
        ? a.freeResetsAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
        : null,
      capacities,
    };
  };
  const accountsByVendor = new Map<string, AdminAccountView[]>();
  {
    const grouped = new Map<string, typeof accounts>();
    for (const a of accounts) {
      const list = grouped.get(a.vendor) ?? [];
      list.push(a);
      grouped.set(a.vendor, list);
    }
    for (const [vendor, list] of grouped) {
      accountsByVendor.set(vendor, list.map((a, i) => toAccountView(a, i)));
    }
  }
  const specFor = (vendor: string) => SUPPORTED_ACCOUNT_VENDORS.find((v) => v.vendor === vendor);
  const blockFor = (vendor: string, actionKey: string): VendorBlockView => {
    const spec = specFor(vendor);
    const list = accountsByVendor.get(vendor) ?? [];
    const pooled = list.reduce((s, a) => s + (a.paidOurCredits ?? 0) + (a.freeOurCredits ?? 0), 0);
    const anyPooled = list.some((a) => a.paidOurCredits != null || a.freeOurCredits != null);
    return {
      vendor,
      logo: VENDOR_LOGOS[vendor] ?? null,
      does: spec?.does ?? "",
      connectionType: spec?.connectionType ?? "api_key",
      doors: spec?.doors ?? ["api_key"],
      balanceSync: spec?.balanceSync ?? false,
      multiAccountTerms: spec?.multiAccountTerms ?? "not_tracked",
      multiAccountNote: spec?.multiAccountNote ?? "",
      defaultLabel: spec?.defaultLabel ?? vendor,
      defaultKeyRef: spec?.defaultKeyRef ?? null,
      accounts: list,
      accountCount: list.length,
      connectedCount: list.filter((a) => a.connectionType === "session" ? a.sessionState === "alive" : a.healthState === "healthy").length,
      pooledOurCredits: anyPooled ? Math.round(pooled * 100) / 100 : null,
      servicePrice: servicePriceFor(vendor, actionKey),
      otherActions: otherActionsFor(vendor, actionKey),
    };
  };

  // ---- per-action sections ---------------------------------------------
  const activityFor = (actionKey: string) => {
    let queued = 0;
    let running = 0;
    for (const row of activity) {
      if (row.actionKey !== actionKey) continue;
      if (row.status === "queued") queued += row._count._all;
      else running += row._count._all;
    }
    return { queued, running };
  };
  const supportedApiVendors = SUPPORTED_ACCOUNT_VENDORS.filter((v) => v.connectionType === "api_key");
  const sections: ActionSectionView[] = ACTION_ORDER.map((actionKey) => {
    const def = ACTIONS[actionKey];
    const steps = (chains[actionKey] ?? []) as ChainStep[];
    const inChain = new Set(steps.map((s) => s.vendor));
    const blocks = steps.map((step) => {
      if (step.asyncOnly) {
        // The keyless step is served by the Clay session accounts.
        const clay = blockFor(CLAY_VENDOR, actionKey);
        return {
          ...clay,
          vendor: step.vendor,
          displayVendor: CLAY_VENDOR,
          pool: step.pool,
          confirmed: step.confirmed !== false,
          asyncOnly: true,
        };
      }
      return {
        ...blockFor(step.vendor, actionKey),
        displayVendor: step.vendor,
        pool: step.pool,
        confirmed: step.confirmed !== false,
        asyncOnly: false,
      };
    });
    // Add-vendor candidates: registry vendors with a tracked price
    // for this action (a router adapter exists for each of them)
    // that are not already in the chain. They join as trial steps.
    const candidates = supportedApiVendors
      .filter((v) => !inChain.has(v.vendor) && priceFact.get(v.vendor)?.has(actionKey))
      .map((v) => ({ vendor: v.vendor, does: v.does }));
    return {
      actionKey,
      label: def.label,
      sellCredits: def.sellable ? def.credits : null,
      sellable: def.sellable,
      editable: steps.length > 0,
      activity: activityFor(actionKey),
      steps: blocks,
      candidates,
    };
  });

  // ---- not routed -------------------------------------------------------
  const chainedVendors = new Set<string>();
  for (const steps of Object.values(chains)) for (const s of steps as ChainStep[]) chainedVendors.add(s.vendor);
  const notRouted: VendorBlockView[] = [];
  for (const vendor of accountsByVendor.keys()) {
    if (chainedVendors.has(vendor) || vendor === CLAY_VENDOR) continue;
    const prof = profiles.find((p) => p.vendor === vendor);
    notRouted.push({
      ...blockFor(vendor, ""),
      reason: prof?.resale === "Banned"
        ? `Not routed — ${vendor}'s terms ban resale, so it sits in no chain`
        : "Not in any routing chain",
    });
  }

  // ---- outcome sections ---------------------------------------------------
  const outcomeSections: OutcomeSectionView[] = (["call", "meeting"] as const).map((key) => {
    const up = UPGRADES[key];
    const suppliers = tracked
      .filter((t) => t.kind === "outcome")
      .map((t) => {
        const rows = t.prices.filter((p) => p.actionKey === key);
        return rows.length ? { vendor: t.vendor, markets: t.markets, guaranteeTerms: t.guaranteeTerms, billingTrigger: t.billingTrigger, pipelineStatus: t.pipelineStatus, prices: rows } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x != null);
    return { actionKey: key, label: up.label, sellCredits: up.credits, suppliers };
  });

  const supportedVendors: SupportedVendorView[] = SUPPORTED_ACCOUNT_VENDORS.map((v) => ({
    vendor: v.vendor,
    does: v.does,
    connectionType: v.connectionType,
    doors: v.doors,
    defaultLabel: v.defaultLabel,
    defaultKeyRef: v.defaultKeyRef,
    balanceUnit: v.balanceUnit,
    unitSingular: unitSingular(v.balanceUnit || "credits"),
    nativeToUsd: v.nativeToUsd,
    creditsPerNative: v.nativeToUsd != null ? v.nativeToUsd / CREDIT_USD : null,
    balanceSync: v.balanceSync,
    multiAccountTerms: v.multiAccountTerms,
    multiAccountNote: v.multiAccountNote,
    actions: [...(cheapestByVendor.get(v.vendor) ?? new Map<string, number>()).entries()]
      .filter(([, price]) => price > 0)
      .map(([actionKey, priceUsd]) => ({
        actionKey,
        short: ACTION_SHORT[actionKey] ?? ACTIONS[actionKey as ActionKey].label,
        priceUsd,
      })),
  }));
  const usedKeyRefs = accounts.map((a) => a.apiKeyRef).filter((x): x is string => !!x);
  const totalAccounts = accounts.length;
  const totalConnected = accounts.filter((a) => a.connectionType === "session" ? a.sessionState === "alive" : a.healthState === "healthy").length;
  void KEYLESS_VENDOR;

  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-tight">Vendors</h1>
      <p className="mt-1 max-w-3xl text-sm text-ink-soft">
        One page for routing and accounts: per action, the vendor chain the router runs — in order — and,
        inside each vendor, its accounts in fallback order. {totalAccounts} accounts · {totalConnected} connected.
      </p>

      <div className="mt-6">
        <AdminVendors sections={sections} notRouted={notRouted} outcomeSections={outcomeSections} supportedVendors={supportedVendors} usedKeyRefs={usedKeyRefs} />
      </div>

      <h2 className="mt-12 text-lg font-semibold">Vendor tracking</h2>
      <p className="mt-1 text-sm text-ink-soft">What each vendor sells, their price per unit, their terms and where each price came from.</p>
      <div className="mt-3">
        <VendorTracking vendors={tracked} />
      </div>
    </div>
  );
}
