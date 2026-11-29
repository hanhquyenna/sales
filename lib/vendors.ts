import { prisma } from "./prisma";

// Admin-managed vendor configuration. Defaults are seeded lazily so a fresh
// install works before an admin ever opens /admin.
export const DEFAULT_VENDORS: Array<{ vendor: string; label: string; apiKeyRef: string | null }> = [
  { vendor: "Icypeas", label: "Icypeas — email find (resale allowed)", apiKeyRef: "ICYPEAS_API_KEY" },
  { vendor: "MillionVerifier", label: "MillionVerifier — email verify", apiKeyRef: "MILLIONVERIFIER_API_KEY" },
  { vendor: "Findymail (stub)", label: "Findymail — email find (stub in v1)", apiKeyRef: null },
  { vendor: "People Data Labs", label: "People Data Labs — enrich (resale-display)", apiKeyRef: null },
];

export const DEFAULT_WATERFALLS: Record<string, string[]> = {
  find_email: ["Icypeas", "Findymail (stub)"],
  verify_email: ["MillionVerifier"],
  enrich_person: ["People Data Labs"],
  enrich_company: ["People Data Labs"],
  find_company: ["Icypeas"],
  find_people: ["Icypeas"],
};

export async function ensureVendorDefaults(): Promise<void> {
  for (const v of DEFAULT_VENDORS) {
    await prisma.vendorAccount.upsert({
      where: { vendor: v.vendor },
      create: { vendor: v.vendor, label: v.label, apiKeyRef: v.apiKeyRef, enabled: true },
      update: {},
    });
  }
  for (const [actionKey, vendors] of Object.entries(DEFAULT_WATERFALLS)) {
    await prisma.waterfallConfig.upsert({
      where: { actionKey },
      create: { actionKey, vendors: JSON.stringify(vendors) },
      update: {},
    });
  }
}

export async function getWaterfall(actionKey: string): Promise<string[]> {
  await ensureVendorDefaults();
  const cfg = await prisma.waterfallConfig.findUnique({ where: { actionKey } });
  const order: string[] = cfg ? JSON.parse(cfg.vendors) : (DEFAULT_WATERFALLS[actionKey] ?? []);
  const accounts = await prisma.vendorAccount.findMany();
  const enabled = new Set(accounts.filter((a) => a.enabled).map((a) => a.vendor));
  return order.filter((v) => enabled.has(v));
}

export async function createJob(data: {
  workspaceId: string;
  type: string;
  payload?: Record<string, unknown>;
}): Promise<string> {
  const job = await prisma.job.create({
    data: { workspaceId: data.workspaceId, type: data.type, payload: JSON.stringify(data.payload ?? {}), status: "queued" },
  });
  return job.id;
}

export async function finishJob(id: string, patch: { status: "done" | "failed"; vendor?: string; costUsd?: number; error?: string }): Promise<void> {
  await prisma.job.update({
    where: { id },
    data: { status: patch.status, vendor: patch.vendor, costUsd: patch.costUsd, error: patch.error },
  });
}
