import { PageShell } from "@/components/site/PageShell";

export default function DocsPage() {
  return (
    <PageShell
      eyebrow="Developer docs"
      title="Build on BeeBlast with your workspace API key"
      intro="Everything an agent or script needs to work with a BeeBlast workspace: authenticate with the workspace API key, run actions, and read back jobs and results. Keys are created on the API and CLI page inside the app - they are shown once and stored hashed."
    >
      <div className="space-y-8 text-left">
        <section>
          <h2 className="text-lg font-bold">1 · Authenticate</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">
            Generate a key under <b>API and CLI → API keys</b> in the app. Send it as a bearer token:
          </p>
          <pre className="mt-2 overflow-x-auto rounded-2xl bg-ink p-4 text-xs leading-relaxed text-white">{`curl https://<your-beeblast-host>/api/jobs \\
  -H "Authorization: Bearer <workspace-api-key>"`}</pre>
          <p className="mt-2 text-sm text-ink-soft">Regenerating a key revokes the previous one immediately.</p>
        </section>

        <section>
          <h2 className="text-lg font-bold">2 · Core endpoints</h2>
          <div className="mt-2 overflow-hidden rounded-2xl ring-1 ring-line">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-line bg-cream text-left text-xs uppercase tracking-wide text-ink-soft">
                <th className="px-4 py-2.5">Endpoint</th><th className="px-4 py-2.5">What it does</th>
              </tr></thead>
              <tbody className="[&_td]:px-4 [&_td]:py-2.5">
                <tr className="border-b border-line/60"><td className="font-mono text-xs">GET /api/tables</td><td>List the workspace's tables.</td></tr>
                <tr className="border-b border-line/60"><td className="font-mono text-xs">POST /api/find</td><td>Create a table from a Find companies / Find people search (0.1 credits per row).</td></tr>
                <tr className="border-b border-line/60"><td className="font-mono text-xs">POST /api/tables/:id/run</td><td>Run one action column on one row - saved results first, then each source in turn. Credits are charged only on a billable result; saved rows cost the saved-result price.</td></tr>
                <tr className="border-b border-line/60"><td className="font-mono text-xs">POST /api/tables/import</td><td>Import a CSV, or copy rows from an existing table, into a new table.</td></tr>
                <tr className="border-b border-line/60"><td className="font-mono text-xs">POST /api/upgrades</td><td>Order a booked discovery call or held qualified meeting for selected rows (credits per the pricing page; a call's charge is final at Booked, a meeting's only at Held).</td></tr>
                <tr><td className="font-mono text-xs">GET /api/jobs</td><td>List your runs. Every run you start appears here, so you can check its progress and results.</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="text-lg font-bold">3 · Jobs are two-way</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">
            Starting a run is only the first step. You can follow each run in your workspace as its results
            come in, and a result only counts once it has been checked against the row it belongs to.
            Upgrade orders move through clear stages you can follow: first your order is received, then work
            is in progress, then the call or meeting is booked once the booking is confirmed against the rules
            you set, and finally it is held once the meeting time has passed and attendance is confirmed. A
            booked call's charge becomes final at Booked; a held meeting's charge becomes final at Held, and
            your 7-day window to raise a problem starts. If the other
            side does not show up, you choose a replacement booking or your credits back.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold">4 · Credits</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">
            One credit = $0.10. Every credit movement is listed in your workspace with a reason and the
            resulting balance - the same list that powers the in-app wallet and notifications. Repeat lookups
            served from the cache are charged the cached price and tagged CACHE in the table.
          </p>
        </section>
      </div>
    </PageShell>
  );
}
