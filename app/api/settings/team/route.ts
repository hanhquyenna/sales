import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { extractEmails, getSettingsContext, listTeamMembers, MEMBER_ROLES } from "@/lib/settings";

// Settings > Team: invite members (manual list or CSV upload) and change
// a member's role. Only Admins can do either. Invites create Pending
// member rows in our own database; no email leaves the machine.

async function createInvites(workspaceId: string, ownerEmail: string, emails: string[], role: string, limit: number) {
  const existing = await prisma.member.findMany({ where: { workspaceId }, select: { email: true } });
  const taken = new Set(existing.map((m) => m.email.toLowerCase()));
  taken.add(ownerEmail.toLowerCase());
  let added = 0;
  const skipped: string[] = [];
  for (const email of emails.slice(0, limit)) {
    if (taken.has(email)) {
      skipped.push(email);
      continue;
    }
    taken.add(email);
    await prisma.member.create({ data: { workspaceId, email, role, status: "Pending" } });
    added++;
  }
  return { added, skipped };
}

export async function POST(req: Request) {
  const ctx = await getSettingsContext();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (ctx.myRole !== "Admin") return NextResponse.json({ error: "Only admins can invite members." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const role = MEMBER_ROLES.includes(body.role) ? body.role : "Admin";

  if (typeof body.csvText === "string") {
    const emails = extractEmails(body.csvText);
    if (emails.length === 0) return NextResponse.json({ error: "No email addresses were found in that file." }, { status: 400 });
    const r = await createInvites(ctx.workspace.id, ctx.user.email, emails, role, 1000);
    return NextResponse.json(r);
  }

  if (Array.isArray(body.invites)) {
    const byRole = new Map<string, string[]>();
    for (const inv of body.invites) {
      const emails = extractEmails(String(inv?.email ?? ""));
      if (emails.length === 0) continue;
      const r = MEMBER_ROLES.includes(inv?.role) ? inv.role : "Admin";
      byRole.set(r, [...(byRole.get(r) ?? []), emails[0]]);
    }
    const total = [...byRole.values()].reduce((n, a) => n + a.length, 0);
    if (total === 0) return NextResponse.json({ error: "Add at least one email address." }, { status: 400 });
    if (total > 15) return NextResponse.json({ error: "Up to 15 invites at a time." }, { status: 400 });
    let added = 0;
    const skipped: string[] = [];
    for (const [r, emails] of byRole) {
      const res = await createInvites(ctx.workspace.id, ctx.user.email, emails, r, 15);
      added += res.added;
      skipped.push(...res.skipped);
    }
    return NextResponse.json({ added, skipped });
  }

  const emails = Array.isArray(body.emails) ? extractEmails(body.emails.join(" ")) : [];
  if (emails.length === 0) return NextResponse.json({ error: "Add at least one email address." }, { status: 400 });
  if (emails.length > 15) return NextResponse.json({ error: "Up to 15 invites at a time." }, { status: 400 });
  const r = await createInvites(ctx.workspace.id, ctx.user.email, emails, role, 15);
  return NextResponse.json(r);
}

export async function PATCH(req: Request) {
  const ctx = await getSettingsContext();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (ctx.myRole !== "Admin") return NextResponse.json({ error: "Only admins can change roles." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  if (!MEMBER_ROLES.includes(body.role)) return NextResponse.json({ error: "Unknown role." }, { status: 400 });
  const member = await prisma.member.findFirst({ where: { id: String(body.id ?? ""), workspaceId: ctx.workspace.id } });
  if (!member) return NextResponse.json({ error: "Member not found." }, { status: 404 });
  const updated = await prisma.member.update({ where: { id: member.id }, data: { role: body.role } });
  return NextResponse.json({ member: updated });
}

// Remove a member row: revokes a Pending invite or removes an Active
// member. Admins only; the workspace owner and the caller themself cannot
// be removed through this route.
export async function DELETE(req: Request) {
  const ctx = await getSettingsContext();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (ctx.myRole !== "Admin") return NextResponse.json({ error: "Only admins can remove members." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id ?? "");
  if (!id || id === "owner") return NextResponse.json({ error: "That member cannot be removed." }, { status: 400 });
  const member = await prisma.member.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
  if (!member) return NextResponse.json({ error: "Member not found." }, { status: 404 });
  if (member.userId && member.userId === ctx.user.id) {
    return NextResponse.json({ error: "You cannot remove yourself." }, { status: 400 });
  }
  const owner = await prisma.user.findUnique({ where: { id: ctx.workspace.ownerId }, select: { email: true } });
  if (owner && member.email.toLowerCase() === owner.email.toLowerCase()) {
    return NextResponse.json({ error: "The workspace owner cannot be removed." }, { status: 400 });
  }
  await prisma.member.delete({ where: { id: member.id } });
  return NextResponse.json({ ok: true, removed: { id: member.id, email: member.email, status: member.status } });
}

export async function GET() {
  const ctx = await getSettingsContext();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const members = await listTeamMembers(ctx.workspace.id, ctx.workspace.ownerId, ctx.user.id);
  return NextResponse.json({ members, myRole: ctx.myRole });
}
