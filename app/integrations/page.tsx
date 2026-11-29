import { PageShell } from "@/components/site/PageShell";

// Honest status per supplier - what actually routes today vs what is planned.
const INTEGRATIONS: Array<[string, string, string]> = [
  ["Icypeas", "Live route", "Find-email waterfall step 1 and company/people search. Calls the real API when ICYPEAS_API_KEY is set; simulated (marked as sample) otherwise. Icypeas expressly allows in-product use."],
  ["MillionVerifier", "Live route", "Email verification. Calls the real API when MILLIONVERIFIER_API_KEY is set; simulated (marked as sample) otherwise."],
  ["Findymail", "Stub", "Second waterfall step for find-email. Adapter interface is in place; the live account is not connected yet, so the stub returns no result and the waterfall moves on."],
  ["Prospeo", "Planned", "Email and mobile enrichment. Researched in-account (free plan = 100 credits/month); not yet wired into a waterfall."],
  ["Apollo", "Internal tooling only", "Apollo's licence forbids resale, so Apollo data is never resold through Quarry. It may be used as internal research tooling only."],
  ["People Data Labs", "Planned route", "Person and company enrichment (display inside our own platform is permitted on PDL terms). Priced in the credit book at 50 / 25 credits; live key not yet connected."],
];

export default function IntegrationsPage() {
  return (
    <PageShell
      eyebrow="Product"
      title="Integrations"
      intro="Quarry is an aggregator: these are the suppliers behind the table, with their real status - no logo wall of partners we do not use."
    >
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {INTEGRATIONS.map(([name, status, body]) => (
          <div key={name} className="rounded-[24px] bg-white p-6 ring-1 ring-line">
            <div className="flex items-center justify-between">
              <div className="text-lg font-bold">{name}</div>
              <span className={`pill ${status === "Live route" ? "pill-green" : status === "Stub" ? "pill-yellow" : "pill-grey"}`}>{status}</span>
            </div>
            <p className="mt-2 text-sm text-ink-soft">{body}</p>
          </div>
        ))}
      </div>
    </PageShell>
  );
}
