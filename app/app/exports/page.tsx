import { redirect } from "next/navigation";

// AUD-292: the Exports page is dead — it re-offered the same CSV
// download every table already performs in place (section-purpose
// audit: MERGE into the table). Export stays where the records are:
// the table Tools export and the store-view export. This path
// redirects to Home, the tables context the page served.
export default function ExportsRedirect() {
  redirect("/app");
}
