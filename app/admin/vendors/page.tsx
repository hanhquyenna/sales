import { ensureVendorDefaults } from "@/lib/vendors";
import { prisma } from "@/lib/prisma";
import AdminVendors from "@/components/app/AdminVendors";

export const dynamic = "force-dynamic";

export default async function AdminVendorsPage() {
  await ensureVendorDefaults();
  const vendors = await prisma.vendorAccount.findMany({ orderBy: { vendor: "asc" } });
  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-tight">Vendor accounts</h1>
      <p className="mt-1 text-sm text-ink-soft">The supplier layer reads enabled flags from here - no code change needed to switch a vendor off.</p>
      <div className="mt-5">
        <AdminVendors vendors={vendors.map((v) => ({ vendor: v.vendor, label: v.label, enabled: v.enabled, apiKeyRef: v.apiKeyRef, monthlyCreditsBalance: v.monthlyCreditsBalance }))} />
      </div>
    </div>
  );
}
