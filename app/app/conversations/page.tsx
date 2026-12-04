import { getCurrentWorkspace } from "@/lib/auth";
import ConversationsClient from "@/components/app/conversations/ConversationsClient";

export const dynamic = "force-dynamic";

// Conversations: every recording in one place — calls made in BeeBlast,
// meetings pulled in after they end, and uploaded files.
export default async function ConversationsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const sp = await searchParams;
  return (
    <ConversationsClient
      initialPerson={sp.person ?? ""}
      upload={sp.upload === "1" ? { personName: sp.personName ?? "", companyName: sp.companyName ?? "", tableId: sp.tableId ?? "", rowId: sp.rowId ?? "" } : null}
    />
  );
}
