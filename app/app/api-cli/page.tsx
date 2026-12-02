import { redirect } from "next/navigation";

// AUD-292: API & CLI moved under Settings (the owner's Settings list).
// The page itself renders at /app/settings/api-cli; this path redirects
// to its surviving home.
export default function ApiCliRedirect() {
  redirect("/app/settings/api-cli");
}
