import { getCurrentWorkspace } from "@/lib/auth";
import ConversationView from "@/components/app/conversations/ConversationView";

export const dynamic = "force-dynamic";

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const { id } = await params;
  return <ConversationView id={id} />;
}
