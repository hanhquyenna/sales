import { redirect } from "next/navigation";

// AUD-292: the standalone sidebar Usage page is retired — Usage has
// exactly ONE home, under Settings (the Clay-mirrored 9-tab page).
// This path redirects to it.
export default function UsageRedirect() {
  redirect("/app/settings/usage");
}
