import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { EmptyLine } from "@/components/ui/EmptyState";
import { fmtCredits } from "@/lib/pricing";
import { getWorkspaceDetail, type WorkspaceDetail } from "@/lib/admin-user";

export const dynamic = "force-dynamic";

// AUD-270 — per-user drill-down: click a user (here, or the customer on an
// order row) and see everything they have done and every credit they used.
// Read-only; all figures come from the user's real records via
// lib/admin-user.ts.

const ORDER_PILL: Record<string, string> = {
  received: "pill-grey", in_progress: "pill-yellow", booked: "pill-yellow",
  held: "pill-green", no_show: "pill-red", refunded: "pill-grey", failed: "pill-red",
};

function fmtDate(d: Date): string {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
function fmtDateTime(d: Date): string {
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
function signed(n: number): string {
  return (n > 0 ? "+" : "") + fmtCredits(n);
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-3 overflow-hidden rounded-2xl bg-white ring-1 ring-line">{children}</div>
    </section>
  );
}

function BucketTable({ rows, firstCol, showRows }: {
  rows: WorkspaceDetail["inBuckets"];
  firstCol: string;
  showRows: boolean;
}) {
  if (rows.length === 0) return <EmptyLine>Nothing recorded</EmptyLine>;
  return (
    <table className="w-full text-sm">
      <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
        <th className="px-5 py-3">{firstCol}</th>
        {showRows && <th className="px-5 py-3">Rows</th>}
        <th className="px-5 py-3">Entries</th><th className="px-5 py-3 text-right">Credits</th>
      </tr></thead>
      <tbody>
        {rows.map((b) => (
          <tr key={b.key} className="border-b border-line/60">
            <td className="px-5 py-3 font-medium">{b.label}</td>
            {showRows && <td className="px-5 py-3">{b.rows === null ? "-" : b.rows.toLocaleString("en-US")}</td>}
            <td className="px-5 py-3">{b.charges}</td>
            <td className="px-5 py-3 text-right">{fmtCredits(b.credits)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function WorkspaceBlock({ detail, accountCreated }: { detail: WorkspaceDetail; accountCreated: Date | null }) {
  const timeline = accountCreated
    ? [...detail.timeline, { at: accountCreated, text: "Account created", amount: null }]
        .sort((a, b) => b.at.getTime() - a.at.getTime())
    : detail.timeline;
  const usageRows = [...detail.usageBuckets, ...detail.adjustBuckets];
  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 className="text-xl font-semibold">{detail.workspace.name}</h2>
        {detail.planName && <span className="pill pill-grey">{detail.planName} plan{detail.stripeStatus ? ` · ${detail.stripeStatus}` : ""}</span>}
        <span className="text-sm text-ink-soft">Workspace created {fmtDate(detail.workspace.createdAt)}</span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {[
          ["Credit balance", fmtCredits(detail.balance)],
          ["Total credits in", fmtCredits(detail.totalIn)],
          ["Total credits out", fmtCredits(detail.totalOut)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-white p-5 ring-1 ring-line">
            <div className="text-3xl font-extrabold">{value}</div>
            <div className="mt-1 text-sm text-ink-soft">{label}</div>
          </div>
        ))}
      </div>

      <Section title="Credits in — by kind">
        <BucketTable rows={detail.inBuckets} firstCol="Kind" showRows={false} />
      </Section>

      <Section title="Credit use — by action">
        <BucketTable rows={usageRows} firstCol="Action" showRows />
      </Section>

      <Section title="Credit ledger">
        {detail.ledgerCount === 0 ? (
          <EmptyLine>No credit activity yet</EmptyLine>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
                <th className="px-5 py-3">When</th><th className="px-5 py-3">Reason</th>
                <th className="px-5 py-3 text-right">Amount</th><th className="px-5 py-3 text-right">Balance after</th>
              </tr></thead>
              <tbody>
                {detail.ledger.map((e) => (
                  <tr key={e.id} className="border-b border-line/60">
                    <td className="px-5 py-3 whitespace-nowrap">{fmtDateTime(e.createdAt)}</td>
                    <td className="px-5 py-3">{e.reason}</td>
                    <td className={`px-5 py-3 text-right font-medium ${e.amount > 0 ? "text-[#0a7a44]" : ""}`}>{signed(e.amount)}</td>
                    <td className="px-5 py-3 text-right">{fmtCredits(e.balanceAfter)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {detail.ledgerCount > detail.ledger.length && (
              <p className="px-5 py-3 text-xs text-ink-soft">
                Showing the latest {detail.ledger.length} of {detail.ledgerCount} entries — the totals above cover all {detail.ledgerCount}.
              </p>
            )}
          </>
        )}
      </Section>

      <Section title="Activity">
        <ul className="divide-y divide-line/60">
          {timeline.map((e, i) => (
            <li key={i} className="flex items-baseline gap-4 px-5 py-2.5 text-sm">
              <span className="w-36 shrink-0 text-xs text-ink-soft">{fmtDateTime(e.at)}</span>
              <span className="min-w-0 flex-1">{e.text}</span>
              {e.amount !== null && (
                <span className={`shrink-0 font-medium ${e.amount > 0 ? "text-[#0a7a44]" : ""}`}>{signed(e.amount)}</span>
              )}
            </li>
          ))}
        </ul>
        {detail.timelineTruncated && (
          <p className="px-5 py-3 text-xs text-ink-soft">Showing the most recent events.</p>
        )}
      </Section>

      <Section title="Tables">
        {detail.tables.length === 0 ? (
          <EmptyLine>No tables yet</EmptyLine>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
              <th className="px-5 py-3">Name</th><th className="px-5 py-3">Source</th>
              <th className="px-5 py-3">Rows</th><th className="px-5 py-3">Last updated</th>
            </tr></thead>
            <tbody>
              {detail.tables.map((t) => (
                <tr key={t.id} className="border-b border-line/60">
                  <td className="px-5 py-3 font-medium">{t.name}</td>
                  <td className="px-5 py-3">{t.sourceLabel}</td>
                  <td className="px-5 py-3">{t.rows.toLocaleString("en-US")}</td>
                  <td className="px-5 py-3">{fmtDateTime(t.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>

      <Section title="Upgrade orders & meetings">
        {detail.orders.length === 0 ? (
          <EmptyLine>No upgrade orders</EmptyLine>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
              <th className="px-5 py-3">Person</th><th className="px-5 py-3">Type</th><th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Credits</th><th className="px-5 py-3">Placed</th><th className="px-5 py-3">Booked</th><th className="px-5 py-3">Held</th>
            </tr></thead>
            <tbody>
              {detail.orders.map((o) => (
                <tr key={o.id} className="border-b border-line/60">
                  <td className="px-5 py-3 font-medium">{o.personName}<span className="block text-xs font-normal text-ink-soft">{o.companyName}</span></td>
                  <td className="px-5 py-3">{o.type === "call" ? "Call" : "Meeting"}</td>
                  <td className="px-5 py-3"><span className={`pill ${ORDER_PILL[o.status] ?? "pill-grey"}`}>{o.status}</span></td>
                  <td className="px-5 py-3">{fmtCredits(o.credits)}</td>
                  <td className="px-5 py-3">{fmtDateTime(o.createdAt)}</td>
                  <td className="px-5 py-3">{o.bookedAt ? fmtDateTime(o.bookedAt) : "-"}</td>
                  <td className="px-5 py-3">{o.heldAt ? fmtDateTime(o.heldAt) : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>

      <Section title="Connections">
        {detail.connections.length === 0 ? (
          <EmptyLine>No connections</EmptyLine>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
              <th className="px-5 py-3">Provider</th><th className="px-5 py-3">Name</th>
              <th className="px-5 py-3">Default</th><th className="px-5 py-3">Connected</th>
            </tr></thead>
            <tbody>
              {detail.connections.map((c) => (
                <tr key={c.id} className="border-b border-line/60">
                  <td className="px-5 py-3 font-medium">{c.provider}</td>
                  <td className="px-5 py-3">{c.name}</td>
                  <td className="px-5 py-3">{c.isDefault ? "Yes" : "No"}</td>
                  <td className="px-5 py-3">{fmtDate(c.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
    </div>
  );
}

export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true, name: true, email: true, role: true, emailVerifiedAt: true, createdAt: true,
      workspaces: { select: { id: true }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!user) notFound();
  const details = (
    await Promise.all(user.workspaces.map((w) => getWorkspaceDetail(w.id)))
  ).filter((d): d is WorkspaceDetail => d !== null);

  return (
    <div>
      <Link href="/admin/users" className="text-sm text-ink-soft hover:underline">← Users & workspaces</Link>
      <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="text-[28px] font-semibold leading-tight">{user.name}</h1>
        <span className="pill pill-grey">{user.role}</span>
        <span className={`pill ${user.emailVerifiedAt ? "pill-green" : "pill-yellow"}`}>
          {user.emailVerifiedAt ? "Email verified" : "Email not verified"}
        </span>
      </div>
      <p className="mt-1 text-sm text-ink-soft">
        {user.email} · Member since {fmtDate(user.createdAt)} · {details.length}{" "}
        {details.length === 1 ? "workspace" : "workspaces"}
      </p>
      {details.length === 0 ? (
        <div className="mt-6 overflow-hidden rounded-2xl bg-white ring-1 ring-line">
          <EmptyLine>This user has no workspace</EmptyLine>
        </div>
      ) : (
        details.map((d, i) => (
          <WorkspaceBlock key={d.workspace.id} detail={d} accountCreated={i === 0 ? user.createdAt : null} />
        ))
      )}
    </div>
  );
}
