import { getCurrentWorkspace } from "@/lib/auth";
import SettingsForm from "@/components/app/SettingsForm";

export const dynamic = "force-dynamic";

// Settings — built from prose capture, pending screenshot reconciliation.
export default async function SettingsPage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const sub = ctx.workspace.subscription;
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">Settings</h1>
      <p className="mt-1 text-sm text-ink-soft">Workspace settings for {ctx.workspace.name}.</p>
      <div className="mt-5">
        <SettingsForm
          workspaceName={ctx.workspace.name}
          planName={sub?.planName ?? "Demo"}
          monthlyGrant={sub?.monthlyGrant ?? 50000}
          priceSet={sub?.priceUsdPerMonth != null}
        />
      </div>
    </div>
  );
}
