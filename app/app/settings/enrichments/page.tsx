import { prisma } from "@/lib/prisma";
import { getSettingsContext } from "@/lib/settings";
import { ACTIONS, CREDIT_USD, fmtCredits, type ActionKey } from "@/lib/pricing";
import EnrichmentsClient, { type SavedBucket, type PriceRow } from "./EnrichmentsClient";

export const dynamic = "force-dynamic";

// Settings > Enrichments - "Manage saved data" in Clay's language. Every
// billable lookup result is saved per workspace (LookupCache, keyed
// "<actionKey>:<identity>"); a repeat lookup is served from the saved
// result at the action's saved-result price instead of a fresh paid
// lookup. This page reports the real saved rows and clears them for real.

// The actions whose results are saved, in the order the Tools panel
// offers them.
const SAVED_ACTIONS: { key: ActionKey; bucketLabel: string }[] = [
  { key: "find_email", bucketLabel: "Work emails found" },
  { key: "verify_email", bucketLabel: "Email verifications" },
  { key: "enrich_person", bucketLabel: "Person enrichments" },
  { key: "enrich_company", bucketLabel: "Company enrichments" },
];

export default async function EnrichmentsSettingsPage() {
  const ctx = await getSettingsContext();
  if (!ctx) return null;
  const wsId = ctx.workspace.id;

  const rows = await prisma.lookupCache.findMany({
    where: { workspaceId: wsId },
    select: { cacheKey: true },
  });

  const counts = new Map<string, number>();
  for (const r of rows) {
    const actionKey = r.cacheKey.split(":")[0];
    counts.set(actionKey, (counts.get(actionKey) ?? 0) + 1);
  }

  const buckets: SavedBucket[] = SAVED_ACTIONS.map(({ key, bucketLabel }) => {
    const def = ACTIONS[key];
    const count = counts.get(key) ?? 0;
    const savedPrice = def.cachedCredits ?? def.credits;
    return {
      key,
      label: bucketLabel,
      count,
      savedCredits: count * Math.max(0, def.credits - savedPrice),
    };
  });
  const knownKeys = new Set(SAVED_ACTIONS.map((a) => a.key as string));
  let otherCount = 0;
  for (const [k, v] of counts) if (!knownKeys.has(k)) otherCount += v;
  if (otherCount > 0) {
    buckets.push({ key: "other", label: "Other saved lookups", count: otherCount, savedCredits: 0 });
  }

  const totalRows = rows.length;
  const totalSaved = buckets.reduce((sum, b) => sum + b.savedCredits, 0);

  const priceRows: PriceRow[] = SAVED_ACTIONS.map(({ key }) => {
    const def = ACTIONS[key];
    return {
      key,
      label: def.label,
      fresh: def.credits,
      saved: def.cachedCredits ?? def.credits,
    };
  });

  return (
    <EnrichmentsClient
      buckets={buckets}
      totalRows={totalRows}
      totalSavedLabel={fmtCredits(totalSaved)}
      totalSavedUsd={(totalSaved * CREDIT_USD).toFixed(2)}
      priceRows={priceRows}
    />
  );
}
