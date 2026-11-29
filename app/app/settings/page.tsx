import { redirect } from "next/navigation";

// Settings lands on the Workspace page, like Clay's /settings/general.
export default function SettingsIndexPage() {
  redirect("/app/settings/general");
}
