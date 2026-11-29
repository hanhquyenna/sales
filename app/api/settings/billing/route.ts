import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";

// Settings > Plan & billing writes: billing information + payment method.
// The payment method stores brand, last four and expiry only. The full card
// number and CVC are validated in the request and then discarded - nothing
// is charged anywhere in the product yet.

const BRANDS: Record<string, string> = {
  "4": "Visa",
  "5": "Mastercard",
  "3": "American Express",
  "6": "Discover",
};

export async function PATCH(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const wsId = ctx.workspace.id;

  if (body.kind === "billing-info") {
    const fields = ["fullName", "country", "address1", "address2", "city", "state", "zip"] as const;
    const data: Record<string, string> = {};
    for (const f of fields) data[f] = String(body[f] ?? "").trim();
    if (!data.fullName || !data.country || !data.address1 || !data.city || !data.zip) {
      return NextResponse.json(
        { error: "Full name, country, address line 1, city and ZIP/Postal code are required." },
        { status: 400 },
      );
    }
    await prisma.billingProfile.upsert({
      where: { workspaceId: wsId },
      create: { workspaceId: wsId, ...data },
      update: data,
    });
    return NextResponse.json({ ok: true });
  }

  if (body.kind === "payment-method") {
    const number = String(body.cardNumber ?? "").replace(/[\s-]/g, "");
    const exp = String(body.cardExp ?? "").trim();
    const cvc = String(body.cardCvc ?? "").trim();
    if (!/^\d{12,19}$/.test(number)) {
      return NextResponse.json({ error: "Enter a valid card number." }, { status: 400 });
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(exp)) {
      return NextResponse.json({ error: "Expiry must be in MM/YY format." }, { status: 400 });
    }
    if (!/^\d{3,4}$/.test(cvc)) {
      return NextResponse.json({ error: "Enter a valid security code." }, { status: 400 });
    }
    const brand = BRANDS[number[0]] ?? "Card";
    const last4 = number.slice(-4);
    await prisma.billingProfile.upsert({
      where: { workspaceId: wsId },
      create: { workspaceId: wsId, cardBrand: brand, cardLast4: last4, cardExp: exp },
      update: { cardBrand: brand, cardLast4: last4, cardExp: exp },
    });
    return NextResponse.json({ ok: true, cardBrand: brand, cardLast4: last4, cardExp: exp });
  }

  return NextResponse.json({ error: "unknown kind" }, { status: 400 });
}
