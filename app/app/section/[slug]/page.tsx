import Link from "next/link";
import { notFound } from "next/navigation";

const SECTIONS: Record<string, { title: string; tag?: string; body: string }> = {
  signals: { title: "Signals", tag: "Upgrade", body: "Buying signals (job changes, company news, web intent) are gated on paid plans." },
  ads: { title: "Ads", tag: "Upgrade", body: "Audience sync to ad platforms is gated on paid plans." },
  sequencer: { title: "Sequencer", tag: "Upgrade", body: "Outreach sequences are gated on paid plans." },
  claygents: { title: "Claygents", body: "AI research agents live here. In v1, use the table Tools panel — it runs the same enrichments." },
  workflows: { title: "Workflows", tag: "Beta", body: "Prebuilt workflows and templates live here. Start from Find leads or open a table to run one." },
  "agent-users": { title: "Agent users", body: "Agent users connect through the API and CLI page with your workspace API key." },
  trash: { title: "Trash", body: "Deleted tables are removed permanently in v1 — nothing is kept here." },
  "ai-context": { title: "AI context", body: "Shared context for AI features. The AI ask bar is a labelled placeholder in v1, so there is nothing to configure yet." },
};

export default async function SectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = SECTIONS[slug];
  if (!s) notFound();
  return (
    <div className="mx-auto max-w-2xl py-10 text-center">
      <h1 className="flex items-center justify-center gap-2 text-2xl font-bold">
        {s.title}
        {s.tag === "Upgrade" && <span className="tag-upgrade">Upgrade</span>}
        {s.tag === "Beta" && <span className="tag-beta">Beta</span>}
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">{s.body}</p>
      {s.tag === "Upgrade" ? (
        <p className="mt-4 text-sm text-ink-soft">
          Plan pricing is chưa chốt — <Link href="/pricing" className="font-semibold text-accent underline">View plan options</Link>
        </p>
      ) : (
        <Link href="/app" className="mt-5 inline-block rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">Back to Home</Link>
      )}
    </div>
  );
}
