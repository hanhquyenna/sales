import Link from "next/link";
import { PageShell, FeatureCards } from "@/components/site/PageShell";

export default function AgentPluginPage() {
  return (
    <PageShell
      eyebrow="Product"
      title="Agent plugin & API"
      intro="Every workspace gets its own API key. Give the prompt to your coding agent and it can search, enrich and read your tables — with usage metered exactly like the app."
    >
      <FeatureCards cards={[
        ["One key per workspace", "Generated in API and CLI inside the app, stored hashed, shown once. Regenerating revokes the old key immediately."],
        ["Search usage meter", "Agent searches count against the same usage meter you see in the app — 100 results per 30 days on the current plan shape."],
        ["Jobs, not fire-and-forget", "Every agent run creates a Job with a status history. Results are reported back and monitored — stale or failed work is flagged, never silent."],
      ]} />
      <p className="mt-8 text-center text-sm text-ink-soft">
        Already have a workspace? Open <Link href="/app/api-cli" className="font-semibold text-accent underline">API and CLI</Link> to copy the agent prompt.
      </p>
    </PageShell>
  );
}
