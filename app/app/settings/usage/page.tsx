import { redirect } from "next/navigation";

// The settings rail links Usage here (Clay's path); the full usage page
// lives at /app/settings/credit-usage.
export default function SettingsUsageRedirect() {
  redirect("/app/settings/credit-usage");
}
