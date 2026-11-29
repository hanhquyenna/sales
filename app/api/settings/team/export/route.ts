import { getSettingsContext, listTeamMembers } from "@/lib/settings";

function csvCell(v: string): string {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

// Settings > Team > Export CSV: a real download of the member list.
export async function GET() {
  const ctx = await getSettingsContext();
  if (!ctx) return new Response("unauthorized", { status: 401 });
  if (ctx.myRole !== "Admin") return new Response("Only admins can export the member list.", { status: 403 });
  const members = await listTeamMembers(ctx.workspace.id, ctx.workspace.ownerId, ctx.user.id);
  const lines = ["Name,Email,Role,Status", ...members.map((m) => [m.name, m.email, m.role, m.status].map(csvCell).join(","))];
  return new Response(lines.join("\n") + "\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="team-members.csv"',
    },
  });
}
