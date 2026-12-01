import { NextResponse } from "next/server";
import { claimKeyPickups } from "../../../../lib/router/key-pickup";
import { workerAuthError } from "../../../../lib/router/worker-auth";

// POST /api/worker/key-pickups { workerId } — claim the queued key
// hand-offs (attach redesign, 1 Dec 2026). Each response hands a
// claimed row's value to THIS worker exactly once (claim-once: the
// row flips to claimed and is never served again); the worker writes
// the value into ~/quarry-keys/.env itself and confirms via
// /api/worker/key-pickups/confirm, which deletes the platform's copy.
// This route is the value's only exit from the platform — it never
// appears in any admin-facing response, page or log.
export async function POST(req: Request) {
  const authError = workerAuthError(req);
  if (authError) return authError;
  const { workerId } = await req.json().catch(() => ({}));
  if (!workerId || typeof workerId !== "string") {
    return NextResponse.json({ error: "workerId required" }, { status: 400 });
  }
  const pickups = await claimKeyPickups(workerId);
  return NextResponse.json({
    pickups: pickups.map((p) => ({
      id: p.id,
      accountKey: p.accountKey,
      vendor: p.vendor,
      apiKeyRef: p.apiKeyRef,
      keyValue: p.keyValue,
    })),
  });
}
