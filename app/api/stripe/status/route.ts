import { NextResponse } from "next/server";
import { stripeConfigured } from "@/lib/stripe";

// Lets client components (TopupPacks, billing) render the honest
// configured / not-configured state without exposing any secret.
export async function GET() {
  return NextResponse.json({ configured: stripeConfigured });
}
