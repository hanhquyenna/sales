import Link from "next/link";
import { PageShell, FeatureCards } from "@/components/site/PageShell";

export default function AgentPluginPage() {
  return (
    <PageShell
      eyebrow="Product"
      title="Agent plugin & API"
      intro="Every workspace gets its own API key. Give the prompt to your coding agent and it can search, fill in details and read your tables - with use counted exactly like the app."
    >
      <FeatureCards cards={[
        ["One key per workspace", "Made in API and CLI inside the app, stored safely, shown once. Making a new key turns the old one off at once."],
        ["Search use is counted", "Searches by your agent count the same way you see in the app - 100 results per 30 days on the current plan."],
        ["Every run is tracked", "Every run your agent makes creates a job with a history of its status. Results are reported back and checked - work that is stuck or failed is flagged, never hidden."],
      ]} />
      <p className="mt-8 text-center text-sm text-ink-soft">
        Already have a workspace? Open <Link href="/app/api-cli" className="font-semibold text-accent underline">API and CLI</Link> to copy the agent prompt.
      </p>
    </PageShell>
  );
}
