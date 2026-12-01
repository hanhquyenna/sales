import Link from "next/link";
import { getSettingsContext } from "@/lib/settings";
import SupportForm from "@/components/app/settings/SupportForm";

export const dynamic = "force-dynamic";

// SP-21(a): Settings > Contact support — the in-app support page. The
// old link dumped signed-in users onto the public /contact "Get a demo"
// page with no way back; this page keeps them in the app (the Settings
// shell already carries a back-to-app link) and sends through the same
// contact API the public form uses.
export default async function SupportPage() {
  const ctx = await getSettingsContext();
  if (!ctx) return null;
  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold">Contact support</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Tell us what is not working, or what you are trying to do — we reply from a human, usually within one working day.
      </p>
      <div className="mt-5">
        <SupportForm name={ctx.user.name} email={ctx.user.email} />
      </div>
      <p className="mt-4 text-sm text-ink-soft">
        Looking for a walkthrough instead? <Link href="/contact" className="font-medium text-accent hover:underline">Request a demo</Link> — or{" "}
        <Link href="/app" className="font-medium text-accent hover:underline">go back to the app</Link>.
      </p>
    </div>
  );
}
