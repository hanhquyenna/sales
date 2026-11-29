import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, generateApiKey, hashPassword } from "@/lib/auth";
import { applyCredits } from "@/lib/credits";
import { SIGNUP_GRANT, SIGNUP_GRANT_REASON } from "@/lib/pricing";
import { demoEmployerRows } from "@/lib/demo";

export async function POST(req: Request) {
  const { email, password, name, ref } = await req.json().catch(() => ({}));
  if (!email || !password || !name) {
    return NextResponse.json({ error: "Name, email and password are required." }, { status: 400 });
  }
  if (String(password).length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }
  const existing = await prisma.user.findUnique({ where: { email: String(email).toLowerCase() } });
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }
  const user = await prisma.user.create({
    data: {
      email: String(email).toLowerCase(),
      role: process.env.ADMIN_EMAIL && String(email).toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase() ? "admin" : "user",
      name: String(name),
      passwordHash: await hashPassword(String(password)),
    },
  });
  // Referral capture (Settings > Referrals): keep the code only when it
  // belongs to a real workspace, so a typed or stale code records nothing.
  let referredByCode: string | null = null;
  if (ref && typeof ref === "string") {
    const referrer = await prisma.workspace.findUnique({
      where: { referralCode: ref.trim() },
      select: { id: true },
    });
    if (referrer) referredByCode = ref.trim();
  }
  const key = generateApiKey();
  const workspace = await prisma.workspace.create({
    data: {
      name: `${String(name)}'s Workspace`,
      ownerId: user.id,
      apiKeyHash: key.hash,
      apiKeyPrefix: key.prefix,
      referredByCode,
    },
  });
  await prisma.subscription.create({
    data: { workspaceId: workspace.id, planName: "Free", monthlyGrant: SIGNUP_GRANT, priceUsdPerMonth: null },
  });
  await prisma.$transaction(async (tx) => {
    await applyCredits(tx, workspace.id, SIGNUP_GRANT, SIGNUP_GRANT_REASON);
  });
  const table = await prisma.dataTable.create({
    data: {
      workspaceId: workspace.id,
      name: "UK Engineering Employers - NW",
      sourceType: "demo",
      filters: JSON.stringify({ demo: true }),
    },
  });
  const rows = demoEmployerRows();
  await prisma.tableRow.createMany({
    data: rows.map((r, i) => ({ tableId: table.id, position: i, data: JSON.stringify(r) })),
  });
  await createSession(user.id);
  return NextResponse.json({ ok: true });
}
