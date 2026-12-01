import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { EmptyLine } from "@/components/ui/EmptyState";
import { getBalance } from "@/lib/credits";
import { fmtCredits } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const users = await prisma.user.findMany({ orderBy: { createdAt: "desc" }, include: { workspaces: true } });
  const rows = await Promise.all(users.map(async (u) => ({
    user: u,
    balances: await Promise.all(u.workspaces.map((w) => getBalance(w.id))),
  })));
  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-tight">Users & workspaces</h1>
      <div className="mt-5 overflow-hidden rounded-2xl bg-white ring-1 ring-line">
        {rows.length === 0 ? (
          <EmptyLine>No results</EmptyLine>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
              <th className="px-5 py-3">User</th><th className="px-5 py-3">Role</th><th className="px-5 py-3">Workspace</th><th className="px-5 py-3">Credit balance</th><th className="px-5 py-3">Joined</th>
            </tr></thead>
            <tbody>
              {rows.map(({ user, balances }) => (
                <tr key={user.id} className="border-b border-line/60">
                  <td className="px-5 py-3 font-medium">
                    <Link href={`/admin/users/${user.id}`} className="hover:underline">{user.name}</Link>
                    <span className="block text-xs font-normal text-ink-soft">{user.email}</span>
                  </td>
                  <td className="px-5 py-3">{user.role}</td>
                  <td className="px-5 py-3">{user.workspaces.map((w) => w.name).join(", ") || "-"}</td>
                  <td className="px-5 py-3">{balances.map((b) => fmtCredits(b)).join(", ") || "-"}</td>
                  <td className="px-5 py-3">{user.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
