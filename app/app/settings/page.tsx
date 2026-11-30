import WorkspaceSettingsPage from "./general/page";

// AUD-159: /app/settings used to server-redirect to /app/settings/general,
// so the first paint was blank, then a second navigation. Render the
// Workspace (general) page directly instead — same content, one document,
// no redirect round-trip. Canonical links still point at /general.
export default function SettingsIndexPage() {
  return <WorkspaceSettingsPage />;
}
