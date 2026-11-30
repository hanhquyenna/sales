import CreditUsagePage from "../credit-usage/page";

// AUD-173: /app/settings/usage used to server-redirect to
// /app/settings/credit-usage, so a client-side navigation (clicking
// "Usage" in the settings rail) emptied the content area for ~300ms
// while the redirect round-tripped — a blank white flash. Render the
// Usage page directly instead — same content, one document, no
// redirect round-trip. Same pattern as AUD-159 for /app/settings.
// Canonical links still point at /credit-usage.
export default function SettingsUsagePage() {
  return <CreditUsagePage />;
}
