import { redirect } from "next/navigation";

// AUD-292: the Knowledge Hub is its own part of the app now, at
// /app/knowledge-hub (top-level rail item) — it no longer lives under
// Settings. This path redirects to its surviving home.
export default function AiContextSettingsRedirect() {
  redirect("/app/knowledge-hub");
}
