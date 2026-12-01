import { NextResponse } from "next/server";
import { confirmKeyPickup } from "../../../../../lib/router/key-pickup";
import { workerAuthError } from "../../../../../lib/router/worker-auth";

// POST /api/worker/key-pickups/confirm { workerId, pickupId } — the
// worker has written the claimed value into ~/quarry-keys/.env on
// its own machine; the platform now DELETES its queued copy (value
// and all). Idempotent: confirming an already-deleted row is a
// no-op success, so a worker that crashes between writing and
// confirming can safely retry on its next pass.
export async function POST(req: Request) {
  const authError = workerAuthError(req);
  if (authError) return authError;
  const body = await req.json().catch(() => ({}));
  const { workerId, pickupId } = body ?? {};
  if (!workerId || typeof workerId !== "string") {
    return NextResponse.json({ error: "workerId required" }, { status: 400 });
  }
  if (!pickupId || typeof pickupId !== "string") {
    return NextResponse.json({ error: "pickupId required" }, { status: 400 });
  }
  const result = await confirmKeyPickup(pickupId);
  return NextResponse.json({ ok: true, ...result });
}
