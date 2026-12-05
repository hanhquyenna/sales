import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import SearchAdmin from "@/components/admin/search/SearchAdmin";

export const dynamic = "force-dynamic";

export default async function AdminSearchPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/app");

  return <SearchAdmin />;
}
