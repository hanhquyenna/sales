import { ensureVendorDefaults, DEFAULT_WATERFALLS } from "@/lib/vendors";
import { prisma } from "@/lib/prisma";
import AdminWaterfalls from "@/components/app/AdminWaterfalls";

export const dynamic = "force-dynamic";

export default async function AdminWaterfallsPage() {
  await ensureVendorDefaults();
  const [cfgs, vendors] = await Promise.all([
    prisma.waterfallConfig.findMany(),
    prisma.vendorAccount.findMany({ select: { vendor: true } }),
  ]);
  const byKey = new Map(cfgs.map((c) => [c.actionKey, JSON.parse(c.vendors) as string[]]));
  const configs = Object.keys(DEFAULT_WATERFALLS).map((actionKey) => ({
    actionKey, vendors: byKey.get(actionKey) ?? DEFAULT_WATERFALLS[actionKey],
  }));
  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-tight">Waterfalls</h1>
      <p className="mt-1 text-sm text-ink-soft">Priority order per action. The run route tries vendors in this order (cache first, always) and charges only on a billable result.</p>
      <div className="mt-5"><AdminWaterfalls configs={configs} allVendors={vendors.map((v) => v.vendor)} /></div>
    </div>
  );
}
