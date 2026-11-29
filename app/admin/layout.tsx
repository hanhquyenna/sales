import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ToastProvider } from "@/components/app/Toasts";

export const dynamic = "force-dynamic";

const NAV: Array<[string, string]> = [
  ["/admin", "Overview"],
  ["/admin/vendors", "Vendor accounts"],
  ["/admin/waterfalls", "Waterfalls"],
  ["/admin/jobs", "Jobs"],
  ["/admin/orders", "Orders"],
  ["/admin/users", "Users"],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/app");
  return (
    <ToastProvider>
      <div className="q-app flex min-h-screen bg-white">
        <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-line bg-white px-3 py-4">
          <div className="mb-4 px-1">
            <div className="text-lg font-extrabold tracking-tight">Quarry Admin</div>
            <div className="text-xs text-ink-soft">{user.email}</div>
          </div>
          <nav className="flex-1 space-y-0.5">
            {NAV.map(([href, label]) => (
              <Link key={href} href={href} className="block rounded-lg px-3 py-1.5 text-sm hover:bg-cream-dark/70">{label}</Link>
            ))}
          </nav>
          <Link href="/app" className="rounded-lg px-3 py-1.5 text-sm text-ink-soft hover:bg-cream-dark/70">← Back to app</Link>
        </aside>
        <main className="min-w-0 flex-1 px-6 py-6">{children}</main>
      </div>
    </ToastProvider>
  );
}
