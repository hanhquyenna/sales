import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { fmtCredits } from "@/lib/pricing";

export const dynamic = "force-dynamic";

// "View usage" target (billing popover) — built from prose capture, pending
// screenshot reconciliation. Shows the full credit ledger.
export default async function UsagePage() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const ledger = await prisma.creditLedger.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  const balance = ledger[0]?.balanceAfter ?? 0;
  return (
    <div>
      <h1 className="text-2xl font-bold">Usage</h1>
      <p className="mt-1 text-sm text-ink-soft">
        {ctx.workspace.name} · <b>{fmtCredits(balance)} credits available</b> · every credit movement is recorded in this ledger (1 credit = $0.01).
      </p>
      <div className="mt-5 overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
        {ledger.length === 0 ? (
          <div className="py-16 text-center text-sm text-ink-soft">No results</div>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
              <th className="px-5 py-3">When</th><th className="px-5 py-3">Reason</th><th className="px-5 py-3 text-right">Amount</th><th className="px-5 py-3 text-right">Balance after</th>
            </tr></thead>
            <tbody>
              {ledger.map((l) => (
                <tr key={l.id} className="border-b border-line/60">
                  <td className="px-5 py-3">{l.createdAt.toLocaleString("en-GB")}</td>
                  <td className="px-5 py-3">{l.reason}</td>
                  <td className={`px-5 py-3 text-right font-medium ${l.amount >= 0 ? "text-accent" : ""}`}>{l.amount >= 0 ? "+" : "−"}{fmtCredits(Math.abs(l.amount))}</td>
                  <td className="px-5 py-3 text-right">{fmtCredits(l.balanceAfter)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
