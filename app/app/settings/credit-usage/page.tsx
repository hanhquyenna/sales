import { redirect } from "next/navigation";

// AUD-292: Usage has exactly ONE home — /app/settings/usage (the 9-tab
// page). This older path redirects to it.
export default function CreditUsageRedirect() {
  redirect("/app/settings/usage");
}
