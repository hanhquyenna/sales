import { redirect } from "next/navigation";

// Plan & billing lives at /app/settings/billing.
export default function PlanBillingIndex() {
  redirect("/app/settings/billing");
}
