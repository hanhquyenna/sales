import { headers } from "next/headers";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { getSettingsContext } from "@/lib/settings";
import { SIGNUP_GRANT, REFERRAL_REWARD, REFERRAL_REWARD_REASON, fmtCredits } from "@/lib/pricing";
import ReferralsClient, { type ReferredRow } from "./ReferralsClient";

export const dynamic = "force-dynamic";

// Settings > Referrals - Clay parity: a shareable referral link with a
// Copy button, plus the real list of workspaces that signed up through
// it. The workspace's code is generated once, on first view, and kept
// stable after that. The mechanic stated on the page is the full true
// one: a referred signup receives the standard sign-up grant, and the
// referrer receives REFERRAL_REWARD credits when the referred
// workspace's first paid subscription starts (posted by the
// invoice.paid webhook path in lib/stripe-events.ts).

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generateCode(): string {
  const bytes = randomBytes(8);
  let code = "";
  for (let i = 0; i < 8; i++) code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return code;
}

async function ensureReferralCode(workspaceId: string, existing: string | null): Promise<string> {
  if (existing) return existing;
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateCode();
    try {
      await prisma.workspace.update({ where: { id: workspaceId }, data: { referralCode: code } });
      return code;
    } catch {
      // Unique collision on the code - draw another one.
    }
  }
  throw new Error("Could not generate a referral code.");
}

function fmtDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default async function ReferralsSettingsPage() {
  const ctx = await getSettingsContext();
  if (!ctx) return null;
  const ws = ctx.workspace;

  const code = await ensureReferralCode(ws.id, ws.referralCode);

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost";
  const proto = h.get("x-forwarded-proto") ?? "http";
  const link = `${proto}://${host}/signup?ref=${code}`;

  const referred = await prisma.workspace.findMany({
    where: { referredByCode: code },
    orderBy: { createdAt: "desc" },
    include: {
      owner: { select: { name: true, email: true } },
      subscription: { select: { planName: true } },
    },
  });

  const rows: ReferredRow[] = referred.map((w) => {
    const subscribed = !!w.subscription && w.subscription.planName !== "Free";
    return {
      id: w.id,
      workspaceName: w.name,
      ownerName: w.owner.name,
      ownerEmail: w.owner.email,
      joinedAt: fmtDate(w.createdAt),
      status: subscribed ? "Subscribed" : "Signed up",
    };
  });

  const rewards = await prisma.creditLedger.count({
    where: { workspaceId: ws.id, reason: REFERRAL_REWARD_REASON },
  });

  return (
    <ReferralsClient
      link={link}
      grantLabel={fmtCredits(SIGNUP_GRANT)}
      rewardLabel={fmtCredits(REFERRAL_REWARD)}
      signedUp={rows.length}
      subscribed={rows.filter((r) => r.status === "Subscribed").length}
      rewards={rewards}
      rows={rows}
    />
  );
}
