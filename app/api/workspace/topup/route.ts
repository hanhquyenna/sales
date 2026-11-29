import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { applyCredits } from "@/lib/credits";

// Demo top-up (no real payment in v1 — Stripe is on the roadmap).
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { amount } = await req.json().catch(() => ({}));
  const n = Math.min(Math.max(parseInt(amount, 10) || 0, 0), 1_000_000);
  if (n <= 0) return NextResponse.json({ error: "amount required" }, { status: 400 });
  const balance = await prisma.$transaction(async (tx) =>
    applyCredits(tx, ctx.workspace.id, n, "Top-up credits (demo — no payment taken)"),
  );
  return NextResponse.json({ balance });
}
