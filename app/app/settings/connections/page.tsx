import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import ConnectionsClient, { type ConnectionView } from "@/components/app/ConnectionsClient";

export const dynamic = "force-dynamic";

// Settings > Connections - Clay parity: provider table where every row is
// honestly "Disconnected" until the user saves their own key for it.
export default async function ConnectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ connect?: string }>;
}) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return null;
  const { connect } = await searchParams;
  const rows = await prisma.connection.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "asc" },
  });
  const initial: ConnectionView[] = rows.map((c) => ({
    id: c.id,
    provider: c.provider,
    name: c.name,
    accountType: c.accountType,
    secretMask: c.secretMask,
    isDefault: c.isDefault,
    addedBy: c.addedBy,
    createdAt: c.createdAt.toISOString(),
    status: "Connected",
  }));
  return <ConnectionsClient initial={initial} autoConnect={connect} />;
}
